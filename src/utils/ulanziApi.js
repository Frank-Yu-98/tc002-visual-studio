import mqtt from 'mqtt'

/**
 * 通用单向 HTTP 指令发送器
 * 采用 mode: 'no-cors' 与 text/plain，彻底规避浏览器 OPTIONS 预检并免除 CORS 跨域拦截
 */
async function sendDeviceCommand(url, bodyData = null) {
  const fetchOptions = {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain'
    }
  }

  if (bodyData !== null) {
    fetchOptions.body = typeof bodyData === 'string' ? bodyData : JSON.stringify(bodyData)
  }

  try {
    await fetch(url, fetchOptions)
    return { code: 200, message: 'ok' }
  } catch (err) {
    throw new Error(err.message || '网络连接失败或设备离线')
  }
}

// ==================== HTTP API ====================

/**
 * 推送 Custom App Payload
 */
export async function pushCustomApp(ip, appName, payload) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/api/custom?name=${encodeURIComponent(appName || 'debugApp')}`
  return await sendDeviceCommand(url, payload)
}

/**
 * 远程切换 Custom App
 */
export async function switchCustomApp(ip, appName) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/api/switchDiyApp?name=${encodeURIComponent(appName || 'debugApp')}`
  return await sendDeviceCommand(url)
}

/**
 * 模拟按键与旋钮事件
 */
export async function sendKeyEvent(ip, key, event = 'shortPress') {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/keyEvent`
  return await sendDeviceCommand(url, { event, key, source: 'web' })
}

/**
 * 调整屏幕亮度
 */
export async function setBrightness(ip, brightnessPercent) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/setConfig`
  return await sendDeviceCommand(url, {
    brightness: {
      level: 'mid',
      low: 20,
      mid: Number(brightnessPercent),
      high: 100
    }
  })
}

// ==================== MQTT (WebSocket) Client ====================

let mqttClient = null

export function connectMqtt(wsUrl, options = {}, onStatusChange) {
  if (mqttClient) {
    mqttClient.end()
    mqttClient = null
  }

  try {
    mqttClient = mqtt.connect(wsUrl, {
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 5000,
      ...options
    })

    mqttClient.on('connect', () => {
      if (onStatusChange) onStatusChange('connected')
    })

    mqttClient.on('error', (err) => {
      if (onStatusChange) onStatusChange('error', err.message)
    })

    mqttClient.on('close', () => {
      if (onStatusChange) onStatusChange('disconnected')
    })

    return mqttClient
  } catch (err) {
    if (onStatusChange) onStatusChange('error', err.message)
    return null
  }
}

export function publishMqttPayload(topic, payload) {
  if (!mqttClient || !mqttClient.connected) {
    throw new Error('MQTT 未连接，无法发布')
  }
  const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload)
  mqttClient.publish(topic, payloadStr, { qos: 0, retain: false })
}

export function disconnectMqtt() {
  if (mqttClient) {
    mqttClient.end()
    mqttClient = null
  }
}