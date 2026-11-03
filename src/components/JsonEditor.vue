<template>
  <div class="json-editor-container">
    <!-- 头部工具栏 -->
    <div class="editor-header">
      <div class="header-title">JSON Payload 实时调试</div>
      <div class="action-btns">
        <el-button size="small" @click="handleCopy">复制 JSON</el-button>
        <el-button size="small" type="primary" @click="handleFormat">格式化</el-button>
      </div>
    </div>

    <!-- CodeMirror 核心编辑区 -->
    <div class="editor-body">
      <codemirror
        v-model="editorCode"
        :style="{ height: '100%', width: '100%', fontSize: '13px' }"
        :extensions="extensions"
        @change="handleEditorChange"
      />
    </div>

    <!-- 底部通信与调试中枢 -->
    <div class="editor-footer">
      <!-- 通信通道切换 -->
      <div class="channel-toggle">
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

      <!-- HTTP 模式配置 -->
      <template v-if="store.transportMode === 'http'">
        <div class="push-config-row">
          <el-input
            size="small"
            v-model="store.deviceIp"
            placeholder="设备 IP (192.168.x.x)"
            style="flex: 2;"
          />
          <el-input
            size="small"
            v-model="store.appName"
            placeholder="应用名"
            style="flex: 1;"
          />
        </div>
        <div class="push-btn-row">
          <el-button
            size="small"
            type="primary"
            style="flex: 2;"
            :loading="isPushing"
            @click="onPushHttp"
          >
            推送画面 (POST /api/custom)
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

        <!-- 亮度调节 -->
        <div class="shortcut-row">
          <span class="sub-label">屏幕亮度</span>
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

        <!-- 完整按键与旋钮模拟 -->
        <div class="key-simulation-group">
          <!-- 顶部旋钮区 -->
          <div class="key-row">
            <span class="key-group-label">旋钮操作:</span>
            <div class="btn-grid-4">
              <el-button size="small" @click="onSimKeyEvent('knob', 'shortPress')">旋钮短按</el-button>
              <el-button size="small" @click="onSimKeyEvent('knob', 'longPress')">旋钮长按</el-button>
              <el-button size="small" @click="onSimKeyEvent('knob', 'cw')">顺时针 ↻</el-button>
              <el-button size="small" @click="onSimKeyEvent('knob', 'ccw')">逆时针 ↺</el-button>
            </div>
          </div>

          <!-- 实体按键区 -->
          <div class="key-row">
            <span class="key-group-label">按键操作:</span>
            <div class="btn-grid-3">
              <el-button size="small" @click="onSimKeyEvent('left', 'shortPress')">左短按(声音↓)</el-button>
              <el-button size="small" @click="onSimKeyEvent('left', 'longPress')">左长按(亮度↓)</el-button>
              <el-button size="small" @click="onSimKeyEvent('middle', 'shortPress')">中短按</el-button>
              <el-button size="small" @click="onSimKeyEvent('right', 'shortPress')">右短按(声音↑)</el-button>
              <el-button size="small" @click="onSimKeyEvent('right', 'longPress')">右长按(亮度↑)</el-button>
            </div>
          </div>
        </div>
      </template>

      <!-- MQTT 模式配置 -->
      <template v-else>
        <div class="push-config-row">
          <el-input
            size="small"
            v-model="store.mqttWsUrl"
            placeholder="ws://192.168.x.x:8083/mqtt"
            style="flex: 2;"
          />
          <el-button
            size="small"
            :type="store.mqttStatus === 'connected' ? 'danger' : 'primary'"
            @click="toggleMqttConnection"
          >
            {{ store.mqttStatus === 'connected' ? '断开' : '连接' }}
          </el-button>
        </div>
        <div class="push-config-row">
          <el-input
            size="small"
            v-model="store.mqttTopic"
            placeholder="Topic (例: ulanzi_xxxx/custom/debugApp)"
          />
        </div>
        <el-button
          size="small"
          type="primary"
          :disabled="store.mqttStatus !== 'connected'"
          @click="onPushMqtt"
        >
          发布到 MQTT Topic
        </el-button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { json } from '@codemirror/lang-json'
import { oneDark } from '@codemirror/theme-one-dark'
import { ElMessage } from 'element-plus'
import { useDeviceStore } from '../stores/deviceStore.js'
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

const handleFormat = () => {
  try {
    const obj = JSON.parse(editorCode.value)
    editorCode.value = JSON.stringify(obj, null, 2)
    ElMessage.success('格式化完成')
  } catch {
    ElMessage.error('JSON 语法错误，无法格式化')
  }
}

// HTTP 下发与切换
const onPushHttp = async () => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备局域网 IP')
    return
  }
  isPushing.value = true
  try {
    const res = await pushCustomApp(store.deviceIp, store.appName, store.payloadObject)
    if (res.code === 200 || res.code === undefined) {
      ElMessage.success('成功推送至 Ulanzi 设备！')
    } else {
      ElMessage.warning(res.message || '推送失败')
    }
  } catch (err) {
    ElMessage.error(`推送异常: ${err.message}`)
  } finally {
    isPushing.value = false
  }
}

const onSwitchApp = async () => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  try {
    const res = await switchCustomApp(store.deviceIp, store.appName)
    if (res.code === 200 || res.code === undefined) {
      ElMessage.success(`设备已切换到 ${store.appName}`)
    } else {
      ElMessage.warning(res.message || '切换失败')
    }
  } catch (err) {
    ElMessage.error(`切换异常: ${err.message}`)
  }
}

const onBrightnessChange = async (val) => {
  if (!store.deviceIp) return
  try {
    await setBrightness(store.deviceIp, val)
  } catch (err) {
    ElMessage.error(`调整亮度失败: ${err.message}`)
  }
}

// 模拟按键事件分发
const onSimKeyEvent = async (key, event) => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  try {
    const res = await sendKeyEvent(store.deviceIp, key, event)
    if (res.code === 200 || res.code === undefined) {
      ElMessage.success(`指令已送达: ${key} -> ${event}`)
    } else {
      ElMessage.warning(res.message || '指令执行失败')
    }
  } catch (err) {
    ElMessage.error(`按键下发失败: ${err.message}`)
  }
}

// MQTT 操作
const toggleMqttConnection = () => {
  if (store.mqttStatus === 'connected') {
    disconnectMqtt()
    store.mqttStatus = 'disconnected'
    ElMessage.info('已断开 MQTT')
  } else {
    connectMqtt(store.mqttWsUrl, {}, (status, err) => {
      store.mqttStatus = status
      if (status === 'connected') ElMessage.success('MQTT 连接成功')
      if (status === 'error') ElMessage.error(`MQTT 异常: ${err}`)
    })
  }
}

const onPushMqtt = () => {
  try {
    publishMqttPayload(store.mqttTopic, store.payloadObject)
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

.editor-header {
  height: 44px;
  padding: 0 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #222228;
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
  overflow: hidden;
  position: relative;
}

:deep(.cm-editor) {
  height: 100% !important;
}

:deep(.cm-scroller) {
  overflow: auto;
}

.editor-footer {
  padding: 10px 14px;
  border-top: 1px solid #222228;
  background: #101014;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

.channel-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.push-config-row {
  display: flex;
  gap: 8px;
}

.push-btn-row {
  display: flex;
  gap: 8px;
}

.shortcut-row {
  display: flex;
  align-items: center;
}

.sub-label {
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

.key-simulation-group {
  padding-top: 6px;
  border-top: 1px dashed #222228;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.key-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.key-group-label {
  font-size: 10px;
  color: #656b7c;
  font-weight: 600;
}

.btn-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.btn-grid-5 {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
}

:deep(.btn-grid-4 .el-button),
:deep(.btn-grid-5 .el-button) {
  padding: 5px 2px !important;
  font-size: 11px !important;
  margin-left: 0 !important;
  width: 100%;
  justify-content: center;
}
</style>