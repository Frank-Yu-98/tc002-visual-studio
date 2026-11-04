<template>
  <div class="workbench-layout">
    <!-- 左侧参数与控制面板 (450px) -->
    <aside class="layout-left">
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
            <!-- 导出纯净 PNG 下拉菜单 -->
            <el-dropdown size="small" @command="handleExportPng">
              <el-button size="small" type="primary" plain>
                🖼️ 导出 PNG 贴图
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="1">原尺寸 52 × 16 (1x 物理像素)</el-dropdown-item>
                  <el-dropdown-item command="16">高清贴图 832 × 256 (16x 纯净硬边)</el-dropdown-item>
                  <el-dropdown-item command="32">超清贴图 1664 × 512 (32x 纯净硬边)</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>

            <el-tag size="small" effect="dark" type="info" class="version-tag">
              适用于 Ulanzi TC002 像素屏的 DIY 实时渲染系统
            </el-tag>
          </div>
        </header>

        <!-- 主舞台内容区域 -->
        <div class="preview-stage">
          <!-- 正在主屏编辑 db 时的顶部悬浮工具栏 -->
          <div v-if="store.editingDbIndex !== null" class="db-editor-floating-bar">
            <el-tag type="danger" effect="dark" size="small">
              位图主屏直画模式 (#{{ store.editingDbIndex + 1 }})
            </el-tag>

            <div class="brush-selector">
              <span class="brush-label">当前画笔:</span>
              <el-color-picker size="small" v-model="store.dbBrushColor" />
              <div class="quick-chips">
                <span
                  v-for="c in quickPalette"
                  :key="c"
                  class="chip"
                  :style="{ background: c }"
                  @click="store.dbBrushColor = c"
                />
              </div>
            </div>

            <el-button
              size="small"
              type="success"
              @click="store.editingDbIndex = null"
            >
              完成绘制
            </el-button>
          </div>

          <DeviceFrame>
            <DeviceCanvas
              :pixelBuffer="activeBuffer"
              @hover-coord="onHoverCoord"
              @select-coord="onSelectCoord"
              @draw-pixel="onDrawPixelOnStage"
            />
          </DeviceFrame>

          <!-- 状态与坐标 HUD -->
          <div class="status-hud">
            <el-tag size="large" effect="plain" type="info" class="hud-tag spec-tag">
              屏幕规格: 52 × 16
            </el-tag>
            <el-tag
              size="large"
              effect="plain"
              :type="currentCoord ? 'success' : 'info'"
              class="hud-tag coord-tag"
            >
              当前坐标: {{ currentCoord ? `X:${currentCoord.x}  Y:${currentCoord.y}` : '未聚焦' }}
            </el-tag>
            <el-tag
              size="large"
              :effect="store.pickTarget ? 'dark' : 'plain'"
              :type="store.pickTarget ? 'danger' : (selectedCoord ? 'warning' : 'info')"
              class="hud-tag select-tag"
            >
              {{ store.editingDbIndex !== null ? '按住鼠标左键即可在主屏涂抹' : (store.pickTarget ? '请在屏幕上点击目标点...' : (selectedCoord ? `选定: X:${selectedCoord.x} Y:${selectedCoord.y}` : '未选取')) }}
            </el-tag>
          </div>
        </div>

        <!-- 底部 Footer 区域 -->
        <footer class="stage-footer">
          <span class="copyright-text">© 2026 Frank Yu · Ulanzi TC002 Web Console</span>
          <div class="footer-links">
            <a
              href="https://space.bilibili.com/14203921"
              target="_blank"
              rel="noopener noreferrer"
              class="footer-link-item"
            >
              Bilibili
            </a>
            <span class="link-divider">/</span>
            <a
              href="https://github.com/yqs9807/tc002-visual-studio"
              target="_blank"
              rel="noopener noreferrer"
              class="footer-link-item"
            >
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
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import DeviceFrame from './components/DeviceFrame.vue'
import DeviceCanvas from './components/DeviceCanvas.vue'
import ControlPanel from './components/ControlPanel.vue'
import JsonEditor from './components/JsonEditor.vue'
import { useDeviceStore } from './stores/deviceStore.js'
import { renderPayloadToBuffer, exportBufferToPng } from './utils/drawEngine.js'

const store = useDeviceStore()
const currentCoord = ref(null)
const selectedCoord = ref(null)
const quickPalette = ['#FFFFFF', '#FF0055', '#FF9900', '#00FF66', '#00F2FF', '#000000']

const activeBuffer = computed(() => {
  return renderPayloadToBuffer(store.payloadObject)
})

const onHoverCoord = (coord) => {
  currentCoord.value = coord
}

// 格式化当前时间戳为 YYYYMMDD-HHmmss
const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

// 导出纯净 PNG 文件
const handleExportPng = (scaleStr) => {
  try {
    const scale = parseInt(scaleStr, 10) || 16
    const dataUrl = exportBufferToPng(activeBuffer.value, scale)
    const timeStamp = formatDateTimeStamp()
    const sizeDesc = `${52 * scale}x${16 * scale}`
    const fileName = `${store.appName || 'tc002'}_${sizeDesc}_${timeStamp}.png`

    const link = document.createElement('a')
    link.href = dataUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success(`已导出纯净点阵贴图 (${sizeDesc}): ${fileName}`)
  } catch (err) {
    ElMessage.error(`导出图片失败: ${err.message}`)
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

    if (type === 'text' && store.textItems[index]) {
      const textItem = store.textItems[index]
      if (field === 'point') {
        textItem.x = coord.x
        textItem.y = coord.y
        ElMessage.success(`已设置文本 #${index + 1} 相对坐标为 (${coord.x}, ${coord.y})`)
      } else if (field === 'rect_origin') {
        textItem.rect[0] = coord.x
        textItem.rect[1] = coord.y
        ElMessage.success(`已更新文本 #${index + 1} rect 起点为 (${coord.x}, ${coord.y})`)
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
        ElMessage.success(`已设置起始坐标为 (${coord.x}, ${coord.y})`)
      } else if (field === 'dl_start') {
        item.params[0] = coord.x
        item.params[1] = coord.y
        ElMessage.success(`已设置直线起点为 (${coord.x}, ${coord.y})`)
      } else if (field === 'dl_end') {
        item.params[2] = coord.x
        item.params[3] = coord.y
        ElMessage.success(`已设置直线终点为 (${coord.x}, ${coord.y})`)
      }
    }

    store.pickTarget = null
  }
}
</script>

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
  height: 100vh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  background-color: #050507;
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

/* 顶部标识栏 */
.stage-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid #14141a;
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
  gap: 12px;
}

.version-tag {
  font-family: monospace;
  font-size: 11px;
}

/* 仿真主舞台 */
.preview-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 100%;
  position: relative;
  margin: auto 0;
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

/* 底部 Footer 区域 */
.stage-footer {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  padding-top: 12px;
  border-top: 1px solid #14141a;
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