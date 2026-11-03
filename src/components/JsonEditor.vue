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
        :style="{ height: '100%', fontSize: '12px' }"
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

        <!-- 设备辅助快捷控制 -->
        <div class="device-shortcuts">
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

          <div class="shortcut-row">
            <span class="sub-label">模拟按键</span>
            <div class="key-btns">
              <el-button size="small" @click="onSimKey('left')">左短按</el-button>
              <el-button size="small" @click="onSimKey('middle')">中键</el-button>
              <el-button size="small" @click="onSimKey('right')">右短按</el-button>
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

// HTTP 操作
const onPushHttp = async () => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备局域网 IP')
    return
  }
  isPushing.value = true
  try {
    const res = await pushCustomApp(store.deviceIp, store.appName, store.payloadObject)
    if (res.code === 200) {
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
    if (res.code === 200) {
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

const onSimKey = async (key) => {
  if (!store.deviceIp) {
    ElMessage.warning('请先填写设备 IP')
    return
  }
  try {
    await sendKeyEvent(store.deviceIp, key)
    ElMessage.success(`按键 [${key}] 已发送`)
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
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #141418;
  border-left: 1px solid #222228;
}

.editor-header {
  height: 48px;
  padding: 0 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #222228;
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
}

.editor-footer {
  padding: 12px;
  border-top: 1px solid #222228;
  background: #101014;
  display: flex;
  flex-direction: column;
  gap: 10px;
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

.device-shortcuts {
  margin-top: 4px;
  padding-top: 8px;
  border-top: 1px dashed #222228;
  display: flex;
  flex-direction: column;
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
}

.val-text {
  font-size: 11px;
  color: #34d399;
  font-family: monospace;
  width: 34px;
}

.key-btns {
  display: flex;
  gap: 6px;
}
</style>