import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { decodeImageDataUrl } from '../utils/imageDecoder.js'
import { t } from '../i18n/index.js'

const STORAGE_KEYS = {
  SETTINGS: 'ulanzi_device_settings',
  TEXT_ITEMS: 'ulanzi_text_items',
  DRAW_ITEMS: 'ulanzi_draw_items',
  IMAGE_ITEMS: 'ulanzi_image_items',
  SNAPSHOTS: 'ulanzi_snapshots'
}

// 2.0.0+ 允许 ASCII 可见字符 (0x20-0x7E) 及新增的温度单位字形 ℃ (U+2103)、℉ (U+2109)
export function sanitizeAllowedText(str) {
  if (typeof str !== 'string') return ''
  return str.replace(/[^\x20-\x7E\u2103\u2109]/g, '')
}

function loadFromStorage(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : defaultValue
  } catch (e) {
    console.error(`Failed to load ${key} from localStorage:`, e)
    return defaultValue
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      ElMessage.error(t('store.msg.storageQuotaExceeded'))
    }
    console.error(`Failed to save ${key} to localStorage:`, e)
  }
}

function toUint24Color(val) {
  if (typeof val === 'number' && !isNaN(val)) {
    return val & 0xffffff
  }
  if (typeof val === 'string') {
    const clean = val.trim().replace(/^(0x|#)/i, '')
    const parsed = parseInt(clean, 16)
    return isNaN(parsed) ? 0 : (parsed & 0xffffff)
  }
  return 0
}

function clampInt32(val, fallback = 0) {
  if (typeof val === 'number' && Number.isInteger(val) && val >= -2147483648 && val <= 2147483647) {
    return val
  }
  return fallback
}

// 统一将新版 2.0.0+ 或旧版 1.x 文本对象归一化为内部标准编辑结构
function normalizeTextItem(tItem, fallbackId) {
  let fontSize = 'big'
  if (tItem.fontSize === 'small' || tItem.fontSize === 'big') {
    fontSize = tItem.fontSize
  } else if (tItem.fontHeight === 5) {
    fontSize = 'small'
  } else if (tItem.fontHeight === 10) {
    fontSize = 'big'
  }

  const rawSpacing = typeof tItem.charSpacing === 'number' ? tItem.charSpacing : 1
  const charSpacing = Math.max(0, Math.min(10, Math.round(rawSpacing)))
  const rawSpeed = clampInt32(tItem.speed, 0)
  const speed = rawSpeed > 0 ? rawSpeed : 0

  let rect = { x: 0, y: 0, w: 52, h: 16 }
  let horizontalMode = 'align'
  let horizontalAlign = 'left'
  let horizontalOffset = 0
  let verticalMode = 'align'
  let verticalAlign = 'top'
  let verticalOffset = 0

  if ('display' in tItem) {
    const disp = tItem.display && typeof tItem.display === 'object' && !Array.isArray(tItem.display) ? tItem.display : {}
    const r = disp.rect && typeof disp.rect === 'object' && !Array.isArray(disp.rect) ? disp.rect : {}

    const rx = clampInt32(r.x, 0)
    const ry = clampInt32(r.y, 0)
    const rw = clampInt32(r.w, 52)
    const rh = clampInt32(r.h, 16)
    rect = {
      x: rx,
      y: ry,
      w: rw > 0 ? rw : 52,
      h: rh > 0 ? rh : 16
    }

    if (typeof disp.horizontal === 'number' && Number.isInteger(disp.horizontal)) {
      horizontalMode = 'offset'
      horizontalOffset = clampInt32(disp.horizontal, 0)
    } else if (['left', 'center', 'right'].includes(disp.horizontal)) {
      horizontalMode = 'align'
      horizontalAlign = disp.horizontal
    }

    if (typeof disp.vertical === 'number' && Number.isInteger(disp.vertical)) {
      verticalMode = 'offset'
      verticalOffset = clampInt32(disp.vertical, 0)
    } else if (['top', 'middle', 'bottom'].includes(disp.vertical)) {
      verticalMode = 'align'
      verticalAlign = disp.vertical
    }
  } else {
    if (Array.isArray(tItem.rect) && tItem.rect.length === 4) {
      const [rx, ry, rw, rh] = tItem.rect
      rect = {
        x: clampInt32(rx, 0),
        y: clampInt32(ry, 0),
        w: clampInt32(rw, 52) > 0 ? clampInt32(rw, 52) : 52,
        h: clampInt32(rh, 16) > 0 ? clampInt32(rh, 16) : 16
      }
    } else if (tItem.rect && typeof tItem.rect === 'object') {
      rect = {
        x: clampInt32(tItem.rect.x, 0),
        y: clampInt32(tItem.rect.y, 0),
        w: clampInt32(tItem.rect.w, 52) > 0 ? clampInt32(tItem.rect.w, 52) : 52,
        h: clampInt32(tItem.rect.h, 16) > 0 ? clampInt32(tItem.rect.h, 16) : 16
      }
    }

    if (tItem.positionMode === 'align') {
      horizontalMode = 'align'
      horizontalAlign = ['left', 'center', 'right'].includes(tItem.align || tItem.horizontalAlign) ? (tItem.align || tItem.horizontalAlign) : 'left'
      verticalMode = 'align'
      verticalAlign = ['top', 'middle', 'bottom'].includes(tItem.valign || tItem.verticalAlign) ? (tItem.valign || tItem.verticalAlign) : 'top'
    } else if (tItem.horizontalMode || tItem.verticalMode) {
      horizontalMode = tItem.horizontalMode === 'offset' ? 'offset' : 'align'
      horizontalAlign = ['left', 'center', 'right'].includes(tItem.horizontalAlign) ? tItem.horizontalAlign : 'left'
      horizontalOffset = clampInt32(tItem.horizontalOffset, 0)
      verticalMode = tItem.verticalMode === 'offset' ? 'offset' : 'align'
      verticalAlign = ['top', 'middle', 'bottom'].includes(tItem.verticalAlign) ? tItem.verticalAlign : 'top'
      verticalOffset = clampInt32(tItem.verticalOffset, 0)
    } else {
      const rawX = typeof tItem.x === 'number' ? tItem.x : -1000
      const rawY = typeof tItem.y === 'number' ? tItem.y : -1000
      if (rawX <= -999) {
        horizontalMode = 'align'
        horizontalAlign = ['left', 'center', 'right'].includes(tItem.align) ? tItem.align : 'left'
      } else {
        horizontalMode = 'offset'
        horizontalOffset = clampInt32(rawX, 0)
      }

      if (rawY <= -999) {
        verticalMode = 'align'
        verticalAlign = ['top', 'middle', 'bottom'].includes(tItem.valign) ? tItem.valign : 'top'
      } else {
        verticalMode = 'offset'
        verticalOffset = clampInt32(rawY, 0)
      }
    }
  }

  return {
    id: tItem.id ?? fallbackId,
    visible: tItem.visible !== undefined ? Boolean(tItem.visible) : true,
    content: sanitizeAllowedText(tItem.content || ''),
    fontSize,
    color: tItem.color || '#FFFFFF',
    charSpacing,
    speed,
    rect,
    horizontalMode,
    horizontalAlign,
    horizontalOffset,
    verticalMode,
    verticalAlign,
    verticalOffset
  }
}

export function stringifyCompact(obj, indent = 2) {
  const jsonStr = JSON.stringify(obj, null, indent)
  if (!jsonStr) return ''

  return jsonStr.replace(/\[\s*([^{}[\]]+?)\s*\]/g, (match, content) => {
    const compact = content
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
      .join(' ')
    return `[${compact}]`
  })
}

export function stringifyVisualCompact(obj, indent = 2) {
  const compactStr = stringifyCompact(obj, indent)

  let result = compactStr.replace(/"data:image\/(png|gif|jpeg|jpg);base64,([^"]{80,})"/g, (match, ext, b64) => {
    const sizeKb = (match.length / 1024).toFixed(1)
    const previewHead = b64.slice(0, 24)
    return `"data:image/${ext};base64,${previewHead}... [已折叠 ${sizeKb} KB，复制/导出/下发自动还原完整数据]"`
  })

  result = result.replace(/"db":\s*\[\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*\[([\d,\s]+)\]\s*\]/g, (match, x, y, w, h, bmpStr) => {
    const nums = bmpStr.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n))
    const width = parseInt(w, 10) || 8
    const hexItems = nums.map((n) => `"0x${(n & 0xffffff).toString(16).toUpperCase().padStart(6, '0')}"`)

    const rows = []
    for (let i = 0; i < hexItems.length; i += width) {
      rows.push('        ' + hexItems.slice(i, i + width).join(', '))
    }

    return `"db": [${x}, ${y}, ${w}, ${h}, [\n${rows.join(',\n')}\n      ]]`
  })

  return result
}

export const useDeviceStore = defineStore('device', () => {
  const savedSettings = loadFromStorage(STORAGE_KEYS.SETTINGS, {})

  const deviceIp = ref(savedSettings.deviceIp ?? '192.168.1.100')
  const appName = ref(savedSettings.appName ?? 'debugApp')
  const transportMode = ref(savedSettings.transportMode ?? 'http')
  const duration = ref(typeof savedSettings.duration === 'number' ? savedSettings.duration : 0)

  const brightness = ref(savedSettings.brightness ?? 60)
  const brightnessLevel = ref(savedSettings.brightnessLevel ?? 'mid')
  const brightnessLevels = ref(
    savedSettings.brightnessLevels ?? { low: 20, mid: 60, high: 100 }
  )

  const mqttWsUrl = ref(savedSettings.mqttWsUrl ?? 'ws://192.168.1.10:8083/mqtt')
  const mqttUsername = ref(savedSettings.mqttUsername ?? '')
  const mqttPassword = ref(savedSettings.mqttPassword ?? '')
  const mqttTopic = ref(savedSettings.mqttTopic ?? 'ulanzi_xxxx/custom/debugApp')
  const mqttStatus = ref('disconnected')

  // 设备在线信息（固件版本 & 实时电量）
  const deviceAppVer = ref('')
  const deviceMcuVer = ref('')
  const deviceMac = ref('')
  const deviceBattery = ref(null) // 0-100 整数，null 表示尚未获取到

  // 判断固件是否为 1.x 旧版本（低于 2.0.0）
  const isLegacyFirmware = computed(() => {
    if (!deviceAppVer.value) return false
    const match = String(deviceAppVer.value).trim().match(/^v?(\d+)\.(\d+)/i)
    if (!match) return false
    const major = parseInt(match[1], 10)
    return !isNaN(major) && major < 2
  })

  const updateDeviceBaseInfo = (base) => {
    if (!base || typeof base !== 'object') return
    if (base.appVer) deviceAppVer.value = String(base.appVer).trim()
    if (base.mcuVer) deviceMcuVer.value = String(base.mcuVer).trim()
    if (base.mac) deviceMac.value = String(base.mac).trim()
    updateDeviceStateInfo(base)
  }

  const updateDeviceStateInfo = (stateObj) => {
    if (!stateObj || typeof stateObj !== 'object') return

    if (typeof stateObj.battery === 'number' && !isNaN(stateObj.battery)) {
      deviceBattery.value = Math.max(0, Math.min(100, Math.round(stateObj.battery)))
    }

    if (typeof stateObj.brightness === 'number' && !isNaN(stateObj.brightness)) {
      const clampedBri = Math.max(5, Math.min(100, Math.round(stateObj.brightness)))
      brightness.value = clampedBri
    }
  }

  const pickTarget = ref(null)
  const hoveredItem = ref(null)
  const editingDbIndex = ref(null)
  const dbBrushColor = ref('#FF0055')

  watch(pickTarget, (val) => {
    if (val !== null && editingDbIndex.value !== null) {
      editingDbIndex.value = null
    }
  })

  watch(editingDbIndex, (val) => {
    if (val !== null && pickTarget.value !== null) {
      pickTarget.value = null
    }
  })

  const imageItems = ref(loadFromStorage(STORAGE_KEYS.IMAGE_ITEMS, []))

  const restoreImageFrames = async () => {
    for (const item of imageItems.value) {
      if (item.data && (!item.frames || item.frames.length === 0)) {
        try {
          const decoded = await decodeImageDataUrl(item.data)
          item.frames = decoded.frames
          item.width = decoded.width
          item.height = decoded.height
          item.frameCount = decoded.frameCount
          item.isGif = decoded.isGif
        } catch (err) {
          console.warn('恢复图像帧缓存失败:', err)
        }
      }
    }
  }
  restoreImageFrames()

  const defaultTextItems = [
    {
      id: 1,
      visible: true,
      content: 'HELLO',
      fontSize: 'big',
      color: '#FFFFFF',
      charSpacing: 1,
      speed: 0,
      rect: { x: 0, y: 0, w: 52, h: 16 },
      horizontalMode: 'align',
      horizontalAlign: 'left',
      horizontalOffset: 0,
      verticalMode: 'align',
      verticalAlign: 'top',
      verticalOffset: 0
    }
  ]
  const rawStoredTexts = loadFromStorage(STORAGE_KEYS.TEXT_ITEMS, defaultTextItems)
  const textItems = ref(
    Array.isArray(rawStoredTexts)
      ? rawStoredTexts.map((item, idx) => normalizeTextItem(item, Date.now() + idx))
      : defaultTextItems
  )

  const defaultDrawItems = [
    {
      id: 101,
      visible: true,
      type: 'dr',
      params: [0, 0, 52, 16, '#333333']
    }
  ]
  const drawItems = ref(loadFromStorage(STORAGE_KEYS.DRAW_ITEMS, defaultDrawItems))
  const snapshots = ref(loadFromStorage(STORAGE_KEYS.SNAPSHOTS, []))

  watch(
    [
      deviceIp,
      appName,
      transportMode,
      duration,
      brightness,
      brightnessLevel,
      brightnessLevels,
      mqttWsUrl,
      mqttUsername,
      mqttPassword,
      mqttTopic
    ],
    () => {
      saveToStorage(STORAGE_KEYS.SETTINGS, {
        deviceIp: deviceIp.value,
        appName: appName.value,
        transportMode: transportMode.value,
        duration: duration.value,
        brightness: brightness.value,
        brightnessLevel: brightnessLevel.value,
        brightnessLevels: brightnessLevels.value,
        mqttWsUrl: mqttWsUrl.value,
        mqttUsername: mqttUsername.value,
        mqttPassword: mqttPassword.value,
        mqttTopic: mqttTopic.value
      })
    },
    { deep: true }
  )

  watch(textItems, (val) => saveToStorage(STORAGE_KEYS.TEXT_ITEMS, val), { deep: true })
  watch(drawItems, (val) => saveToStorage(STORAGE_KEYS.DRAW_ITEMS, val), { deep: true })

  watch(
    imageItems,
    (val) => {
      const serializable = val.map((item) => ({
        id: item.id,
        visible: item.visible,
        name: item.name,
        isGif: item.isGif,
        width: item.width,
        height: item.height,
        frameCount: item.frameCount,
        sizeKb: item.sizeKb,
        position: item.position,
        data: item.data
      }))
      saveToStorage(STORAGE_KEYS.IMAGE_ITEMS, serializable)
    },
    { deep: true }
  )

  watch(snapshots, (val) => saveToStorage(STORAGE_KEYS.SNAPSHOTS, val), { deep: true })

  const imageStats = computed(() => {
    let pngCount = 0
    let gifCount = 0
    for (const item of imageItems.value) {
      if (item.isGif) gifCount++
      else pngCount++
    }
    return {
      total: imageItems.value.length,
      pngCount,
      gifCount
    }
  })

  // 生成符合 TC002 2.0.0+ 协议的标准 Payload
  const payloadObject = computed(() => {
    const payload = {}

    const validDuration = clampInt32(duration.value, 0)
    if (validDuration > 0) {
      payload.duration = validDuration
    }

    const activeTexts = textItems.value
      .filter((item) => item.visible)
      .map((item) => {
        const r = item.rect || { x: 0, y: 0, w: 52, h: 16 }
        const displayObj = {
          rect: {
            x: clampInt32(r.x, 0),
            y: clampInt32(r.y, 0),
            w: clampInt32(r.w, 52) > 0 ? clampInt32(r.w, 52) : 52,
            h: clampInt32(r.h, 16) > 0 ? clampInt32(r.h, 16) : 16
          },
          horizontal:
            item.horizontalMode === 'offset'
              ? clampInt32(item.horizontalOffset, 0)
              : (item.horizontalAlign || 'left'),
          vertical:
            item.verticalMode === 'offset'
              ? clampInt32(item.verticalOffset, 0)
              : (item.verticalAlign || 'top')
        }

        const textObj = {
          content: item.content,
          fontSize: item.fontSize === 'small' ? 'small' : 'big',
          color: item.color || '#FFFFFF',
          display: displayObj,
          charSpacing: item.charSpacing !== undefined ? item.charSpacing : 1
        }

        const validSpeed = clampInt32(item.speed, 0)
        if (validSpeed > 0) {
          textObj.speed = validSpeed
        }

        return textObj
      })

    if (activeTexts.length > 0) payload.text = activeTexts

    const activeImages = imageItems.value
      .filter((item) => item.visible && item.data)
      .map((item) => ({
        data: item.data,
        position: item.position || [0, 0]
      }))

    if (activeImages.length > 0) payload.image = activeImages

    const activeDraws = drawItems.value
      .filter((item) => item.visible)
      .map((item) => {
        if (item.type === 'db' && Array.isArray(item.params)) {
          const [x, y, w, h, bmp] = item.params
          const cleanBmp = Array.isArray(bmp) ? bmp.map(toUint24Color) : []
          return { db: [x, y, w, h, cleanBmp] }
        }
        return { [item.type]: item.params }
      })

    if (activeDraws.length > 0) payload.draw = activeDraws

    return payload
  })

  const jsonString = computed(() => {
    return stringifyCompact(payloadObject.value, 2)
  })

  const visualJsonString = computed(() => {
    return stringifyVisualCompact(payloadObject.value, 2)
  })

  const payloadByteSize = computed(() => {
    const minified = JSON.stringify(payloadObject.value)
    return new Blob([minified]).size
  })

  const clearAllLayers = () => {
    editingDbIndex.value = null
    pickTarget.value = null
    hoveredItem.value = null
    duration.value = 0
    imageItems.value = []
    textItems.value = []
    drawItems.value = []
  }

  const updateFromJson = async (newJsonStr) => {
    if (newJsonStr.includes('[已折叠 ')) return

    try {
      const obj = JSON.parse(newJsonStr)

      if (typeof obj.duration === 'number' && Number.isInteger(obj.duration)) {
        duration.value = obj.duration > 0 ? clampInt32(obj.duration, 0) : 0
      } else if (obj.duration === undefined) {
        duration.value = 0
      }

      if (Array.isArray(obj.text)) {
        textItems.value = obj.text.map((item, idx) =>
          normalizeTextItem(item, textItems.value[idx]?.id ?? (Date.now() + idx))
        )
      } else if (obj.text === undefined) {
        textItems.value = []
      }

      if (Array.isArray(obj.draw)) {
        drawItems.value = obj.draw.slice(0, 32).map((d, idx) => {
          const type = Object.keys(d)[0]
          const rawParams = Array.isArray(d[type]) ? [...d[type]] : []

          if (type === 'db' && Array.isArray(rawParams[4])) {
            rawParams[4] = rawParams[4].map(toUint24Color)
          } else if (type === 'dt' && typeof rawParams[2] === 'string') {
            rawParams[2] = sanitizeAllowedText(rawParams[2])
          }

          return {
            id: drawItems.value[idx]?.id ?? (Date.now() + 1000 + idx),
            visible: true,
            type,
            params: rawParams
          }
        })
      } else if (obj.draw === undefined) {
        drawItems.value = []
      }

      if (Array.isArray(obj.image)) {
        const existingMap = new Map(imageItems.value.map((item) => [item.data, item]))
        const nextImages = []

        for (let idx = 0; idx < obj.image.length; idx++) {
          const imgObj = obj.image[idx]
          if (!imgObj || !imgObj.data) continue

          const pos = Array.isArray(imgObj.position) ? [...imgObj.position] : [0, 0]
          const cached = existingMap.get(imgObj.data)

          if (cached && Array.isArray(cached.frames) && cached.frames.length > 0) {
            nextImages.push({
              ...cached,
              visible: true,
              position: pos
            })
            continue
          }

          try {
            const decoded = await decodeImageDataUrl(imgObj.data)
            nextImages.push({
              id: Date.now() + 500 + idx,
              visible: true,
              name: decoded.isGif
                ? t('store.image.defaultGif', { index: idx + 1 })
                : decoded.mime === 'image/jpeg'
                  ? t('store.image.defaultJpeg', { index: idx + 1 })
                  : t('store.image.defaultPng', { index: idx + 1 }),
              isGif: decoded.isGif,
              width: decoded.width,
              height: decoded.height,
              frameCount: decoded.frameCount,
              sizeKb: (imgObj.data.length / 1024).toFixed(1),
              position: pos,
              data: imgObj.data,
              frames: decoded.frames
            })
          } catch (err) {
            console.warn('导入图像解码失败:', err)
          }
        }
        imageItems.value = nextImages
      } else if (obj.image === undefined) {
        imageItems.value = []
      }
    } catch (err) {
      console.warn('JSON 解析失败:', err)
    }
  }

  const addImageItem = (imagePayload) => {
    imageItems.value.push({
      id: Date.now(),
      visible: true,
      position: [0, 0],
      ...imagePayload
    })
  }

  const removeImageItem = (idx) => {
    imageItems.value.splice(idx, 1)
  }

  const moveImageItem = (idx, direction) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= imageItems.value.length) return
    const temp = imageItems.value[idx]
    imageItems.value[idx] = imageItems.value[targetIdx]
    imageItems.value[targetIdx] = temp
  }

  const addTextItem = () => {
    textItems.value.push({
      id: Date.now(),
      visible: true,
      content: 'NEW',
      fontSize: 'big',
      color: '#FFFFFF',
      charSpacing: 1,
      speed: 0,
      rect: { x: 0, y: 0, w: 52, h: 16 },
      horizontalMode: 'align',
      horizontalAlign: 'left',
      horizontalOffset: 0,
      verticalMode: 'align',
      verticalAlign: 'top',
      verticalOffset: 0
    })
  }

  const removeTextItem = (idx) => {
    textItems.value.splice(idx, 1)
  }

  const moveTextItem = (idx, direction) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= textItems.value.length) return
    const temp = textItems.value[idx]
    textItems.value[idx] = textItems.value[targetIdx]
    textItems.value[targetIdx] = temp
  }

  const addDrawItem = (type) => {
    if (drawItems.value.length >= 32) return
    let params = []

    switch (type) {
      case 'dp':
        params = [0, 0, '#FFFFFF']
        break
      case 'dl':
        params = [0, 0, 10, 10, '#FFFFFF']
        break
      case 'dr':
      case 'df':
        params = [0, 0, 8, 8, '#FFFFFF']
        break
      case 'dc':
      case 'dfc':
        params = [5, 5, 4, '#FFFFFF']
        break
      case 'dt':
        params = [0, 0, 'TXT', '#FFFFFF']
        break
      case 'db':
        params = [0, 0, 8, 8, new Array(64).fill(0)]
        break
      default:
        params = [0, 0, '#FFFFFF']
    }

    drawItems.value.push({
      id: Date.now(),
      visible: true,
      type,
      params
    })
  }

  const removeDrawItem = (idx) => {
    if (editingDbIndex.value === idx) {
      editingDbIndex.value = null
    }
    drawItems.value.splice(idx, 1)
  }

  const moveDrawItem = (idx, direction) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= drawItems.value.length) return
    const temp = drawItems.value[idx]
    drawItems.value[idx] = drawItems.value[targetIdx]
    drawItems.value[targetIdx] = temp

    if (editingDbIndex.value === idx) {
      editingDbIndex.value = targetIdx
    } else if (editingDbIndex.value === targetIdx) {
      editingDbIndex.value = idx
    }
  }

  const saveSnapshot = (name) => {
    const serializedImages = imageItems.value.map((item) => ({
      id: item.id,
      visible: item.visible,
      name: item.name,
      isGif: item.isGif,
      width: item.width,
      height: item.height,
      frameCount: item.frameCount,
      sizeKb: item.sizeKb,
      position: Array.isArray(item.position) ? [...item.position] : [0, 0],
      data: item.data
    }))

    snapshots.value.push({
      id: Date.now(),
      name: name || t('store.snapshot.defaultName', { index: snapshots.value.length + 1 }),
      data: JSON.parse(JSON.stringify(payloadObject.value)),
      workspace: {
        duration: clampInt32(duration.value, 0),
        textItems: JSON.parse(JSON.stringify(textItems.value)),
        drawItems: JSON.parse(JSON.stringify(drawItems.value)),
        imageItems: serializedImages
      }
    })
  }

  const loadSnapshot = async (snapshot) => {
    if (!snapshot) return

    if (snapshot.workspace && typeof snapshot.workspace === 'object') {
      const ws = snapshot.workspace
      editingDbIndex.value = null
      pickTarget.value = null
      hoveredItem.value = null

      duration.value = typeof ws.duration === 'number' ? clampInt32(ws.duration, 0) : 0

      if (Array.isArray(ws.textItems)) {
        textItems.value = ws.textItems.map((item, idx) =>
          normalizeTextItem(item, Date.now() + idx)
        )
      } else {
        textItems.value = []
      }

      if (Array.isArray(ws.drawItems)) {
        drawItems.value = ws.drawItems.slice(0, 32).map((d, idx) => {
          const rawParams = Array.isArray(d.params) ? [...d.params] : []
          if (d.type === 'db' && Array.isArray(rawParams[4])) {
            rawParams[4] = rawParams[4].map(toUint24Color)
          } else if (d.type === 'dt' && typeof rawParams[2] === 'string') {
            rawParams[2] = sanitizeAllowedText(rawParams[2])
          }
          return {
            id: d.id ?? (Date.now() + 1000 + idx),
            visible: d.visible !== undefined ? Boolean(d.visible) : true,
            type: d.type,
            params: rawParams
          }
        })
      } else {
        drawItems.value = []
      }

      if (Array.isArray(ws.imageItems)) {
        const existingMap = new Map(imageItems.value.map((item) => [item.data, item]))
        const nextImages = []

        for (let idx = 0; idx < ws.imageItems.length; idx++) {
          const imgObj = ws.imageItems[idx]
          if (!imgObj.data) continue

          const pos = Array.isArray(imgObj.position) ? [...imgObj.position] : [0, 0]
          const visible = imgObj.visible !== undefined ? Boolean(imgObj.visible) : true
          const cached = existingMap.get(imgObj.data)

          if (cached && Array.isArray(cached.frames) && cached.frames.length > 0) {
            nextImages.push({
              ...cached,
              name: imgObj.name || cached.name,
              visible,
              position: pos
            })
            continue
          }

          try {
            const decoded = await decodeImageDataUrl(imgObj.data)
            nextImages.push({
              id: imgObj.id ?? (Date.now() + 500 + idx),
              visible,
              name:
                imgObj.name ||
                (decoded.isGif
                  ? t('store.image.defaultGif', { index: idx + 1 })
                  : decoded.mime === 'image/jpeg'
                    ? t('store.image.defaultJpeg', { index: idx + 1 })
                    : t('store.image.defaultPng', { index: idx + 1 })),
              isGif: decoded.isGif,
              width: decoded.width,
              height: decoded.height,
              frameCount: decoded.frameCount,
              sizeKb: imgObj.sizeKb || (imgObj.data.length / 1024).toFixed(1),
              position: pos,
              data: imgObj.data,
              frames: decoded.frames
            })
          } catch { }
        }
        imageItems.value = nextImages
      } else {
        imageItems.value = []
      }
      return
    }

    if (snapshot.data) {
      await updateFromJson(JSON.stringify(snapshot.data))
    }
  }

  const deleteSnapshot = (idx) => {
    snapshots.value.splice(idx, 1)
  }

  return {
    deviceIp,
    appName,
    transportMode,
    duration,
    brightness,
    mqttWsUrl,
    mqttUsername,
    mqttPassword,
    mqttTopic,
    mqttStatus,
    deviceAppVer,
    deviceMcuVer,
    deviceMac,
    deviceBattery,
    isLegacyFirmware,
    updateDeviceBaseInfo,
    updateDeviceStateInfo,
    pickTarget,
    hoveredItem,
    editingDbIndex,
    dbBrushColor,
    imageItems,
    imageStats,
    textItems,
    drawItems,
    snapshots,
    payloadObject,
    jsonString,
    visualJsonString,
    payloadByteSize,
    clearAllLayers,
    updateFromJson,
    addImageItem,
    removeImageItem,
    moveImageItem,
    addTextItem,
    removeTextItem,
    moveTextItem,
    addDrawItem,
    removeDrawItem,
    moveDrawItem,
    saveSnapshot,
    loadSnapshot,
    deleteSnapshot,
    brightnessLevel,
    brightnessLevels
  }
})