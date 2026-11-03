import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useDeviceStore = defineStore('device', () => {
  // 通信配置
  const transportMode = ref('http')
  const deviceIp = ref('')
  const appName = ref('debugApp')
  const brightness = ref(50)

  // MQTT 配置
  const mqttWsUrl = ref('ws://192.168.1.100:8083/mqtt')
  const mqttTopic = ref('ulanzi_xxxx/custom/debugApp')
  const mqttStatus = ref('disconnected')

  // 高亮聚焦项与取点目标
  const hoveredItem = ref(null) // { type: 'text' | 'draw', index: number }
  const pickTarget = ref(null)

  // 核心 Payload 状态（增加 visible 属性辅助调试）
  const textItems = ref([
    {
      id: 1,
      visible: true,
      content: '12:45',
      fontHeight: 10,
      x: 2,
      y: 1,
      color: '#00F2FF',
      align: 'left',
      valign: 'top',
      rect: [0, 0, 52, 16],
      charSpacing: 1
    },
    {
      id: 2,
      visible: true,
      content: 'CPU',
      fontHeight: 5,
      x: 34,
      y: 2,
      color: '#FFAA00',
      align: 'left',
      valign: 'top',
      rect: [0, 0, 52, 16],
      charSpacing: 1
    }
  ])

  const drawItems = ref([
    { id: 1, visible: true, type: 'dl', params: [31, 2, 31, 13, '#222226'] },
    { id: 2, visible: true, type: 'df', params: [0, 15, 52, 1, '#111116'] },
    { id: 3, visible: true, type: 'df', params: [0, 15, 38, 1, '#00FF66'] }
  ])

  // 本地草稿快照列表
  const snapshots = ref(JSON.parse(localStorage.getItem('tc002_snapshots') || '[]'))

  // 纯净导出的 Payload 对象（过滤掉 visible 为 false 的项目）
  const payloadObject = computed(() => {
    const payload = {}

    const activeTexts = textItems.value.filter(t => t.visible)
    if (activeTexts.length > 0) {
      payload.text = activeTexts.map(item => {
        const obj = {
          content: item.content,
          fontHeight: item.fontHeight,
          color: item.color,
          rect: item.rect,
          charSpacing: item.charSpacing
        }
        if (item.x !== undefined && item.x !== null) obj.x = item.x
        if (item.y !== undefined && item.y !== null) obj.y = item.y
        if (item.align) obj.align = item.align
        if (item.valign) obj.valign = item.valign
        return obj
      })
    }

    const activeDraws = drawItems.value.filter(d => d.visible)
    if (activeDraws.length > 0) {
      payload.draw = activeDraws.map(item => ({
        [item.type]: [...item.params]
      }))
    }

    return payload
  })

  const jsonString = computed(() => {
    return JSON.stringify(payloadObject.value, null, 2)
  })

  // 文本项操作
  function addTextItem() {
    textItems.value.push({
      id: Date.now() + Math.random(),
      visible: true,
      content: 'TEXT',
      fontHeight: 5,
      x: 0,
      y: 0,
      color: '#FFFFFF',
      align: 'left',
      valign: 'top',
      rect: [0, 0, 52, 16],
      charSpacing: 1
    })
  }

  function removeTextItem(index) {
    textItems.value.splice(index, 1)
  }

  function moveTextItem(index, direction) {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= textItems.value.length) return
    const temp = textItems.value[index]
    textItems.value[index] = textItems.value[targetIdx]
    textItems.value[targetIdx] = temp
  }

  // 绘图指令操作
  function addDrawItem(type = 'dp') {
    let defaultParams = []
    switch (type) {
      case 'dp': defaultParams = [0, 0, '#FFFFFF']; break
      case 'dl': defaultParams = [0, 0, 10, 10, '#FFFFFF']; break
      case 'dr':
      case 'df': defaultParams = [0, 0, 8, 8, '#FFFFFF']; break
      case 'dc':
      case 'dfc': defaultParams = [5, 5, 4, '#FFFFFF']; break
    }
    drawItems.value.push({
      id: Date.now() + Math.random(),
      visible: true,
      type,
      params: defaultParams
    })
  }

  function removeDrawItem(index) {
    drawItems.value.splice(index, 1)
  }

  function moveDrawItem(index, direction) {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= drawItems.value.length) return
    const temp = drawItems.value[index]
    drawItems.value[index] = drawItems.value[targetIdx]
    drawItems.value[targetIdx] = temp
  }

  // 草稿快照保存与载入
  function saveSnapshot(name = '草稿') {
    snapshots.value.unshift({
      id: Date.now(),
      name: `${name} (${new Date().toLocaleTimeString()})`,
      payload: JSON.parse(JSON.stringify(payloadObject.value))
    })
    if (snapshots.value.length > 10) snapshots.value.pop()
    localStorage.setItem('tc002_snapshots', JSON.stringify(snapshots.value))
  }

  function loadSnapshot(snapshot) {
    updateFromJson(JSON.stringify(snapshot.payload))
  }

  function deleteSnapshot(index) {
    snapshots.value.splice(index, 1)
    localStorage.setItem('tc002_snapshots', JSON.stringify(snapshots.value))
  }

  // 从 JSON 字符串同步状态
  function updateFromJson(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr)
      if (typeof parsed !== 'object' || parsed === null) return false

      if (Array.isArray(parsed.text)) {
        textItems.value = parsed.text.map((t, idx) => ({
          id: Date.now() + idx,
          visible: true,
          content: t.content || '',
          fontHeight: t.fontHeight === 5 ? 5 : 10,
          x: t.x ?? -1000,
          y: t.y ?? -1000,
          color: t.color || '#FFFFFF',
          align: t.align || 'left',
          valign: t.valign || 'top',
          rect: t.rect || [0, 0, 52, 16],
          charSpacing: t.charSpacing ?? 1
        }))
      } else {
        textItems.value = []
      }

      if (Array.isArray(parsed.draw)) {
        drawItems.value = parsed.draw.map((d, idx) => {
          const type = Object.keys(d)[0]
          return {
            id: Date.now() + idx,
            visible: true,
            type,
            params: [...d[type]]
          }
        })
      } else {
        drawItems.value = []
      }

      return true
    } catch {
      return false
    }
  }

  return {
    transportMode,
    deviceIp,
    appName,
    brightness,
    mqttWsUrl,
    mqttTopic,
    mqttStatus,
    hoveredItem,
    pickTarget,
    textItems,
    drawItems,
    snapshots,
    payloadObject,
    jsonString,
    addTextItem,
    removeTextItem,
    moveTextItem,
    addDrawItem,
    removeDrawItem,
    moveDrawItem,
    saveSnapshot,
    loadSnapshot,
    deleteSnapshot,
    updateFromJson
  }
})