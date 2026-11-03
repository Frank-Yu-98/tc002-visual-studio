<template>
  <div class="control-panel">
    <el-tabs v-model="activeTab" class="custom-tabs">
      <!-- 1. Text 文本列表 -->
      <el-tab-pane label="文本 (Text)" name="text" class="tab-pane-content">
        <div class="tab-actions">
          <el-button size="small" type="primary" @click="store.addTextItem">
            + 添加文本段落
          </el-button>
        </div>

        <div class="scroll-area">
          <div
            v-for="(item, idx) in store.textItems"
            :key="item.id"
            class="item-card"
            :class="{ 'is-disabled': !item.visible }"
            @mouseenter="store.hoveredItem = { type: 'text', index: idx }"
            @mouseleave="store.hoveredItem = null"
          >
            <div class="item-card-header">
              <div class="header-left">
                <el-switch v-model="item.visible" size="small" inline-prompt active-text="显" inactive-text="隐" />
                <span class="card-title">#{{ idx + 1 }} 文本</span>
              </div>
              <div class="header-right">
                <el-button size="small" link :disabled="idx === 0" @click="store.moveTextItem(idx, -1)">▲</el-button>
                <el-button size="small" link :disabled="idx === store.textItems.length - 1" @click="store.moveTextItem(idx, 1)">▼</el-button>
                <el-button size="small" type="danger" link @click="store.removeTextItem(idx)">删除</el-button>
              </div>
            </div>

            <div class="form-row">
              <div class="form-col" style="flex: 2;">
                <label>文本内容 (ASCII)</label>
                <el-input size="small" v-model="item.content" placeholder="HELLO" />
              </div>
              <div class="form-col" style="flex: 1.2;">
                <label>字号规格</label>
                <el-select size="small" v-model="item.fontHeight">
                  <el-option label="10px 大号" :value="10" />
                  <el-option label="5px 小号" :value="5" />
                </el-select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-col">
                <label>X 坐标 (-1000自适应)</label>
                <el-input-number size="small" v-model="item.x" :min="-1000" :max="51" />
              </div>
              <div class="form-col">
                <label>Y 坐标 (-1000自适应)</label>
                <el-input-number size="small" v-model="item.y" :min="-1000" :max="15" />
              </div>
              <div class="form-col btn-col">
                <label>&nbsp;</label>
                <el-button
                  size="small"
                  :type="isTargetActive('text', idx, 'point') ? 'danger' : 'primary'"
                  :plain="!isTargetActive('text', idx, 'point')"
                  @click="togglePick('text', idx, 'point')"
                >
                  {{ isTargetActive('text', idx, 'point') ? '取点中...' : '屏幕取点' }}
                </el-button>
              </div>
            </div>

            <div class="form-row">
              <div class="form-col">
                <label>文字颜色</label>
                <div class="color-picker-wrap">
                  <el-color-picker size="small" v-model="item.color" />
                  <span class="color-code">{{ item.color }}</span>
                </div>
              </div>
              <div class="form-col">
                <label>水平 / 垂直对齐</label>
                <div class="align-selects">
                  <el-select size="small" v-model="item.align">
                    <el-option label="左对齐" value="left" />
                    <el-option label="居中" value="center" />
                    <el-option label="右对齐" value="right" />
                  </el-select>
                  <el-select size="small" v-model="item.valign">
                    <el-option label="顶部" value="top" />
                    <el-option label="居中" value="middle" />
                    <el-option label="底部" value="bottom" />
                  </el-select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 2. Draw 绘制指令 -->
      <el-tab-pane label="绘制 (Draw)" name="draw" class="tab-pane-content">
        <div class="tab-actions">
          <el-dropdown @command="store.addDrawItem">
            <el-button size="small" type="primary">
              + 添加绘图指令
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="dp">单点 (dp)</el-dropdown-item>
                <el-dropdown-item command="dl">直线 (dl)</el-dropdown-item>
                <el-dropdown-item command="dr">空心矩形 (dr)</el-dropdown-item>
                <el-dropdown-item command="df">填充矩形 (df)</el-dropdown-item>
                <el-dropdown-item command="dc">空心圆 (dc)</el-dropdown-item>
                <el-dropdown-item command="dfc">填充圆 (dfc)</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <div class="scroll-area">
          <div
            v-for="(item, idx) in store.drawItems"
            :key="item.id"
            class="item-card"
            :class="{ 'is-disabled': !item.visible }"
            @mouseenter="store.hoveredItem = { type: 'draw', index: idx }"
            @mouseleave="store.hoveredItem = null"
          >
            <div class="item-card-header">
              <div class="header-left">
                <el-switch v-model="item.visible" size="small" inline-prompt active-text="显" inactive-text="隐" />
                <el-tag size="small" effect="dark" type="info">{{ item.type }}</el-tag>
              </div>
              <div class="header-right">
                <el-button size="small" link :disabled="idx === 0" @click="store.moveDrawItem(idx, -1)">▲</el-button>
                <el-button size="small" link :disabled="idx === store.drawItems.length - 1" @click="store.moveDrawItem(idx, 1)">▼</el-button>
                <el-button size="small" type="danger" link @click="store.removeDrawItem(idx)">删除</el-button>
              </div>
            </div>

            <!-- dp: [x, y, color] -->
            <template v-if="item.type === 'dp'">
              <div class="form-row">
                <div class="form-col">
                  <label>X</label>
                  <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                </div>
                <div class="form-col">
                  <label>Y</label>
                  <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('draw', idx, 'dp_point') ? 'danger' : 'primary'" :plain="!isTargetActive('draw', idx, 'dp_point')" @click="togglePick('draw', idx, 'dp_point')">屏幕取点</el-button>
                </div>
                <div class="form-col" style="flex: 0 0 40px;">
                  <label>颜色</label>
                  <el-color-picker size="small" v-model="item.params[2]" />
                </div>
              </div>
            </template>

            <!-- dl: [x0, y0, x1, y1, color] -->
            <template v-else-if="item.type === 'dl'">
              <div class="form-row">
                <div class="form-col">
                  <label>起点 X0, Y0</label>
                  <div class="param-pair">
                    <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                    <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                  </div>
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('draw', idx, 'dl_start') ? 'danger' : 'primary'" :plain="!isTargetActive('draw', idx, 'dl_start')" @click="togglePick('draw', idx, 'dl_start')">取起点</el-button>
                </div>
              </div>
              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col">
                  <label>终点 X1, Y1</label>
                  <div class="param-pair">
                    <el-input-number size="small" v-model="item.params[2]" :min="0" :max="51" />
                    <el-input-number size="small" v-model="item.params[3]" :min="0" :max="15" />
                  </div>
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('draw', idx, 'dl_end') ? 'danger' : 'primary'" :plain="!isTargetActive('draw', idx, 'dl_end')" @click="togglePick('draw', idx, 'dl_end')">取终点</el-button>
                </div>
              </div>
              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col">
                  <label>线条颜色</label>
                  <div class="color-picker-wrap">
                    <el-color-picker size="small" v-model="item.params[4]" />
                    <span class="color-code">{{ item.params[4] }}</span>
                  </div>
                </div>
              </div>
            </template>

            <!-- dr / df: [x, y, w, h, color] -->
            <template v-else-if="item.type === 'dr' || item.type === 'df'">
              <div class="form-row">
                <div class="form-col">
                  <label>起始 X, Y</label>
                  <div class="param-pair">
                    <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                    <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                  </div>
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('draw', idx, 'rect_origin') ? 'danger' : 'primary'" :plain="!isTargetActive('draw', idx, 'rect_origin')" @click="togglePick('draw', idx, 'rect_origin')">取起点</el-button>
                </div>
              </div>
              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col">
                  <label>宽度 W, 高度 H</label>
                  <div class="param-pair">
                    <el-input-number size="small" v-model="item.params[2]" :min="1" :max="52" />
                    <el-input-number size="small" v-model="item.params[3]" :min="1" :max="16" />
                  </div>
                </div>
                <div class="form-col">
                  <label>颜色</label>
                  <div class="color-picker-wrap">
                    <el-color-picker size="small" v-model="item.params[4]" />
                    <span class="color-code">{{ item.params[4] }}</span>
                  </div>
                </div>
              </div>
            </template>

            <!-- dc / dfc: [x, y, r, color] -->
            <template v-else-if="item.type === 'dc' || item.type === 'dfc'">
              <div class="form-row">
                <div class="form-col">
                  <label>圆心 X, Y</label>
                  <div class="param-pair">
                    <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                    <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                  </div>
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('draw', idx, 'circle_center') ? 'danger' : 'primary'" :plain="!isTargetActive('draw', idx, 'circle_center')" @click="togglePick('draw', idx, 'circle_center')">取圆心</el-button>
                </div>
              </div>
              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col">
                  <label>半径 R</label>
                  <el-input-number size="small" v-model="item.params[2]" :min="1" :max="26" />
                </div>
                <div class="form-col">
                  <label>圆颜色</label>
                  <div class="color-picker-wrap">
                    <el-color-picker size="small" v-model="item.params[3]" />
                    <span class="color-code">{{ item.params[3] }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </el-tab-pane>

      <!-- 3. 草稿快照管理 -->
      <el-tab-pane label="草稿快照" name="snapshot" class="tab-pane-content">
        <div class="tab-actions">
          <el-button size="small" type="primary" @click="handleSaveSnapshot">
            保存当前为快照
          </el-button>
        </div>

        <div class="scroll-area">
          <div
            v-for="(snap, idx) in store.snapshots"
            :key="snap.id"
            class="item-card snapshot-card"
          >
            <div class="item-card-header">
              <span class="card-title">{{ snap.name }}</span>
              <div>
                <el-button size="small" type="primary" link @click="store.loadSnapshot(snap)">载入</el-button>
                <el-button size="small" type="danger" link @click="store.deleteSnapshot(idx)">删除</el-button>
              </div>
            </div>
          </div>
          <div v-if="store.snapshots.length === 0" class="empty-tip">
            暂无草稿快照，点击上方按钮可快速留底
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import { useDeviceStore } from '../stores/deviceStore.js'

const store = useDeviceStore()
const activeTab = ref('text')

const togglePick = (type, index, field) => {
  if (isTargetActive(type, index, field)) {
    store.pickTarget = null
  } else {
    store.pickTarget = { type, index, field }
  }
}

const isTargetActive = (type, index, field) => {
  return (
    store.pickTarget?.type === type &&
    store.pickTarget?.index === index &&
    store.pickTarget?.field === field
  )
}

const handleSaveSnapshot = () => {
  ElMessageBox.prompt('请输入草稿名称', '保存快照', {
    confirmButtonText: '保存',
    cancelButtonText: '取消',
    inputValue: '排版方案'
  }).then(({ value }) => {
    store.saveSnapshot(value)
    ElMessage.success('快照保存成功')
  }).catch(() => {})
}
</script>

<style scoped>
.control-panel {
  width: 100%;
  height: 100vh;
  box-sizing: border-box;
  padding: 14px 16px;
  background: #101014;
  border-right: 1px solid #222228;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.custom-tabs {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.el-tabs__content) {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

:deep(.el-tabs__header) {
  margin-bottom: 12px;
  flex-shrink: 0;
}

.tab-pane-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.tab-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-right: 8px; /* 解决贴边问题，让出滚动条与卡片间隙 */
}

.item-card {
  background: #16161c;
  border: 1px solid #262630;
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 12px;
  transition: opacity 0.2s, border-color 0.2s;
  box-sizing: border-box;
}

.item-card:hover {
  border-color: #3b3b48;
}

.item-card.is-disabled {
  opacity: 0.45;
}

.item-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.card-title {
  font-size: 12px;
  font-weight: 600;
  color: #cfd3dc;
}

.form-row {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
  align-items: flex-end;
}

.form-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0; /* 允许 flex 容器内的输入框自然收缩 */
}

.btn-col {
  flex: 0 0 auto;
}

/* 强制让数字输入框和选择框填满各自的 col */
:deep(.el-input-number.is-without-controls),
:deep(.el-input-number) {
  width: 100% !important;
}

:deep(.el-select) {
  width: 100% !important;
}

label {
  font-size: 11px;
  color: #7b8296;
}

.param-pair {
  display: flex;
  gap: 6px;
}

.align-selects {
  display: flex;
  gap: 6px;
}

.color-picker-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-code {
  font-size: 11px;
  color: #a0a6b8;
  font-family: monospace;
}

.empty-tip {
  text-align: center;
  font-size: 12px;
  color: #555866;
  padding: 40px 0;
}
</style>