import mqtt from 'mqtt'
import { t } from '../i18n/index.js'

let mqttClient = null
let activePrefix = ''

export function extractMqttPrefix(topic) {
  if (!topic || typeof topic !== 'string') return ''
  const parts = topic.trim().split('/').filter(Boolean)
  if (parts.length === 0) return ''
  const prefix = parts[0]
  if (prefix.includes('xxxx')) return ''
  return prefix
}

async function sendDeviceRequest(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    await fetch(url, {
      ...options,
      mode: 'no-cors',
      signal: controller.signal
    })
    clearTimeout(timer)

    return { success: true, code: 200, opaque: true }
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') {
      throw new Error(t('api.msg.timeout', { sec: timeoutMs / 1000 }))
    }
    throw new Error(t('api.msg.networkError', { error: err.message }))
  }
}

export async function pushCustomApp(ip, appName, payload) {
  const url = `http://${ip}/api/custom?name=${encodeURIComponent(appName)}`
  return await sendDeviceRequest(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain'
    },
    body: JSON.stringify(payload)
  })
}

export async function switchCustomApp(ip, appName, timeoutMs = 4000) {
  const apiPath = `api/switchDiyApp?name=${encodeURIComponent(appName)}`
  const useProxy = window.location.protocol === 'http:' || window.location.protocol === 'https:'

  if (!useProxy) {
    return await sendDeviceRequest(`http://${ip}/${apiPath}`, { method: 'POST' }, timeoutMs)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`/device-proxy/${ip}/${apiPath}`, {
      method: 'POST',
      signal: controller.signal
    })
    clearTimeout(timer)

    const text = await res.text()
    const trimmed = text.trim()

    if (res.status === 404) {
      throw new Error(t('api.msg.appNotFound', { appName }))
    }
    if (!res.ok) {
      throw new Error(t('api.msg.switchFailed', { status: res.status, detail: trimmed ? `: ${trimmed}` : '' }))
    }
    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
      throw new Error(t('api.msg.proxyHtmlError'))
    }

    return { success: true, code: res.status, raw: trimmed }
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') {
      throw new Error(t('api.msg.timeout', { sec: timeoutMs / 1000 }))
    }
    throw err
  }
}

export async function setBrightness(ip, value) {
  const url = `http://${ip}/setConfig`
  const val = Math.max(5, Math.min(100, Math.round(value)))

  const lowVal = Math.max(5, Math.min(val - 1, 20))
  const highVal = Math.min(100, Math.max(val + 1, 100))

  const payload = {
    brightness: {
      level: 'mid',
      low: Math.min(lowVal, val),
      mid: val,
      high: Math.max(highVal, val)
    }
  }

  return await sendDeviceRequest(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain'
    },
    body: JSON.stringify(payload)
  })
}

export async function sendKeyEvent(ip, key, event) {
  const url = `http://${ip}/keyEvent`
  const payload = {
    event,
    key,
    source: 'web'
  }

  return await sendDeviceRequest(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain'
    },
    body: JSON.stringify(payload)
  })
}

async function fetchDeviceJsonViaProxy(ip, apiPath, timeoutMs = 3000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  const useProxy = window.location.protocol === 'http:' || window.location.protocol === 'https:'
  const targetUrl = useProxy
    ? `/device-proxy/${ip}/${apiPath}`
    : `http://${ip}/${apiPath}`

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      signal: controller.signal
    })
    clearTimeout(timer)
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    const text = await res.text()
    if (!text) {
      throw new Error(t('api.msg.emptyResponse'))
    }
    const trimmed = text.trim()
    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html') || trimmed.startsWith('<')) {
      throw new Error(t('api.msg.proxyHtmlError'))
    }
    return JSON.parse(trimmed)
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') {
      throw new Error(t('api.msg.connectTimeout'))
    }
    throw err
  }
}

export async function fetchDeviceBase(ip, timeoutMs = 3000) {
  const data = await fetchDeviceJsonViaProxy(ip, `getBase?_t=${Date.now()}`, timeoutMs)
  return {
    success: true,
    data
  }
}

export function subscribeDeviceTopics(prefix) {
  if (!mqttClient || !mqttClient.connected || !prefix) return
  if (activePrefix && activePrefix !== prefix) {
    mqttClient.unsubscribe([`${activePrefix}/getBase`, `${activePrefix}/state`])
  }
  activePrefix = prefix
  mqttClient.subscribe([`${prefix}/getBase`, `${prefix}/state`], { qos: 0 })
}

export function connectMqtt(wsUrl, options = {}, onStatusChange, onTelemetryMessage) {
  if (mqttClient) {
    mqttClient.end(true)
  }
  activePrefix = ''

  const { topicPrefix, ...mqttOpts } = options

  const client = mqtt.connect(wsUrl, {
    ...mqttOpts,
    connectTimeout: 5000,
    reconnectPeriod: 3000
  })

  client.on('connect', () => {
    if (onStatusChange) onStatusChange('connected')
    if (topicPrefix) {
      subscribeDeviceTopics(topicPrefix)
    }
  })

  client.on('message', (topic, payloadBuf) => {
    if (!onTelemetryMessage) return
    const rawStr = payloadBuf.toString()
    try {
      const parsed = JSON.parse(rawStr)
      if (topic.endsWith('/getBase')) {
        onTelemetryMessage('getBase', parsed)
      } else if (topic.endsWith('/state')) {
        onTelemetryMessage('state', parsed)
      }
    } catch {
      // 忽略非 JSON 消息
    }
  })

  client.on('error', (err) => {
    if (onStatusChange) onStatusChange('error', err.message)
  })

  client.on('close', () => {
    if (onStatusChange) onStatusChange('disconnected')
  })

  mqttClient = client
  return client
}

export function publishMqttPayload(topic, payload) {
  if (!mqttClient || !mqttClient.connected) {
    throw new Error(t('api.msg.mqttNotConnected'))
  }
  const payloadStr = JSON.stringify(payload)
  mqttClient.publish(topic, payloadStr, { qos: 0 })
}

export function disconnectMqtt() {
  if (mqttClient) {
    mqttClient.end(true)
    mqttClient = null
    activePrefix = ''
  }
}

export async function fetchCustomAppList(ip, timeoutMs = 3000) {
  const data = await fetchDeviceJsonViaProxy(ip, `api/customList?_t=${Date.now()}`, timeoutMs)
  return {
    success: true,
    apps: Array.isArray(data?.apps) ? data.apps : [],
    count: typeof data?.count === 'number' ? data.count : 0
  }
}