import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { decodeImageDataUrl } from '../utils/imageDecoder.js'

const STORAGE_KEYS = {
  SETTINGS: 'ulanzi_device_settings',
  TEXT_ITEMS: 'ulanzi_text_items',
  DRAW_ITEMS: 'ulanzi_draw_items',
  IMAGE_ITEMS: 'ulanzi_image_items',
  SNAPSHOTS: 'ulanzi_snapshots'
}

function sanitizeAsciiText(str) {
  if (typeof str !== 'string') return ''
  return str.replace(/[^\x20-\x7E]/g, '')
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
      ElMessage.error('浏览器本地存储空间已满 (5MB)，请清理部分草稿快照或大体积图片！')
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

  let result = compactStr.replace(/"data:image\/(png|gif);base64,([^"]{80,})"/g, (match, ext, b64) => {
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
      fontHeight: 10,
      charSpacing: 1,
      x: 0,
      y: 0,
      color: '#FFFFFF',
      align: 'left',
      valign: 'top',
      rect: [0, 0, 52, 16],
      positionMode: 'coord'
    }
  ]
  const textItems = ref(loadFromStorage(STORAGE_KEYS.TEXT_ITEMS, defaultTextItems))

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

  const payloadObject = computed(() => {
    const payload = {}

    const activeTexts = textItems.value
      .filter((item) => item.visible)
      .map((item) => {
        const textObj = {
          content: item.content,
          fontHeight: item.fontHeight,
          color: item.color,
          rect: item.rect || [0, 0, 52, 16],
          charSpacing: item.charSpacing !== undefined ? item.charSpacing : 1
        }

        if (item.positionMode === 'coord') {
          textObj.x = item.x
          textObj.y = item.y
        } else {
          textObj.x = -1000
          textObj.y = -1000
          textObj.align = item.align
          textObj.valign = item.valign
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

  // 计算实际下发给设备的紧凑 JSON 字节大小 (用于 60KB 红线预警)
  const payloadByteSize = computed(() => {
    const minified = JSON.stringify(payloadObject.value)
    return new Blob([minified]).size
  })

  // 一键清空所有图层
  const clearAllLayers = () => {
    editingDbIndex.value = null
    pickTarget.value = null
    hoveredItem.value = null
    imageItems.value = []
    textItems.value = []
    drawItems.value = []
  }

  const updateFromJson = async (newJsonStr) => {
    if (newJsonStr.includes('[已折叠 ')) return

    try {
      const obj = JSON.parse(newJsonStr)
      if (Array.isArray(obj.text)) {
        textItems.value = obj.text.map((t, idx) => {
          const isAlign = (t.x !== undefined && t.x <= -999) || (t.y !== undefined && t.y <= -999)
          const validFontHeight = t.fontHeight === 5 ? 5 : 10
          const rawSpacing = typeof t.charSpacing === 'number' ? t.charSpacing : 1
          const validSpacing = Math.max(0, Math.min(10, Math.round(rawSpacing)))

          return {
            id: textItems.value[idx]?.id ?? (Date.now() + idx),
            visible: true,
            content: sanitizeAsciiText(t.content || ''),
            fontHeight: validFontHeight,
            charSpacing: validSpacing,
            x: isAlign ? 0 : (t.x || 0),
            y: isAlign ? 0 : (t.y || 0),
            color: t.color || '#FFFFFF',
            align: t.align || 'left',
            valign: t.valign || 'top',
            rect: Array.isArray(t.rect) && t.rect.length === 4 ? t.rect : [0, 0, 52, 16],
            positionMode: isAlign ? 'align' : 'coord'
          }
        })
      } else if (obj.text === undefined) {
        textItems.value = []
      }

      if (Array.isArray(obj.image)) {
        const existingMap = new Map(imageItems.value.map((item) => [item.data, item]))
        const nextImages = []

        for (let idx = 0; idx < obj.image.length; idx++) {
          const imgObj = obj.image[idx]
          if (!imgObj.data) continue

          const pos = Array.isArray(imgObj.position) ? imgObj.position : [0, 0]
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
              name: decoded.isGif ? `GIF 动图 #${idx + 1}` : `PNG 图像 #${idx + 1}`,
              isGif: decoded.isGif,
              width: decoded.width,
              height: decoded.height,
              frameCount: decoded.frameCount,
              sizeKb: (imgObj.data.length / 1024).toFixed(1),
              position: pos,
              data: imgObj.data,
              frames: decoded.frames
            })
          } catch { }
        }
        imageItems.value = nextImages
      } else if (obj.image === undefined) {
        imageItems.value = []
      }

if (Array.isArray(obj.draw)) {
        drawItems.value = obj.draw.slice(0, 32).map((d, idx) => {
          const type = Object.keys(d)[0]
          const rawParams = Array.isArray(d[type]) ? [...d[type]] : []

          if (type === 'db' && Array.isArray(rawParams[4])) {
            rawParams[4] = rawParams[4].map(toUint24Color)
          } else if (type === 'dt' && typeof rawParams[2] === 'string') {
            rawParams[2] = sanitizeAsciiText(rawParams[2])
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
    } catch { }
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
      fontHeight: 10,
      charSpacing: 1,
      x: 0,
      y: 0,
      color: '#FFFFFF',
      align: 'left',
      valign: 'top',
      rect: [0, 0, 52, 16],
      positionMode: 'coord'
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
    snapshots.value.push({
      id: Date.now(),
      name: name || `方案 ${snapshots.value.length + 1}`,
      data: JSON.parse(JSON.stringify(payloadObject.value))
    })
  }

  const loadSnapshot = (snapshot) => {
    updateFromJson(JSON.stringify(snapshot.data))
  }

  const deleteSnapshot = (idx) => {
    snapshots.value.splice(idx, 1)
  }

  return {
    deviceIp,
    appName,
    transportMode,
    brightness,
    mqttWsUrl,
    mqttUsername,
    mqttPassword,
    mqttTopic,
    mqttStatus,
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