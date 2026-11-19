import mqtt from 'mqtt'

let mqttClient = null

// 统一封装免预检、抗跨域拦截的嵌入式 HTTP 请求
async function sendDeviceRequest(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      ...options,
      mode: 'no-cors', // 避免由于设备未返回 CORS 头导致前端拦截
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

  // 构造满足 low <= mid <= high 且 5-100 递增规则的 brightness 结构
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
    event,           // 'shortPress' | 'longPress' | 'cw' | 'ccw'
    key,             // 'left' | 'middle' | 'right' | 'knob'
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

// 5. MQTT 基础连接与发布
export function connectMqtt(wsUrl, options = {}, onStatusChange) {
  if (mqttClient) {
    mqttClient.end(true)
  }

  const client = mqtt.connect(wsUrl, {
    ...options,
    connectTimeout: 5000,
    reconnectPeriod: 3000
  })

  client.on('connect', () => {
    if (onStatusChange) onStatusChange('connected')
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
  }
}

// 6. 获取设备上已创建的 Custom App 列表 (GET /api/customList)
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