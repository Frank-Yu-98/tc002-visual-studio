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

export function drawCircle(buffer, xc, yc, r, color, filled = false) {
  r = Math.round(r)
  xc = Math.round(xc)
  yc = Math.round(yc)

  if (r < 0) return
  if (r === 0) {
    setPixel(buffer, xc, yc, color)
    return
  }

  if (filled) {
    drawFastHLine(buffer, xc - r, yc, 2 * r + 1, color)

    let f = 1 - r
    let ddF_x = 1
    let ddF_y = -2 * r
    let x = 0
    let y = r

    while (x < y) {
      if (f >= 0) {
        y--
        ddF_y += 2
        f += ddF_y
      }
      x++
      ddF_x += 2
      f += ddF_x

      drawFastHLine(buffer, xc - x, yc + y, 2 * x + 1, color)
      drawFastHLine(buffer, xc - x, yc - y, 2 * x + 1, color)
      drawFastHLine(buffer, xc - y, yc + x, 2 * y + 1, color)
      drawFastHLine(buffer, xc - y, yc - x, 2 * y + 1, color)
    }
  } else {
    let f = 1 - r
    let ddF_x = 1
    let ddF_y = -2 * r
    let x = 0
    let y = r

    setPixel(buffer, xc, yc + r, color)
    setPixel(buffer, xc, yc - r, color)
    setPixel(buffer, xc + r, yc, color)
    setPixel(buffer, xc - r, yc, color)

    while (x < y) {
      if (f >= 0) {
        y--
        ddF_y += 2
        f += ddF_y
      }
      x++
      ddF_x += 2
      f += ddF_x

      setPixel(buffer, xc + x, yc + y, color)
      setPixel(buffer, xc - x, yc + y, color)
      setPixel(buffer, xc + x, yc - y, color)
      setPixel(buffer, xc - x, yc - y, color)
      setPixel(buffer, xc + y, yc + x, color)
      setPixel(buffer, xc - y, yc + x, color)
      setPixel(buffer, xc + y, yc - x, color)
      setPixel(buffer, xc - y, yc - x, color)
    }
  }
}

/**
 * 渲染单个 text 元素（支持 2.0.0+ fontSize / display / speed 滚动与 ℃/℉ 实机行高基线对齐，同时向后兼容 1.x 旧格式）
 * @param {Array} buffer 52x16 色彩矩阵
 * @param {object} item 文本对象
 * @param {number} elapsedMs 动画已流逝毫秒数（用于 speed > 0 的超宽文本独立滚动）
 */
export function renderTextItem(buffer, item, elapsedMs = 0) {
  const content = String(item.content ?? '')
  if (!content) return

  // 字号解析顺序：合法 fontSize 优先 -> 回退合法 fontHeight -> 默认 big
  let fontSize = 'big'
  if (item.fontSize === 'small' || item.fontSize === 'big') {
    fontSize = item.fontSize
  } else if (item.fontHeight === 5) {
    fontSize = 'small'
  }
  const baseFontHeight = fontSize === 'small' ? 5 : 10

  const color = item.color || '#FFFFFF'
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

  // 2.0.0+ 规则：存在 display 字段时完全采用新布局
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
    // 兼容 1.x 旧格式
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

  // 2.0.0+ speed 独立滚动：仅当 speed > 0 且文本宽度超出矩形宽度且矩形宽高均为正数时滚动
  let scrollShift = 0
  if (speed > 0 && rw > 0 && rh > 0 && totalWidth > rw && elapsedMs > 0) {
    const movedPx = Math.floor(elapsedMs / speed)
    // 首帧从 startX 开始向左滚动；完全移出左侧后，后续每轮从矩形右侧 (rw) 进入并向左移出
    const firstPassDistance = startX + totalWidth
    if (movedPx < firstPassDistance) {
      scrollShift = -movedPx
    } else {
      const loopSpan = rw + totalWidth
      const loopOffset = (movedPx - firstPassDistance) % loopSpan
      scrollShift = (rw - startX) - loopOffset
    }
  }

  let curX = rx + startX + scrollShift
  const baseCurY = ry + startY

  for (let i = 0; i < specs.length; i++) {
    const { w, h, data } = specs[i]
    // 实机混排基线对齐：5号字含℃/℉(h=6)时普通字符(h=5)下移1行；10号字含℃/℉(h=11)时普通字符(h=10)下移1行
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
 * @param {object} payload 标准协议对象
 * @param {Array<Array<Array<string|null>>>} activeImageFrames 各个有效 image 项当前帧的二维像素矩阵
 * @param {number} elapsedMs 动画累计毫秒数（用于 text.speed 独立滚动预览）
 */
export function renderPayloadToBuffer(payload, activeImageFrames = [], elapsedMs = 0) {
  const buffer = createEmptyBuffer()
  if (!payload) return buffer

  // 1. 最底层：Image 图像层（PNG 透明像素为 null，自动跳过保留底层已绘制像素）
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
      renderTextItem(buffer, textItem, elapsedMs)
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