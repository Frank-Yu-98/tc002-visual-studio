<template>
  <div class="json-editor-container">
    <section class="section-block section-json">
      <div class="section-header">
        <div class="header-left-box">
          <span class="header-title">JSON Payload</span>
          <el-tooltip
            effect="dark"
            content="TC002 单包下发建议控制在 60 KB 以内，超限可能导致 ESP32 内存溢出丢弃请求"
            placement="bottom"
          >
            <el-tag
              size="small"
              :type="payloadSizeStatus.type"
              effect="plain"
              class="size-badge"
            >
              {{ payloadSizeStatus.label }}
            </el-tag>
          </el-tooltip>
        </div>

        <div class="action-btns">
          <el-button size="small" type="danger" plain @click="handleClearAll">
            清空画布
          </el-button>
          <el-button size="small" @click="handleCopy">复制</el-button>
          <el-button size="small" @click="handleExportJson">导出</el-button>
          <el-button size="small" type="primary" @click="handleFormat">格式化</el-button>
        </div>
      </div>
      <div class="editor-body">
        <codemirror
          :model-value="initialCode"
          :style="{ height: '100%', width: '100%', fontSize: '15px' }"
          :extensions="extensions"
          @ready="handleEditorReady"
          @change="handleEditorChange"
        />
      </div>
    </section>

    <section class="section-block section-publish">
      <div class="publish-header">
        <el-radio-group v-model="store.transportMode" size="small">
          <el-radio-button value="http">HTTP 直发</el-radio-button>
          <el-radio-button value="mqtt">MQTT (WebSocket)</el-radio-button>
        </el-radio-group>

        <!-- 右侧设备状态徽章组：实时电量 + 固件版本 + MQTT 状态 -->
        <div class="device-telemetry-right">
          <!-- 设备实时电量 (来自 [PREFIX]/state) -->
          <el-tooltip
            v-if="store.deviceBattery !== null"
            effect="dark"
            :content="`设备实时电量: ${store.deviceBattery}%`"
            placement="top"
          >
            <el-tag
              size="small"
              :type="batteryTagType"
              effect="plain"
              class="telemetry-tag"
            >
              <span class="tag-icon-wrap">
                <el-icon><Lightning /></el-icon>
                <span>{{ store.deviceBattery }}%</span>
              </span>
            </el-tag>
          </el-tooltip>

          <!-- 设备固件版本标签 (显式使用 dark 深色气泡保证高对比度可读性) -->
          <el-tooltip
            v-if="store.deviceAppVer"
            effect="dark"
            placement="top-end"
          >
            <template #content>
              <div class="fw-tooltip-box">
                <div class="fw-tooltip-title">当前设备固件版本：{{ store.deviceAppVer }}</div>
                <div v-if="store.isLegacyFirmware" class="fw-tooltip-warn">
                  检测到当前为 1.x 旧版固件，不支持 duration、display、speed 及 ℃/℉ 新特性，建议通过官方 App 升级至 2.0.0+ 固件。
                </div>
                <div v-else class="fw-tooltip-ok">
                  ✓ 已满足 2.0.0+ 新协议要求，支持全部新特性
                </div>
              </div>
            </template>
            <el-tag
              size="small"
              :type="store.isLegacyFirmware ? 'warning' : 'success'"
              :effect="store.isLegacyFirmware ? 'dark' : 'plain'"
              class="telemetry-tag"
            >
              <span class="tag-icon-wrap">
                <el-icon v-if="store.isLegacyFirmware"><WarningFilled /></el-icon>
                <span>{{ store.deviceAppVer }}{{ store.isLegacyFirmware ? ' (建议升级)' : '' }}</span>
              </span>
            </el-tag>
          </el-tooltip>

          <!-- HTTP 模式下提供手动刷新设备信息按钮 -->
          <el-tooltip
            v-if="store.transportMode === 'http'"
            effect="dark"
            content="通过 GET /getBase 检测设备固件版本"
            placement="top-end"
          >
            <el-button
              size="small"
              plain
              :icon="Refresh"
              :loading="isCheckingDevice"
              class="probe-device-btn"
              @click="checkDeviceInfo(false)"
            >
              {{ store.deviceAppVer ? '' : '检测版本' }}
            </el-button>
          </el-tooltip>

          <!-- MQTT 模式状态徽章 -->
          <template v-if="store.transportMode === 'mqtt'">
            <el-tooltip
              effect="dark"
              placement="top-end"
              :show-after="150"
            >
              <template #content>
                <div style="max-width: 260px; line-height: 1.5;">
                  浏览器仅支持 WebSocket 协议连接 MQTT（非标准 1883 TCP 端口）。连接后会自动订阅 [PREFIX]/getBase 与 [PREFIX]/state 获取固件版本和电量。
                </div>
              </template>
              <el-icon class="mqtt-help-icon" :size="16">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>

            <el-tag
              size="small"
              :type="store.mqttStatus === 'connected' ? 'success' : 'danger'"
            >
              <span class="tag-icon-wrap">
                <el-icon>
                  <CircleCheckFilled v-if="store.mqttStatus === 'connected'" />
                  <CircleCloseFilled v-else />
                </el-icon>
                <span>{{ store.mqttStatus === 'connected' ? '已连接' : '未连接' }}</span>
              </span>
            </el-tag>
          </template>
        </div>
      </div>

      <!-- 1.x 旧固件醒目升级横幅提示 -->
      <el-alert
        v-if="store.isLegacyFirmware"
        type="warning"
        show-icon
        :closable="false"
        class="legacy-fw-alert"
      >
        <template #title>
          检测到设备固件为 {{ store.deviceAppVer }}（1.x 版本），建议升级至 2.0.0+ 以完整支持存活时间、独立滚动与 ℃/℉ 显示。
        </template>
      </el-alert>

      <!-- HTTP 直发面板 -->
      <div v-if="store.transportMode === 'http'" class="publish-body">
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.deviceIp"
            placeholder="设备 IP (192.168.x.x)"
            clearable
            style="flex: 1.7;"
            @input="onIpInput"
            @blur="handleIpBlur"
          />

          <div class="app-name-combo" style="flex: 1.5;">
            <el-input
              size="small"
              v-model="store.appName"
              placeholder="应用名 (字母/数字/_)"
              maxlength="32"
              clearable
              @input="onAppNameInput"
            />
            <el-popover
              v-model:visible="appListPopoverVisible"
              placement="top-end"
              :width="230"
              trigger="click"
              @show="loadCustomAppList"
            >
              <template #reference>
                <el-button
                  size="small"
                  :icon="List"
                  title="查看设备已创建的 Custom App 列表"
                  class="app-list-trigger-btn"
                />
              </template>

              <div class="app-list-popover">
                <div class="app-list-header">
                  <span class="app-list-title">
                    {{ appListSource === 'device' ? '设备在线 App 列表' : '本地历史 App 记录' }}
                  </span>
                  <el-button
                    link
                    type="primary"
                    size="small"
                    :icon="Refresh"
                    :loading="isLoadingAppList"
                    @click="loadCustomAppList"
                  >
                    刷新
                  </el-button>
                </div>

                <div v-if="displayedAppList.length === 0" class="app-list-empty">
                  {{ isLoadingAppList ? '正在查询设备...' : '暂无可用应用记录' }}
                </div>

                <div v-else class="app-list-items">
                  <div
                    v-for="name in displayedAppList"
                    :key="name"
                    class="app-list-item"
                    :class="{ active: store.appName === name }"
                    @click="selectAppFromList(name)"
                  >
                    <span class="app-item-name">{{ name }}</span>
                    <el-tag v-if="store.appName === name" size="small" type="success" effect="plain">
                      当前
                    </el-tag>
                  </div>
                </div>
              </div>
            </el-popover>
          </div>
        </div>

        <div class="form-row">
          <el-button
            size="small"
            :type="isPayloadEmpty ? 'danger' : 'primary'"
            :icon="isPayloadEmpty ? Delete : Promotion"
            class="publish-action-btn"
            style="flex: 2;"
            :loading="isPushing"
            @click="onPushHttp"
          >
            {{ isPayloadEmpty ? '清空/注销该应用 (POST {})' : '推送画面 (POST /api/custom)' }}
          </el-button>
          <el-button
            size="small"
            type="success"
            :icon="Switch"
            class="publish-action-btn"
            style="flex: 1;"
            :loading="isSwitching"
            @click="onSwitchApp"
          >
            切到该应用
          </el-button>
        </div>
      </div>

      <!-- MQTT (WebSocket) 面板 -->
      <div v-else class="publish-body">
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.mqttWsUrl"
            placeholder="ws://192.168.x.x:8083/mqtt"
            clearable
            style="flex: 2;"
            @blur="validateWsUrl"
          />
          <el-button
            size="small"
            :type="store.mqttStatus === 'connected' ? 'danger' : 'primary'"
            :icon="store.mqttStatus === 'connected' ? Close : Link"
            class="publish-action-btn"
            @click="toggleMqttConnection"
          >
            {{ store.mqttStatus === 'connected' ? '断开' : '连接' }}
          </el-button>
        </div>
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.mqttUsername"
            placeholder="MQTT 账号 (可选)"
            maxlength="64"
            clearable
            style="flex: 1;"
          />
          <el-input
            size="small"
            type="password"
            show-password
            v-model="store.mqttPassword"
            placeholder="MQTT 密码 (可选)"
            maxlength="64"
            style="flex: 1;"
          />
        </div>
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.mqttTopic"
            placeholder="发布 Topic (例: ulanzi_a728/custom/debugApp)"
            clearable
            @input="onTopicInput"
            @blur="validateTopic"
          />
        </div>
        <el-button
          size="small"
          :type="isPayloadEmpty ? 'danger' : 'primary'"
          :icon="isPayloadEmpty ? Delete : Promotion"
          :disabled="store.mqttStatus !== 'connected'"
          class="publish-action-btn"
          @click="onPushMqtt"
        >
          {{ isPayloadEmpty ? '发布空消息以注销 App' : '发布到 MQTT Topic' }}
        </el-button>
      </div>
    </section>

    <section class="section-block section-control">
      <div class="control-row brightness-row">
        <span class="control-label">屏幕亮度</span>
        <el-slider
          v-model="store.brightness"
          :min="5"
          :max="100"
          size="small"
          style="flex: 1; margin: 0 10px;"
          @change="onBrightnessChange"
        />
        <span class="val-text">{{ store.brightness }}%</span>
      </div>

      <div class="control-row key-group">
        <span class="sub-group-title">旋钮操作:</span>
        <div class="btn-grid-4">
          <el-button size="small" @click="onSimKeyEvent('knob', 'shortPress')">旋钮短按</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'longPress')">旋钮长按</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'cw')">顺时针 ↻</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'ccw')">逆时针 ↺</el-button>
        </div>
      </div>

      <div class="control-row key-group">
        <span class="sub-group-title">按键操作:</span>
        <div class="btn-grid-custom">
          <el-button size="small" class="btn-left-top" @click="onSimKeyEvent('left', 'shortPress')">
            左短按(声音↓)
          </el-button>
          <el-button size="small" class="btn-middle" @click="onSimKeyEvent('middle', 'shortPress')">
            中短按
          </el-button>
          <el-button size="small" class="btn-right-top" @click="onSimKeyEvent('right', 'shortPress')">
            右短按(声音↑)
          </el-button>
          <el-button size="small" class="btn-left-bottom" @click="onSimKeyEvent('left', 'longPress')">
            左长按(亮度↓)
          </el-button>
          <el-button size="small" class="btn-right-bottom" @click="onSimKeyEvent('right', 'longPress')">
            右长按(亮度↑)
          </el-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch, shallowRef, onMounted } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { EditorState } from '@codemirror/state'
import { json } from '@codemirror/lang-json'
import { oneDark } from '@codemirror/theme-one-dark'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Promotion,
  Switch,
  Link,
  Close,
  Delete,
  CircleCheckFilled,
  CircleCloseFilled,
  QuestionFilled,
  List,
  Refresh,
  WarningFilled,
  Lightning
} from '@element-plus/icons-vue'
import { useDeviceStore } from '../stores/deviceStore.js'
import {
  pushCustomApp,
  switchCustomApp,
  sendKeyEvent,
  setBrightness,
  fetchDeviceBase,
  fetchCustomAppList,
  extractMqttPrefix,
  subscribeDeviceTopics,
  connectMqtt,
  publishMqttPayload,
  disconnectMqtt
} from '../utils/ulanziApi.js'

const store = useDeviceStore()

const initialCode = store.visualJsonString
const cmView = shallowRef(null)

const isPushing = ref(false)
const isSwitching = ref(false)
const isCheckingDevice = ref(false)
let isApplyingExternal = false
let isSyncingFromEditor = false
let lastKeyTriggerTime = 0
let brightnessTimer = null
let asciiWarnTimer = null

const batteryTagType = computed(() => {
  if (store.deviceBattery === null) return 'info'
  if (store.deviceBattery <= 20) return 'danger'
  if (store.deviceBattery <= 45) return 'warning'
  return 'success'
})

// CodeMirror 6 原生事务过滤器：放行 ASCII (0x20-0x7E) 及 2.0.0+ 支持的 ℃ (\u2103) / ℉ (\u2109)
const allowedCharsFilter = EditorState.transactionFilter.of((tr) => {
  if (!tr.docChanged || isApplyingExternal) return tr

  let hasBlockedChar = false
  const filteredChanges = []

  tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
    const rawText = inserted.toString()
    const cleanText = rawText.replace(/[^\x20-\x7E\r\n\t\u2103\u2109]/g, '')
    if (cleanText !== rawText) {
      hasBlockedChar = true
    }
    filteredChanges.push({ from: fromA, to: toA, insert: cleanText })
  })

  if (!hasBlockedChar) return tr

  clearTimeout(asciiWarnTimer)
  asciiWarnTimer = setTimeout(() => {
    ElMessage.warning('TC002 固件仅支持 ASCII 可见字符及 ℃ / ℉，已自动拦截其他字符')
  }, 300)

  const changeSet = tr.startState.changes(filteredChanges)
  const mappedSelection = tr.selection
    ? tr.selection.map(changeSet, 1)
    : { anchor: changeSet.mapPos(tr.startState.selection.main.head, 1) }

  return {
    changes: changeSet,
    selection: mappedSelection,
    scrollIntoView: tr.scrollIntoView
  }
})

const extensions = [json(), oneDark, allowedCharsFilter]

const handleEditorReady = (payload) => {
  cmView.value = payload.view
}

const replaceEditorContent = (newText) => {
  const view = cmView.value
  if (!view) return
  const currentDoc = view.state.doc.toString()
  if (currentDoc === newText) return

  isApplyingExternal = true
  view.dispatch({
    changes: {
      from: 0,
      to: currentDoc.length,
      insert: newText
    }
  })
  isApplyingExternal = false
}

// 兼容内网非 HTTPS 环境的通用剪贴板写入方法
const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // 某些局域网/浏览器策略下仍可能拒绝，继续走 execCommand 降级
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)

  textarea.focus()
  textarea.select()
  textarea.setSelectionRange(0, text.length)

  let ok = false
  try {
    ok = document.execCommand('copy')
  } finally {
    document.body.removeChild(textarea)
  }

  if (!ok) {
    throw new Error('浏览器未允许复制操作')
  }
}

// Custom App 列表状态
const APP_HISTORY_KEY = 'ulanzi_app_name_history'
const loadAppHistory = () => {
  try {
    const raw = localStorage.getItem(APP_HISTORY_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}
const localAppHistory = ref(loadAppHistory())
const deviceAppList = ref([])
const appListSource = ref('local')
const appListPopoverVisible = ref(false)
const isLoadingAppList = ref(false)

const displayedAppList = computed(() => {
  return appListSource.value === 'device' ? deviceAppList.value : localAppHistory.value
})

const recordAppHistory = (name, remove = false) => {
  if (!name) return
  const filtered = localAppHistory.value.filter((item) => item !== name)
  if (!remove) {
    filtered.unshift(name)
  }
  localAppHistory.value = filtered.slice(0, 15)
  try {
    localStorage.setItem(APP_HISTORY_KEY, JSON.stringify(localAppHistory.value))
  } catch {}
}

const loadCustomAppList = async () => {
  if (!store.deviceIp || !REGEX_IPV4.test(store.deviceIp)) {
    appListSource.value = 'local'
    return
  }

  isLoadingAppList.value = true
  try {
    const res = await fetchCustomAppList(store.deviceIp)
    deviceAppList.value = res.apps
    appListSource.value = 'device'
    res.apps.forEach((n) => recordAppHistory(n, false))
  } catch {
    appListSource.value = 'local'
  } finally {
    isLoadingAppList.value = false
  }
}

const selectAppFromList = (name) => {
  store.appName = name
  appListPopoverVisible.value = false
}

const isPayloadEmpty = computed(() => {
  const keys = Object.keys(store.payloadObject)
  return keys.length === 0
})

const MAX_PAYLOAD_BYTES = 60 * 1024
const payloadSizeStatus = computed(() => {
  const bytes = store.payloadByteSize
  const kb = (bytes / 1024).toFixed(1)
  if (bytes > MAX_PAYLOAD_BYTES) {
    return { type: 'danger', label: `${kb} / 60 KB (超限)` }
  }
  if (bytes > 45 * 1024) {
    return { type: 'warning', label: `${kb} / 60 KB` }
  }
  return { type: 'info', label: `${kb} KB` }
})

const REGEX_IPV4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/
const REGEX_WS_URL = /^wss?:\/\/[^\s/$.?#].[^\s]*$/i
const REGEX_APP_NAME = /^[a-zA-Z0-9_-]{1,32}$/

// 检测设备基础信息 (GET /getBase)
const checkDeviceInfo = async (silent = true) => {
  if (!store.deviceIp || !REGEX_IPV4.test(store.deviceIp)) {
    if (!silent) ElMessage.warning('请先填写有效的设备局域网 IP')
    return
  }

  isCheckingDevice.value = true
  try {
    const res = await fetchDeviceBase(store.deviceIp)
    if (res.success && res.data) {
      store.updateDeviceBaseInfo(res.data)
      if (!silent) {
        if (store.isLegacyFirmware) {
          ElMessage.warning(
            `检测到固件版本 ${store.deviceAppVer} (1.x)，建议升级至 2.0.0+ 固件！`
          )
        } else {
          ElMessage.success(`设备在线 · 固件版本: ${store.deviceAppVer || '未知'}`)
        }
      }
    }
  } catch (err) {
    if (!silent) {
      ElMessage.error(`获取设备信息失败: ${err.message}`)
    }
  } finally {
    isCheckingDevice.value = false
  }
}

onMounted(() => {
  if (store.transportMode === 'http' && REGEX_IPV4.test(store.deviceIp)) {
    checkDeviceInfo(true)
  }
})

const handleHttpNetworkError = (err, actionDesc = '请求') => {
  const msg = err?.message || String(err)
  const isHttpsPage = window.location.protocol === 'https:'

  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || err?.name === 'TypeError') {
    if (isHttpsPage) {
      ElMessageBox.alert(
        '当前页面通过 HTTPS 加载，浏览器安全策略会阻止向局域网 HTTP 设备发送请求（Mixed Content 拦截）。\n\n解决方法：\n1. 请通过 HTTP 地址（如局域网部署的 Docker/本地服务）访问本工具；\n2. 或切换至上方的「MQTT (WebSocket)」模式进行下发。',
        `${actionDesc}被浏览器安全策略拦截`,
        { confirmButtonText: '我知道了', type: 'warning' }
      )
    } else {
      ElMessage.error({
        message: `${actionDesc}失败 (Failed to fetch)：请确认设备 IP (${store.deviceIp}) 在线且处于同一局域网，同时检查浏览器是否允许了“本地网络访问/CORS”权限，或尝试使用 MQTT 下发。`,
        duration: 5000
      })
    }
  } else if (err?.name === 'AbortError' || msg.includes('timeout')) {
    ElMessage.error(`${actionDesc}超时：设备 (${store.deviceIp}) 未响应，请检查网络连接或设备状态。`)
  } else {
    ElMessage.error(`${actionDesc}异常: ${msg}`)
  }
}

const onIpInput = (val) => {
  store.deviceIp = val.replace(/[^0-9.]/g, '')
}

const validateIp = () => {
  if (!store.deviceIp) return true
  if (!REGEX_IPV4.test(store.deviceIp)) {
    ElMessage.warning('设备 IP 格式不合规，请输入有效的 IPv4 地址 (例: 192.168.1.100)')
    return false
  }
  return true
}

const handleIpBlur = () => {
  if (validateIp() && store.deviceIp) {
    checkDeviceInfo(true)
  }
}

const onAppNameInput = (val) => {
  store.appName = val.replace(/[^a-zA-Z0-9_-]/g, '')
}

const validateAppName = () => {
  if (!store.appName || !REGEX_APP_NAME.test(store.appName)) {
    ElMessage.warning('应用名仅支持 1-32 位的英文、数字、下划线及中划线')
    return false
  }
  return true
}

const validateWsUrl = () => {
  if (!store.mqttWsUrl) return true
  if (!REGEX_WS_URL.test(store.mqttWsUrl.trim())) {
    ElMessage.warning('WebSocket 地址必须以 ws:// 或 wss:// 开头 (例: ws://192.168.1.10:8083/mqtt)')
    return false
  }
  return true
}

const onTopicInput = (val) => {
  store.mqttTopic = val.replace(/[\+#\s]/g, '')
}

const validateTopic = () => {
  if (!store.mqttTopic || store.mqttTopic.trim() === '') {
    ElMessage.warning('MQTT 发布 Topic 不能为空')
    return false
  }
  const prefix = extractMqttPrefix(store.mqttTopic)
  if (prefix && store.mqttStatus === 'connected') {
    subscribeDeviceTopics(prefix)
  }
  return true
}

watch(
  () => store.visualJsonString,
  (newVal) => {
    if (isSyncingFromEditor) return
    replaceEditorContent(newVal)
  }
)

const handleEditorChange = (val) => {
  if (isApplyingExternal) return

  isSyncingFromEditor = true
  try {
    store.updateFromJson(val)
  } finally {
    Promise.resolve().then(() => {
      isSyncingFromEditor = false
    })
  }
}

const handleClearAll = () => {
  if (isPayloadEmpty.value && store.imageItems.length === 0 && store.textItems.length === 0 && store.drawItems.length === 0) {
    ElMessage.info('当前画布已经是空的了')
    return
  }

  ElMessageBox.confirm(
    '确定要清空当前画布上的所有图像、文本与绘图图层吗？（已保存的草稿快照不会受影响）',
    '清空画布确认',
    {
      confirmButtonText: '确认清空',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    store.clearAllLayers()
    replaceEditorContent(store.visualJsonString)
    ElMessage.success('已清空画布')
  }).catch(() => {})
}

const handleCopy = async () => {
  try {
    await copyTextToClipboard(store.jsonString || '{}')
    ElMessage.success('完整 JSON 已成功复制到剪贴板')
  } catch (err) {
    ElMessage.error(`复制失败: ${err.message}`)
  }
}

const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

const handleExportJson = () => {
  try {
    const textToExport = store.jsonString || '{}'
    const blob = new Blob([textToExport], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const timeStamp = formatDateTimeStamp()
    const fileName = `${store.appName || 'tc002_payload'}_${timeStamp}.json`
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    ElMessage.success(`已导出完整文件: ${fileName}`)
  } catch (err) {
    ElMessage.error(`导出失败: ${err.message}`)
  }
}

const handleFormat = () => {
  try {
    const currentText = cmView.value ? cmView.value.state.doc.toString() : store.visualJsonString
    const obj = JSON.parse(currentText)
    isSyncingFromEditor = true
    store.updateFromJson(JSON.stringify(obj))
    isSyncingFromEditor = false
    replaceEditorContent(store.visualJsonString)
    ElMessage.success('格式化完成')
  } catch {
    ElMessage.error('JSON 语法错误，无法格式化')
  }
}

const checkPayloadSizeBeforeSend = async () => {
  if (store.payloadByteSize > MAX_PAYLOAD_BYTES) {
    const kb = (store.payloadByteSize / 1024).toFixed(1)
    await ElMessageBox.confirm(
      `当前下发的 JSON 总体积为 ${kb} KB，已超出 TC002 固件单包建议上限（60 KB），设备端可能因内存不足丢弃请求。是否仍要强行发送？`,
      'Payload 体积超限预警',
      {
        confirmButtonText: '强行发送',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  }
}

const onPushHttp = async () => {
  if (isPushing.value) return
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备局域网 IP')
    return
  }
  if (!validateIp() || !validateAppName()) return

  if (isPayloadEmpty.value) {
    try {
      await ElMessageBox.confirm(
        `当前画面没有任何文本或绘图图层。依据 Ulanzi 固件规范，下发空数据将从设备上彻底【清空/删除】自定义应用 "${store.appName}"。是否确认注销？`,
        '注销确认',
        {
          confirmButtonText: '确认注销',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
    } catch {
      ElMessage.info('已取消操作')
      return
    }
  } else {
    try {
      await checkPayloadSizeBeforeSend()
    } catch {
      return
    }
  }

  isPushing.value = true
  try {
    const res = await pushCustomApp(store.deviceIp, store.appName, store.payloadObject)
    if (res.success && res.code === 200) {
      if (isPayloadEmpty.value) {
        recordAppHistory(store.appName, true)
        ElMessage.success(`设备端应用 "${store.appName}" 已成功注销`)
      } else {
        recordAppHistory(store.appName, false)
        ElMessage.success('成功推送至 Ulanzi 设备！')
      }
      if (!store.deviceAppVer) {
        checkDeviceInfo(true)
      }
    } else {
      ElMessage.error(res.message || '操作失败，设备未正常接收')
    }
  } catch (err) {
    handleHttpNetworkError(err, '推送画面')
  } finally {
    isPushing.value = false
  }
}

const onSwitchApp = async () => {
  if (isSwitching.value) return
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  if (!validateIp() || !validateAppName()) return

  isSwitching.value = true
  try {
    const res = await switchCustomApp(store.deviceIp, store.appName)
    if (res.success && res.code === 200) {
      recordAppHistory(store.appName, false)
      ElMessage.success(`设备已切换到 ${store.appName}`)
    } else {
      ElMessage.error(res.message || '切换失败')
    }
  } catch (err) {
    handleHttpNetworkError(err, '切换应用')
  } finally {
    isSwitching.value = false
  }
}

const onBrightnessChange = (val) => {
  if (!store.deviceIp || !validateIp()) return
  const clamped = Math.max(5, Math.min(100, Math.round(val)))
  const lowVal = Math.min(Math.max(5, Math.min(clamped - 1, 20)), clamped)
  const highVal = Math.max(Math.min(100, Math.max(clamped + 1, 100)), clamped)

  store.brightnessLevel = 'mid'
  store.brightnessLevels = {
    low: lowVal,
    mid: clamped,
    high: highVal
  }

  clearTimeout(brightnessTimer)
  brightnessTimer = setTimeout(async () => {
    try {
      await setBrightness(store.deviceIp, clamped)
    } catch (err) {
      handleHttpNetworkError(err, '调整亮度')
    }
  }, 200)
}

const syncBrightnessLevel = (direction) => {
  const order = ['low', 'mid', 'high']
  let idx = order.indexOf(store.brightnessLevel)
  if (idx === -1) idx = 1

  if (direction === 'down') {
    idx = Math.max(0, idx - 1)
  } else {
    idx = Math.min(order.length - 1, idx + 1)
  }

  const nextLevel = order[idx]
  store.brightnessLevel = nextLevel
  store.brightness = store.brightnessLevels[nextLevel]
}

const onSimKeyEvent = async (key, event) => {
  const now = Date.now()
  if (now - lastKeyTriggerTime < 150) return
  lastKeyTriggerTime = now

  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  if (!validateIp()) return

  try {
    const res = await sendKeyEvent(store.deviceIp, key, event)
    if (res.success && res.code === 200) {
      ElMessage.success(`指令已送达: ${key} -> ${event}`)
      if (event === 'longPress' && key === 'left') {
        syncBrightnessLevel('down')
      } else if (event === 'longPress' && key === 'right') {
        syncBrightnessLevel('up')
      }
    } else {
      ElMessage.error(res.message || '指令执行失败')
    }
  } catch (err) {
    handleHttpNetworkError(err, '按键下发')
  }
}

const toggleMqttConnection = () => {
  if (store.mqttStatus === 'connected') {
    disconnectMqtt()
    store.mqttStatus = 'disconnected'
    ElMessage.info('已断开 MQTT')
  } else {
    if (!validateWsUrl()) return

    const opts = {
      topicPrefix: extractMqttPrefix(store.mqttTopic)
    }
    if (store.mqttUsername) opts.username = store.mqttUsername
    if (store.mqttPassword) opts.password = store.mqttPassword

    connectMqtt(
      store.mqttWsUrl.trim(),
      opts,
      (status, err) => {
        store.mqttStatus = status
        if (status === 'connected') ElMessage.success('MQTT 连接成功，已自动订阅设备状态与版本')
        if (status === 'error') ElMessage.error(`MQTT 异常: ${err}`)
      },
      (msgType, data) => {
        if (msgType === 'getBase') {
          store.updateDeviceBaseInfo(data)
        } else if (msgType === 'state') {
          store.updateDeviceStateInfo(data)
        }
      }
    )
  }
}

const onPushMqtt = async () => {
  if (!validateTopic()) return

  if (isPayloadEmpty.value) {
    try {
      await ElMessageBox.confirm(
        '当前为清空状态，向 MQTT 发布空消息或 {} 将通知设备移除该 App，是否确认发布？',
        'MQTT 注销确认',
        {
          confirmButtonText: '确认发布',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
    } catch {
      ElMessage.info('已取消发布')
      return
    }
  } else {
    try {
      await checkPayloadSizeBeforeSend()
    } catch {
      return
    }
  }

  try {
    publishMqttPayload(store.mqttTopic.trim(), store.payloadObject)
    ElMessage.success('MQTT 消息已发布')
  } catch (err) {
    ElMessage.error(err.message)
  }
}
</script>

<style scoped>
.json-editor-container {
  width: 100%;
  height: 100vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: #141418;
  border-left: 1px solid #222228;
  overflow: hidden;
}

.section-block {
  box-sizing: border-box;
}

.section-json {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.section-header {
  height: 42px;
  padding: 0 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #222228;
  background: #101014;
  flex-shrink: 0;
}

.header-left-box {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-title {
  font-size: 13px;
  font-weight: 600;
  color: #cfd3dc;
}

.size-badge {
  font-family: monospace;
  font-size: 10px;
  height: 20px;
  padding: 0 6px;
}

.action-btns {
  display: flex;
  gap: 6px;
}

.action-btns :deep(.el-button) {
  padding: 4px 8px;
  margin-left: 0;
}

.editor-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
  scrollbar-gutter: stable;
}

:deep(.cm-editor) {
  height: 100% !important;
  font-family: 'Fira Code', 'JetBrains Mono', Consolas, Monaco, monospace !important;
  line-height: 1.55 !important;
}

:deep(.cm-scroller) {
  overflow: auto !important;
  scrollbar-gutter: stable;
}

.section-publish {
  flex-shrink: 0;
  padding: 10px 14px;
  background: #101014;
  border-top: 1px solid #222228;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.publish-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}

.device-telemetry-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.telemetry-tag {
  font-family: monospace;
  font-size: 11px;
  padding: 0 6px;
}

.fw-tooltip-box {
  max-width: 250px;
  line-height: 1.55;
  color: #e8ecf4;
}

.fw-tooltip-title {
  font-weight: 600;
  color: #ffffff;
}

.fw-tooltip-warn {
  margin-top: 4px;
  color: #ffd06b;
}

.fw-tooltip-ok {
  margin-top: 4px;
  color: #7ee787;
  font-weight: 500;
}

.probe-device-btn {
  padding: 0 7px !important;
  height: 22px !important;
  font-size: 11px !important;
}

.legacy-fw-alert {
  padding: 6px 10px !important;
  background-color: #261c10 !important;
  border: 1px solid #5c3d14 !important;
}

.legacy-fw-alert :deep(.el-alert__title) {
  font-size: 11px !important;
  line-height: 1.4 !important;
  color: #e6a23c !important;
}

.mqtt-help-icon {
  color: #e6a23c;
  cursor: pointer;
  transition: color 0.2s, transform 0.2s;
}

.mqtt-help-icon:hover {
  color: #f3c278;
  transform: scale(1.1);
}

.tag-icon-wrap {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.publish-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-row {
  display: flex;
  gap: 8px;
}

.app-name-combo {
  display: flex;
  align-items: center;
  gap: 4px;
}

.app-list-trigger-btn {
  padding: 0 7px !important;
  flex-shrink: 0;
}

.app-list-popover {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.app-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 6px;
  border-bottom: 1px solid #2a2c38;
}

.app-list-title {
  font-size: 12px;
  font-weight: 600;
  color: #cfd3dc;
}

.app-list-empty {
  font-size: 12px;
  color: #7b8296;
  text-align: center;
  padding: 12px 0;
}

.app-list-items {
  max-height: 180px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-list-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-family: monospace;
  color: #cfd3dc;
  background: #181920;
  transition: background 0.15s;
}

.app-list-item:hover {
  background: #242632;
}

.app-list-item.active {
  border: 1px solid rgba(0, 255, 102, 0.35);
  color: #00ff66;
}

.app-item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.publish-action-btn {
  font-size: 13px !important;
  height: 28px !important;
}

.section-control {
  flex-shrink: 0;
  padding: 10px 14px 12px 14px;
  background: #0d0d11;
  border-top: 1px solid #222228;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-row {
  display: flex;
}

.brightness-row {
  align-items: center;
}

.control-label {
  font-size: 12px;
  color: #7b8296;
  width: 56px;
  flex-shrink: 0;
}

.val-text {
  font-size: 12px;
  color: #34d399;
  font-family: monospace;
  width: 36px;
  text-align: right;
  flex-shrink: 0;
}

.key-group {
  flex-direction: column;
  gap: 5px;
}

.sub-group-title {
  font-size: 11px;
  color: #656b7c;
  font-weight: 600;
}

.btn-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.btn-grid-custom {
  display: grid;
  grid-template-columns: 1fr 0.9fr 1fr;
  grid-template-rows: auto auto;
  gap: 6px;
}

.btn-left-top {
  grid-column: 1;
  grid-row: 1;
}

.btn-left-bottom {
  grid-column: 1;
  grid-row: 2;
}

.btn-middle {
  grid-column: 2;
  grid-row: 1 / span 2;
  height: 100% !important;
}

.btn-right-top {
  grid-column: 3;
  grid-row: 1;
}

.btn-right-bottom {
  grid-column: 3;
  grid-row: 2;
}

:deep(.btn-grid-4 .el-button),
:deep(.btn-grid-custom .el-button) {
  padding: 6px 4px !important;
  font-size: 13px !important;
  height: auto !important;
  min-height: 28px;
  margin-left: 0 !important;
  width: 100%;
  justify-content: center;
}
</style>