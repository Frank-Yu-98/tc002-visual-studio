<template>
  <div class="json-editor-container">
    <section class="section-block section-json">
      <div class="section-header">
        <div class="header-left-box">
          <span class="header-title">{{ t('json.payloadTitle') }}</span>
          <el-tooltip
            effect="dark"
            :content="t('json.sizeTooltip')"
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
            {{ t('json.clearCanvas') }}
          </el-button>
          <el-button size="small" @click="handleCopy">{{ t('json.copy') }}</el-button>
          <el-button size="small" @click="handleExportJson">{{ t('json.export') }}</el-button>
          <el-button size="small" type="primary" @click="handleFormat">{{ t('json.format') }}</el-button>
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
          <el-radio-button value="http">{{ t('json.httpDirect') }}</el-radio-button>
          <el-radio-button value="mqtt">{{ t('json.mqttWs') }}</el-radio-button>
        </el-radio-group>

        <!-- 右侧设备状态徽章组：实时电量 + 固件版本 + MQTT 状态 -->
        <div class="device-telemetry-right">
          <!-- 设备实时电量 (来自 [PREFIX]/state) -->
          <el-tooltip
            v-if="store.deviceBattery !== null"
            effect="dark"
            :content="t('json.batteryTooltip', { battery: store.deviceBattery })"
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
                <div class="fw-tooltip-title">{{ t('json.fwTooltipTitle', { ver: store.deviceAppVer }) }}</div>
                <div v-if="store.isLegacyFirmware" class="fw-tooltip-warn">
                  {{ t('json.fwTooltipWarn') }}
                </div>
                <div v-else class="fw-tooltip-ok">
                  {{ t('json.fwTooltipOk') }}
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
                <span>{{ store.deviceAppVer }}{{ store.isLegacyFirmware ? t('json.fwUpgradeSuffix') : '' }}</span>
              </span>
            </el-tag>
          </el-tooltip>

          <!-- HTTP 模式下提供手动刷新设备信息按钮 -->
          <el-tooltip
            v-if="store.transportMode === 'http'"
            effect="dark"
            :content="t('json.probeTooltip')"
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
              {{ store.deviceAppVer ? '' : t('json.probeBtn') }}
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
                  {{ t('json.mqttHelp') }}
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
                <span>{{ store.mqttStatus === 'connected' ? t('json.connected') : t('json.disconnected') }}</span>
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
          {{ t('json.legacyFwAlert', { ver: store.deviceAppVer }) }}
        </template>
      </el-alert>

      <!-- HTTP 直发面板 -->
      <div v-if="store.transportMode === 'http'" class="publish-body">
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.deviceIp"
            :placeholder="t('json.ipPlaceholder')"
            clearable
            style="flex: 1.7;"
            @input="onIpInput"
            @blur="handleIpBlur"
          />

          <div class="app-name-combo" style="flex: 1.5;">
            <el-input
              size="small"
              v-model="store.appName"
              :placeholder="t('json.appNamePlaceholder')"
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
                  :title="t('json.appListTitle')"
                  class="app-list-trigger-btn"
                />
              </template>

              <div class="app-list-popover">
                <div class="app-list-header">
                  <span class="app-list-title">
                    {{ appListSource === 'device' ? t('json.appListDevice') : t('json.appListLocal') }}
                  </span>
                  <el-button
                    link
                    type="primary"
                    size="small"
                    :icon="Refresh"
                    :loading="isLoadingAppList"
                    @click="loadCustomAppList"
                  >
                    {{ t('json.refresh') }}
                  </el-button>
                </div>

                <div v-if="displayedAppList.length === 0" class="app-list-empty">
                  {{ isLoadingAppList ? t('json.appListLoading') : t('json.appListEmpty') }}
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
                      {{ t('json.currentApp') }}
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
            {{ isPayloadEmpty ? t('json.clearAppBtn') : t('json.pushHttpBtn') }}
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
            {{ t('json.switchAppBtn') }}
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
            {{ store.mqttStatus === 'connected' ? t('json.mqttDisconnect') : t('json.mqttConnect') }}
          </el-button>
        </div>
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.mqttUsername"
            :placeholder="t('json.mqttUserPlaceholder')"
            maxlength="64"
            clearable
            style="flex: 1;"
          />
          <el-input
            size="small"
            type="password"
            show-password
            v-model="store.mqttPassword"
            :placeholder="t('json.mqttPassPlaceholder')"
            maxlength="64"
            style="flex: 1;"
          />
        </div>
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.mqttTopic"
            :placeholder="t('json.mqttTopicPlaceholder')"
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
          {{ isPayloadEmpty ? t('json.mqttUnregisterBtn') : t('json.mqttPublishBtn') }}
        </el-button>
      </div>
    </section>

    <section class="section-block section-control">
      <div class="control-row brightness-row">
        <span class="control-label">{{ t('json.brightness') }}</span>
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
        <span class="sub-group-title">{{ t('json.knobGroup') }}</span>
        <div class="btn-grid-4">
          <el-button size="small" @click="onSimKeyEvent('knob', 'shortPress')">{{ t('json.knobShort') }}</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'longPress')">{{ t('json.knobLong') }}</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'cw')">{{ t('json.knobCw') }}</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'ccw')">{{ t('json.knobCcw') }}</el-button>
        </div>
      </div>

      <div class="control-row key-group">
        <span class="sub-group-title">{{ t('json.keyGroup') }}</span>
        <div class="btn-grid-custom">
          <el-button size="small" class="btn-left-top" @click="onSimKeyEvent('left', 'shortPress')">
            {{ t('json.keyLeftShort') }}
          </el-button>
          <el-button size="small" class="btn-middle" @click="onSimKeyEvent('middle', 'shortPress')">
            {{ t('json.keyMidShort') }}
          </el-button>
          <el-button size="small" class="btn-right-top" @click="onSimKeyEvent('right', 'shortPress')">
            {{ t('json.keyRightShort') }}
          </el-button>
          <el-button size="small" class="btn-left-bottom" @click="onSimKeyEvent('left', 'longPress')">
            {{ t('json.keyLeftLong') }}
          </el-button>
          <el-button size="small" class="btn-right-bottom" @click="onSimKeyEvent('right', 'longPress')">
            {{ t('json.keyRightLong') }}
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
import { t } from '../i18n/index.js'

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
    ElMessage.warning(t('json.msg.asciiBlocked'))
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
    throw new Error(t('json.msg.copyDenied'))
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
    return { type: 'danger', label: t('json.sizeOverLimit', { kb }) }
  }
  if (bytes > 45 * 1024) {
    return { type: 'warning', label: t('json.sizeWarn', { kb }) }
  }
  return { type: 'info', label: t('json.sizeNormal', { kb }) }
})

const REGEX_IPV4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/
const REGEX_WS_URL = /^wss?:\/\/[^\s/$.?#].[^\s]*$/i
const REGEX_APP_NAME = /^[a-zA-Z0-9_-]{1,32}$/

// 检测设备基础信息 (GET /getBase)
const checkDeviceInfo = async (silent = true) => {
  if (!store.deviceIp || !REGEX_IPV4.test(store.deviceIp)) {
    if (!silent) ElMessage.warning(t('json.msg.ipRequired'))
    return
  }

  isCheckingDevice.value = true
  try {
    const res = await fetchDeviceBase(store.deviceIp)
    if (res.success && res.data) {
      store.updateDeviceBaseInfo(res.data)
      if (!silent) {
        if (store.isLegacyFirmware) {
          ElMessage.warning(t('json.msg.legacyFwWarn', { ver: store.deviceAppVer }))
        } else {
          ElMessage.success(t('json.msg.deviceOnline', { ver: store.deviceAppVer || 'N/A' }))
        }
      }
    }
  } catch (err) {
    if (!silent) {
      ElMessage.error(t('json.msg.deviceInfoFailed', { error: err.message }))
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

const handleHttpNetworkError = (err, actionDesc = t('json.msg.request')) => {
  const msg = err?.message || String(err)
  const isHttpsPage = window.location.protocol === 'https:'

  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || err?.name === 'TypeError') {
    if (isHttpsPage) {
      ElMessageBox.alert(
        t('json.msg.httpsBlockedMsg'),
        t('json.msg.httpsBlockedTitle', { action: actionDesc }),
        { confirmButtonText: t('json.msg.knowIt'), type: 'warning' }
      )
    } else {
      ElMessage.error({
        message: t('json.msg.fetchFailed', { action: actionDesc, ip: store.deviceIp }),
        duration: 5000
      })
    }
  } else if (err?.name === 'AbortError' || msg.includes('timeout')) {
    ElMessage.error(t('json.msg.timeoutError', { action: actionDesc, ip: store.deviceIp }))
  } else {
    ElMessage.error(t('json.msg.requestError', { action: actionDesc, error: msg }))
  }
}

const onIpInput = (val) => {
  store.deviceIp = val.replace(/[^0-9.]/g, '')
}

const validateIp = () => {
  if (!store.deviceIp) return true
  if (!REGEX_IPV4.test(store.deviceIp)) {
    ElMessage.warning(t('json.msg.invalidIp'))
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
    ElMessage.warning(t('json.msg.invalidAppName'))
    return false
  }
  return true
}

const validateWsUrl = () => {
  if (!store.mqttWsUrl) return true
  if (!REGEX_WS_URL.test(store.mqttWsUrl.trim())) {
    ElMessage.warning(t('json.msg.invalidWsUrl'))
    return false
  }
  return true
}

const onTopicInput = (val) => {
  store.mqttTopic = val.replace(/[\+#\s]/g, '')
}

const validateTopic = () => {
  if (!store.mqttTopic || store.mqttTopic.trim() === '') {
    ElMessage.warning(t('json.msg.topicRequired'))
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
    ElMessage.info(t('json.msg.canvasEmpty'))
    return
  }

  ElMessageBox.confirm(
    t('json.msg.clearConfirmMsg'),
    t('json.msg.clearConfirmTitle'),
    {
      confirmButtonText: t('json.msg.confirmClear'),
      cancelButtonText: t('json.msg.cancel'),
      type: 'warning'
    }
  ).then(() => {
    store.clearAllLayers()
    replaceEditorContent(store.visualJsonString)
    ElMessage.success(t('json.msg.cleared'))
  }).catch(() => {})
}

const handleCopy = async () => {
  try {
    await copyTextToClipboard(store.jsonString || '{}')
    ElMessage.success(t('json.msg.copied'))
  } catch (err) {
    ElMessage.error(t('json.msg.copyFailed', { error: err.message }))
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
    ElMessage.success(t('json.msg.exported', { fileName }))
  } catch (err) {
    ElMessage.error(t('json.msg.exportFailed', { error: err.message }))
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
    ElMessage.success(t('json.msg.formatted'))
  } catch {
    ElMessage.error(t('json.msg.formatSyntaxError'))
  }
}

const checkPayloadSizeBeforeSend = async () => {
  if (store.payloadByteSize > MAX_PAYLOAD_BYTES) {
    const kb = (store.payloadByteSize / 1024).toFixed(1)
    await ElMessageBox.confirm(
      t('json.msg.payloadOverLimitMsg', { kb }),
      t('json.msg.payloadOverLimitTitle'),
      {
        confirmButtonText: t('json.msg.forceSend'),
        cancelButtonText: t('json.msg.cancel'),
        type: 'warning'
      }
    )
  }
}

const onPushHttp = async () => {
  if (isPushing.value) return
  if (!store.deviceIp) {
    ElMessage.warning(t('json.msg.ipRequired'))
    return
  }
  if (!validateIp() || !validateAppName()) return

  if (isPayloadEmpty.value) {
    try {
      await ElMessageBox.confirm(
        t('json.msg.unregisterConfirmMsg', { appName: store.appName }),
        t('json.msg.unregisterConfirmTitle'),
        {
          confirmButtonText: t('json.msg.confirmUnregister'),
          cancelButtonText: t('json.msg.cancel'),
          type: 'warning'
        }
      )
    } catch {
      ElMessage.info(t('json.msg.cancelled'))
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
        ElMessage.success(t('json.msg.unregistered', { appName: store.appName }))
      } else {
        recordAppHistory(store.appName, false)
        ElMessage.success(t('json.msg.pushSuccess'))
      }
      if (!store.deviceAppVer) {
        checkDeviceInfo(true)
      }
    } else {
      ElMessage.error(res.message || t('json.msg.opFailed'))
    }
  } catch (err) {
    handleHttpNetworkError(err, t('json.msg.pushAction'))
  } finally {
    isPushing.value = false
  }
}

const onSwitchApp = async () => {
  if (isSwitching.value) return
  if (!store.deviceIp) {
    ElMessage.warning(t('json.msg.ipRequiredShort'))
    return
  }
  if (!validateIp() || !validateAppName()) return

  isSwitching.value = true
  try {
    const res = await switchCustomApp(store.deviceIp, store.appName)
    if (res.success && res.code === 200) {
      recordAppHistory(store.appName, false)
      ElMessage.success(t('json.msg.switchSuccess', { appName: store.appName }))
    } else {
      ElMessage.error(res.message || t('json.msg.switchFailed'))
    }
  } catch (err) {
    handleHttpNetworkError(err, t('json.msg.switchAction'))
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
      handleHttpNetworkError(err, t('json.msg.brightnessAction'))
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
    ElMessage.warning(t('json.msg.ipRequiredShort'))
    return
  }
  if (!validateIp()) return

  try {
    const res = await sendKeyEvent(store.deviceIp, key, event)
    if (res.success && res.code === 200) {
      ElMessage.success(t('json.msg.keySent', { key, event }))
      if (event === 'longPress' && key === 'left') {
        syncBrightnessLevel('down')
      } else if (event === 'longPress' && key === 'right') {
        syncBrightnessLevel('up')
      }
    } else {
      ElMessage.error(res.message || t('json.msg.keyFailed'))
    }
  } catch (err) {
    handleHttpNetworkError(err, t('json.msg.keyAction'))
  }
}

const toggleMqttConnection = () => {
  if (store.mqttStatus === 'connected') {
    disconnectMqtt()
    store.mqttStatus = 'disconnected'
    ElMessage.info(t('json.msg.mqttDisconnected'))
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
        if (status === 'connected') ElMessage.success(t('json.msg.mqttConnected'))
        if (status === 'error') ElMessage.error(t('json.msg.mqttError', { error: err }))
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
        t('json.msg.mqttUnregisterMsg'),
        t('json.msg.mqttUnregisterTitle'),
        {
          confirmButtonText: t('json.msg.confirmPublish'),
          cancelButtonText: t('json.msg.cancel'),
          type: 'warning'
        }
      )
    } catch {
      ElMessage.info(t('json.msg.cancelled'))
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
    ElMessage.success(t('json.msg.mqttPublished'))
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