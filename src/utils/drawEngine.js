import { getCharSpec } from './fontEngine.js'

export const SCREEN_COLS = 52
export const SCREEN_ROWS = 16

export function createEmptyBuffer() {
  return Array.from({ length: SCREEN_ROWS }, () => Array(SCREEN_COLS).fill(null))
}

export function setPixel(buffer, x, y, color) {
  if (x >= 0 && x < SCREEN_COLS && y >= 0 && y < SCREEN_ROWS) {
    buffer[y][x] = color
  }
}

function drawFastHLine(buffer, x, y, w, color) {
  if (y < 0 || y >= SCREEN_ROWS) return
  const startX = Math.max(0, x)
  const endX = Math.min(SCREEN_COLS, x + w)
  for (let curX = startX; curX < endX; curX++) {
    buffer[y][curX] = color
  }
}

export function drawLine(buffer, x0, y0, x1, y1, color) {
  const dx = Math.abs(x1 - x0)
  const dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy

  let curX = x0
  let curY = y0

  while (true) {
    setPixel(buffer, curX, curY, color)
    if (curX === x1 && curY === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      curX += sx
    }
    if (e2 < dx) {
      err += dx
      curY += sy
    }
  }
}

export function drawRect(buffer, x, y, w, h, color, filled = false) {
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const px = x + c
      const py = y + r
      if (filled || r === 0 || r === h - 1 || c === 0 || c === w - 1) {
        setPixel(buffer, px, py, color)
      }
    }
  }
}

/**
 * 1:1 复刻 TC002 固件底层绘圆算法
 * 空心圆 (dc) 与实心圆 (dfc) 共用同一套八分圆步进轮廓（d <= 0 时不减 y，d > 0 时 y--）
 */
export function drawCircle(buffer, xc, yc, r, color, filled = false) {
  r = Math.round(r)
  xc = Math.round(xc)
  yc = Math.round(yc)

  if (r < 0) return
  if (r === 0) {
    setPixel(buffer, xc, yc, color)
    return
  }

  let x = 0
  let y = r
  let d = 1 - r

  if (filled) {
    const maxSpanX = new Int32Array(r + 1)
    const recordSpan = (px, py) => {
      if (py >= 0 && py <= r && px > maxSpanX[py]) maxSpanX[py] = px
      if (px >= 0 && px <= r && py > maxSpanX[px]) maxSpanX[px] = py
    }

    while (x <= y) {
      recordSpan(x, y)
      if (d <= 0) {
        d += 2 * x + 3
      } else {
        d += 2 * (x - y) + 5
        y--
      }
      x++
    }

    for (let dy = -r; dy <= r; dy++) {
      const halfW = maxSpanX[Math.abs(dy)]
      drawFastHLine(buffer, xc - halfW, yc + dy, 2 * halfW + 1, color)
    }
    return
  }

  const plot8 = (px, py) => {
    setPixel(buffer, xc + px, yc + py, color)
    setPixel(buffer, xc - px, yc + py, color)
    setPixel(buffer, xc + px, yc - py, color)
    setPixel(buffer, xc - px, yc - py, color)
    setPixel(buffer, xc + py, yc + px, color)
    setPixel(buffer, xc - py, yc + px, color)
    setPixel(buffer, xc + py, yc - px, color)
    setPixel(buffer, xc - py, yc - px, color)
  }

  while (x <= y) {
    plot8(x, y)
    if (d <= 0) {
      d += 2 * x + 3
    } else {
      d += 2 * (x - y) + 5
      y--
    }
    x++
  }
}

// 解析单个文本项的布局与滚动度量参数
function resolveTextLayoutMetrics(item) {
  const content = String(item?.content ?? '')
  if (!content) return null

  let fontSize = 'big'
  if (item.fontSize === 'small' || item.fontSize === 'big') {
    fontSize = item.fontSize
  } else if (item.fontHeight === 5) {
    fontSize = 'small'
  }
  const baseFontHeight = fontSize === 'small' ? 5 : 10

  const charSpacing = item.charSpacing !== undefined ? item.charSpacing : 1
  const speed = typeof item.speed === 'number' && Number.isInteger(item.speed) && item.speed > 0 ? item.speed : 0

  let rx = 0
  let ry = 0
  let rw = 52
  let rh = 16
  let startX = 0
  let startY = 0

  const specs = []
  let totalWidth = 0
  let effectiveLineHeight = baseFontHeight

  for (let i = 0; i < content.length; i++) {
    const spec = getCharSpec(content[i], fontSize)
    specs.push(spec)
    totalWidth += spec.w
    if (spec.h > effectiveLineHeight) {
      effectiveLineHeight = spec.h
    }
    if (i < content.length - 1) {
      totalWidth += charSpacing
    }
  }

  if ('display' in item) {
    const disp = item.display && typeof item.display === 'object' && !Array.isArray(item.display) ? item.display : {}
    const r = disp.rect && typeof disp.rect === 'object' && !Array.isArray(disp.rect) ? disp.rect : {}

    rx = typeof r.x === 'number' && Number.isInteger(r.x) ? r.x : 0
    ry = typeof r.y === 'number' && Number.isInteger(r.y) ? r.y : 0
    rw = typeof r.w === 'number' && Number.isInteger(r.w) && r.w > 0 ? r.w : 52
    rh = typeof r.h === 'number' && Number.isInteger(r.h) && r.h > 0 ? r.h : 16

    if (typeof disp.horizontal === 'number' && Number.isInteger(disp.horizontal)) {
      startX = disp.horizontal
    } else if (disp.horizontal === 'center') {
      startX = Math.floor((rw - totalWidth) / 2)
    } else if (disp.horizontal === 'right') {
      startX = rw - totalWidth
    } else {
      startX = 0
    }

    if (typeof disp.vertical === 'number' && Number.isInteger(disp.vertical)) {
      startY = disp.vertical
    } else if (disp.vertical === 'middle') {
      startY = Math.floor((rh - effectiveLineHeight) / 2)
    } else if (disp.vertical === 'bottom') {
      startY = rh - effectiveLineHeight
    } else {
      startY = 0
    }
  } else {
    const rect = Array.isArray(item.rect) && item.rect.length === 4 ? item.rect : [0, 0, 52, 16]
    ;[rx, ry, rw, rh] = rect
    startX = item.x !== undefined ? item.x : -1000
    startY = item.y !== undefined ? item.y : -1000

    if (startX <= -999) {
      const align = item.align || 'left'
      if (align === 'center') {
        startX = Math.floor((rw - totalWidth) / 2)
      } else if (align === 'right') {
        startX = rw - totalWidth
      } else {
        startX = 0
      }
    }

    if (startY <= -999) {
      const valign = item.valign || 'top'
      if (valign === 'middle') {
        startY = Math.floor((rh - effectiveLineHeight) / 2)
      } else if (valign === 'bottom') {
        startY = rh - effectiveLineHeight
      } else {
        startY = 0
      }
    }
  }

  const isScrolling = speed > 0 && rw > 0 && rh > 0 && totalWidth > rw
  const enterToExitSpanPx = isScrolling ? (rw - 1) + totalWidth : 0

  return {
    content,
    color: item.color || '#FFFFFF',
    charSpacing,
    speed,
    rx,
    ry,
    rw,
    rh,
    startX,
    startY,
    specs,
    totalWidth,
    effectiveLineHeight,
    isScrolling,
    enterToExitSpanPx
  }
}

/**
 * 渲染单个 text 元素
 * @param {Array} buffer 52x16 色彩矩阵
 * @param {object} item 文本对象
 * @param {number} elapsedMs 动画已流逝毫秒数
 * @param {'device'|'enter-to-exit'} scrollMode
 */
export function renderTextItem(buffer, item, elapsedMs = 0, scrollMode = 'device') {
  const metrics = resolveTextLayoutMetrics(item)
  if (!metrics) return

  const {
    color,
    charSpacing,
    speed,
    rx,
    ry,
    rw,
    rh,
    startX,
    startY,
    specs,
    totalWidth,
    effectiveLineHeight,
    isScrolling
  } = metrics

  let curX = rx + startX

  if (isScrolling) {
    const movedPx = Math.max(0, Math.floor(elapsedMs / speed))
    if (scrollMode === 'enter-to-exit') {
      curX = rx + (rw - 1) - movedPx
    } else if (elapsedMs > 0) {
      const firstPassDistance = startX + totalWidth
      if (movedPx < firstPassDistance) {
        curX = rx + startX - movedPx
      } else {
        const loopSpan = rw + totalWidth
        const loopOffset = (movedPx - firstPassDistance) % loopSpan
        curX = rx + rw - loopOffset
      }
    }
  }

  const baseCurY = ry + startY

  for (let i = 0; i < specs.length; i++) {
    const { w, h, data } = specs[i]
    const charOffsetY = effectiveLineHeight - h
    const curY = baseCurY + charOffsetY

    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (data[r * w + c] === 1) {
          const px = curX + c
          const py = curY + r
          if (px >= rx && px < rx + rw && py >= ry && py < ry + rh) {
            setPixel(buffer, px, py, color)
          }
        }
      }
    }
    curX += w + charSpacing
  }
}

/**
 * 渲染完整 Payload 到 52x16 色彩缓冲区
 * 硬件实机渲染顺序：1. Image (最底层) -> 2. Text (中层) -> 3. Draw (最顶层)
 */
export function renderPayloadToBuffer(payload, activeImageFrames = [], elapsedMs = 0, scrollMode = 'device') {
  const buffer = createEmptyBuffer()
  if (!payload) return buffer

  // 1. 最底层：Image 图像层
  if (Array.isArray(payload.image)) {
    payload.image.forEach((imgItem, idx) => {
      const pos = Array.isArray(imgItem.position) ? imgItem.position : [0, 0]
      const [startX, startY] = pos
      const frameMatrix = activeImageFrames[idx]

      if (Array.isArray(frameMatrix)) {
        for (let r = 0; r < frameMatrix.length; r++) {
          const rowPixels = frameMatrix[r]
          if (!Array.isArray(rowPixels)) continue
          for (let c = 0; c < rowPixels.length; c++) {
            const hexColor = rowPixels[c]
            if (hexColor) {
              setPixel(buffer, startX + c, startY + r, hexColor)
            }
          }
        }
      }
    })
  }

  // 2. 中间层：Text 文本图层
  if (Array.isArray(payload.text)) {
    for (const textItem of payload.text) {
      renderTextItem(buffer, textItem, elapsedMs, scrollMode)
    }
  }

  // 3. 最顶层：Draw 几何绘图指令
  if (Array.isArray(payload.draw)) {
    for (const cmd of payload.draw) {
      if (cmd.dp) {
        const [x, y, color] = cmd.dp
        setPixel(buffer, x, y, color)
      } else if (cmd.dl) {
        const [x0, y0, x1, y1, color] = cmd.dl
        drawLine(buffer, x0, y0, x1, y1, color)
      } else if (cmd.dr) {
        const [x, y, w, h, color] = cmd.dr
        drawRect(buffer, x, y, w, h, color, false)
      } else if (cmd.df) {
        const [x, y, w, h, color] = cmd.df
        drawRect(buffer, x, y, w, h, color, true)
      } else if (cmd.dc) {
        const [x, y, r, color] = cmd.dc
        drawCircle(buffer, x, y, r, color, false)
      } else if (cmd.dfc) {
        const [x, y, r, color] = cmd.dfc
        drawCircle(buffer, x, y, r, color, true)
      } else if (cmd.dt) {
        const [x, y, text, color] = cmd.dt
        renderTextItem(buffer, {
          content: text,
          fontSize: 'big',
          display: {
            rect: { x: 0, y: 0, w: 52, h: 16 },
            horizontal: x,
            vertical: y
          },
          color
        })
      } else if (cmd.db) {
        const [x, y, w, h, bmp] = cmd.db
        if (Array.isArray(bmp)) {
          for (let r = 0; r < h; r++) {
            for (let c = 0; c < w; c++) {
              const val = bmp[r * w + c]
              if (val !== undefined && val !== null) {
                const hex = '#' + (val & 0xFFFFFF).toString(16).padStart(6, '0')
                setPixel(buffer, x + c, y + r, hex)
              }
            }
          }
        }
      }
    }
  }

  return buffer
}

export function exportBufferToPng(buffer, scale = 16) {
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN_COLS * scale
  canvas.height = SCREEN_ROWS * scale
  const ctx = canvas.getContext('2d')

  ctx.imageSmoothingEnabled = false

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  for (let r = 0; r < SCREEN_ROWS; r++) {
    for (let c = 0; c < SCREEN_COLS; c++) {
      const color = buffer?.[r]?.[c]
      if (color && color.toLowerCase() !== '#000000' && color.toLowerCase() !== '#000') {
        ctx.fillStyle = color
        ctx.fillRect(c * scale, r * scale, scale, scale)
      }
    }
  }

  return canvas.toDataURL('image/png')
}

// 根据累计时间片取得当前各图像层的有效帧
function getImageFramesAtElapsed(visibleImages, elapsed) {
  return visibleImages.map((img) => {
    if (!Array.isArray(img.frames) || img.frames.length === 0) return null
    if (img.frames.length === 1) return img.frames[0].pixels
    const cycle = img.frames.reduce((sum, f) => sum + (Number(f.delay) > 0 ? Number(f.delay) : 100), 0)
    let t = elapsed % cycle
    for (const f of img.frames) {
      const d = Number(f.delay) > 0 ? Number(f.delay) : 100
      if (t < d) return f.pixels
      t -= d
    }
    return img.frames[0].pixels
  })
}

/**
 * 采样动态帧序列（供动态 GIF 与 PNG 序列共用）
 */
export function sampleAnimationFrames(payload, imageItems = [], defaultStepMs = 50, maxFrames = 600) {
  const visibleImages = imageItems.filter((item) => item.visible && item.data)

  const texts = Array.isArray(payload?.text) ? payload.text : []
  const scrollingMetrics = texts
    .map((t) => resolveTextLayoutMetrics(t))
    .filter((m) => m && m.isScrolling)

  if (scrollingMetrics.length > 0) {
    const stepMs = Math.min(...scrollingMetrics.map((m) => m.speed))
    const totalDurationMs = Math.max(...scrollingMetrics.map((m) => m.enterToExitSpanPx * m.speed))
    const totalSteps = Math.min(maxFrames - 1, Math.max(1, Math.ceil(totalDurationMs / stepMs)))
    const sampled = []

    for (let i = 0; i <= totalSteps; i++) {
      const elapsed = i === totalSteps ? totalDurationMs : i * stepMs
      const currentImageFrames = getImageFramesAtElapsed(visibleImages, elapsed)
      sampled.push({
        buffer: renderPayloadToBuffer(payload, currentImageFrames, elapsed, 'enter-to-exit'),
        delayMs: stepMs
      })
    }

    return sampled
  }

  let maxGifCycleMs = 0
  for (const img of visibleImages) {
    if (Array.isArray(img.frames) && img.frames.length > 1) {
      const cycle = img.frames.reduce((sum, f) => sum + (Number(f.delay) > 0 ? Number(f.delay) : 100), 0)
      if (cycle > maxGifCycleMs) maxGifCycleMs = cycle
    }
  }

  if (maxGifCycleMs > 0) {
    const sampled = []
    for (let elapsed = 0; elapsed < maxGifCycleMs && sampled.length < maxFrames; elapsed += defaultStepMs) {
      const currentImageFrames = getImageFramesAtElapsed(visibleImages, elapsed)
      sampled.push({
        buffer: renderPayloadToBuffer(payload, currentImageFrames, 0, 'device'),
        delayMs: defaultStepMs
      })
    }
    return sampled
  }

  const singleFrames = visibleImages.map((img) => img.frames?.[0]?.pixels || null)
  return [{ buffer: renderPayloadToBuffer(payload, singleFrames, 0, 'device'), delayMs: 1000 }]
}