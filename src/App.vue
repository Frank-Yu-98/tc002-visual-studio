<template>
  <el-config-provider :locale="elementLocale">
    <div class="workbench-layout">
      <!-- 左侧参数与控制面板 (450px) -->
      <aside class="layout-left" ref="tourStep1Ref">
        <ControlPanel />
      </aside>

      <!-- 中间主舞台：顶部标识 + 仿真舞台 + 状态 HUD + 底部 Footer -->
      <main class="layout-center">
        <div class="main-column">
          <!-- 顶部产品标识栏 -->
          <header class="stage-header">
            <div class="brand-badge">
              <span class="brand-dot"></span>
              <span class="brand-title">Ulanzi TC002</span>
              <span class="brand-sub">Pixel Console</span>
            </div>

            <div class="header-right-tools">
              <el-dropdown size="small" @command="handleExportMedia" :disabled="isExporting">
                <el-button size="small" type="primary" plain :icon="Picture" :loading="isExporting">
                  {{ isExporting ? t('app.exporting') : t('app.exportMedia') }}
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="png:1">{{ t('app.export.png1') }}</el-dropdown-item>
                    <el-dropdown-item command="png:16">{{ t('app.export.png16') }}</el-dropdown-item>
                    <el-dropdown-item command="png:32">{{ t('app.export.png32') }}</el-dropdown-item>
                    <el-dropdown-item divided command="gif:16">{{ t('app.export.gif16') }}</el-dropdown-item>
                    <el-dropdown-item command="gif:1">{{ t('app.export.gif1') }}</el-dropdown-item>
                    <el-dropdown-item divided command="seq:16">{{ t('app.export.seq16') }}</el-dropdown-item>
                    <el-dropdown-item command="seq:1">{{ t('app.export.seq1') }}</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>

              <el-button size="small" plain :icon="Compass" @click="startTour">
                {{ t('app.tour') }}
              </el-button>

              <el-dropdown size="small" trigger="hover" @command="handleLocaleChange">
                <el-button size="small" plain class="lang-icon-btn" :title="currentLocaleLabel"
                  :aria-label="currentLocaleLabel">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path
                      d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" />
                  </svg>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-for="item in SUPPORTED_LOCALES" :key="item.value" :command="item.value"
                      :class="{ 'is-active-locale': item.value === currentLocale }">
                      {{ item.label }}
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>

              <el-tag size="small" effect="plain" type="info" class="version-tag">
                {{ t('app.versionTag') }}
              </el-tag>
            </div>
          </header>

          <!-- 主舞台内容区域 -->
          <div class="preview-stage">
            <div v-if="store.editingDbIndex !== null" class="db-editor-floating-bar">
              <el-tag type="danger" effect="dark" size="small">
                {{ t('app.dbEditTitle', { index: store.editingDbIndex + 1 }) }}
              </el-tag>

              <div class="brush-selector">
                <span class="brush-label">{{ t('app.brushLabel') }}</span>
                <el-color-picker size="small" v-model="store.dbBrushColor" />
                <div class="quick-chips">
                  <span v-for="c in quickPalette" :key="c" class="chip" :style="{ background: c }"
                    @click="store.dbBrushColor = c" />
                </div>
              </div>

              <el-button size="small" type="success" @click="store.editingDbIndex = null">
                {{ t('app.finishDraw') }}
              </el-button>
            </div>

            <div class="device-stage-glow">
              <DeviceFrame>
                <DeviceCanvas :pixelBuffer="activeBuffer" @hover-coord="onHoverCoord" @select-coord="onSelectCoord"
                  @draw-pixel="onDrawPixelOnStage" />
              </DeviceFrame>
            </div>

            <div class="status-hud">
              <el-tag size="large" effect="plain" type="info" class="hud-tag spec-tag">
                {{ t('app.specLabel') }}
              </el-tag>
              <el-tag size="large" effect="plain" :type="currentCoord ? 'success' : 'info'" class="hud-tag coord-tag">
                {{
                  currentCoord
                    ? t('app.coordLabel', { x: currentCoord.x, y: currentCoord.y })
                    : t('app.coordUnfocused')
                }}
              </el-tag>
              <el-tag size="large" :effect="store.pickTarget ? 'dark' : 'plain'"
                :type="store.pickTarget ? 'danger' : (selectedCoord ? 'warning' : 'info')" class="hud-tag select-tag">
                {{ statusSelectText }}
              </el-tag>
            </div>
          </div>

          <!-- 底部 Footer 区域 -->
          <footer class="stage-footer">
            <span class="copyright-text">© 2026 Frank Yu · Ulanzi TC002 Web Console</span>
            <div class="footer-links">
              <a href="https://space.bilibili.com/14203921" target="_blank" rel="noopener noreferrer"
                class="footer-link-item">
                Bilibili
              </a>
              <span class="link-divider">/</span>
              <a href="https://github.com/Frank-Yu-98/tc002-visual-studio" target="_blank" rel="noopener noreferrer"
                class="footer-link-item">
                GitHub
              </a>
            </div>
          </footer>
        </div>
      </main>

      <!-- 右侧 JSON 代码高亮与设备直发区 (480px) -->
      <aside class="layout-right">
        <JsonEditor />
      </aside>

      <!-- 新手漫游式引导 -->
      <el-tour v-model="tourOpen" :mask="{ color: 'rgba(0, 0, 0, 0.72)' }" :gap="{ offset: 6, radius: 14 }"
        :scroll-into-view-options="false" @change="handleTourStepChange" @finish="markTourDone" @close="markTourDone">
        <el-tour-step :target="() => tourStep1Ref" placement="right" :title="t('app.tour.step1.title')"
          :description="t('app.tour.step1.desc')" :next-button-props="{ children: t('app.tour.next') }" />
        <el-tour-step :target="getDeviceBodyTarget" placement="bottom" :title="t('app.tour.step2.title')"
          :description="t('app.tour.step2.desc')" :prev-button-props="{ children: t('app.tour.prev') }"
          :next-button-props="{ children: t('app.tour.next') }" />
        <el-tour-step :target="getJsonSectionTarget" placement="left" :title="t('app.tour.step3.title')"
          :description="t('app.tour.step3.desc')" :prev-button-props="{ children: t('app.tour.prev') }"
          :next-button-props="{ children: t('app.tour.next') }" />
        <el-tour-step :target="getPublishSectionTarget" placement="left-end" :title="t('app.tour.step4.title')"
          :description="t('app.tour.step4.desc')" :prev-button-props="{ children: t('app.tour.prev') }"
          :next-button-props="{ children: t('app.tour.next') }" />
        <el-tour-step :target="getControlSectionTarget" placement="left-end" :title="t('app.tour.step5.title')"
          :description="t('app.tour.step5.desc')" :prev-button-props="{ children: t('app.tour.prev') }"
          :next-button-props="{ children: t('app.tour.finish') }" />
      </el-tour>
    </div>
  </el-config-provider>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElConfigProvider, ElMessage } from 'element-plus'
import { Picture, Compass } from '@element-plus/icons-vue'
import JSZip from 'jszip'
import DeviceFrame from './components/DeviceFrame.vue'
import DeviceCanvas from './components/DeviceCanvas.vue'
import ControlPanel from './components/ControlPanel.vue'
import JsonEditor from './components/JsonEditor.vue'
import { useDeviceStore } from './stores/deviceStore.js'
import { renderPayloadToBuffer, exportBufferToPng, sampleAnimationFrames } from './utils/drawEngine.js'
import { encodeFramesToGifBlob } from './utils/gifEncoder.js'
import { currentLocale, elementLocale, setLocale, SUPPORTED_LOCALES, t } from './i18n/index.js'

const store = useDeviceStore()
const currentCoord = ref(null)
const selectedCoord = ref(null)
const isExporting = ref(false)
const quickPalette = ['#FFFFFF', '#FF0055', '#FF9900', '#00FF66', '#00F2FF', '#000000']

const TOUR_STORAGE_KEY = 'ulanzi_tc002_tour_done'
const tourOpen = ref(false)
const tourStep1Ref = ref(null)

const currentLocaleLabel = computed(() => {
  return SUPPORTED_LOCALES.find((item) => item.value === currentLocale.value)?.label || 'Language'
})

const handleLocaleChange = (locale) => {
  setLocale(locale, 'app.title')
}

const statusSelectText = computed(() => {
  if (store.editingDbIndex !== null) return t('app.statusDrawing')
  if (store.pickTarget) return t('app.statusPicking')
  if (selectedCoord.value) {
    return t('app.statusSelected', { x: selectedCoord.value.x, y: selectedCoord.value.y })
  }
  return t('app.statusUnselected')
})

const getDeviceBodyTarget = () => document.querySelector('.device-body')
const getJsonSectionTarget = () => document.querySelector('.layout-right .section-json')
const getPublishSectionTarget = () => document.querySelector('.layout-right .section-publish')
const getControlSectionTarget = () => document.querySelector('.layout-right .section-control')

const triggerTourRecalc = () => {
  requestAnimationFrame(() => {
    window.dispatchEvent(new Event('resize'))
  })
}

const startTour = () => {
  tourOpen.value = true
  triggerTourRecalc()
}

const handleTourStepChange = () => {
  triggerTourRecalc()
}

const markTourDone = () => {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, '1')
  } catch { }
}

const gifFrameIndices = reactive({})
const gifAccumulatedTime = {}
const scrollElapsedMs = ref(0)
let rafId = null
let lastTimestamp = 0

const hasScrollingText = computed(() => {
  return store.textItems.some((item) => item.visible && typeof item.speed === 'number' && item.speed > 0)
})

watch(
  () =>
    store.textItems.map((t) => `${t.id}:${t.visible}:${t.content}:${t.speed}:${t.rect?.w}:${t.fontSize}:${t.charSpacing}`),
  () => {
    scrollElapsedMs.value = 0
  }
)

const tickAnimation = (timestamp) => {
  if (!lastTimestamp) lastTimestamp = timestamp
  const dt = Math.min(200, Math.max(0, timestamp - lastTimestamp))
  lastTimestamp = timestamp

  if (hasScrollingText.value) {
    scrollElapsedMs.value += dt
  } else if (scrollElapsedMs.value !== 0) {
    scrollElapsedMs.value = 0
  }

  for (const item of store.imageItems) {
    const frameList = Array.isArray(item.frames) ? item.frames : []
    const isAnimatedGif = Boolean(item.isGif) || frameList.length > 1
    if (!item.visible || !isAnimatedGif || frameList.length <= 1) {
      continue
    }

    const id = item.id
    if (gifFrameIndices[id] === undefined) {
      gifFrameIndices[id] = 0
      gifAccumulatedTime[id] = 0
    }

    gifAccumulatedTime[id] += dt
    const currentFrame = frameList[gifFrameIndices[id]]
    const rawDelay = Number(currentFrame?.delay)
    const frameDelay = rawDelay > 0 ? Math.max(30, rawDelay) : 150

    if (gifAccumulatedTime[id] >= frameDelay) {
      gifAccumulatedTime[id] %= frameDelay
      gifFrameIndices[id] = (gifFrameIndices[id] + 1) % frameList.length
    }
  }

  rafId = requestAnimationFrame(tickAnimation)
}

const handleGlobalKeydown = (e) => {
  if (e.key === 'Escape') {
    if (store.editingDbIndex !== null) {
      store.editingDbIndex = null
      ElMessage.info(t('app.msg.exitDraw'))
    } else if (store.pickTarget !== null) {
      store.pickTarget = null
      ElMessage.info(t('app.msg.cancelPick'))
    }
  }
}

onMounted(() => {
  document.documentElement.lang = currentLocale.value
  document.title = t('app.title')
  rafId = requestAnimationFrame(tickAnimation)
  window.addEventListener('keydown', handleGlobalKeydown)

  try {
    if (!localStorage.getItem(TOUR_STORAGE_KEY)) {
      setTimeout(() => {
        tourOpen.value = true
        triggerTourRecalc()
      }, 600)
    }
  } catch { }
})

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  window.removeEventListener('keydown', handleGlobalKeydown)
})

const activeImageFrames = computed(() => {
  return store.imageItems
    .filter((item) => item.visible && item.data)
    .map((item) => {
      if (!Array.isArray(item.frames) || item.frames.length === 0) return null
      const fIdx = gifFrameIndices[item.id] || 0
      const safeIdx = fIdx < item.frames.length ? fIdx : 0
      return item.frames[safeIdx]?.pixels || null
    })
})

const activeBuffer = computed(() => {
  return renderPayloadToBuffer(store.payloadObject, activeImageFrames.value, scrollElapsedMs.value)
})

const onHoverCoord = (coord) => {
  currentCoord.value = coord
}

const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

const triggerDownloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const handleExportMedia = async (cmd) => {
  if (isExporting.value) return
  isExporting.value = true

  try {
    const [type, scaleStr] = cmd.split(':')
    const scale = parseInt(scaleStr, 10) || 16
    const timeStamp = formatDateTimeStamp()
    const sizeDesc = `${52 * scale}x${16 * scale}`
    const baseName = `${store.appName || 'tc002'}_${sizeDesc}_${timeStamp}`

    if (type === 'png') {
      const dataUrl = exportBufferToPng(activeBuffer.value, scale)
      const fileName = `${baseName}.png`
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      ElMessage.success(t('app.msg.exportedPng', { size: sizeDesc, fileName }))
      return
    }

    await new Promise((resolve) => setTimeout(resolve, 30))

    const frames = sampleAnimationFrames(store.payloadObject, store.imageItems, 50, 200)

    if (type === 'gif') {
      const gifBlob = encodeFramesToGifBlob(frames, scale)
      const fileName = `${baseName}.gif`
      triggerDownloadBlob(gifBlob, fileName)
      ElMessage.success(t('app.msg.exportedGif', { count: frames.length, size: sizeDesc, fileName }))
    } else if (type === 'seq') {
      const zip = new JSZip()
      frames.forEach((f, idx) => {
        const dataUrl = exportBufferToPng(f.buffer, scale)
        const base64Data = dataUrl.split(',')[1]
        const frameNum = String(idx + 1).padStart(3, '0')
        zip.file(`frame_${frameNum}.png`, base64Data, { base64: true })
      })
      zip.file(
        'manifest.json',
        JSON.stringify(
          {
            appName: store.appName || 'tc002',
            width: 52 * scale,
            height: 16 * scale,
            scale,
            frameCount: frames.length,
            defaultIntervalMs: 50
          },
          null,
          2
        )
      )
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const fileName = `${baseName}_frames.zip`
      triggerDownloadBlob(zipBlob, fileName)
      ElMessage.success(t('app.msg.exportedSeq', { count: frames.length, size: sizeDesc, fileName }))
    }
  } catch (err) {
    ElMessage.error(t('app.msg.exportFailed', { error: err.message }))
  } finally {
    isExporting.value = false
  }
}

const onDrawPixelOnStage = (coord) => {
  if (store.editingDbIndex === null) return
  const item = store.drawItems[store.editingDbIndex]
  if (!item || item.type !== 'db') return

  const [x, y, w, h] = item.params
  if (coord.x >= x && coord.x < x + w && coord.y >= y && coord.y < y + h) {
    const relX = coord.x - x
    const relY = coord.y - y
    const pIdx = relY * w + relX

    const reqLen = w * h
    if (!Array.isArray(item.params[4]) || item.params[4].length !== reqLen) {
      item.params[4] = new Array(reqLen).fill(0x000000)
    }

    const hex = store.dbBrushColor.replace('#', '')
    item.params[4][pIdx] = parseInt(hex, 16)
  }
}

const onSelectCoord = (coord) => {
  if (!coord) return
  selectedCoord.value = coord

  if (store.pickTarget) {
    const { type, index, field } = store.pickTarget

    if (type === 'image' && store.imageItems[index]) {
      const imgItem = store.imageItems[index]
      if (field === 'image_pos') {
        imgItem.position = [coord.x, coord.y]
        ElMessage.success(t('app.msg.pickedImagePos', { index: index + 1, x: coord.x, y: coord.y }))
      }
    } else if (type === 'text' && store.textItems[index]) {
      const textItem = store.textItems[index]
      if (!textItem.rect || typeof textItem.rect !== 'object') {
        textItem.rect = { x: 0, y: 0, w: 52, h: 16 }
      }
      if (field === 'point') {
        textItem.horizontalMode = 'offset'
        textItem.verticalMode = 'offset'
        textItem.horizontalOffset = coord.x - textItem.rect.x
        textItem.verticalOffset = coord.y - textItem.rect.y
        ElMessage.success(
          t('app.msg.pickedTextOffset', {
            index: index + 1,
            x: textItem.horizontalOffset,
            y: textItem.verticalOffset
          })
        )
      } else if (field === 'rect_origin') {
        textItem.rect.x = coord.x
        textItem.rect.y = coord.y
        ElMessage.success(t('app.msg.pickedTextRect', { index: index + 1, x: coord.x, y: coord.y }))
      }
    } else if (type === 'draw' && store.drawItems[index]) {
      const item = store.drawItems[index]
      if (
        field === 'dp_point' ||
        field === 'rect_origin' ||
        field === 'circle_center' ||
        field === 'dt_origin' ||
        field === 'db_origin'
      ) {
        item.params[0] = coord.x
        item.params[1] = coord.y
        ElMessage.success(t('app.msg.pickedOrigin', { x: coord.x, y: coord.y }))
      } else if (field === 'dl_start') {
        item.params[0] = coord.x
        item.params[1] = coord.y
        ElMessage.success(t('app.msg.pickedLineStart', { x: coord.x, y: coord.y }))
      } else if (field === 'dl_end') {
        item.params[2] = coord.x
        item.params[3] = coord.y
        ElMessage.success(t('app.msg.pickedLineEnd', { x: coord.x, y: coord.y }))
      }
    }

    store.pickTarget = null
  }
}
</script>

<!-- 全局无衬线字体、暗黑细滚动条与 Tooltip 高对比度样式 -->
<style>
:root {
  --el-font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif !important;
}

html,
body,
#app,
button,
input,
select,
textarea {
  font-family: var(--el-font-family);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

* {
  scrollbar-width: thin;
  scrollbar-color: #2b2d3a transparent;
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(120, 128, 152, 0.25);
  border-radius: 3px;
  transition: background 0.2s;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(145, 155, 185, 0.48);
}

::-webkit-scrollbar-corner {
  background: transparent;
}

.el-popper.is-dark {
  background: #14161f !important;
  color: #f1f5f9 !important;
  border: 1px solid #333952 !important;
}

.el-popper.is-dark .el-popper__arrow::before {
  background: #14161f !important;
  border: 1px solid #333952 !important;
}

.fw-tooltip-ok {
  color: #86efac !important;
  font-weight: 600;
}

.fw-tooltip-warn {
  color: #fde047 !important;
  font-weight: 500;
}

.el-tour__content {
  background-color: #181920 !important;
  border: 1px solid #2e3140 !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65) !important;
}

.el-tour__title {
  color: #f0f3f8 !important;
  font-weight: 600 !important;
}

.el-tour__description {
  color: #a8b0c4 !important;
  line-height: 1.6 !important;
}

.el-dropdown-menu__item.is-active-locale,
.el-dropdown-menu__item.is-active-locale:hover {
  color: #00f2ff !important;
  font-weight: 600 !important;
  background-color: rgba(0, 242, 255, 0.1) !important;
}
</style>

<style scoped>
.workbench-layout {
  width: 100vw;
  height: 100vh;
  max-height: 100vh;
  display: flex;
  background-color: #000000;
  overflow: hidden;
  box-sizing: border-box;
}

.layout-left {
  width: 450px;
  height: 100vh;
  max-height: 100vh;
  flex-shrink: 0;
  box-sizing: border-box;
  overflow: hidden;
}

.layout-center {
  flex: 1;
  min-width: 0;
  height: 100vh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  background-color: #060609;
  background-image:
    radial-gradient(circle at 50% 48%, rgba(0, 242, 255, 0.04) 0%, transparent 62%),
    radial-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px);
  background-size: 100% 100%, 20px 20px;
  overflow: hidden;
  padding: 20px 24px;
  box-sizing: border-box;
}

.main-column {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
}

.stage-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.brand-badge {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-dot {
  width: 8px;
  height: 8px;
  background-color: #00ff66;
  border-radius: 50%;
  box-shadow: 0 0 8px rgba(0, 255, 102, 0.6);
}

.brand-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #f0f3f8;
}

.brand-sub {
  font-size: 12px;
  color: #7b8296;
  font-weight: 500;
  margin-left: 2px;
}

.header-right-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lang-icon-btn {
  width: 30px;
  height: 24px;
  padding: 0 !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.version-tag {
  font-family: monospace;
  font-size: 11px;
  color: #e2e8f0 !important;
  background-color: rgba(148, 163, 184, 0.14) !important;
  border-color: rgba(148, 163, 184, 0.35) !important;
}

.preview-stage {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  max-width: 100%;
  position: relative;
  margin: auto 0;
  box-sizing: border-box;
}

.device-stage-glow {
  display: inline-flex;
  max-width: 100%;
  border-radius: 20px;
  box-sizing: border-box;
  box-shadow:
    0 18px 48px rgba(0, 0, 0, 0.75),
    0 0 60px rgba(0, 242, 255, 0.05),
    0 0 110px rgba(0, 255, 102, 0.03);
  transition: box-shadow 0.3s ease;
}

.db-editor-floating-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #14141c;
  border: 1px solid #303042;
  border-radius: 20px;
  padding: 6px 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.brush-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brush-label {
  font-size: 11px;
  color: #8c93a4;
}

.quick-chips {
  display: flex;
  gap: 6px;
}

.chip {
  width: 16px;
  height: 16px;
  border-radius: 3px;
  border: 1px solid #555;
  cursor: pointer;
}

.chip:hover {
  transform: scale(1.15);
}

.status-hud {
  display: flex;
  gap: 16px;
  align-items: center;
}

.hud-tag {
  font-size: 14px;
  font-weight: 600;
  height: 38px;
  line-height: 36px;
  padding: 0 16px;
  justify-content: center;
  backdrop-filter: blur(6px);
}

.spec-tag {
  width: 140px;
}

.coord-tag,
.select-tag {
  width: 260px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
}

.stage-footer {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.copyright-text {
  font-size: 12px;
  color: #656b7c;
}

.footer-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-link-item {
  color: #8c93a4;
  font-size: 12px;
  text-decoration: none;
  transition: color 0.2s;
}

.footer-link-item:hover {
  color: #00f2ff;
}

.link-divider {
  color: #3b3d4d;
  font-size: 11px;
}

.layout-right {
  width: 480px;
  height: 100vh;
  max-height: 100vh;
  flex-shrink: 0;
  box-sizing: border-box;
  overflow: hidden;
}
</style>