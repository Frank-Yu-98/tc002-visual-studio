import JSZip from 'jszip'
import { renderPayloadToBuffer, exportBufferToPng } from './drawEngine.js'

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1] || ''
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

/**
 * 批量渲染 timeline.json 数组并打包为 ZIP
 * @param {Array<object>} timelineItems [{ fileName, dur, payload }]
 * @param {object} options { scale, includeManifest, onProgress }
 */
export async function exportTimelineToZip(timelineItems, options = {}) {
  const { scale = 16, includeManifest = true, onProgress } = options

  if (!Array.isArray(timelineItems) || timelineItems.length === 0) {
    throw new Error('时间轴 JSON 为空或不是数组')
  }

  const zip = new JSZip()
  const manifest = []
  const usedNames = new Set()

  for (let i = 0; i < timelineItems.length; i++) {
    const entry = timelineItems[i]
    if (!entry || typeof entry !== 'object' || !entry.payload) {
      throw new Error(`第 ${i + 1} 项缺少有效的 payload 字段`)
    }

    let fileName =
      typeof entry.fileName === 'string' && entry.fileName.trim()
        ? entry.fileName.trim()
        : `frame_${String(i + 1).padStart(4, '0')}.png`

    if (!fileName.toLowerCase().endsWith('.png')) {
      fileName = `${fileName}.png`
    }
    if (usedNames.has(fileName)) {
      const base = fileName.replace(/\.png$/i, '')
      fileName = `${base}_${i + 1}.png`
    }
    usedNames.add(fileName)

    const dur = typeof entry.dur === 'number' && !Number.isNaN(entry.dur) ? entry.dur : 1
    const buffer = renderPayloadToBuffer(entry.payload, [], 0, 'device')
    const dataUrl = exportBufferToPng(buffer, scale)
    zip.file(fileName, dataUrlToUint8Array(dataUrl))

    manifest.push({
      index: i,
      fileName,
      dur
    })

    if (onProgress) {
      onProgress(i + 1, timelineItems.length, fileName)
    }

    // 每 16 帧让出一次主线程，保证 240+ 帧导出时进度条与页面保持响应
    if ((i + 1) % 16 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }

  if (includeManifest) {
    zip.file('manifest.json', JSON.stringify(manifest, null, 2))
  }

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  })
}