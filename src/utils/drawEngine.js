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

// 快速绘制水平扫描线（填充矩形与实心圆基础）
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

// 基于 Adafruit_GFX 标准算法的空心圆与实心圆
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
    // 1. 实心圆：中心线
    drawFastHLine(buffer, xc - r, yc, 2 * r + 1, color)

    // 2. 逐行扫描辅助计算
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
    // 空心圆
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

export function renderTextItem(buffer, item) {
  const content = String(item.content ?? '')
  if (!content) return

  const fontHeight = item.fontHeight === 5 ? 5 : 10
  const color = item.color || '#FFFFFF'
  const charSpacing = item.charSpacing !== undefined ? item.charSpacing : 1
  const rect = item.rect || [0, 0, 52, 16]
  const [rx, ry, rw, rh] = rect

  const specs = []
  let totalWidth = 0
  for (let i = 0; i < content.length; i++) {
    const spec = getCharSpec(content[i], fontHeight)
    specs.push(spec)
    totalWidth += spec.w
    if (i < content.length - 1) {
      totalWidth += charSpacing
    }
  }

  let startX = item.x !== undefined ? item.x : -1000
  let startY = item.y !== undefined ? item.y : -1000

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
      startY = Math.floor((rh - fontHeight) / 2)
    } else if (valign === 'bottom') {
      startY = rh - fontHeight
    } else {
      startY = 0
    }
  }

  let curX = rx + startX
  const curY = ry + startY

  for (let i = 0; i < specs.length; i++) {
    const { w, h, data } = specs[i]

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

export function renderPayloadToBuffer(payload) {
  const buffer = createEmptyBuffer()
  if (!payload) return buffer

  // 1. 优先绘制 text 文本图层（硬件底层渲染）
  if (Array.isArray(payload.text)) {
    for (const textItem of payload.text) {
      renderTextItem(buffer, textItem)
    }
  }

  // 2. 后绘制 draw 几何绘图指令（覆盖在文字上方）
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
          fontHeight: 10,
          x,
          y,
          color,
          rect: [0, 0, 52, 16]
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


/**
 * 将 52x16 像素色彩缓冲矩阵导出为纯净 PNG
 * @param {Array<Array<string|null>>} buffer 52x16 像素色彩矩阵
 * @param {number} scale 放大倍率（1 = 52x16 原始点阵，16 = 832x256 高清纹理）
 * @returns {string} PNG DataURL
 */
export function exportBufferToPng(buffer, scale = 16) {
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN_COLS * scale
  canvas.height = SCREEN_ROWS * scale
  const ctx = canvas.getContext('2d')

  // 关闭图像平滑，保证严格像素级硬边
  ctx.imageSmoothingEnabled = false

  // 纯黑底色打底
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