import mqtt from 'mqtt'

let mqttClient = null
let activePrefix = ''

// 从自定义 Topic (例如 ulanzi_a728/custom/debugApp) 提取设备前缀 ulanzi_a728
export function extractMqttPrefix(topic) {
  if (!topic || typeof topic !== 'string') return ''
  const parts = topic.trim().split('/').filter(Boolean)
  if (parts.length === 0) return ''
  const prefix = parts[0]
  if (prefix.includes('xxxx')) return ''
  return prefix
}

// 统一封装免预检、抗跨域拦截的嵌入式 HTTP 请求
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
      throw new Error(`连接超时: 设备未响应 (${timeoutMs / 1000}s)`)
    }
    throw new Error(`网络请求异常: ${err.message}`)
  }
}

// 1. 推送自定义 App 画面 (POST /api/custom?name=xxx)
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

// 2. 切换到指定的自定义 App (POST /api/switchDiyApp?name=xxx)
export async function switchCustomApp(ip, appName) {
  const url = `http://${ip}/api/switchDiyApp?name=${encodeURIComponent(appName)}`
  return await sendDeviceRequest(url, {
    method: 'POST'
  })
}

// 3. 调节屏幕亮度 (POST /setConfig)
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

// 4. 模拟按键与旋钮事件 (POST /keyEvent)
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

// 通用同源代理读取辅助函数（Docker Nginx 与 Vite 开发服务器均走同源 /device-proxy/，彻底规避 CORS 拦截）
async function fetchDeviceJsonViaProxy(ip, apiPath, timeoutMs = 3000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  // 仅在 http/https 站点下启用同源代理，file:// 静态打开时回退直连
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
      throw new Error('设备返回空响应体')
    }
    return JSON.parse(text)
  } catch (err) {
    clearTimeout(timer)
    if (err.name === 'AbortError') {
      throw new Error('连接超时，请检查设备 IP 是否在线')
    }
    throw err
  }
}

// 5. 获取设备基础信息 (GET /getBase) 用于判断 appVer 是否为 2.0.0+
export async function fetchDeviceBase(ip, timeoutMs = 3000) {
  const data = await fetchDeviceJsonViaProxy(ip, `getBase?_t=${Date.now()}`, timeoutMs)
  return {
    success: true,
    data
  }
}

// 6. MQTT 基础连接、状态订阅与发布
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
    throw new Error('MQTT 未连接，无法下发')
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

// 7. 获取设备上已创建的 Custom App 列表 (GET /api/customList)
export async function fetchCustomAppList(ip, timeoutMs = 3000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const url = `http://${ip}/api/customList`

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal
    })
    clearTimeout(timer)
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    const data = await res.json()
    return {
      success: true,
      apps: Array.isArray(data?.apps) ? data.apps : [],
      count: typeof data?.count === 'number' ? data.count : 0
    }
  } catch (err) {
    clearTimeout(timer)
    throw err
  }
}