<template>
  <div class="json-editor-container">
    <!-- 第一段：JSON 实时展示与编辑 -->
    <section class="section-block section-json">
      <div class="section-header">
        <div class="header-title">JSON Payload 实时调试</div>
        <div class="action-btns">
          <el-button size="small" @click="handleCopy">复制 JSON</el-button>
          <el-button size="small" @click="handleExportJson">导出 JSON</el-button>
          <el-button size="small" type="primary" @click="handleFormat">格式化</el-button>
        </div>
      </div>
      <div class="editor-body">
        <codemirror
          v-model="editorCode"
          :style="{ height: '100%', width: '100%', fontSize: '15px' }"
          :extensions="extensions"
          @change="handleEditorChange"
        />
      </div>
    </section>

    <!-- 第二段：HTTP / MQTT 发布配置 -->
    <section class="section-block section-publish">
      <div class="publish-header">
        <el-radio-group v-model="store.transportMode" size="small">
          <el-radio-button value="http">HTTP 直发</el-radio-button>
          <el-radio-button value="mqtt">MQTT (WebSocket)</el-radio-button>
        </el-radio-group>

        <el-tag
          v-if="store.transportMode === 'mqtt'"
          size="small"
          :type="store.mqttStatus === 'connected' ? 'success' : 'danger'"
        >
          {{ store.mqttStatus === 'connected' ? 'MQTT 已连' : '未连接' }}
        </el-tag>
      </div>

      <!-- HTTP 模式 -->
      <div v-if="store.transportMode === 'http'" class="publish-body">
        <div class="form-row">
          <el-input
            size="small"
            v-model="store.deviceIp"
            placeholder="设备 IP (192.168.x.x)"
            clearable
            style="flex: 2;"
            @input="onIpInput"
            @blur="validateIp"
          />
          <el-input
            size="small"
            v-model="store.appName"
            placeholder="应用名 (字母/数字/_)"
            maxlength="32"
            clearable
            style="flex: 1.2;"
            @input="onAppNameInput"
          />
        </div>
        <div class="form-row">
          <el-button
            size="small"
            :type="isPayloadEmpty ? 'danger' : 'primary'"
            style="flex: 2;"
            :loading="isPushing"
            @click="onPushHttp"
          >
            {{ isPayloadEmpty ? '清空/注销该应用 (POST {})' : '推送画面 (POST /api/custom)' }}
          </el-button>
          <el-button
            size="small"
            type="success"
            style="flex: 1;"
            @click="onSwitchApp"
          >
            切到该应用
          </el-button>
        </div>
      </div>

      <!-- MQTT 模式 -->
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
            placeholder="发布 Topic (例: ulanzi/custom/app)"
            clearable
            @input="onTopicInput"
            @blur="validateTopic"
          />
        </div>
        <el-button
          size="small"
          :type="isPayloadEmpty ? 'danger' : 'primary'"
          :disabled="store.mqttStatus !== 'connected'"
          @click="onPushMqtt"
        >
          {{ isPayloadEmpty ? '发布空消息以注销 App' : '发布到 MQTT Topic' }}
        </el-button>
      </div>
    </section>

    <!-- 第三段：按键与设备控制 -->
    <section class="section-block section-control">
      <!-- 亮度调节 -->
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

      <!-- 旋钮操作 -->
      <div class="control-row key-group">
        <span class="sub-group-title">旋钮操作:</span>
        <div class="btn-grid-4">
          <el-button size="small" @click="onSimKeyEvent('knob', 'shortPress')">旋钮短按</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'longPress')">旋钮长按</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'cw')">顺时针 ↻</el-button>
          <el-button size="small" @click="onSimKeyEvent('knob', 'ccw')">逆时针 ↺</el-button>
        </div>
      </div>

      <!-- 实体按键操作 (2 | 1 | 2 结构) -->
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
import { ref, computed, watch } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { json } from '@codemirror/lang-json'
import { oneDark } from '@codemirror/theme-one-dark'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDeviceStore, stringifyCompact } from '../stores/deviceStore.js'
import {
  pushCustomApp,
  switchCustomApp,
  sendKeyEvent,
  setBrightness,
  connectMqtt,
  publishMqttPayload,
  disconnectMqtt
} from '../utils/ulanziApi.js'

const store = useDeviceStore()
const extensions = [json(), oneDark]

const editorCode = ref(store.jsonString)
const isPushing = ref(false)
let isInternalChange = false

const isPayloadEmpty = computed(() => {
  return Object.keys(store.payloadObject).length === 0
})

const REGEX_IPV4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/
const REGEX_WS_URL = /^wss?:\/\/[^\s/$.?#].[^\s]*$/i
const REGEX_APP_NAME = /^[a-zA-Z0-9_-]{1,32}$/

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
  return true
}

watch(
  () => store.jsonString,
  (newVal) => {
    if (!isInternalChange) {
      editorCode.value = newVal
    }
  }
)

const handleEditorChange = (val) => {
  isInternalChange = true
  store.updateFromJson(val)
  setTimeout(() => {
    isInternalChange = false
  }, 50)
}

const handleCopy = () => {
  navigator.clipboard.writeText(editorCode.value)
  ElMessage.success('JSON 已成功复制到剪贴板')
}

// 格式化当前本地时间为 YYYYMMDD-HHmmss
const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const YYYY = d.getFullYear()
  const MM = pad(d.getMonth() + 1)
  const DD = pad(d.getDate())
  const HH = pad(d.getHours())
  const mm = pad(d.getMinutes())
  const ss = pad(d.getSeconds())
  return `${YYYY}${MM}${DD}-${HH}${mm}${ss}`
}

// 导出当前编辑区内容为 .json 文件
const handleExportJson = () => {
  try {
    const textToExport = editorCode.value || '{}'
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
    ElMessage.success(`已导出文件: ${fileName}`)
  } catch (err) {
    ElMessage.error(`导出失败: ${err.message}`)
  }
}

const handleFormat = () => {
  try {
    const obj = JSON.parse(editorCode.value)
    editorCode.value = stringifyCompact(obj, 2)
    ElMessage.success('格式化完成')
  } catch {
    ElMessage.error('JSON 语法错误，无法格式化')
  }
}

const onPushHttp = async () => {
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
  }

  isPushing.value = true
  try {
    const res = await pushCustomApp(store.deviceIp, store.appName, store.payloadObject)
    if (res.success && res.code === 200) {
      if (isPayloadEmpty.value) {
        ElMessage.success(`设备端应用 "${store.appName}" 已成功注销`)
      } else {
        ElMessage.success('成功推送至 Ulanzi 设备！')
      }
    } else {
      ElMessage.error(res.message || '操作失败，设备未正常接收')
    }
  } catch (err) {
    ElMessage.error(`下发异常: ${err.message}`)
  } finally {
    isPushing.value = false
  }
}

const onSwitchApp = async () => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  if (!validateIp() || !validateAppName()) return

  try {
    const res = await switchCustomApp(store.deviceIp, store.appName)
    if (res.success && res.code === 200) {
      ElMessage.success(`设备已切换到 ${store.appName}`)
    } else {
      ElMessage.error(res.message || '切换失败')
    }
  } catch (err) {
    ElMessage.error(`切换失败: ${err.message}`)
  }
}

const onBrightnessChange = async (val) => {
  if (!store.deviceIp || !validateIp()) return
  try {
    await setBrightness(store.deviceIp, val)
  } catch (err) {
    ElMessage.error(`调整亮度失败: ${err.message}`)
  }
}

const onSimKeyEvent = async (key, event) => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  if (!validateIp()) return

  if (key === 'left' && event === 'longPress') {
    store.brightness = Math.max(5, store.brightness - 10)
  } else if (key === 'right' && event === 'longPress') {
    store.brightness = Math.min(100, store.brightness + 10)
  }

  try {
    const res = await sendKeyEvent(store.deviceIp, key, event)
    if (res.success && res.code === 200) {
      ElMessage.success(`指令已送达: ${key} -> ${event}`)
    } else {
      ElMessage.error(res.message || '指令执行失败')
    }
  } catch (err) {
    ElMessage.error(`按键下发失败: ${err.message}`)
  }
}

const toggleMqttConnection = () => {
  if (store.mqttStatus === 'connected') {
    disconnectMqtt()
    store.mqttStatus = 'disconnected'
    ElMessage.info('已断开 MQTT')
  } else {
    if (!validateWsUrl()) return

    const opts = {}
    if (store.mqttUsername) opts.username = store.mqttUsername
    if (store.mqttPassword) opts.password = store.mqttPassword

    connectMqtt(store.mqttWsUrl.trim(), opts, (status, err) => {
      store.mqttStatus = status
      if (status === 'connected') ElMessage.success('MQTT 连接成功')
      if (status === 'error') ElMessage.error(`MQTT 异常: ${err}`)
    })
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
  padding: 0 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #222228;
  background: #101014;
  flex-shrink: 0;
}

.header-title {
  font-size: 13px;
  font-weight: 600;
  color: #cfd3dc;
}

.action-btns {
  display: flex;
  gap: 8px;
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
  font-size: 11px;
  color: #7b8296;
  width: 52px;
  flex-shrink: 0;
}

.val-text {
  font-size: 11px;
  color: #34d399;
  font-family: monospace;
  width: 34px;
  text-align: right;
  flex-shrink: 0;
}

.key-group {
  flex-direction: column;
  gap: 4px;
}

.sub-group-title {
  font-size: 10px;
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
  gap: 5px;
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
  padding: 5px 2px !important;
  font-size: 11px !important;
  margin-left: 0 !important;
  width: 100%;
  justify-content: center;
}
</style>