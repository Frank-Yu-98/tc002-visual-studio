import mqtt from 'mqtt'

/**
 * Ulanzi TC002 官方通信工具类
 */

// ==================== HTTP API ====================

export async function pushCustomApp(ip, appName, payload) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/api/custom?name=${encodeURIComponent(appName || 'debugApp')}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  return await response.json()
}

export async function switchCustomApp(ip, appName) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/api/switchDiyApp?name=${encodeURIComponent(appName || 'debugApp')}`
  const response = await fetch(url, { method: 'POST' })
  return await response.json()
}

export async function sendKeyEvent(ip, key, event = 'shortPress') {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/keyEvent`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, key, source: 'web' })
  })
  return await response.json()
}

export async function setBrightness(ip, brightnessPercent) {
  if (!ip) throw new Error('设备 IP 不能为空')
  const url = `http://${ip}/setConfig`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      brightness: {
        level: 'mid',
        low: 20,
        mid: Number(brightnessPercent),
        high: 100
      }
    })
  })
  return await response.json()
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