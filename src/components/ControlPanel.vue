<template>
  <div class="control-panel">
    <!-- 全局常驻的 App 存活时间 (duration) 设置卡片 -->
    <div class="duration-card">
      <div class="duration-card-left">
        <el-icon class="duration-icon" :size="16">
          <Timer />
        </el-icon>
        <div class="duration-text-group">
          <div class="duration-title-row">
            <span class="duration-title">App 存活时间 (duration)</span>
            <el-tag size="small" effect="plain" :type="store.duration > 0 ? 'warning' : 'success'"
              class="duration-badge">
              {{ store.duration > 0 ? `${store.duration}s 后销毁` : '永久驻留' }}
            </el-tag>
          </div>
          <span class="duration-desc">0 = 永久；正数到期自动销毁</span>
        </div>
      </div>

      <div class="duration-card-right">
        <el-input-number size="small" v-model="store.duration" :min="0" :max="86400" :step="10"
          style="width: 92px !important;" />
        <el-dropdown size="small" trigger="click" @command="(sec) => (store.duration = sec)">
          <el-button size="small" plain class="quick-select-btn">
            <span>快捷</span>
            <el-icon class="el-icon--right">
              <ArrowDown />
            </el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="0">0s (永久存在)</el-dropdown-item>
              <el-dropdown-item :command="10" divided>10s 后自动销毁</el-dropdown-item>
              <el-dropdown-item :command="30">30s 后自动销毁</el-dropdown-item>
              <el-dropdown-item :command="60">60s 后自动销毁</el-dropdown-item>
              <el-dropdown-item :command="300">300s (5 分钟)</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="custom-tabs">
      <!-- 1. Text 文本列表 -->
      <el-tab-pane label="文本 (Text)" name="text" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showTextTip = !showTextTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">2.0.0+ 图层与渲染规范</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showTextTip ? '收起' : '展开' }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showTextTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showTextTip" class="notice-body">
            渲染顺序：Image（底层）→ Text（中层）→ Draw（顶层）；支持 display 独立矩形布局、speed 独立滚动及 ℃/℉ 温度单位。
          </div>
        </div>

        <div class="tab-actions between-actions">
          <div class="collapse-all-btns">
            <el-button size="small" link @click="setAllTextCollapsed(true)">全部折叠</el-button>
            <span class="mini-divider">|</span>
            <el-button size="small" link @click="setAllTextCollapsed(false)">全部展开</el-button>
          </div>
          <el-button size="small" type="primary" @click="handleAddText">
            + 添加文本段落
          </el-button>
        </div>

        <div ref="textScrollRef" class="scroll-area">
          <div v-for="(item, idx) in store.textItems" :key="item.id" class="item-card"
            :class="{ 'is-disabled': !item.visible, 'is-collapsed': isCardCollapsed(item.id) }"
            @mouseenter="store.hoveredItem = { type: 'text', index: idx }" @mouseleave="store.hoveredItem = null">
            <div class="item-card-header" :class="{ 'collapsed-header': isCardCollapsed(item.id) }">
              <div class="header-left">
                <el-button link size="small" class="collapse-arrow-btn"
                  :title="isCardCollapsed(item.id) ? '展开编辑面板' : '折叠面板'" @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt active-text="显示" inactive-text="隐藏"
                  class="vis-switch" @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>

                <span v-if="isCardCollapsed(item.id)" class="collapsed-summary"
                  :style="{ color: item.color || '#cfd3dc' }" @click="toggleCardCollapse(item.id)">
                  "{{ item.content || '空' }}" · {{ item.fontSize }}
                </span>
              </div>

              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveTextItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.textItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveTextItem(idx, 1)" />
                  </el-tooltip>

                  <el-tooltip content="复制该文本段落" placement="top" :show-after="300">
                    <el-button :icon="CopyDocument" class="action-btn" @click="handleDuplicateText(idx)" />
                  </el-tooltip>

                  <el-popconfirm title="确认删除该文本段落？" confirm-button-text="删除" cancel-button-text="取消"
                    confirm-button-type="danger" @confirm="store.removeTextItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
            </div>

            <div v-show="!isCardCollapsed(item.id)" class="item-card-body">
              <div class="form-row">
                <div class="form-col">
                  <div class="label-with-quick">
                    <label>文本内容 (ASCII 及 ℃ / ℉)</label>
                    <div class="temp-quick-btns">
                      <el-button size="small" plain class="mini-glyph-btn" @click="appendTempChar(item, '℃')">
                        + ℃
                      </el-button>
                      <el-button size="small" plain class="mini-glyph-btn" @click="appendTempChar(item, '℉')">
                        + ℉
                      </el-button>
                    </div>
                  </div>
                  <el-input size="small" v-model="item.content" maxlength="128" placeholder="HELLO / 23℃"
                    @input="(val) => handleTextInput(item, val)" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.15;">
                  <label>字号 (fontSize)</label>
                  <el-select size="small" v-model="item.fontSize">
                    <el-option label="big (10px 大号)" value="big" />
                    <el-option label="small (5px 小号)" value="small" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 0.9;">
                  <label>字间距</label>
                  <el-input-number size="small" v-model="item.charSpacing" :min="0" :max="10" />
                </div>
                <div class="form-col" style="flex: 1.1;">
                  <el-tooltip content="毫秒/像素，仅文本宽度超出 display.rect.w 时独立循环左移滚动；0 表示静态不滚动" placement="top">
                    <label>滚动速度 (ms/px)</label>
                  </el-tooltip>
                  <el-input-number size="small" v-model="item.speed" :min="0" :max="2000" :step="10" />
                </div>
              </div>

              <div class="rect-config-block">
                <div class="rect-header">
                  <label>显示视口 display.rect {x, y, w, h} (超界裁剪)</label>
                  <el-button-group size="small">
                    <el-tooltip content="重置为全屏 52×16 视口" placement="top" :show-after="300">
                      <el-button :icon="FullScreen" class="rect-btn" @click="resetRect(item)">
                        全屏
                      </el-button>
                    </el-tooltip>
                    <el-tooltip content="在屏幕上拾取矩形左上角起点" placement="top" :show-after="300">
                      <el-button :type="isTargetActive('text', idx, 'rect_origin') ? 'danger' : 'primary'"
                        :plain="!isTargetActive('text', idx, 'rect_origin')" :icon="Aim" class="rect-btn"
                        @click="togglePick('text', idx, 'rect_origin')">
                        {{ isTargetActive('text', idx, 'rect_origin') ? '取点中...' : '取起点' }}
                      </el-button>
                    </el-tooltip>
                  </el-button-group>
                </div>
                <div class="form-row" style="margin-bottom: 0;">
                  <div class="form-col">
                    <span class="sub-input-label">起点 X</span>
                    <el-input-number size="small" v-model="item.rect.x" :min="-52" :max="51" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">起点 Y</span>
                    <el-input-number size="small" v-model="item.rect.y" :min="-16" :max="15" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">宽度 W</span>
                    <el-input-number size="small" v-model="item.rect.w" :min="1" :max="52" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">高度 H</span>
                    <el-input-number size="small" v-model="item.rect.h" :min="1" :max="16" />
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.05;">
                  <label>水平定位 (horizontal)</label>
                  <el-select size="small" v-model="item.horizontalMode">
                    <el-option label="区域对齐" value="align" />
                    <el-option label="相对偏移 (px)" value="offset" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 1.15;">
                  <label>{{ item.horizontalMode === 'align' ? '水平对齐方式' : '相对 rect.x 偏移' }}</label>
                  <el-select v-if="item.horizontalMode === 'align'" size="small" v-model="item.horizontalAlign">
                    <el-option label="靠左 (left)" value="left" />
                    <el-option label="居中 (center)" value="center" />
                    <el-option label="靠右 (right)" value="right" />
                  </el-select>
                  <el-input-number v-else size="small" v-model="item.horizontalOffset" :min="-52" :max="51" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.05;">
                  <label>垂直定位 (vertical)</label>
                  <el-select size="small" v-model="item.verticalMode">
                    <el-option label="区域对齐" value="align" />
                    <el-option label="相对偏移 (px)" value="offset" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 1.15;">
                  <label>{{ item.verticalMode === 'align' ? '垂直对齐方式' : '相对 rect.y 偏移' }}</label>
                  <el-select v-if="item.verticalMode === 'align'" size="small" v-model="item.verticalAlign">
                    <el-option label="靠顶 (top)" value="top" />
                    <el-option label="居中 (middle)" value="middle" />
                    <el-option label="靠底 (bottom)" value="bottom" />
                  </el-select>
                  <el-input-number v-else size="small" v-model="item.verticalOffset" :min="-16" :max="15" />
                </div>
              </div>

              <div class="form-row" style="margin-top: 4px; margin-bottom: 0; align-items: center;">
                <div class="form-col">
                  <label>文字颜色</label>
                  <div class="color-picker-wrap">
                    <el-color-picker size="small" v-model="item.color" />
                    <span class="color-code">{{ item.color }}</span>
                  </div>
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('text', idx, 'point') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('text', idx, 'point')" :icon="Aim"
                    @click="togglePick('text', idx, 'point')">
                    {{ isTargetActive('text', idx, 'point') ? '点击屏幕定偏移...' : '屏幕取文字起点' }}
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 2. Draw 绘制指令 -->
      <el-tab-pane label="绘制 (Draw)" name="draw" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showDrawTip = !showDrawTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">硬件图层层级规则</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showDrawTip ? '收起' : '展开' }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showDrawTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showDrawTip" class="notice-body">
            实机渲染顺序：Image（底层）→ Text（中层）→ Draw（顶层），Draw 位于最顶层会覆盖下方元素。
          </div>
        </div>

        <div class="tab-actions draw-actions">
          <div class="left-meta-group">
            <span class="limit-indicator" :class="{ 'is-limit': store.drawItems.length >= 32 }">
              指令: {{ store.drawItems.length }}/32
            </span>
            <span class="mini-divider">|</span>
            <el-button size="small" link @click="setAllDrawCollapsed(true)">全折叠</el-button>
            <el-button size="small" link @click="setAllDrawCollapsed(false)">全展开</el-button>
          </div>

          <el-tooltip :content="'已达官方单应用上限 (最多 32 个绘制指令)'" :disabled="store.drawItems.length < 32" placement="top">
            <div>
              <el-dropdown @command="handleAddDraw" :disabled="store.drawItems.length >= 32">
                <el-button size="small" type="primary" :disabled="store.drawItems.length >= 32">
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
                    <el-dropdown-item command="dt" divided>绘图文本 (dt)</el-dropdown-item>
                    <el-dropdown-item command="db">位图 (db)</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </el-tooltip>
        </div>

        <div ref="drawScrollRef" class="scroll-area">
          <div v-for="(item, idx) in store.drawItems" :key="item.id" class="item-card"
            :class="{ 'is-disabled': !item.visible, 'is-collapsed': isCardCollapsed(item.id) }"
            @mouseenter="store.hoveredItem = { type: 'draw', index: idx }" @mouseleave="store.hoveredItem = null">
            <div class="item-card-header" :class="{ 'collapsed-header': isCardCollapsed(item.id) }">
              <div class="header-left">
                <el-button link size="small" class="collapse-arrow-btn"
                  :title="isCardCollapsed(item.id) ? '展开编辑面板' : '折叠面板'" @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt active-text="显示" inactive-text="隐藏"
                  class="vis-switch" @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" type="info" @click="toggleCardCollapse(item.id)">
                  {{ getDrawTypeName(item.type) }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveDrawItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.drawItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveDrawItem(idx, 1)" />
                  </el-tooltip>

                  <el-tooltip :content="store.drawItems.length >= 32 ? '已达 32 条指令上限' : '复制该绘图指令'" placement="top"
                    :show-after="300">
                    <el-button :disabled="store.drawItems.length >= 32" :icon="CopyDocument" class="action-btn"
                      @click="handleDuplicateDraw(idx)" />
                  </el-tooltip>

                  <el-popconfirm title="确认删除该绘图指令？" confirm-button-text="删除" cancel-button-text="取消"
                    confirm-button-type="danger" @confirm="store.removeDrawItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
            </div>

            <div v-show="!isCardCollapsed(item.id)" class="item-card-body">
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dp_point') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dp_point')" @click="togglePick('draw', idx, 'dp_point')">
                      屏幕取点
                    </el-button>
                  </div>
                  <div class="form-col" style="flex: 0 0 40px;">
                    <label>颜色</label>
                    <el-color-picker size="small" v-model="item.params[2]" />
                  </div>
                </div>
              </template>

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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dl_start') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dl_start')" @click="togglePick('draw', idx, 'dl_start')">
                      取起点
                    </el-button>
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dl_end') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dl_end')" @click="togglePick('draw', idx, 'dl_end')">
                      取终点
                    </el-button>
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'rect_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'rect_origin')"
                      @click="togglePick('draw', idx, 'rect_origin')">
                      取起点
                    </el-button>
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'circle_center') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'circle_center')"
                      @click="togglePick('draw', idx, 'circle_center')">
                      取圆心
                    </el-button>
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

              <template v-else-if="item.type === 'dt'">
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dt_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dt_origin')" @click="togglePick('draw', idx, 'dt_origin')">
                      取起点
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col" style="flex: 2;">
                    <div class="label-with-quick">
                      <label>文字内容 (固定 big 大字号，支持 ℃ / ℉)</label>
                      <div class="temp-quick-btns">
                        <el-button size="small" plain class="mini-glyph-btn" @click="appendDtTempChar(item, '℃')">
                          + ℃
                        </el-button>
                        <el-button size="small" plain class="mini-glyph-btn" @click="appendDtTempChar(item, '℉')">
                          + ℉
                        </el-button>
                      </div>
                    </div>
                    <el-input size="small" v-model="item.params[2]" maxlength="24"
                      @input="(val) => (item.params[2] = sanitizeAllowedText(val))" />
                  </div>
                  <div class="form-col" style="flex: 1;">
                    <label>颜色</label>
                    <div class="color-picker-wrap">
                      <el-color-picker size="small" v-model="item.params[3]" />
                      <span class="color-code">{{ item.params[3] }}</span>
                    </div>
                  </div>
                </div>
              </template>

              <template v-else-if="item.type === 'db'">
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
                    <el-button size="small" :type="isTargetActive('draw', idx, 'db_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'db_origin')" @click="togglePick('draw', idx, 'db_origin')">
                      取起点
                    </el-button>
                  </div>
                </div>

                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>位图宽度 W</label>
                    <el-input-number size="small" v-model="item.params[2]" :min="1" :max="52"
                      @change="() => checkBmpLength(item)" />
                  </div>
                  <div class="form-col">
                    <label>位图高度 H</label>
                    <el-input-number size="small" v-model="item.params[3]" :min="1" :max="16"
                      @change="() => checkBmpLength(item)" />
                  </div>
                </div>

                <div class="db-action-row">
                  <el-button size="small" :type="store.editingDbIndex === idx ? 'danger' : 'primary'"
                    @click="toggleEditOnStage(idx)">
                    {{ store.editingDbIndex === idx ? '正在主屏绘制中 (点击退出)' : '在主屏上绘制' }}
                  </el-button>

                  <el-dropdown size="small" @command="(presetKey) => applyBmpPreset(item, presetKey)">
                    <el-button size="small" plain>载入预设</el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item v-for="(preset, key) in PRESETS_8X8" :key="key" :command="key">
                          {{ preset.name }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>

                  <el-upload ref="imageUploadRef" action="#" :auto-upload="false" :show-file-list="false"
                    accept="image/png,image/jpeg,image/bmp" :on-change="(file) => handleImageToBmp(item, file)">
                    <el-button size="small" plain>图片取样</el-button>
                  </el-upload>
                </div>
              </template>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 3. Image 图像图层管理 -->
      <el-tab-pane label="图像 (Image)" name="image" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showImageTip = !showImageTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">官方 Image 协议规范</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showImageTip ? '收起' : '展开' }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showImageTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showImageTip" class="notice-body">
            单 App 最多处理前 6 项（GIF ≤ 3）；Base64 ≤ 60KB；超出 52×16 裁剪不缩放；PNG 透明区域跳过绘制保留底层内容。
          </div>
        </div>

        <div class="tab-actions draw-actions">
          <div class="left-meta-group">
            <span class="limit-indicator" :class="{ 'is-limit': store.imageStats.total >= 6 }">
              总计: {{ store.imageStats.total }}/6 (GIF {{ store.imageStats.gifCount }}/3)
            </span>
          </div>

          <el-upload ref="imgLayerUploadRef" action="#" :auto-upload="false" :show-file-list="false"
            accept="image/png,image/jpeg,image/gif" :disabled="store.imageStats.total >= 6"
            :on-change="handleAddImageFile" class="snapshot-uploader-wrapper">
            <el-button size="small" type="primary" :disabled="store.imageStats.total >= 6">
              + 上传 PNG / JPEG / GIF
            </el-button>
          </el-upload>
        </div>

        <div ref="imageScrollRef" class="scroll-area">
          <div v-for="(item, idx) in store.imageItems" :key="item.id" class="item-card"
            :class="{ 'is-disabled': !item.visible, 'is-collapsed': isCardCollapsed(item.id) }"
            @mouseenter="store.hoveredItem = { type: 'image', index: idx }" @mouseleave="store.hoveredItem = null">
            <div class="item-card-header" :class="{ 'collapsed-header': isCardCollapsed(item.id) }">
              <div class="header-left">
                <el-button link size="small" class="collapse-arrow-btn"
                  :title="isCardCollapsed(item.id) ? '展开编辑面板' : '折叠面板'" @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt active-text="显示" inactive-text="隐藏"
                  class="vis-switch" @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" :type="item.isGif ? 'warning' : 'success'"
                  @click="toggleCardCollapse(item.id)">
                  {{ item.isGif ? `GIF (${item.frameCount}帧)` : '静态图' }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveImageItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.imageItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveImageItem(idx, 1)" />
                  </el-tooltip>

                  <el-popconfirm title="确认移除该图像元素？" confirm-button-text="删除" cancel-button-text="取消"
                    confirm-button-type="danger" @confirm="store.removeImageItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
            </div>

            <div v-show="!isCardCollapsed(item.id)" class="item-card-body">
              <div class="image-preview-box">
                <img :src="item.data" class="thumb-img" alt="preview" />
                <div class="image-meta">
                  <div class="meta-name" :title="item.name">{{ item.name }}</div>
                  <div class="meta-detail">
                    原始尺寸: {{ item.width }}×{{ item.height }} px · 体积: {{ item.sizeKb }} KB
                  </div>
                </div>
              </div>

              <div class="form-row" style="margin-top: 8px; margin-bottom: 0;">
                <div class="form-col">
                  <label>绘制起点 X</label>
                  <el-input-number size="small" v-model="item.position[0]" :min="-51" :max="51" />
                </div>
                <div class="form-col">
                  <label>绘制起点 Y</label>
                  <el-input-number size="small" v-model="item.position[1]" :min="-15" :max="15" />
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('image', idx, 'image_pos') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('image', idx, 'image_pos')" @click="togglePick('image', idx, 'image_pos')">
                    {{ isTargetActive('image', idx, 'image_pos') ? '取点中...' : '屏幕取起点' }}
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="store.imageItems.length === 0" class="empty-tip">
            暂无图像图层，点击右上角上传 PNG / JPEG 或 GIF 动图
          </div>
        </div>
      </el-tab-pane>

      <!-- 4. 草稿快照与示例模板管理 -->
      <el-tab-pane label="草稿快照" name="snapshot" class="tab-pane-content">
        <el-alert type="warning" :closable="false" show-icon class="snapshot-storage-tip">
          <template #title>
            <span class="tip-title warning-title">数据存储提醒</span>
          </template>
          <template #default>
            快照与当前图层均通过浏览器本地缓存（Local Storage / Cookie）记录，清理浏览器历史数据或 Cookie 会导致所有保存的快照丢失，请注意及时备份重要 JSON。
          </template>
        </el-alert>

        <div class="tab-actions snapshot-actions">
          <el-button size="small" type="primary" @click="handleSaveSnapshot">
            + 保存当前快照
          </el-button>

          <div class="io-btn-group">
            <el-upload ref="snapshotUploadRef" action="#" :auto-upload="false" :show-file-list="false"
              accept=".json,application/json" :on-change="handleImportSnapshotFile" class="snapshot-uploader-wrapper">
              <el-button size="small" plain>导入快照文件</el-button>
            </el-upload>

            <el-button size="small" plain @click="handleExportAllSnapshots">
              导出全部快照
            </el-button>
          </div>
        </div>

        <div class="timeline-export-bar">
          <div class="timeline-export-left">
            <span class="timeline-export-title">时间轴批量导出 (ZIP)</span>
            <el-select v-model="timelineExportScale" size="small" style="width: 140px !important;"
              :disabled="isExportingTimeline">
              <el-option label="1× (52×16)" :value="1" />
              <el-option label="8× (416×128)" :value="8" />
              <el-option label="16× (832×256)" :value="16" />
            </el-select>
          </div>

          <el-upload ref="timelineUploadRef" action="#" :auto-upload="false" :show-file-list="false"
            accept=".json,application/json" :disabled="isExportingTimeline"
            :on-change="handleImportTimelineAndExport" class="snapshot-uploader-wrapper">
            <el-button size="small" type="success" plain :loading="isExportingTimeline">
              {{ isExportingTimeline ? '渲染中...' : '导入 timeline.json' }}
            </el-button>
          </el-upload>
        </div>

        <div v-if="isExportingTimeline" class="timeline-progress-box">
          <el-progress
            :percentage="timelineProgress.total ? Math.round((timelineProgress.current / timelineProgress.total) * 100) : 0"
            :stroke-width="6"
          />
          <div class="timeline-progress-text">
            {{ timelineProgress.current }} / {{ timelineProgress.total }} · {{ timelineProgress.fileName }}
          </div>
        </div>

        <div class="scroll-area">
          <div class="section-sub-label">我的草稿快照 ({{ store.snapshots.length }})</div>
          <div v-for="(snap, idx) in store.snapshots" :key="snap.id" class="item-card snapshot-card">
            <div class="item-card-header" style="margin-bottom: 0;">
              <div class="header-left">
                <span class="card-title">{{ snap.name }}</span>
                <el-tag v-if="getHiddenLayerCount(snap) > 0" size="small" type="info" effect="plain"
                  style="margin-left: 6px; font-size: 10px; height: 18px; padding: 0 5px;">
                  含 {{ getHiddenLayerCount(snap) }} 个隐藏图层
                </el-tag>
              </div>
              <div class="header-right">
                <el-button size="small" type="primary" link @click="handleLoadUserSnapshot(snap)">
                  载入
                </el-button>
                <el-button size="small" type="success" link @click="handleDownloadSingleSnapshot(snap)">
                  下载
                </el-button>
                <el-popconfirm title="确认删除该草稿快照？" confirm-button-text="删除" cancel-button-text="取消"
                  confirm-button-type="danger" @confirm="store.deleteSnapshot(idx)">
                  <template #reference>
                    <el-button size="small" type="danger" plain :icon="Delete" class="del-btn">
                      删除
                    </el-button>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>

          <div v-if="store.snapshots.length === 0" class="empty-tip" style="padding: 20px 0;">
            暂无自定义快照，可点击上方保存或体验下方内置示例
          </div>

          <div class="section-sub-label" style="margin-top: 16px;">内置示例模板 (一键体验 · 2.0.0+)</div>
          <div v-for="tpl in BUILTIN_TEMPLATES" :key="tpl.id" class="item-card template-card">
            <div class="item-card-header" style="margin-bottom: 4px;">
              <span class="card-title">{{ tpl.name }}</span>
              <el-button size="small" type="primary" plain class="rect-btn" @click="handleLoadBuiltinTemplate(tpl)">
                应用模板
              </el-button>
            </div>
            <div class="tpl-desc">{{ tpl.desc }}</div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import {
  Delete,
  Top,
  Bottom,
  FullScreen,
  Aim,
  CopyDocument,
  Timer,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  InfoFilled
} from '@element-plus/icons-vue'
import { useDeviceStore, stringifyCompact, sanitizeAllowedText } from '../stores/deviceStore.js'
import { decodeImageDataUrl } from '../utils/imageDecoder.js'
import { PRESETS_8X8, BUILTIN_TEMPLATES } from '../utils/pixelPresets.js'
import { exportTimelineToZip } from '../utils/timelineExporter.js'

const store = useDeviceStore()
const activeTab = ref('text')
const snapshotUploadRef = ref(null)
const timelineUploadRef = ref(null)
const imageUploadRef = ref(null)
const imgLayerUploadRef = ref(null)

const showTextTip = ref(false)
const showDrawTip = ref(false)
const showImageTip = ref(false)

const timelineExportScale = ref(16)
const isExportingTimeline = ref(false)
const timelineProgress = reactive({
  current: 0,
  total: 0,
  fileName: ''
})

const collapsedCards = reactive({})
for (const item of [...store.textItems, ...store.drawItems, ...store.imageItems]) {
  if (item && item.visible === false) {
    collapsedCards[item.id] = true
  }
}

const isCardCollapsed = (id) => Boolean(collapsedCards[id])

const toggleCardCollapse = (id) => {
  collapsedCards[id] = !collapsedCards[id]
}

const handleVisibilityAutoCollapse = (id, isVisible) => {
  collapsedCards[id] = !isVisible
}

const setAllTextCollapsed = (collapsed) => {
  for (const item of store.textItems) {
    collapsedCards[item.id] = collapsed
  }
}

const setAllDrawCollapsed = (collapsed) => {
  for (const item of store.drawItems) {
    collapsedCards[item.id] = collapsed
  }
}

const getHiddenLayerCount = (snap) => {
  const ws = snap?.workspace
  if (!ws) return 0
  const all = [
    ...(Array.isArray(ws.textItems) ? ws.textItems : []),
    ...(Array.isArray(ws.drawItems) ? ws.drawItems : []),
    ...(Array.isArray(ws.imageItems) ? ws.imageItems : [])
  ]
  return all.filter((item) => item && item.visible === false).length
}

const handleLoadUserSnapshot = async (snap) => {
  await store.loadSnapshot(snap)
  for (const item of [...store.textItems, ...store.drawItems, ...store.imageItems]) {
    if (item) {
      collapsedCards[item.id] = item.visible === false
    }
  }
  ElMessage.success(`已载入草稿快照: ${snap.name}`)
}

const textScrollRef = ref(null)
const drawScrollRef = ref(null)
const imageScrollRef = ref(null)

const scrollToCard = async (containerRef, targetIndex = -1) => {
  await nextTick()
  const el = containerRef?.value
  if (!el) return

  if (targetIndex >= 0) {
    const cards = el.querySelectorAll('.item-card')
    const targetCard = cards[targetIndex]
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      return
    }
  }

  el.scrollTo({
    top: el.scrollHeight,
    behavior: 'smooth'
  })
}

const drawTypeMap = {
  dp: '单点 (dp)',
  dl: '直线 (dl)',
  dr: '空心矩形 (dr)',
  df: '填充矩形 (df)',
  dc: '空心圆 (dc)',
  dfc: '填充圆 (dfc)',
  dt: '绘图文本 (dt)',
  db: '位图 (db)'
}

const getDrawTypeName = (type) => drawTypeMap[type] || type

const handleAddImageFile = (file) => {
  const rawFile = file.raw || file
  if (!rawFile) return

  const lowerName = rawFile.name.toLowerCase()
  const isGif = rawFile.type === 'image/gif' || lowerName.endsWith('.gif')
  const isPng = rawFile.type === 'image/png' || lowerName.endsWith('.png')
  const isJpeg =
    rawFile.type === 'image/jpeg' ||
    rawFile.type === 'image/jpg' ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg')

  if (!isGif && !isPng && !isJpeg) {
    ElMessage.warning('硬件仅支持标准 PNG、JPEG 或 GIF 格式图像')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }

  if (store.imageStats.total >= 6) {
    ElMessage.warning('单个应用最多处理前 6 个图像元素')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }
  if (isGif && store.imageStats.gifCount >= 3) {
    ElMessage.warning('单个应用最多包含 3 个 GIF 动图')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const dataUrl = e.target.result
      const sizeBytes = dataUrl.length
      const sizeKb = (sizeBytes / 1024).toFixed(1)

      if (sizeBytes > 60 * 1024) {
        ElMessage.error(`图像 Base64 体积 (${sizeKb} KB) 超出官方限制 (最大 60 KB)，请压缩后重试`)
        return
      }

      const decoded = await decodeImageDataUrl(dataUrl)
      store.addImageItem({
        name: rawFile.name,
        isGif: decoded.isGif,
        width: decoded.width,
        height: decoded.height,
        frameCount: decoded.frameCount,
        sizeKb,
        data: dataUrl,
        frames: decoded.frames
      })

      scrollToCard(imageScrollRef, store.imageItems.length - 1)

      ElMessage.success(
        decoded.isGif
          ? `已添加 GIF 动图 (${decoded.width}×${decoded.height}, ${decoded.frameCount} 帧)`
          : `已添加图像 (${decoded.width}×${decoded.height})`
      )
    } catch (err) {
      ElMessage.error(`图像解析失败: ${err.message}`)
    } finally {
      if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    }
  }
  reader.readAsDataURL(rawFile)
}

const handleAddText = () => {
  store.addTextItem()
  scrollToCard(textScrollRef, store.textItems.length - 1)

  if (store.drawItems.length > 0) {
    ElMessage.info({
      message: '提示：实机按 Image → Text → Draw 顺序绘制，顶层元素会覆盖底层元素。',
      duration: 3500
    })
  }
}

const handleDuplicateText = (idx) => {
  const source = store.textItems[idx]
  if (!source) return

  const cloned = {
    ...source,
    id: Date.now() + Math.random(),
    rect: source.rect ? { ...source.rect } : { x: 0, y: 0, w: 52, h: 16 }
  }
  store.textItems.splice(idx + 1, 0, cloned)
  scrollToCard(textScrollRef, idx + 1)
  ElMessage.success(`已复制文本 #${idx + 1}`)
}

const handleAddDraw = (type) => {
  store.addDrawItem(type)
  scrollToCard(drawScrollRef, store.drawItems.length - 1)

  if (store.textItems.length > 0 || store.imageItems.length > 0) {
    ElMessage.info({
      message: '提示：Draw 指令处于最顶层，若与下方 Text 或 Image 重合将会产生遮挡。',
      duration: 3500
    })
  }
}

const handleDuplicateDraw = (idx) => {
  if (store.drawItems.length >= 32) {
    ElMessage.warning('已达官方单应用上限 (最多 32 个绘制指令)')
    return
  }

  const source = store.drawItems[idx]
  if (!source) return

  const clonedParams = Array.isArray(source.params)
    ? source.params.map((p) => (Array.isArray(p) ? [...p] : p))
    : []

  const cloned = {
    ...source,
    id: Date.now() + Math.random(),
    params: clonedParams
  }
  store.drawItems.splice(idx + 1, 0, cloned)
  scrollToCard(drawScrollRef, idx + 1)
  ElMessage.success(`已复制绘制指令 #${idx + 1}`)
}

const handleTextInput = (item, val) => {
  const sanitized = sanitizeAllowedText(val)
  if (sanitized !== val) {
    ElMessage.warning('点阵屏仅支持 ASCII 字符及 ℃ / ℉，已自动过滤其他字符')
  }
  item.content = sanitized
}

const appendTempChar = (item, glyph) => {
  item.content = (item.content || '') + glyph
}

const appendDtTempChar = (item, glyph) => {
  item.params[2] = (item.params[2] || '') + glyph
}

const resetRect = (item) => {
  item.rect = { x: 0, y: 0, w: 52, h: 16 }
  ElMessage.success('已恢复全屏显示视口 {x: 0, y: 0, w: 52, h: 16}')
}

const checkBmpLength = (item) => {
  const reqLen = (item.params[2] || 0) * (item.params[3] || 0)
  if (!Array.isArray(item.params[4])) {
    item.params[4] = new Array(reqLen).fill(0x000000)
  } else if (item.params[4].length !== reqLen) {
    const cur = item.params[4]
    item.params[4] = Array.from({ length: reqLen }, (_, i) => (cur[i] !== undefined ? cur[i] : 0x000000))
  }
}

const toggleEditOnStage = (idx) => {
  if (store.editingDbIndex === idx) {
    store.editingDbIndex = null
    ElMessage.info('已退出位图主屏直画模式')
  } else {
    store.editingDbIndex = idx
    ElMessage.success('已进入主屏直画模式，直接在中间 52×16 画布上涂抹即可')
  }
}

const applyBmpPreset = (item, presetKey) => {
  const preset = PRESETS_8X8[presetKey]
  if (!preset) return
  item.params[2] = preset.width
  item.params[3] = preset.height
  item.params[4] = [...preset.data]
  ElMessage.success(`已载入 ${preset.name}`)
}

const handleImageToBmp = (item, file) => {
  const rawFile = file.raw || file
  if (!rawFile) return

  const reader = new FileReader()
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      const w = item.params[2] || 8
      const h = item.params[3] || 8
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')

      ctx.drawImage(img, 0, 0, w, h)
      const imgData = ctx.getImageData(0, 0, w, h).data

      const newBmp = []
      for (let i = 0; i < w * h; i++) {
        const r = imgData[i * 4]
        const g = imgData[i * 4 + 1]
        const b = imgData[i * 4 + 2]
        const a = imgData[i * 4 + 3]

        if (a < 50) {
          newBmp.push(0x000000)
        } else {
          const rgb = (r << 16) | (g << 8) | b
          newBmp.push(rgb)
        }
      }

      item.params[4] = newBmp
      ElMessage.success(`成功将图片取样转为 ${w}×${h} 位图点阵`)
      if (imageUploadRef.value) {
        imageUploadRef.value.clearFiles()
      }
    }
    img.src = e.target.result
  }
  reader.readAsDataURL(rawFile)
}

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
  })
    .then(({ value }) => {
      store.saveSnapshot(value)
      ElMessage.success('快照保存成功')
    })
    .catch(() => { })
}

const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

const triggerBlobDownload = (blobOrStr, fileName, mimeType = 'application/json;charset=utf-8') => {
  const blob = blobOrStr instanceof Blob ? blobOrStr : new Blob([blobOrStr], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const handleDownloadSingleSnapshot = (snap) => {
  try {
    const exportPayload = {
      name: snap.name,
      data: snap.data || {},
      ...(snap.workspace ? { workspace: snap.workspace } : {})
    }
    const jsonStr = stringifyCompact(exportPayload, 2)
    const sanitizedName = (snap.name || 'snapshot').replace(/[/\\?%*:|"<>]/g, '_')
    const timeStamp = formatDateTimeStamp()
    const fileName = `${sanitizedName}_${timeStamp}.json`
    triggerBlobDownload(jsonStr, fileName)
    ElMessage.success(`已下载完整快照文件: ${fileName}`)
  } catch (err) {
    ElMessage.error(`下载失败: ${err.message}`)
  }
}

const handleExportAllSnapshots = () => {
  if (!store.snapshots || store.snapshots.length === 0) {
    ElMessage.warning('当前暂无可导出的快照方案')
    return
  }
  try {
    const jsonStr = JSON.stringify(store.snapshots, null, 2)
    const timeStamp = formatDateTimeStamp()
    const fileName = `tc002_snapshots_backup_${timeStamp}.json`
    triggerBlobDownload(jsonStr, fileName)
    ElMessage.success(`已导出全部 ${store.snapshots.length} 个快照方案`)
  } catch (err) {
    ElMessage.error(`导出失败: ${err.message}`)
  }
}

const handleImportTimelineAndExport = async (file) => {
  const rawFile = file.raw || file
  if (!rawFile || isExportingTimeline.value) return

  isExportingTimeline.value = true
  timelineProgress.current = 0
  timelineProgress.total = 0
  timelineProgress.fileName = ''

  try {
    const text = await rawFile.text()
    const parsed = JSON.parse(text)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('文件需为非空的 timeline 数组')
    }

    timelineProgress.total = parsed.length

    const blob = await exportTimelineToZip(parsed, {
      scale: timelineExportScale.value,
      includeManifest: true,
      onProgress: (current, total, fileName) => {
        timelineProgress.current = current
        timelineProgress.total = total
        timelineProgress.fileName = fileName
      }
    })

    const baseName = rawFile.name.replace(/\.json$/i, '') || 'timeline'
    const zipName = `${baseName}_${timelineExportScale.value}x_${formatDateTimeStamp()}.zip`
    triggerBlobDownload(blob, zipName, 'application/zip')

    ElMessage.success(`已导出 ${parsed.length} 帧序列压缩包: ${zipName}`)
  } catch (err) {
    ElMessage.error(`时间轴导出失败: ${err.message}`)
  } finally {
    isExportingTimeline.value = false
    if (timelineUploadRef.value) {
      timelineUploadRef.value.clearFiles()
    }
  }
}

const handleImportSnapshotFile = (file) => {
  const rawFile = file.raw || file
  if (!rawFile) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result)
      if (Array.isArray(parsed)) {
        let count = 0
        parsed.forEach((item) => {
          if (item && (item.data || item.workspace)) {
            store.snapshots.push({
              id: Date.now() + Math.random(),
              name: item.name || `导入方案 ${store.snapshots.length + 1}`,
              data: item.data || {},
              ...(item.workspace ? { workspace: item.workspace } : {})
            })
            count++
          }
        })
        ElMessage.success(`成功导入 ${count} 个快照方案`)
      } else if (parsed && parsed.workspace) {
        const fallbackName = rawFile.name.replace(/\.[^/.]+$/, '') || '导入快照'
        const importedSnap = {
          id: Date.now() + Math.random(),
          name: parsed.name || fallbackName,
          data: parsed.data || {},
          workspace: parsed.workspace
        }
        ElMessageBox.confirm(
          `检测到完整草稿快照「${importedSnap.name}」（包含显隐图层状态），是否立即载入工作区？`,
          '导入草稿快照',
          {
            confirmButtonText: '载入并保存',
            cancelButtonText: '仅保存至列表',
            distinguishCancelAndClose: true,
            type: 'info'
          }
        )
          .then(async () => {
            store.snapshots.push(importedSnap)
            await handleLoadUserSnapshot(importedSnap)
          })
          .catch((action) => {
            if (action === 'cancel') {
              store.snapshots.push(importedSnap)
              ElMessage.success('已存入草稿快照列表')
            }
          })
      } else if (parsed && (parsed.text || parsed.draw || parsed.image || parsed.duration !== undefined)) {
        ElMessageBox.confirm(
          '检测到该文件为标准 TC002 Payload 配置，是否直接将其载入当前工作区并保存为新快照？',
          '导入配置',
          {
            confirmButtonText: '载入并保存',
            cancelButtonText: '仅保存为快照',
            distinguishCancelAndClose: true,
            type: 'info'
          }
        )
          .then(async () => {
            await store.updateFromJson(JSON.stringify(parsed))
            const name = rawFile.name.replace(/\.[^/.]+$/, '') || '导入方案'
            store.saveSnapshot(name)
            for (const item of [...store.textItems, ...store.drawItems, ...store.imageItems]) {
              if (item) {
                collapsedCards[item.id] = item.visible === false
              }
            }
            ElMessage.success('已载入当前工作区并成功保存为快照')
          })
          .catch((action) => {
            if (action === 'cancel') {
              const name = rawFile.name.replace(/\.[^/.]+$/, '') || '导入方案'
              store.snapshots.push({
                id: Date.now() + Math.random(),
                name,
                data: JSON.parse(JSON.stringify(parsed))
              })
              ElMessage.success('已存入草稿快照列表')
            }
          })
      } else {
        ElMessage.warning('未能识别该文件中的有效 TC002 数据格式')
      }
    } catch (err) {
      ElMessage.error(`文件解析错误: ${err.message}`)
    } finally {
      if (snapshotUploadRef.value) {
        snapshotUploadRef.value.clearFiles()
      }
    }
  }
  reader.readAsText(rawFile)
}

const handleLoadBuiltinTemplate = async (tpl) => {
  await store.loadSnapshot(tpl)
  for (const item of [...store.textItems, ...store.drawItems, ...store.imageItems]) {
    if (item) {
      collapsedCards[item.id] = false
    }
  }
  ElMessage.success(`已载入示例模板: ${tpl.name}`)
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

.duration-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  background: #151720;
  border: 1px solid #2a2f42;
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 10px;
  flex-shrink: 0;
  transition: border-color 0.2s;
}

.duration-card:hover {
  border-color: #3b435e;
}

.duration-card-left {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.duration-icon {
  color: #00f2ff;
  margin-top: 2px;
  flex-shrink: 0;
}

.duration-text-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.duration-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.duration-title {
  font-size: 12px;
  font-weight: 600;
  color: #dce2f0;
}

.duration-badge {
  height: 18px;
  padding: 0 5px;
  font-size: 10px;
}

.duration-desc {
  font-size: 10px;
  color: #7b8296;
  line-height: 1.3;
}

.duration-card-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.quick-select-btn {
  padding: 0 8px !important;
  height: 24px !important;
  font-size: 11px !important;
}

.custom-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

:deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

:deep(.el-tabs__header) {
  margin-bottom: 10px;
  flex-shrink: 0;
}

.tab-pane-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.compact-notice-bar {
  background-color: #161824;
  border: 1px solid #25283d;
  border-radius: 6px;
  padding: 6px 10px;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.notice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  user-select: none;
}

.notice-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.notice-icon {
  color: #7b89b8;
  font-size: 14px;
}

.notice-title {
  font-size: 12px;
  font-weight: 600;
  color: #cbd3e8;
}

.notice-toggle-btn {
  padding: 0 !important;
  height: auto !important;
  font-size: 11px !important;
  color: #8c93a4 !important;
}

.notice-body {
  font-size: 11px;
  color: #9297a8;
  line-height: 1.45;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed #25283d;
}

.snapshot-storage-tip {
  margin-bottom: 12px;
  flex-shrink: 0;
  background-color: #241c14 !important;
  border: 1px solid #4a341a !important;
}

.snapshot-storage-tip :deep(.el-alert__description) {
  font-size: 11px;
  color: #c4a07a;
  line-height: 1.45;
  margin: 2px 0 0 0;
}

.tip-title {
  font-size: 12px;
  font-weight: 600;
  color: #cbd3e8;
}

.warning-title {
  color: #e6a23c !important;
}

.tab-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.between-actions {
  justify-content: space-between;
  align-items: center;
}

.collapse-all-btns,
.left-meta-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.collapse-all-btns :deep(.el-button),
.left-meta-group :deep(.el-button) {
  padding: 0 2px !important;
  font-size: 11px !important;
  color: #8c93a4 !important;
  margin-left: 0 !important;
}

.collapse-all-btns :deep(.el-button:hover),
.left-meta-group :deep(.el-button:hover) {
  color: #00f2ff !important;
}

.mini-divider {
  color: #323646;
  font-size: 11px;
  margin: 0 2px;
}

.snapshot-actions {
  justify-content: space-between;
  align-items: center;
}

.io-btn-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.snapshot-uploader-wrapper {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

:deep(.snapshot-uploader-wrapper .el-upload) {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.timeline-export-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  background: #14161f;
  border: 1px solid #272c3d;
  border-radius: 6px;
  padding: 7px 10px;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.timeline-export-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.timeline-export-title {
  font-size: 11px;
  font-weight: 600;
  color: #cfd3dc;
  white-space: nowrap;
}

.timeline-progress-box {
  background: #12131a;
  border: 1px solid #262b3b;
  border-radius: 6px;
  padding: 6px 10px;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.timeline-progress-text {
  margin-top: 4px;
  font-size: 10px;
  color: #8c93a4;
  font-family: monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.draw-actions {
  justify-content: space-between;
  align-items: center;
}

.limit-indicator {
  font-size: 11px;
  color: #7b8296;
  font-variant-numeric: tabular-nums;
}

.limit-indicator.is-limit {
  color: #f56c6c;
  font-weight: 600;
}

.scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-right: 6px;
  scrollbar-gutter: stable;
}

.item-card {
  background: #16161c;
  border: 1px solid #262630;
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 10px;
  transition: opacity 0.2s, border-color 0.2s, padding 0.2s;
  box-sizing: border-box;
}

.item-card:hover {
  border-color: #3b3b48;
}

.item-card.is-disabled {
  opacity: 0.52;
}

.item-card.is-collapsed {
  padding: 8px 12px;
}

.item-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.item-card-header.collapsed-header {
  margin-bottom: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.collapse-arrow-btn {
  padding: 2px !important;
  color: #8c93a4 !important;
  font-size: 13px !important;
}

.collapse-arrow-btn:hover {
  color: #ffffff !important;
}

.vis-switch {
  --el-switch-on-color: #1677ff;
  --el-switch-off-color: #383a45;
  width: 56px;
  flex-shrink: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.card-title {
  font-size: 12px;
  font-weight: 600;
  color: #cfd3dc;
  cursor: pointer;
  flex-shrink: 0;
}

.collapsed-summary {
  font-size: 11px;
  font-family: monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  margin-left: 2px;
}

.action-btn {
  padding: 4px 7px !important;
  font-size: 11px !important;
  height: 24px !important;
}

.del-btn {
  padding: 4px 7px !important;
}

.image-preview-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #0d0d11;
  padding: 8px 10px;
  border-radius: 4px;
  border: 1px solid #22222c;
}

.thumb-img {
  width: 44px;
  height: 44px;
  object-fit: contain;
  background: #000000;
  border: 1px solid #30303c;
  border-radius: 3px;
  image-rendering: pixelated;
  flex-shrink: 0;
}

.image-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.meta-name {
  font-size: 12px;
  font-weight: 600;
  color: #cfd3dc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta-detail {
  font-size: 11px;
  color: #7b8296;
  font-variant-numeric: tabular-nums;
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
  min-width: 0;
}

.label-with-quick {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.temp-quick-btns {
  display: flex;
  gap: 4px;
}

.mini-glyph-btn {
  padding: 1px 6px !important;
  font-size: 11px !important;
  height: 20px !important;
  margin-left: 0 !important;
}

.btn-col {
  flex: 0 0 auto;
}

.rect-config-block {
  background: #111116;
  border: 1px dashed #292934;
  border-radius: 4px;
  padding: 8px 10px;
  margin-bottom: 8px;
}

.rect-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.rect-btn {
  padding: 2px 8px !important;
  font-size: 11px !important;
  height: 22px !important;
}

.sub-input-label {
  font-size: 10px;
  color: #656b7c;
}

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

.db-action-row {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  align-items: center;
}

.section-sub-label {
  font-size: 11px;
  font-weight: 600;
  color: #7b8296;
  margin-bottom: 8px;
  letter-spacing: 0.5px;
}

.template-card {
  border-style: dashed;
  background: #131318;
}

.tpl-desc {
  font-size: 11px;
  color: #656b7c;
  line-height: 1.4;
}
</style>