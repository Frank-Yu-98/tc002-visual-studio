<template>
  <div class="canvas-wrapper">
    <canvas
      ref="canvasRef"
      :width="CANVAS_WIDTH"
      :height="CANVAS_HEIGHT"
      @mousemove="handleMouseMove"
      @mouseleave="handleMouseLeave"
      @click="handleClick"
    ></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useDeviceStore } from '../stores/deviceStore.js'

const props = defineProps({
  pixelBuffer: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['hover-coord', 'select-coord'])
const store = useDeviceStore()

const COLS = 52
const ROWS = 16
const LED_SIZE = 14
const LED_GAP = 3
const PADDING = 6

const CANVAS_WIDTH = COLS * LED_SIZE + (COLS - 1) * LED_GAP + PADDING * 2
const CANVAS_HEIGHT = ROWS * LED_SIZE + (ROWS - 1) * LED_GAP + PADDING * 2

const canvasRef = ref(null)
const hoveredCell = ref(null)

const render = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')

  // 纯黑背景
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // 1. 绘制 LED 像素点
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = PADDING + c * (LED_SIZE + LED_GAP)
      const y = PADDING + r * (LED_SIZE + LED_GAP)

      const activeColor = props.pixelBuffer?.[r]?.[c]

      if (activeColor) {
        ctx.save()
        ctx.shadowColor = activeColor
        ctx.shadowBlur = 8
        ctx.fillStyle = activeColor
        drawRoundedRect(ctx, x, y, LED_SIZE, LED_SIZE, 3)
        ctx.fill()
        ctx.restore()

        ctx.fillStyle = activeColor
        drawRoundedRect(ctx, x, y, LED_SIZE, LED_SIZE, 3)
        ctx.fill()
      } else {
        ctx.fillStyle = '#0f1013'
        drawRoundedRect(ctx, x, y, LED_SIZE, LED_SIZE, 3)
        ctx.fill()

        ctx.fillStyle = '#070709'
        drawRoundedRect(ctx, x + 2, y + 2, LED_SIZE - 4, LED_SIZE - 4, 2)
        ctx.fill()
      }

      // 悬停单元格边框
      if (hoveredCell.value && hoveredCell.value.x === c && hoveredCell.value.y === r) {
        ctx.save()
        ctx.strokeStyle = '#00f2ff'
        ctx.lineWidth = 1.5
        ctx.strokeRect(x - 1, y - 1, LED_SIZE + 2, LED_SIZE + 2)
        ctx.restore()
      }
    }
  }

  // 2. 绘制左侧聚焦项的边界辅助线
  if (store.hoveredItem) {
    const { type, index } = store.hoveredItem
    if (type === 'text' && store.textItems[index]) {
      const item = store.textItems[index]
      const [rx, ry, rw, rh] = item.rect || [0, 0, 52, 16]
      drawHighlightBox(ctx, rx, ry, rw, rh, '#00f2ff')
    } else if (type === 'draw' && store.drawItems[index]) {
      const item = store.drawItems[index]
      if (item.type === 'dr' || item.type === 'df') {
        const [x, y, w, h] = item.params
        drawHighlightBox(ctx, x, y, w, h, '#ffaa00')
      }
    }
  }
}

const drawHighlightBox = (ctx, col, row, w, h, color) => {
  const x = PADDING + col * (LED_SIZE + LED_GAP) - 2
  const y = PADDING + row * (LED_SIZE + LED_GAP) - 2
  const boxW = w * (LED_SIZE + LED_GAP) - LED_GAP + 4
  const boxH = h * (LED_SIZE + LED_GAP) - LED_GAP + 4

  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.setLineDash([4, 3])
  ctx.strokeRect(x, y, boxW, boxH)
  ctx.restore()
}

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x + radius, y)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

const getCellFromEvent = (e) => {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()

  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height

  const mouseX = (e.clientX - rect.left) * scaleX - PADDING
  const mouseY = (e.clientY - rect.top) * scaleY - PADDING

  if (mouseX < 0 || mouseY < 0) return null

  const col = Math.floor(mouseX / (LED_SIZE + LED_GAP))
  const row = Math.floor(mouseY / (LED_SIZE + LED_GAP))

  if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
    return { x: col, y: row }
  }
  return null
}

const handleMouseMove = (e) => {
  const cell = getCellFromEvent(e)
  hoveredCell.value = cell
  emit('hover-coord', cell)
  render()
}

const handleMouseLeave = () => {
  hoveredCell.value = null
  emit('hover-coord', null)
  render()
}

const handleClick = (e) => {
  const cell = getCellFromEvent(e)
  if (cell) {
    emit('select-coord', cell)
  }
}

watch([() => props.pixelBuffer, () => store.hoveredItem], () => {
  render()
}, { deep: true })

onMounted(() => {
  render()
})
</script>

<style scoped>
.canvas-wrapper {
  width: 100%;
  display: flex;
}

canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 52 / 16;
  background: #000000;
  cursor: crosshair;
}
</style>