import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

const STORAGE_KEYS = {
  SETTINGS: 'ulanzi_device_settings',
  TEXT_ITEMS: 'ulanzi_text_items',
  DRAW_ITEMS: 'ulanzi_draw_items',
  SNAPSHOTS: 'ulanzi_snapshots'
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
    console.error(`Failed to save ${key} to localStorage:`, e)
  }
}

// 格式化 JSON，将基本类型的短数组（如 rect、dp、dl 等）折叠为单行
export function stringifyCompact(obj, indent = 2) {
  const jsonStr = JSON.stringify(obj, null, indent)
  if (!jsonStr) return ''

  // 匹配多行展开的纯基础类型数组并折叠为单行: [ 0,\n 0,\n 52,\n 16\n ] -> [0, 0, 52, 16]
  return jsonStr.replace(/\[\s*([^{}[\]]+?)\s*\]/g, (match, content) => {
    // 过滤换行并将多个连续空格收敛为单空格
    const compact = content
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
      .join(' ')
    return `[${compact}]`
  })
}

export const useDeviceStore = defineStore('device', () => {
  const savedSettings = loadFromStorage(STORAGE_KEYS.SETTINGS, {})

  const deviceIp = ref(savedSettings.deviceIp ?? '192.168.1.100')
  const appName = ref(savedSettings.appName ?? 'debugApp')
  const transportMode = ref(savedSettings.transportMode ?? 'http')
  const brightness = ref(savedSettings.brightness ?? 60)

  const mqttWsUrl = ref(savedSettings.mqttWsUrl ?? 'ws://192.168.1.10:8083/mqtt')
  const mqttUsername = ref(savedSettings.mqttUsername ?? '')
  const mqttPassword = ref(savedSettings.mqttPassword ?? '')
  const mqttTopic = ref(savedSettings.mqttTopic ?? 'ulanzi_xxxx/custom/debugApp')
  const mqttStatus = ref('disconnected')

  const pickTarget = ref(null)
  const hoveredItem = ref(null)
  const editingDbIndex = ref(null)
  const dbBrushColor = ref('#FF0055')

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
    [deviceIp, appName, transportMode, brightness, mqttWsUrl, mqttUsername, mqttPassword, mqttTopic],
    () => {
      saveToStorage(STORAGE_KEYS.SETTINGS, {
        deviceIp: deviceIp.value,
        appName: appName.value,
        transportMode: transportMode.value,
        brightness: brightness.value,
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
  watch(snapshots, (val) => saveToStorage(STORAGE_KEYS.SNAPSHOTS, val), { deep: true })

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

    const activeDraws = drawItems.value
      .filter((item) => item.visible)
      .map((item) => ({ [item.type]: item.params }))

    if (activeDraws.length > 0) payload.draw = activeDraws

    return payload
  })

  // 使用紧凑模式生成单行数组的 JSON 文本
  const jsonString = computed(() => {
    return stringifyCompact(payloadObject.value, 2)
  })

  const updateFromJson = (newJsonStr) => {
    try {
      const obj = JSON.parse(newJsonStr)
      if (Array.isArray(obj.text)) {
        textItems.value = obj.text.map((t, idx) => {
          const isAlign = (t.x !== undefined && t.x <= -999) || (t.y !== undefined && t.y <= -999)
          return {
            id: Date.now() + idx,
            visible: true,
            content: t.content || '',
            fontHeight: t.fontHeight || 10,
            charSpacing: t.charSpacing !== undefined ? t.charSpacing : 1,
            x: isAlign ? 0 : (t.x || 0),
            y: isAlign ? 0 : (t.y || 0),
            color: t.color || '#FFFFFF',
            align: t.align || 'left',
            valign: t.valign || 'top',
            rect: t.rect || [0, 0, 52, 16],
            positionMode: isAlign ? 'align' : 'coord'
          }
        })
      }

      if (Array.isArray(obj.draw)) {
        drawItems.value = obj.draw.map((d, idx) => {
          const type = Object.keys(d)[0]
          return {
            id: Date.now() + 1000 + idx,
            visible: true,
            type,
            params: d[type]
          }
        })
      }
    } catch {}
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
        params = [
          0,
          0,
          8,
          8,
          new Array(64).fill(0x000000)
        ]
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
    textItems,
    drawItems,
    snapshots,
    payloadObject,
    jsonString,
    updateFromJson,
    addTextItem,
    removeTextItem,
    moveTextItem,
    addDrawItem,
    removeDrawItem,
    moveDrawItem,
    saveSnapshot,
    loadSnapshot,
    deleteSnapshot
  }
})