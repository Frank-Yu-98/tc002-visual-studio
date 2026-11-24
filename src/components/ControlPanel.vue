<template>
  <div class="control-panel">
    <el-tabs v-model="activeTab" class="custom-tabs">
      <!-- 1. Text 文本列表 -->
      <el-tab-pane label="文本 (Text)" name="text" class="tab-pane-content">
        <el-alert type="info" :closable="false" show-icon class="layer-order-tip">
          <template #title>
            <span class="tip-title">硬件图层层级规则</span>
          </template>
          <template #default>
            实机渲染顺序：Image（底层）→ Text（中层）→ Draw（顶层）。
          </template>
        </el-alert>

        <div class="tab-actions">
          <el-button size="small" type="primary" @click="handleAddText">
            + 添加文本段落
          </el-button>
        </div>

        <div ref="textScrollRef" class="scroll-area">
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
                <el-switch
                  v-model="item.visible"
                  size="small"
                  inline-prompt
                  active-text="显示"
                  inactive-text="隐藏"
                  class="vis-switch"
                />
                <span class="card-title">#{{ idx + 1 }} 文本</span>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === 0"
                      :icon="Top"
                      class="action-btn"
                      @click="store.moveTextItem(idx, -1)"
                    />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === store.textItems.length - 1"
                      :icon="Bottom"
                      class="action-btn"
                      @click="store.moveTextItem(idx, 1)"
                    />
                  </el-tooltip>

                  <el-tooltip content="复制该文本段落" placement="top" :show-after="300">
                    <el-button
                      :icon="CopyDocument"
                      class="action-btn"
                      @click="handleDuplicateText(idx)"
                    />
                  </el-tooltip>

                  <el-popconfirm
                    title="确认删除该文本段落？"
                    confirm-button-text="删除"
                    cancel-button-text="取消"
                    confirm-button-type="danger"
                    @confirm="store.removeTextItem(idx)"
                  >
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
            </div>

            <div class="form-row">
              <div class="form-col">
                <label>文本内容 (仅限 ASCII，最多 16 字)</label>
                <el-input
                  size="small"
                  v-model="item.content"
                  maxlength="16"
                  show-word-limit
                  placeholder="HELLO"
                  @input="(val) => handleTextInput(item, val)"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-col" style="flex: 1.2;">
                <label>字号规格</label>
                <el-select size="small" v-model="item.fontHeight">
                  <el-option label="10px 大号" :value="10" />
                  <el-option label="5px 小号" :value="5" />
                </el-select>
              </div>
              <div class="form-col" style="flex: 1;">
                <label>字间距 (charSpacing)</label>
                <el-input-number size="small" v-model="item.charSpacing" :min="0" :max="10" />
              </div>
            </div>

            <div class="rect-config-block">
              <div class="rect-header">
                <label>裁切视口 rect [X, Y, 宽, 高] (超出部分截断)</label>
                <el-button-group size="small">
                  <el-tooltip content="重置为全屏 52×16 视口" placement="top" :show-after="300">
                    <el-button :icon="FullScreen" class="rect-btn" @click="resetRect(item)">
                      全屏
                    </el-button>
                  </el-tooltip>
                  <el-tooltip content="在屏幕上拾取视口左上角起点" placement="top" :show-after="300">
                    <el-button
                      :type="isTargetActive('text', idx, 'rect_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('text', idx, 'rect_origin')"
                      :icon="Aim"
                      class="rect-btn"
                      @click="togglePick('text', idx, 'rect_origin')"
                    >
                      {{ isTargetActive('text', idx, 'rect_origin') ? '取点中...' : '取起点' }}
                    </el-button>
                  </el-tooltip>
                </el-button-group>
              </div>
              <div class="form-row" style="margin-bottom: 0;">
                <div class="form-col">
                  <span class="sub-input-label">起点 X</span>
                  <el-input-number size="small" v-model="item.rect[0]" :min="0" :max="51" />
                </div>
                <div class="form-col">
                  <span class="sub-input-label">起点 Y</span>
                  <el-input-number size="small" v-model="item.rect[1]" :min="0" :max="15" />
                </div>
                <div class="form-col">
                  <span class="sub-input-label">宽度 W</span>
                  <el-input-number size="small" v-model="item.rect[2]" :min="1" :max="52" />
                </div>
                <div class="form-col">
                  <span class="sub-input-label">高度 H</span>
                  <el-input-number size="small" v-model="item.rect[3]" :min="1" :max="16" />
                </div>
              </div>
            </div>

            <div class="mode-select-row">
              <label>排版定位模式</label>
              <el-radio-group v-model="item.positionMode" size="small">
                <el-radio-button value="coord">坐标定位 (X, Y)</el-radio-button>
                <el-radio-button value="align">视口区域对齐</el-radio-button>
              </el-radio-group>
            </div>

            <div v-if="item.positionMode === 'coord'" class="form-row">
              <div class="form-col">
                <label>相对视口 X</label>
                <el-input-number size="small" v-model="item.x" :min="0" :max="51" />
              </div>
              <div class="form-col">
                <label>相对视口 Y</label>
                <el-input-number size="small" v-model="item.y" :min="0" :max="15" />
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

            <div v-else class="form-row">
              <div class="form-col">
                <label>水平对齐 (相对 rect)</label>
                <el-select size="small" v-model="item.align">
                  <el-option label="靠左 (Left)" value="left" />
                  <el-option label="水平居中 (Center)" value="center" />
                  <el-option label="靠右 (Right)" value="right" />
                </el-select>
              </div>
              <div class="form-col">
                <label>垂直对齐 (相对 rect)</label>
                <el-select size="small" v-model="item.valign">
                  <el-option label="靠顶 (Top)" value="top" />
                  <el-option label="垂直居中 (Middle)" value="middle" />
                  <el-option label="靠底 (Bottom)" value="bottom" />
                </el-select>
              </div>
            </div>

            <div class="form-row" style="margin-top: 4px;">
              <div class="form-col">
                <label>文字颜色</label>
                <div class="color-picker-wrap">
                  <el-color-picker size="small" v-model="item.color" />
                  <span class="color-code">{{ item.color }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 2. Draw 绘制指令 -->
      <el-tab-pane label="绘制 (Draw)" name="draw" class="tab-pane-content">
        <el-alert type="info" :closable="false" show-icon class="layer-order-tip">
          <template #title>
            <span class="tip-title">硬件图层层级规则</span>
          </template>
          <template #default>
            实机渲染顺序：Image（底层）→ Text（中层）→ Draw（顶层）。
          </template>
        </el-alert>

        <div class="tab-actions draw-actions">
          <span class="limit-indicator" :class="{ 'is-limit': store.drawItems.length >= 32 }">
            指令数: {{ store.drawItems.length }} / 32
          </span>

          <el-tooltip
            :content="'已达官方单应用上限 (最多 32 个绘制指令)'"
            :disabled="store.drawItems.length < 32"
            placement="top"
          >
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
                <el-switch
                  v-model="item.visible"
                  size="small"
                  inline-prompt
                  active-text="显示"
                  inactive-text="隐藏"
                  class="vis-switch"
                />
                <span class="card-title">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" type="info">
                  {{ getDrawTypeName(item.type) }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === 0"
                      :icon="Top"
                      class="action-btn"
                      @click="store.moveDrawItem(idx, -1)"
                    />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === store.drawItems.length - 1"
                      :icon="Bottom"
                      class="action-btn"
                      @click="store.moveDrawItem(idx, 1)"
                    />
                  </el-tooltip>

                  <el-tooltip
                    :content="store.drawItems.length >= 32 ? '已达 32 条指令上限' : '复制该绘图指令'"
                    placement="top"
                    :show-after="300"
                  >
                    <el-button
                      :disabled="store.drawItems.length >= 32"
                      :icon="CopyDocument"
                      class="action-btn"
                      @click="handleDuplicateDraw(idx)"
                    />
                  </el-tooltip>

                  <el-popconfirm
                    title="确认删除该绘图指令？"
                    confirm-button-text="删除"
                    cancel-button-text="取消"
                    confirm-button-type="danger"
                    @confirm="store.removeDrawItem(idx)"
                  >
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'dp_point') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'dp_point')"
                    @click="togglePick('draw', idx, 'dp_point')"
                  >
                    屏幕取点
                  </el-button>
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'dl_start') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'dl_start')"
                    @click="togglePick('draw', idx, 'dl_start')"
                  >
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'dl_end') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'dl_end')"
                    @click="togglePick('draw', idx, 'dl_end')"
                  >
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'rect_origin') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'rect_origin')"
                    @click="togglePick('draw', idx, 'rect_origin')"
                  >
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'circle_center') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'circle_center')"
                    @click="togglePick('draw', idx, 'circle_center')"
                  >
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

            <!-- dt: [x, y, text, color] -->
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'dt_origin') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'dt_origin')"
                    @click="togglePick('draw', idx, 'dt_origin')"
                  >
                    取起点
                  </el-button>
                </div>
              </div>
              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col" style="flex: 2;">
                  <label>文字内容 (固定 10px，仅 ASCII)</label>
                  <el-input
                    size="small"
                    v-model="item.params[2]"
                    maxlength="16"
                    @input="(val) => (item.params[2] = val.replace(/[^\x20-\x7E]/g, ''))"
                  />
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

            <!-- db: [x, y, w, h, [bmp]] -->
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
                  <el-button
                    size="small"
                    :type="isTargetActive('draw', idx, 'db_origin') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('draw', idx, 'db_origin')"
                    @click="togglePick('draw', idx, 'db_origin')"
                  >
                    取起点
                  </el-button>
                </div>
              </div>

              <div class="form-row" style="margin-top: 8px;">
                <div class="form-col">
                  <label>位图宽度 W</label>
                  <el-input-number
                    size="small"
                    v-model="item.params[2]"
                    :min="1"
                    :max="52"
                    @change="() => checkBmpLength(item)"
                  />
                </div>
                <div class="form-col">
                  <label>位图高度 H</label>
                  <el-input-number
                    size="small"
                    v-model="item.params[3]"
                    :min="1"
                    :max="16"
                    @change="() => checkBmpLength(item)"
                  />
                </div>
              </div>

              <div class="db-action-row">
                <el-button
                  size="small"
                  :type="store.editingDbIndex === idx ? 'danger' : 'primary'"
                  @click="toggleEditOnStage(idx)"
                >
                  {{ store.editingDbIndex === idx ? '正在主屏绘制中 (点击退出)' : '在主屏上绘制' }}
                </el-button>

                <el-dropdown size="small" @command="(presetKey) => applyBmpPreset(item, presetKey)">
                  <el-button size="small" plain>载入预设</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item
                        v-for="(preset, key) in PRESETS_8X8"
                        :key="key"
                        :command="key"
                      >
                        {{ preset.name }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>

                <el-upload
                  ref="imageUploadRef"
                  action="#"
                  :auto-upload="false"
                  :show-file-list="false"
                  accept="image/png,image/jpeg,image/bmp"
                  :on-change="(file) => handleImageToBmp(item, file)"
                >
                  <el-button size="small" plain>图片取样</el-button>
                </el-upload>
              </div>
            </template>
          </div>
        </div>
      </el-tab-pane>

      <!-- 3. Image 图像图层管理 -->
      <el-tab-pane label="图像 (Image)" name="image" class="tab-pane-content">
        <el-alert type="info" :closable="false" show-icon class="layer-order-tip">
          <template #title>
            <span class="tip-title">官方 Image 协议规范</span>
          </template>
          <template #default>
            单 App 最多 6 项（PNG ≤ 3 且 GIF ≤ 3）；Base64 ≤ 60KB；超出 52×16 截断不缩放；Image 位于最底层。
          </template>
        </el-alert>

        <div class="tab-actions draw-actions">
          <span class="limit-indicator" :class="{ 'is-limit': store.imageStats.total >= 6 }">
            总计: {{ store.imageStats.total }}/6 (PNG {{ store.imageStats.pngCount }}/3 · GIF
            {{ store.imageStats.gifCount }}/3)
          </span>

          <el-upload
            ref="imgLayerUploadRef"
            action="#"
            :auto-upload="false"
            :show-file-list="false"
            accept="image/png,image/gif"
            :disabled="store.imageStats.total >= 6"
            :on-change="handleAddImageFile"
            class="snapshot-uploader-wrapper"
          >
            <el-button size="small" type="primary" :disabled="store.imageStats.total >= 6">
              + 上传 PNG / GIF
            </el-button>
          </el-upload>
        </div>

        <div ref="imageScrollRef" class="scroll-area">
          <div
            v-for="(item, idx) in store.imageItems"
            :key="item.id"
            class="item-card"
            :class="{ 'is-disabled': !item.visible }"
            @mouseenter="store.hoveredItem = { type: 'image', index: idx }"
            @mouseleave="store.hoveredItem = null"
          >
            <div class="item-card-header">
              <div class="header-left">
                <el-switch
                  v-model="item.visible"
                  size="small"
                  inline-prompt
                  active-text="显示"
                  inactive-text="隐藏"
                  class="vis-switch"
                />
                <span class="card-title">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" :type="item.isGif ? 'warning' : 'success'">
                  {{ item.isGif ? `GIF (${item.frameCount}帧)` : 'PNG' }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip content="上移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === 0"
                      :icon="Top"
                      class="action-btn"
                      @click="store.moveImageItem(idx, -1)"
                    />
                  </el-tooltip>

                  <el-tooltip content="下移图层" placement="top" :show-after="300">
                    <el-button
                      :disabled="idx === store.imageItems.length - 1"
                      :icon="Bottom"
                      class="action-btn"
                      @click="store.moveImageItem(idx, 1)"
                    />
                  </el-tooltip>

                  <el-popconfirm
                    title="确认移除该图像元素？"
                    confirm-button-text="删除"
                    cancel-button-text="取消"
                    confirm-button-type="danger"
                    @confirm="store.removeImageItem(idx)"
                  >
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        删除
                      </el-button>
                    </template>
                  </el-popconfirm>
                </el-button-group>
              </div>
            </div>

            <!-- 图像预览信息框 -->
            <div class="image-preview-box">
              <img :src="item.data" class="thumb-img" alt="preview" />
              <div class="image-meta">
                <div class="meta-name" :title="item.name">{{ item.name }}</div>
                <div class="meta-detail">
                  原始尺寸: {{ item.width }}×{{ item.height }} px · 体积: {{ item.sizeKb }} KB
                </div>
              </div>
            </div>

            <!-- position: [x, y] -->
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
                <el-button
                  size="small"
                  :type="isTargetActive('image', idx, 'image_pos') ? 'danger' : 'primary'"
                  :plain="!isTargetActive('image', idx, 'image_pos')"
                  @click="togglePick('image', idx, 'image_pos')"
                >
                  {{ isTargetActive('image', idx, 'image_pos') ? '取点中...' : '屏幕取起点' }}
                </el-button>
              </div>
            </div>
          </div>

          <div v-if="store.imageItems.length === 0" class="empty-tip">
            暂无图像图层，点击右上角上传 PNG 或 GIF 动图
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
            <el-upload
              ref="snapshotUploadRef"
              action="#"
              :auto-upload="false"
              :show-file-list="false"
              accept=".json,application/json"
              :on-change="handleImportSnapshotFile"
              class="snapshot-uploader-wrapper"
            >
              <el-button size="small" plain>导入快照文件</el-button>
            </el-upload>

            <el-button size="small" plain @click="handleExportAllSnapshots">
              导出全部快照
            </el-button>
          </div>
        </div>

        <div class="scroll-area">
          <!-- 用户保存的草稿快照 -->
          <div class="section-sub-label">我的草稿快照 ({{ store.snapshots.length }})</div>
          <div v-for="(snap, idx) in store.snapshots" :key="snap.id" class="item-card snapshot-card">
            <div class="item-card-header" style="margin-bottom: 0;">
              <span class="card-title">{{ snap.name }}</span>
              <div class="header-right">
                <el-button size="small" type="primary" link @click="store.loadSnapshot(snap)">
                  载入
                </el-button>
                <el-button size="small" type="success" link @click="handleDownloadSingleSnapshot(snap)">
                  下载
                </el-button>
                <el-popconfirm
                  title="确认删除该草稿快照？"
                  confirm-button-text="删除"
                  cancel-button-text="取消"
                  confirm-button-type="danger"
                  @confirm="store.deleteSnapshot(idx)"
                >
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

          <!-- 内置示例模板库 -->
          <div class="section-sub-label" style="margin-top: 16px;">内置示例模板 (一键体验)</div>
          <div v-for="tpl in BUILTIN_TEMPLATES" :key="tpl.id" class="item-card template-card">
            <div class="item-card-header" style="margin-bottom: 4px;">
              <span class="card-title">{{ tpl.name }}</span>
              <el-button
                size="small"
                type="primary"
                plain
                class="rect-btn"
                @click="handleLoadBuiltinTemplate(tpl)"
              >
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
import { ref, nextTick } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import { Delete, Top, Bottom, FullScreen, Aim, CopyDocument } from '@element-plus/icons-vue'
import { useDeviceStore, stringifyCompact } from '../stores/deviceStore.js'
import { decodeImageDataUrl } from '../utils/imageDecoder.js'
import { PRESETS_8X8, BUILTIN_TEMPLATES } from '../utils/pixelPresets.js'

const store = useDeviceStore()
const activeTab = ref('text')
const snapshotUploadRef = ref(null)
const imageUploadRef = ref(null)
const imgLayerUploadRef = ref(null)

// 滚动容器引用，用于新增或复制元素时自动平滑定位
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

// 处理上传本地 PNG / GIF 添加到 image 图层
const handleAddImageFile = (file) => {
  const rawFile = file.raw || file
  if (!rawFile) return

  const isGif = rawFile.type === 'image/gif' || rawFile.name.toLowerCase().endsWith('.gif')
  const isPng = rawFile.type === 'image/png' || rawFile.name.toLowerCase().endsWith('.png')

  if (!isGif && !isPng) {
    ElMessage.warning('硬件仅支持标准 PNG 或 GIF 格式图像')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }

  // 数量限制检查：PNG <= 3, GIF <= 3, 总数 <= 6
  if (store.imageStats.total >= 6) {
    ElMessage.warning('单个应用最多包含 6 个图像元素')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }
  if (isGif && store.imageStats.gifCount >= 3) {
    ElMessage.warning('单个应用最多包含 3 个 GIF 动图')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }
  if (isPng && store.imageStats.pngCount >= 3) {
    ElMessage.warning('单个应用最多包含 3 个 PNG 静态图')
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const dataUrl = e.target.result
      const sizeBytes = dataUrl.length
      const sizeKb = (sizeBytes / 1024).toFixed(1)

      // Base64 编码后大小 <= 60 KB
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
          : `已添加 PNG 图像 (${decoded.width}×${decoded.height})`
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
    rect: Array.isArray(source.rect) ? [...source.rect] : [0, 0, 52, 16]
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
  const sanitized = val.replace(/[^\x20-\x7E]/g, '')
  if (sanitized !== val) {
    ElMessage.warning('点阵屏仅支持 ASCII 英文字符，已自动过滤其他字符')
  }
  item.content = sanitized
}

const resetRect = (item) => {
  item.rect = [0, 0, 52, 16]
  ElMessage.success('已恢复全屏裁切视口 [0, 0, 52, 16]')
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
    .catch(() => {})
}

const formatDateTimeStamp = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

const triggerBlobDownload = (dataStr, fileName) => {
  const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' })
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
    const jsonStr = stringifyCompact(snap.data, 2)
    const sanitizedName = (snap.name || 'snapshot').replace(/[/\\?%*:|"<>]/g, '_')
    const timeStamp = formatDateTimeStamp()
    const fileName = `${sanitizedName}_${timeStamp}.json`
    triggerBlobDownload(jsonStr, fileName)
    ElMessage.success(`已下载快照文件: ${fileName}`)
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

const handleImportSnapshotFile = (file) => {
  const rawFile = file.raw || file
  if (!rawFile) return

  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result)
      if (Array.isArray(parsed)) {
        let count = 0
        parsed.forEach((item) => {
          if (item && item.data) {
            store.snapshots.push({
              id: Date.now() + Math.random(),
              name: item.name || `导入方案 ${store.snapshots.length + 1}`,
              data: item.data
            })
            count++
          }
        })
        ElMessage.success(`成功导入 ${count} 个快照方案`)
      } else if (parsed && (parsed.text || parsed.draw || parsed.image)) {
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
          .then(() => {
            store.updateFromJson(JSON.stringify(parsed))
            const name = rawFile.name.replace(/\.[^/.]+$/, '') || '导入方案'
            store.saveSnapshot(name)
            ElMessage.success('已载入当前工作区并成功保存为快照')
          })
          .catch((action) => {
            if (action === 'cancel') {
              const name = rawFile.name.replace(/\.[^/.]+$/, '') || '导入方案'
              store.saveSnapshot(name)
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

const handleLoadBuiltinTemplate = (tpl) => {
  store.loadSnapshot(tpl)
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

.layer-order-tip {
  margin-bottom: 10px;
  flex-shrink: 0;
  background-color: #161824 !important;
  border: 1px solid #25283d !important;
}

.layer-order-tip :deep(.el-alert__description) {
  font-size: 11px;
  color: #9297a8;
  line-height: 1.4;
  margin: 2px 0 0 0;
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
  margin-bottom: 12px;
  flex-shrink: 0;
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

.vis-switch {
  --el-switch-on-color: #1677ff;
  --el-switch-off-color: #383a45;
  width: 58px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.card-title {
  font-size: 12px;
  font-weight: 600;
  color: #cfd3dc;
}

.action-btn {
  padding: 4px 8px !important;
  font-size: 11px !important;
  height: 24px !important;
}

.del-btn {
  padding: 4px 8px !important;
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

.mode-select-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 6px 0;
  border-top: 1px dashed #222228;
  border-bottom: 1px dashed #222228;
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