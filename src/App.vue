<template>
  <div class="workbench-layout">
    <!-- 左侧参数与控制面板 (450px) -->
    <aside class="layout-left">
      <ControlPanel />
    </aside>

    <!-- 中间主舞台：仿真外壳 + 52x16 画布 + HUD -->
    <main class="layout-center">
      <div class="preview-stage">
        <DeviceFrame>
          <DeviceCanvas
            :pixelBuffer="activeBuffer"
            @hover-coord="onHoverCoord"
            @select-coord="onSelectCoord"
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
            {{ store.pickTarget ? '请在屏幕上点击目标点...' : (selectedCoord ? `选定: X:${selectedCoord.x} Y:${selectedCoord.y}` : '未选取') }}
          </el-tag>
        </div>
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
import { renderPayloadToBuffer } from './utils/drawEngine.js'

const store = useDeviceStore()
const currentCoord = ref(null)
const selectedCoord = ref(null)

const activeBuffer = computed(() => {
  return renderPayloadToBuffer(store.payloadObject)
})

const onHoverCoord = (coord) => {
  currentCoord.value = coord
}

const onSelectCoord = (coord) => {
  if (!coord) return
  selectedCoord.value = coord

  if (store.pickTarget) {
    const { type, index, field } = store.pickTarget

    if (type === 'text' && store.textItems[index]) {
      store.textItems[index].x = coord.x
      store.textItems[index].y = coord.y
      ElMessage.success(`已设置文本 #${index + 1} 坐标为 (${coord.x}, ${coord.y})`)
    } else if (type === 'draw' && store.drawItems[index]) {
      const item = store.drawItems[index]
      if (field === 'dp_point' || field === 'rect_origin' || field === 'circle_center') {
        item.params[0] = coord.x
        item.params[1] = coord.y
        ElMessage.success(`已设置坐标为 (${coord.x}, ${coord.y})`)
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
  justify-content: center;
  align-items: center;
  background-color: #050507;
  overflow: hidden;
  padding: 16px;
  box-sizing: border-box;
}

.layout-right {
  width: 480px;
  height: 100vh;
  max-height: 100vh;
  flex-shrink: 0;
  box-sizing: border-box;
  overflow: hidden;
}

.preview-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  max-width: 100%;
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
  width: 210px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
}
</style>