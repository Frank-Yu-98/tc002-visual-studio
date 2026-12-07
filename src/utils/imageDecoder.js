/**
 * 图像与 GIF 多帧光栅化解析器
 * 内置纯 JS GIF87a/89a 二进制解码器（支持局域网 HTTP 非安全上下文），PNG / JPEG 走离屏 Canvas 提取
 * 严格遵循 TC002 2.0.0+ 协议：不缩放、左上角对齐、PNG 透明区域跳过绘制保留底层内容
 */

// 将 CanvasRenderingContext2D 提取为二维颜色矩阵 (#RRGGBB 或 null)
function extractBufferFromCtx(ctx, w, h) {
  const imgData = ctx.getImageData(0, 0, w, h).data
  const pixels = Array.from({ length: h }, () => Array(w).fill(null))

  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const idx = (r * w + c) * 4
      const red = imgData[idx]
      const green = imgData[idx + 1]
      const blue = imgData[idx + 2]
      const alpha = imgData[idx + 3]

      // 2.0.0+ 规范：PNG 透明区域跳过绘制，保留此前已绘制的内容
      if (alpha < 128) {
        pixels[r][c] = null
      } else {
        const hex =
          '#' +
          red.toString(16).padStart(2, '0') +
          green.toString(16).padStart(2, '0') +
          blue.toString(16).padStart(2, '0')
        pixels[r][c] = hex
      }
    }
  }
  return pixels
}

// 解析静态图片 (PNG / JPEG)
function decodeStaticImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const w = img.naturalWidth || img.width
      const h = img.naturalHeight || img.height
      if (w > 512 || h > 512) {
        reject(new Error(`静态图尺寸 (${w}×${h}) 超出官方上限 512×512`))
        return
      }

      const cropW = Math.min(w, 52)
      const cropH = Math.min(h, 16)
      const canvas = document.createElement('canvas')
      canvas.width = cropW
      canvas.height = cropH
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, cropW, cropH)
      ctx.drawImage(img, 0, 0)

      const framePixels = extractBufferFromCtx(ctx, cropW, cropH)
      const isJpeg = dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')

      resolve({
        isGif: false,
        mime: isJpeg ? 'image/jpeg' : 'image/png',
        width: w,
        height: h,
        frameCount: 1,
        frames: [{ pixels: framePixels, delay: 1000 }]
      })
    }
    img.onerror = () => reject(new Error('无法解码该静态图像'))
    img.src = dataUrl
  })
}

// DataURL 转 Uint8Array
function dataUrlToUint8Array(dataUrl) {
  const commaIdx = dataUrl.indexOf(',')
  if (commaIdx === -1) throw new Error('无效的 Data URL')
  const meta = dataUrl.slice(0, commaIdx)
  const body = dataUrl.slice(commaIdx + 1)
  if (meta.includes(';base64')) {
    const binary = atob(body)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  }
  const decoded = decodeURIComponent(body)
  const bytes = new Uint8Array(decoded.length)
  for (let i = 0; i < decoded.length; i++) {
    bytes[i] = decoded.charCodeAt(i)
  }
  return bytes
}

// GIF LZW 变长码解码
function decodeGifLzw(minCodeSize, data, expectedPixels) {
  const clearCode = 1 << minCodeSize
  const eoiCode = clearCode + 1
  let codeSize = minCodeSize + 1
  let nextCode = eoiCode + 1

  const prefix = new Int32Array(4096)
  const suffix = new Uint8Array(4096)
  const stack = new Uint8Array(4097)

  for (let i = 0; i < clearCode; i++) {
    suffix[i] = i
  }

  const out = new Uint8Array(expectedPixels)
  let outPos = 0

  let bitBuf = 0
  let bitCount = 0
  let bytePos = 0

  const readCode = () => {
    while (bitCount < codeSize) {
      if (bytePos >= data.length) return -1
      bitBuf |= data[bytePos++] << bitCount
      bitCount += 8
    }
    const code = bitBuf & ((1 << codeSize) - 1)
    bitBuf >>= codeSize
    bitCount -= codeSize
    return code
  }

  let prevCode = -1
  let firstChar = 0

  while (outPos < expectedPixels) {
    const code = readCode()
    if (code < 0 || code === eoiCode) break

    if (code === clearCode) {
      codeSize = minCodeSize + 1
      nextCode = eoiCode + 1
      prevCode = -1
      continue
    }

    let inCode = code
    let stackTop = 0

    if (code >= nextCode) {
      stack[stackTop++] = firstChar
      inCode = prevCode
    }

    while (inCode >= clearCode && inCode < 4096) {
      stack[stackTop++] = suffix[inCode]
      inCode = prefix[inCode]
    }

    firstChar = suffix[inCode]
    stack[stackTop++] = firstChar

    for (let i = stackTop - 1; i >= 0 && outPos < expectedPixels; i--) {
      out[outPos++] = stack[i]
    }

    if (prevCode !== -1 && nextCode < 4096) {
      prefix[nextCode] = prevCode
      suffix[nextCode] = firstChar
      nextCode++
      if (nextCode >= 1 << codeSize && codeSize < 12) {
        codeSize++
      }
    }

    prevCode = code
  }

  return out
}

// 纯 JS 解析 GIF87a / GIF89a 全部帧（不受局域网 HTTP 非安全上下文限制）
function decodeGifWithPureJs(dataUrl) {
  const bytes = dataUrlToUint8Array(dataUrl)
  let pos = 0

  const header = String.fromCharCode(...bytes.slice(0, 6))
  if (header !== 'GIF87a' && header !== 'GIF89a') {
    throw new Error('非标准 GIF 文件头')
  }
  pos += 6

  const screenW = bytes[pos] | (bytes[pos + 1] << 8)
  const screenH = bytes[pos + 2] | (bytes[pos + 3] << 8)
  const packed = bytes[pos + 4]
  pos += 7 // 跳过 bgColorIndex 与 pixelAspectRatio

  if (screenW > 256 || screenH > 256) {
    throw new Error(`GIF 尺寸 (${screenW}×${screenH}) 超出官方上限 256×256`)
  }

  const hasGct = (packed & 0x80) !== 0
  const gctSize = 1 << ((packed & 0x07) + 1)
  let gct = null
  if (hasGct) {
    gct = bytes.slice(pos, pos + gctSize * 3)
    pos += gctSize * 3
  }

  const cropW = Math.min(screenW, 52)
  const cropH = Math.min(screenH, 16)

  // 合成画布（RGBA，支持多帧叠加与 disposal 处置）
  const composite = new Uint8ClampedArray(screenW * screenH * 4)
  const frames = []

  let gceDelayMs = 100
  let gceDisposal = 0
  let gceTransparentIdx = -1

  const readSubBlocks = () => {
    const chunks = []
    let totalLen = 0
    while (pos < bytes.length) {
      const len = bytes[pos++]
      if (len === 0) break
      const slice = bytes.slice(pos, pos + len)
      chunks.push(slice)
      totalLen += slice.length
      pos += len
    }
    const merged = new Uint8Array(totalLen)
    let offset = 0
    for (const c of chunks) {
      merged.set(c, offset)
      offset += c.length
    }
    return merged
  }

  while (pos < bytes.length) {
    const blockId = bytes[pos++]
    if (blockId === 0x3b) break // Trailer

    if (blockId === 0x21) {
      // Extension
      const label = bytes[pos++]
      if (label === 0xf9) {
        // Graphic Control Extension
        const blockSize = bytes[pos++]
        if (blockSize >= 4) {
          const gcePacked = bytes[pos]
          gceDisposal = (gcePacked >> 2) & 0x07
          const hasTransparent = (gcePacked & 0x01) !== 0
          const delayCs = bytes[pos + 1] | (bytes[pos + 2] << 8)
          gceDelayMs = delayCs > 0 ? Math.max(20, delayCs * 10) : 100
          gceTransparentIdx = hasTransparent ? bytes[pos + 3] : -1
        }
        pos += blockSize
        if (bytes[pos] === 0) pos++
      } else {
        readSubBlocks()
      }
      continue
    }

    if (blockId === 0x2c) {
      // Image Descriptor
      const left = bytes[pos] | (bytes[pos + 1] << 8)
      const top = bytes[pos + 2] | (bytes[pos + 3] << 8)
      const width = bytes[pos + 4] | (bytes[pos + 5] << 8)
      const height = bytes[pos + 6] | (bytes[pos + 7] << 8)
      const imgPacked = bytes[pos + 8]
      pos += 9

      const hasLct = (imgPacked & 0x80) !== 0
      const interlaced = (imgPacked & 0x40) !== 0
      const lctSize = 1 << ((imgPacked & 0x07) + 1)

      let activePalette = gct
      if (hasLct) {
        activePalette = bytes.slice(pos, pos + lctSize * 3)
        pos += lctSize * 3
      }

      const lzwMinCodeSize = bytes[pos++]
      const compressedData = readSubBlocks()
      const indexStream = decodeGifLzw(lzwMinCodeSize, compressedData, width * height)

      // 若处置方式为 3（恢复至上一帧），先备份合成画布
      const prevSnapshot = gceDisposal === 3 ? new Uint8ClampedArray(composite) : null

      // 处理隔行扫描行映射
      const rowOrder = new Int32Array(height)
      if (!interlaced) {
        for (let y = 0; y < height; y++) rowOrder[y] = y
      } else {
        let rIdx = 0
        for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) {
          for (let y = start; y < height; y += step) {
            rowOrder[rIdx++] = y
          }
        }
      }

      for (let sy = 0; sy < height; sy++) {
        const dy = top + rowOrder[sy]
        if (dy < 0 || dy >= screenH) continue
        for (let sx = 0; sx < width; sx++) {
          const dx = left + sx
          if (dx < 0 || dx >= screenW) continue
          const colorIdx = indexStream[sy * width + sx]
          if (colorIdx === gceTransparentIdx) continue
          if (!activePalette || colorIdx * 3 + 2 >= activePalette.length) continue

          const dstOffset = (dy * screenW + dx) * 4
          composite[dstOffset] = activePalette[colorIdx * 3]
          composite[dstOffset + 1] = activePalette[colorIdx * 3 + 1]
          composite[dstOffset + 2] = activePalette[colorIdx * 3 + 2]
          composite[dstOffset + 3] = 255
        }
      }

      // 裁切输出当前帧前 52x16
      const framePixels = Array.from({ length: cropH }, () => Array(cropW).fill(null))
      for (let r = 0; r < cropH; r++) {
        for (let c = 0; c < cropW; c++) {
          const pOff = (r * screenW + c) * 4
          if (composite[pOff + 3] >= 128) {
            framePixels[r][c] =
              '#' +
              composite[pOff].toString(16).padStart(2, '0') +
              composite[pOff + 1].toString(16).padStart(2, '0') +
              composite[pOff + 2].toString(16).padStart(2, '0')
          }
        }
      }

      frames.push({ pixels: framePixels, delay: gceDelayMs })
      if (frames.length > 50) {
        throw new Error(`GIF 帧数超出官方上限 50 帧`)
      }

      // 执行帧处置动作
      if (gceDisposal === 2) {
        // 恢复背景透明
        for (let sy = 0; sy < height; sy++) {
          const dy = top + sy
          if (dy < 0 || dy >= screenH) continue
          for (let sx = 0; sx < width; sx++) {
            const dx = left + sx
            if (dx < 0 || dx >= screenW) continue
            const dstOffset = (dy * screenW + dx) * 4
            composite[dstOffset + 3] = 0
          }
        }
      } else if (gceDisposal === 3 && prevSnapshot) {
        composite.set(prevSnapshot)
      }

      // 重置当前帧 GCE 参数
      gceDelayMs = 100
      gceDisposal = 0
      gceTransparentIdx = -1
    }
  }

  if (frames.length === 0) {
    throw new Error('GIF 中未解析到有效图像帧')
  }

  return {
    isGif: true,
    mime: 'image/gif',
    width: screenW,
    height: screenH,
    frameCount: frames.length,
    frames
  }
}

/**
 * 统一解析入口：根据 DataURL 自动分流 PNG / JPEG / GIF
 */
export async function decodeImageDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') {
    throw new Error('无效的图像 Data URL')
  }
  const isGif = dataUrl.startsWith('data:image/gif')
  if (isGif) {
    try {
      return decodeGifWithPureJs(dataUrl)
    } catch (err) {
      console.warn('GIF 多帧解码失败，自动降级为首帧提取:', err)
      const fallback = await decodeStaticImage(dataUrl)
      return { ...fallback, isGif: true, mime: 'image/gif' }
    }
  } else {
    return await decodeStaticImage(dataUrl)
  }
}