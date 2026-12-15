/**
 * 纯 JS 多帧 GIF89a 编码器（硬边像素放大，无外部依赖）
 * @param {Array<{ buffer: string[][], delayMs: number }>} frames
 * @param {number} scale 放大倍率（1 = 52x16, 16 = 832x256）
 * @returns {Blob}
 */
export function encodeFramesToGifBlob(frames, scale = 16) {
  const srcW = 52
  const srcH = 16
  const outW = srcW * scale
  const outH = srcH * scale

  // 1. 收集所有帧出现的颜色，构建全局调色板（最多 255 色 + 1 兜底）
  const colorMap = new Map()
  const paletteBytes = []

  const getColorIndex = (hex) => {
    const norm = (hex || '#000000').toUpperCase()
    if (colorMap.has(norm)) return colorMap.get(norm)
    if (colorMap.size >= 255) {
      // 超出 255 色时回退到最接近颜色（简化回退至首个颜色）
      return 0
    }
    const idx = colorMap.size
    colorMap.set(norm, idx)
    const num = parseInt(norm.slice(1), 16) || 0
    paletteBytes.push((num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff)
    return idx
  }

  // 确保纯黑在索引 0
  getColorIndex('#000000')

  // 预先扫描所有帧以固定全局调色板大小
  const indexedFrames = frames.map(({ buffer, delayMs }) => {
    const indices = new Uint8Array(outW * outH)
    for (let r = 0; r < srcH; r++) {
      for (let c = 0; c < srcW; c++) {
        const cIdx = getColorIndex(buffer[r]?.[c] || '#000000')
        // 硬边放大 scale x scale
        const startY = r * scale
        const startX = c * scale
        for (let dy = 0; dy < scale; dy++) {
          const rowOffset = (startY + dy) * outW + startX
          indices.fill(cIdx, rowOffset, rowOffset + scale)
        }
      }
    }
    return { indices, delayCs: Math.max(2, Math.round((delayMs || 50) / 10)) }
  })

  // 计算 2 的幂次调色板大小 (2 ~ 256)
  let colorBits = 1
  while ((1 << colorBits) < colorMap.size && colorBits < 8) {
    colorBits++
  }
  const paletteEntries = 1 << colorBits
  while (paletteBytes.length < paletteEntries * 3) {
    paletteBytes.push(0, 0, 0)
  }

  const minCodeSize = Math.max(2, colorBits)

  const encodeLzw = (indices) => {
    const clearCode = 1 << minCodeSize
    const endCode = clearCode + 1
    let codeSize = minCodeSize + 1
    let nextCode = endCode + 1
    const dict = new Map()

    let bitBuf = 0
    let bitLen = 0
    const out = []

    const writeCode = (code) => {
      bitBuf |= code << bitLen
      bitLen += codeSize
      while (bitLen >= 8) {
        out.push(bitBuf & 0xff)
        bitBuf >>= 8
        bitLen -= 8
      }
    }

    writeCode(clearCode)
    let w = indices[0]

    for (let i = 1; i < indices.length; i++) {
      const k = indices[i]
      const key = (w << 8) | k
      if (dict.has(key)) {
        w = dict.get(key)
      } else {
        writeCode(w)
        if (nextCode < 4096) {
          dict.set(key, nextCode++)
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++
          }
        } else {
          writeCode(clearCode)
          dict.clear()
          codeSize = minCodeSize + 1
          nextCode = endCode + 1
        }
        w = k
      }
    }

    writeCode(w)
    writeCode(endCode)
    if (bitLen > 0) out.push(bitBuf & 0xff)
    return out
  }

  const chunks = []
  // GIF89a Header + Logical Screen Descriptor
  const packed = 0x80 | ((colorBits - 1) << 4) | (colorBits - 1)
  chunks.push(
    new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
      outW & 0xff, (outW >> 8) & 0xff,
      outH & 0xff, (outH >> 8) & 0xff,
      packed, 0x00, 0x00
    ])
  )
  chunks.push(new Uint8Array(paletteBytes))

  // NETSCAPE2.0 无限循环扩展块
  chunks.push(
    new Uint8Array([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00
    ])
  )

  for (const frame of indexedFrames) {
    // Graphic Control Extension
    chunks.push(
      new Uint8Array([
        0x21, 0xf9, 0x04, 0x00,
        frame.delayCs & 0xff, (frame.delayCs >> 8) & 0xff,
        0x00, 0x00
      ])
    )
    // Image Descriptor
    chunks.push(
      new Uint8Array([
        0x2c, 0x00, 0x00, 0x00, 0x00,
        outW & 0xff, (outW >> 8) & 0xff,
        outH & 0xff, (outH >> 8) & 0xff,
        0x00, minCodeSize
      ])
    )
    const lzw = encodeLzw(frame.indices)
    for (let i = 0; i < lzw.length; i += 255) {
      const sub = lzw.slice(i, i + 255)
      chunks.push(new Uint8Array([sub.length, ...sub]))
    }
    chunks.push(new Uint8Array([0x00]))
  }

  chunks.push(new Uint8Array([0x3b]))
  return new Blob(chunks, { type: 'image/gif' })
}