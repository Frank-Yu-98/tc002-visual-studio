/**
 * 图像与 GIF 多帧光栅化解析器
 * 利用原生 ImageDecoder (WebCodecs) 解析 GIF 每一帧，PNG 走离屏 Canvas 提取
 * 严格遵循 TC002 协议：不缩放、左上角对齐、Alpha 通道与黑底混合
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

      // 硬件忽略 PNG alpha，与黑色背景混合
      if (alpha === 0) {
        pixels[r][c] = null
      } else {
        const factor = alpha / 255
        const finalR = Math.round(red * factor)
        const finalG = Math.round(green * factor)
        const finalB = Math.round(blue * factor)

        if (finalR === 0 && finalG === 0 && finalB === 0) {
          pixels[r][c] = null
        } else {
          const hex =
            '#' +
            finalR.toString(16).padStart(2, '0') +
            finalG.toString(16).padStart(2, '0') +
            finalB.toString(16).padStart(2, '0')
          pixels[r][c] = hex
        }
      }
    }
  }
  return pixels
}

// 解析静态图片 (PNG)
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

      // 最多只需要截取前 52x16 范围以提升性能
      const cropW = Math.min(w, 52)
      const cropH = Math.min(h, 16)
      const canvas = document.createElement('canvas')
      canvas.width = cropW
      canvas.height = cropH
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, cropW, cropH)
      ctx.drawImage(img, 0, 0)

      const framePixels = extractBufferFromCtx(ctx, cropW, cropH)
      resolve({
        isGif: false,
        width: w,
        height: h,
        frameCount: 1,
        frames: [{ pixels: framePixels, delay: 1000 }]
      })
    }
    img.onerror = () => reject(new Error('无法解码该 PNG 图像'))
    img.src = dataUrl
  })
}

// 解析动图 (GIF) 使用浏览器原生 ImageDecoder API
async function decodeGifImage(dataUrl) {
  // 若浏览器不支持 ImageDecoder，降级为静态首帧
  if (typeof window.ImageDecoder === 'undefined') {
    const fallback = await decodeStaticImage(dataUrl)
    return { ...fallback, isGif: true }
  }

  const res = await fetch(dataUrl)
  const buffer = await res.arrayBuffer()
  const decoder = new window.ImageDecoder({
    data: buffer,
    type: 'image/gif'
  })

  await decoder.tracks.ready
  const track = decoder.tracks.selectedTrack
  const frameCount = track.frameCount || 1

  if (frameCount > 50) {
    decoder.close()
    throw new Error(`GIF 帧数 (${frameCount} 帧) 超出官方上限 50 帧`)
  }

  const frames = []
  let origW = 0
  let origH = 0

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  for (let i = 0; i < frameCount; i++) {
    const result = await decoder.decode({ frameIndex: i })
    const videoFrame = result.image

    if (i === 0) {
      origW = videoFrame.displayWidth
      origH = videoFrame.displayHeight
      if (origW > 256 || origH > 256) {
        videoFrame.close()
        decoder.close()
        throw new Error(`GIF 尺寸 (${origW}×${origH}) 超出官方上限 256×256`)
      }
      canvas.width = Math.min(origW, 52)
      canvas.height = Math.min(origH, 16)
    }

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(videoFrame, 0, 0)

    const framePixels = extractBufferFromCtx(ctx, canvas.width, canvas.height)
    // VideoFrame.duration 单位为微秒，转换为毫秒，默认 100ms
    const delayMs = videoFrame.duration ? Math.max(20, Math.round(videoFrame.duration / 1000)) : 100
    frames.push({ pixels: framePixels, delay: delayMs })
    videoFrame.close()
  }

  decoder.close()
  return {
    isGif: true,
    width: origW,
    height: origH,
    frameCount,
    frames
  }
}

/**
 * 统一解析入口：根据 DataURL 自动分流 PNG / GIF
 */
export async function decodeImageDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') {
    throw new Error('无效的图像 Data URL')
  }
  const isGif = dataUrl.startsWith('data:image/gif')
  if (isGif) {
    try {
      return await decodeGifImage(dataUrl)
    } catch (err) {
      console.warn('ImageDecoder 解析 GIF 失败，自动降级为首帧提取:', err)
      const fallback = await decodeStaticImage(dataUrl)
      return { ...fallback, isGif: true }
    }
  } else {
    return await decodeStaticImage(dataUrl)
  }
}