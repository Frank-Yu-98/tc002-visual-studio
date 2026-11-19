<template>
  <div class="canvas-wrapper">
    <canvas
      ref="canvasRef"
      :width="CANVAS_WIDTH"
      :height="CANVAS_HEIGHT"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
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

const emit = defineEmits(['hover-coord', 'select-coord', 'draw-pixel'])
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
const isMouseDown = ref(false)

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius)
  } else {
    const r = Math.min(radius, width / 2, height / 2)
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + width, y, x + width, y + height, r)
    ctx.arcTo(x + width, y + height, x, y + height, r)
    ctx.arcTo(x, y + height, x, y, r)
    ctx.arcTo(x, y + width, y, r)
    ctx.closePath()
  }
}

const render = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = PADDING + c * (LED_SIZE + LED_GAP)
      const y = PADDING + r * (LED_SIZE + LED_GAP)

      const activeColor = props.pixelBuffer?.[r]?.[c]
      // 判定是否点亮：非空且不是纯黑色 (#000000 / #000)
      const isLit = activeColor &&
        activeColor.toLowerCase() !== '#000000' &&
        activeColor.toLowerCase() !== '#000'

      if (isLit) {
        // 激活点亮像素点
        ctx.fillStyle = activeColor
        drawRoundedRect(ctx, x, y, LED_SIZE, LED_SIZE, 2)
        ctx.fill()

        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
        drawRoundedRect(ctx, x + 3, y + 3, LED_SIZE - 6, LED_SIZE - 6, 1)
        ctx.fill()
      } else {
        // 未点亮或纯黑：统一还原硬件熄灭槽位
        ctx.fillStyle = '#121318'
        drawRoundedRect(ctx, x, y, LED_SIZE, LED_SIZE, 2)
        ctx.fill()

        ctx.fillStyle = '#08090b'
        drawRoundedRect(ctx, x + 2, y + 2, LED_SIZE - 4, LED_SIZE - 4, 1)
        ctx.fill()
      }

      if (hoveredCell.value && hoveredCell.value.x === c && hoveredCell.value.y === r) {
        ctx.save()
        ctx.strokeStyle = store.editingDbIndex !== null ? '#ff0055' : '#00f2ff'
        ctx.lineWidth = 1.5
        ctx.strokeRect(x - 1, y - 1, LED_SIZE + 2, LED_SIZE + 2)
        ctx.restore()
      }
    }
  }

  if (store.editingDbIndex !== null && store.drawItems[store.editingDbIndex]) {
    const dbItem = store.drawItems[store.editingDbIndex]
    const [dbX, dbY, dbW, dbH] = dbItem.params
    drawHighlightBox(ctx, dbX, dbY, dbW, dbH, '#ff0055', [6, 4])
  }

  if (store.hoveredItem) {
    const { type, index } = store.hoveredItem
    if (type === 'text' && store.textItems[index]) {
      const item = store.textItems[index]
      const [rx, ry, rw, rh] = item.rect || [0, 0, 52, 16]
      drawHighlightBox(ctx, rx, ry, rw, rh, '#00f2ff', [4, 3])
    } else if (type === 'draw' && store.drawItems[index]) {
      const item = store.drawItems[index]
      if (item.type === 'dr' || item.type === 'df' || item.type === 'db') {
        const [x, y, w, h] = item.params
        drawHighlightBox(ctx, x, y, w, h, '#ffaa00', [4, 3])
      } else if (item.type === 'dp') {
        const [x, y] = item.params
        drawHighlightBox(ctx, x, y, 1, 1, '#ffaa00', [4, 3])
      } else if (item.type === 'dl') {
        const [x0, y0, x1, y1] = item.params
        const minX = Math.min(x0, x1)
        const minY = Math.min(y0, y1)
        const w = Math.abs(x1 - x0) + 1
        const h = Math.abs(y1 - y0) + 1
        drawHighlightBox(ctx, minX, minY, w, h, '#ffaa00', [4, 3])
      } else if (item.type === 'dc' || item.type === 'dfc') {
        const [cx, cy, r] = item.params
        const minX = cx - r
        const minY = cy - r
        const side = 2 * r + 1
        drawHighlightBox(ctx, minX, minY, side, side, '#ffaa00', [4, 3])
      }
    }
  }
}

const drawHighlightBox = (ctx, col, row, w, h, color, dash = [4, 3]) => {
  const x = PADDING + col * (LED_SIZE + LED_GAP) - 2
  const y = PADDING + row * (LED_SIZE + LED_GAP) - 2
  const boxW = w * (LED_SIZE + LED_GAP) - LED_GAP + 4
  const boxH = h * (LED_SIZE + LED_GAP) - LED_GAP + 4

  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.setLineDash(dash)
  ctx.strokeRect(x, y, boxW, boxH)
  ctx.restore()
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

const handleMouseDown = (e) => {
  isMouseDown.value = true
  const cell = getCellFromEvent(e)
  if (cell && store.editingDbIndex !== null) {
    emit('draw-pixel', cell)
  }
}

const handleMouseMove = (e) => {
  const cell = getCellFromEvent(e)
  hoveredCell.value = cell
  emit('hover-coord', cell)

  if (isMouseDown.value && cell && store.editingDbIndex !== null) {
    emit('draw-pixel', cell)
  }
  render()
}

const handleMouseUp = () => {
  isMouseDown.value = false
}

const handleMouseLeave = () => {
  isMouseDown.value = false
  hoveredCell.value = null
  emit('hover-coord', null)
  render()
}

const handleClick = (e) => {
  const cell = getCellFromEvent(e)
  if (!cell) return
  if (store.pickTarget !== null) {
    emit('select-coord', cell)
  } else if (store.editingDbIndex === null) {
    emit('select-coord', cell)
  }
}

watch([() => props.pixelBuffer, () => store.hoveredItem, () => store.editingDbIndex], () => {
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