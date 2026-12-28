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
            <span class="duration-title">{{ t('panel.duration.title') }}</span>
            <el-tag size="small" effect="plain" :type="store.duration > 0 ? 'warning' : 'success'"
              class="duration-badge">
              {{ store.duration > 0 ? t('panel.duration.destroyAfter', { sec: store.duration }) : t('panel.duration.permanent') }}
            </el-tag>
          </div>
          <span class="duration-desc">{{ t('panel.duration.desc') }}</span>
        </div>
      </div>

      <div class="duration-card-right">
        <el-input-number size="small" v-model="store.duration" :min="0" :max="86400" :step="10"
          style="width: 100px !important;" />
        <el-dropdown size="small" trigger="click" @command="(sec) => (store.duration = sec)">
          <el-button size="small" plain class="quick-select-btn">
            <span>{{ t('panel.duration.quick') }}</span>
            <el-icon class="el-icon--right">
              <ArrowDown />
            </el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="0">{{ t('panel.duration.opt0') }}</el-dropdown-item>
              <el-dropdown-item :command="10" divided>{{ t('panel.duration.opt10') }}</el-dropdown-item>
              <el-dropdown-item :command="30">{{ t('panel.duration.opt30') }}</el-dropdown-item>
              <el-dropdown-item :command="60">{{ t('panel.duration.opt60') }}</el-dropdown-item>
              <el-dropdown-item :command="300">{{ t('panel.duration.opt300') }}</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="custom-tabs">
      <!-- 1. Text 文本列表 -->
      <el-tab-pane :label="t('panel.tab.text')" name="text" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showTextTip = !showTextTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">{{ t('panel.text.specTitle') }}</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showTextTip ? t('panel.collapse') : t('panel.expand') }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showTextTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showTextTip" class="notice-body">
            {{ t('panel.text.specBody') }}
          </div>
        </div>

        <div class="tab-actions between-actions">
          <div class="collapse-all-btns">
            <el-button size="small" link @click="setAllTextCollapsed(true)">{{ t('panel.collapseAll') }}</el-button>
            <span class="mini-divider">|</span>
            <el-button size="small" link @click="setAllTextCollapsed(false)">{{ t('panel.expandAll') }}</el-button>
          </div>
          <el-button size="small" type="primary" @click="handleAddText">
            {{ t('panel.text.add') }}
          </el-button>
        </div>

        <div ref="textScrollRef" class="scroll-area">
          <div v-for="(item, idx) in store.textItems" :key="item.id" class="item-card"
            :class="{ 'is-disabled': !item.visible, 'is-collapsed': isCardCollapsed(item.id) }"
            @mouseenter="store.hoveredItem = { type: 'text', index: idx }" @mouseleave="store.hoveredItem = null">
            <div class="item-card-header" :class="{ 'collapsed-header': isCardCollapsed(item.id) }">
              <div class="header-left">
                <el-button link size="small" class="collapse-arrow-btn"
                  :title="isCardCollapsed(item.id) ? t('panel.expandPanel') : t('panel.collapsePanel')"
                  @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt :active-text="t('panel.visible')"
                  :inactive-text="t('panel.hidden')" class="vis-switch"
                  @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>

                <span v-if="isCardCollapsed(item.id)" class="collapsed-summary"
                  :style="{ color: item.color || '#cfd3dc' }" @click="toggleCardCollapse(item.id)">
                  "{{ item.content || t('panel.emptyText') }}" · {{ item.fontSize }}
                </span>
              </div>

              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip :content="t('panel.moveUp')" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveTextItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip :content="t('panel.moveDown')" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.textItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveTextItem(idx, 1)" />
                  </el-tooltip>

                  <el-tooltip :content="t('panel.text.duplicateTip')" placement="top" :show-after="300">
                    <el-button :icon="CopyDocument" class="action-btn" @click="handleDuplicateText(idx)" />
                  </el-tooltip>

                  <el-popconfirm :title="t('panel.deleteConfirm')" :confirm-button-text="t('panel.confirmDelete')"
                    :cancel-button-text="t('panel.cancel')" confirm-button-type="danger"
                    @confirm="store.removeTextItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        {{ t('panel.delete') }}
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
                    <label>{{ t('panel.text.contentLabel') }}</label>
                    <div class="temp-quick-btns">
                      <el-button size="small" plain class="mini-glyph-btn" @click="appendTempChar(item, '℃')">
                        + ℃
                      </el-button>
                      <el-button size="small" plain class="mini-glyph-btn" @click="appendTempChar(item, '℉')">
                        + ℉
                      </el-button>
                    </div>
                  </div>
                  <el-input size="small" v-model="item.content" maxlength="128"
                    :placeholder="t('panel.text.contentPlaceholder')" @input="(val) => handleTextInput(item, val)" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.15;">
                  <label>{{ t('panel.text.fontSizeLabel') }}</label>
                  <el-select size="small" v-model="item.fontSize">
                    <el-option :label="t('panel.text.fontBig')" value="big" />
                    <el-option :label="t('panel.text.fontSmall')" value="small" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 0.9;">
                  <label>{{ t('panel.text.charSpacing') }}</label>
                  <el-input-number size="small" v-model="item.charSpacing" :min="0" :max="10" />
                </div>
                <div class="form-col" style="flex: 1.1;">
                  <el-tooltip :content="t('panel.text.speedTip')" placement="top">
                    <label>{{ t('panel.text.speedLabel') }}</label>
                  </el-tooltip>
                  <el-input-number size="small" v-model="item.speed" :min="0" :max="2000" :step="10" />
                </div>
              </div>

              <div class="rect-config-block">
                <div class="rect-header">
                  <label>{{ t('panel.text.rectLabel') }}</label>
                  <el-button-group size="small">
                    <el-tooltip :content="t('panel.text.resetRectTip')" placement="top" :show-after="300">
                      <el-button :icon="FullScreen" class="rect-btn" @click="resetRect(item)">
                        {{ t('panel.text.fullScreen') }}
                      </el-button>
                    </el-tooltip>
                    <el-tooltip :content="t('panel.text.pickRectTip')" placement="top" :show-after="300">
                      <el-button :type="isTargetActive('text', idx, 'rect_origin') ? 'danger' : 'primary'"
                        :plain="!isTargetActive('text', idx, 'rect_origin')" :icon="Aim" class="rect-btn"
                        @click="togglePick('text', idx, 'rect_origin')">
                        {{ isTargetActive('text', idx, 'rect_origin') ? t('panel.picking') : t('panel.pickOrigin') }}
                      </el-button>
                    </el-tooltip>
                  </el-button-group>
                </div>
                <div class="form-row" style="margin-bottom: 0;">
                  <div class="form-col">
                    <span class="sub-input-label">{{ t('panel.rectX') }}</span>
                    <el-input-number size="small" v-model="item.rect.x" :min="-52" :max="51" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">{{ t('panel.rectY') }}</span>
                    <el-input-number size="small" v-model="item.rect.y" :min="-16" :max="15" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">{{ t('panel.rectW') }}</span>
                    <el-input-number size="small" v-model="item.rect.w" :min="1" :max="52" />
                  </div>
                  <div class="form-col">
                    <span class="sub-input-label">{{ t('panel.rectH') }}</span>
                    <el-input-number size="small" v-model="item.rect.h" :min="1" :max="16" />
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.05;">
                  <label>{{ t('panel.text.hModeLabel') }}</label>
                  <el-select size="small" v-model="item.horizontalMode">
                    <el-option :label="t('panel.alignMode')" value="align" />
                    <el-option :label="t('panel.offsetMode')" value="offset" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 1.15;">
                  <label>{{ item.horizontalMode === 'align' ? t('panel.text.hAlignLabel') : t('panel.text.hOffsetLabel') }}</label>
                  <el-select v-if="item.horizontalMode === 'align'" size="small" v-model="item.horizontalAlign">
                    <el-option :label="t('panel.alignLeft')" value="left" />
                    <el-option :label="t('panel.alignCenter')" value="center" />
                    <el-option :label="t('panel.alignRight')" value="right" />
                  </el-select>
                  <el-input-number v-else size="small" v-model="item.horizontalOffset" :min="-52" :max="51" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-col" style="flex: 1.05;">
                  <label>{{ t('panel.text.vModeLabel') }}</label>
                  <el-select size="small" v-model="item.verticalMode">
                    <el-option :label="t('panel.alignMode')" value="align" />
                    <el-option :label="t('panel.offsetMode')" value="offset" />
                  </el-select>
                </div>
                <div class="form-col" style="flex: 1.15;">
                  <label>{{ item.verticalMode === 'align' ? t('panel.text.vAlignLabel') : t('panel.text.vOffsetLabel') }}</label>
                  <el-select v-if="item.verticalMode === 'align'" size="small" v-model="item.verticalAlign">
                    <el-option :label="t('panel.alignTop')" value="top" />
                    <el-option :label="t('panel.alignMiddle')" value="middle" />
                    <el-option :label="t('panel.alignBottom')" value="bottom" />
                  </el-select>
                  <el-input-number v-else size="small" v-model="item.verticalOffset" :min="-16" :max="15" />
                </div>
              </div>

              <div class="form-row" style="margin-top: 4px; margin-bottom: 0; align-items: center;">
                <div class="form-col">
                  <label>{{ t('panel.text.colorLabel') }}</label>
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
                    {{ isTargetActive('text', idx, 'point') ? t('panel.text.pickPointActive') : t('panel.text.pickPoint') }}
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 2. Draw 绘制指令 -->
      <el-tab-pane :label="t('panel.tab.draw')" name="draw" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showDrawTip = !showDrawTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">{{ t('panel.draw.layerTitle') }}</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showDrawTip ? t('panel.collapse') : t('panel.expand') }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showDrawTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showDrawTip" class="notice-body">
            {{ t('panel.draw.layerBody') }}
          </div>
        </div>

        <div class="tab-actions draw-actions">
          <div class="left-meta-group">
            <span class="limit-indicator" :class="{ 'is-limit': store.drawItems.length >= 32 }">
              {{ t('panel.draw.count', { count: store.drawItems.length }) }}
            </span>
            <span class="mini-divider">|</span>
            <el-button size="small" link @click="setAllDrawCollapsed(true)">{{ t('panel.collapseShort') }}</el-button>
            <el-button size="small" link @click="setAllDrawCollapsed(false)">{{ t('panel.expandShort') }}</el-button>
          </div>

          <el-tooltip :content="t('panel.draw.limitTip')" :disabled="store.drawItems.length < 32" placement="top">
            <div>
              <el-dropdown @command="handleAddDraw" :disabled="store.drawItems.length >= 32">
                <el-button size="small" type="primary" :disabled="store.drawItems.length >= 32">
                  {{ t('panel.draw.add') }}
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="dp">{{ t('panel.draw.cmd.dp') }}</el-dropdown-item>
                    <el-dropdown-item command="dl">{{ t('panel.draw.cmd.dl') }}</el-dropdown-item>
                    <el-dropdown-item command="dr">{{ t('panel.draw.cmd.dr') }}</el-dropdown-item>
                    <el-dropdown-item command="df">{{ t('panel.draw.cmd.df') }}</el-dropdown-item>
                    <el-dropdown-item command="dc">{{ t('panel.draw.cmd.dc') }}</el-dropdown-item>
                    <el-dropdown-item command="dfc">{{ t('panel.draw.cmd.dfc') }}</el-dropdown-item>
                    <el-dropdown-item command="dt" divided>{{ t('panel.draw.cmd.dt') }}</el-dropdown-item>
                    <el-dropdown-item command="db">{{ t('panel.draw.cmd.db') }}</el-dropdown-item>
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
                  :title="isCardCollapsed(item.id) ? t('panel.expandPanel') : t('panel.collapsePanel')"
                  @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt :active-text="t('panel.visible')"
                  :inactive-text="t('panel.hidden')" class="vis-switch"
                  @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" type="info" @click="toggleCardCollapse(item.id)">
                  {{ getDrawTypeName(item.type) }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip :content="t('panel.moveUp')" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveDrawItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip :content="t('panel.moveDown')" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.drawItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveDrawItem(idx, 1)" />
                  </el-tooltip>

                  <el-tooltip :content="store.drawItems.length >= 32 ? t('panel.draw.limitTip') : t('panel.draw.duplicateTip')"
                    placement="top" :show-after="300">
                    <el-button :disabled="store.drawItems.length >= 32" :icon="CopyDocument" class="action-btn"
                      @click="handleDuplicateDraw(idx)" />
                  </el-tooltip>

                  <el-popconfirm :title="t('panel.draw.deleteConfirm')" :confirm-button-text="t('panel.confirmDelete')"
                    :cancel-button-text="t('panel.cancel')" confirm-button-type="danger"
                    @confirm="store.removeDrawItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        {{ t('panel.delete') }}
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
                      {{ t('panel.draw.pickPoint') }}
                    </el-button>
                  </div>
                  <div class="form-col" style="flex: 0 0 40px;">
                    <label>{{ t('panel.color') }}</label>
                    <el-color-picker size="small" v-model="item.params[2]" />
                  </div>
                </div>
              </template>

              <template v-else-if="item.type === 'dl'">
                <div class="form-row">
                  <div class="form-col">
                    <label>{{ t('panel.draw.startXY') }}</label>
                    <div class="param-pair">
                      <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                      <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                    </div>
                  </div>
                  <div class="form-col btn-col">
                    <label>&nbsp;</label>
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dl_start') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dl_start')" @click="togglePick('draw', idx, 'dl_start')">
                      {{ t('panel.pickOrigin') }}
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>{{ t('panel.draw.endXY') }}</label>
                    <div class="param-pair">
                      <el-input-number size="small" v-model="item.params[2]" :min="0" :max="51" />
                      <el-input-number size="small" v-model="item.params[3]" :min="0" :max="15" />
                    </div>
                  </div>
                  <div class="form-col btn-col">
                    <label>&nbsp;</label>
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dl_end') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dl_end')" @click="togglePick('draw', idx, 'dl_end')">
                      {{ t('panel.draw.pickEnd') }}
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>{{ t('panel.draw.lineColor') }}</label>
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
                    <label>{{ t('panel.draw.originXY') }}</label>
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
                      {{ t('panel.pickOrigin') }}
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>{{ t('panel.draw.sizeWH') }}</label>
                    <div class="param-pair">
                      <el-input-number size="small" v-model="item.params[2]" :min="1" :max="52" />
                      <el-input-number size="small" v-model="item.params[3]" :min="1" :max="16" />
                    </div>
                  </div>
                  <div class="form-col">
                    <label>{{ t('panel.color') }}</label>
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
                    <label>{{ t('panel.draw.centerXY') }}</label>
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
                      {{ t('panel.draw.pickCenter') }}
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>{{ t('panel.draw.radius') }}</label>
                    <el-input-number size="small" v-model="item.params[2]" :min="1" :max="26" />
                  </div>
                  <div class="form-col">
                    <label>{{ t('panel.draw.circleColor') }}</label>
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
                    <label>{{ t('panel.draw.originXY') }}</label>
                    <div class="param-pair">
                      <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                      <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                    </div>
                  </div>
                  <div class="form-col btn-col">
                    <label>&nbsp;</label>
                    <el-button size="small" :type="isTargetActive('draw', idx, 'dt_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'dt_origin')" @click="togglePick('draw', idx, 'dt_origin')">
                      {{ t('panel.pickOrigin') }}
                    </el-button>
                  </div>
                </div>
                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col" style="flex: 2;">
                    <div class="label-with-quick">
                      <label>{{ t('panel.draw.dtLabel') }}</label>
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
                    <label>{{ t('panel.color') }}</label>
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
                    <label>{{ t('panel.draw.originXY') }}</label>
                    <div class="param-pair">
                      <el-input-number size="small" v-model="item.params[0]" :min="0" :max="51" />
                      <el-input-number size="small" v-model="item.params[1]" :min="0" :max="15" />
                    </div>
                  </div>
                  <div class="form-col btn-col">
                    <label>&nbsp;</label>
                    <el-button size="small" :type="isTargetActive('draw', idx, 'db_origin') ? 'danger' : 'primary'"
                      :plain="!isTargetActive('draw', idx, 'db_origin')" @click="togglePick('draw', idx, 'db_origin')">
                      {{ t('panel.pickOrigin') }}
                    </el-button>
                  </div>
                </div>

                <div class="form-row" style="margin-top: 8px;">
                  <div class="form-col">
                    <label>{{ t('panel.draw.bmpW') }}</label>
                    <el-input-number size="small" v-model="item.params[2]" :min="1" :max="52"
                      @change="() => checkBmpLength(item)" />
                  </div>
                  <div class="form-col">
                    <label>{{ t('panel.draw.bmpH') }}</label>
                    <el-input-number size="small" v-model="item.params[3]" :min="1" :max="16"
                      @change="() => checkBmpLength(item)" />
                  </div>
                </div>

                <div class="db-action-row">
                  <el-button size="small" :type="store.editingDbIndex === idx ? 'danger' : 'primary'"
                    @click="toggleEditOnStage(idx)">
                    {{ store.editingDbIndex === idx ? t('panel.draw.exitPaint') : t('panel.draw.startPaint') }}
                  </el-button>

                  <el-dropdown size="small" @command="(presetKey) => applyBmpPreset(item, presetKey)">
                    <el-button size="small" plain>{{ t('panel.draw.loadPreset') }}</el-button>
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
                    <el-button size="small" plain>{{ t('panel.draw.sampleImage') }}</el-button>
                  </el-upload>
                </div>
              </template>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 3. Image 图像图层管理 -->
      <el-tab-pane :label="t('panel.tab.image')" name="image" class="tab-pane-content">
        <div class="compact-notice-bar">
          <div class="notice-header" @click="showImageTip = !showImageTip">
            <div class="notice-left">
              <el-icon class="notice-icon">
                <InfoFilled />
              </el-icon>
              <span class="notice-title">{{ t('panel.image.specTitle') }}</span>
            </div>
            <el-button link size="small" class="notice-toggle-btn">
              <span>{{ showImageTip ? t('panel.collapse') : t('panel.expand') }}</span>
              <el-icon class="el-icon--right">
                <ArrowUp v-if="showImageTip" />
                <ArrowDown v-else />
              </el-icon>
            </el-button>
          </div>
          <div v-show="showImageTip" class="notice-body">
            {{ t('panel.image.specBody') }}
          </div>
        </div>

        <div class="tab-actions draw-actions">
          <div class="left-meta-group">
            <span class="limit-indicator" :class="{ 'is-limit': store.imageStats.total >= 6 }">
              {{ t('panel.image.stats', { total: store.imageStats.total, gifCount: store.imageStats.gifCount }) }}
            </span>
          </div>

          <el-upload ref="imgLayerUploadRef" action="#" :auto-upload="false" :show-file-list="false"
            accept="image/png,image/jpeg,image/gif" :disabled="store.imageStats.total >= 6"
            :on-change="handleAddImageFile" class="snapshot-uploader-wrapper">
            <el-button size="small" type="primary" :disabled="store.imageStats.total >= 6">
              {{ t('panel.image.upload') }}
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
                  :title="isCardCollapsed(item.id) ? t('panel.expandPanel') : t('panel.collapsePanel')"
                  @click="toggleCardCollapse(item.id)">
                  <el-icon>
                    <ArrowRight v-if="isCardCollapsed(item.id)" />
                    <ArrowDown v-else />
                  </el-icon>
                </el-button>

                <el-switch v-model="item.visible" size="small" inline-prompt :active-text="t('panel.visible')"
                  :inactive-text="t('panel.hidden')" class="vis-switch"
                  @change="(val) => handleVisibilityAutoCollapse(item.id, val)" />
                <span class="card-title" @click="toggleCardCollapse(item.id)">#{{ idx + 1 }}</span>
                <el-tag size="small" effect="dark" :type="item.isGif ? 'warning' : 'success'"
                  @click="toggleCardCollapse(item.id)">
                  {{ item.isGif ? t('panel.image.gifFrames', { count: item.frameCount }) : t('panel.image.staticImg') }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button-group size="small">
                  <el-tooltip :content="t('panel.moveUp')" placement="top" :show-after="300">
                    <el-button :disabled="idx === 0" :icon="Top" class="action-btn"
                      @click="store.moveImageItem(idx, -1)" />
                  </el-tooltip>

                  <el-tooltip :content="t('panel.moveDown')" placement="top" :show-after="300">
                    <el-button :disabled="idx === store.imageItems.length - 1" :icon="Bottom" class="action-btn"
                      @click="store.moveImageItem(idx, 1)" />
                  </el-tooltip>

                  <el-popconfirm :title="t('panel.image.deleteConfirm')" :confirm-button-text="t('panel.confirmDelete')"
                    :cancel-button-text="t('panel.cancel')" confirm-button-type="danger"
                    @confirm="store.removeImageItem(idx)">
                    <template #reference>
                      <el-button type="danger" plain :icon="Delete" class="action-btn del-btn">
                        {{ t('panel.delete') }}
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
                    {{ t('panel.image.meta', { width: item.width, height: item.height, sizeKb: item.sizeKb }) }}
                  </div>
                </div>
              </div>

              <div class="form-row" style="margin-top: 8px; margin-bottom: 0;">
                <div class="form-col">
                  <label>{{ t('panel.image.posX') }}</label>
                  <el-input-number size="small" v-model="item.position[0]" :min="-51" :max="51" />
                </div>
                <div class="form-col">
                  <label>{{ t('panel.image.posY') }}</label>
                  <el-input-number size="small" v-model="item.position[1]" :min="-15" :max="15" />
                </div>
                <div class="form-col btn-col">
                  <label>&nbsp;</label>
                  <el-button size="small" :type="isTargetActive('image', idx, 'image_pos') ? 'danger' : 'primary'"
                    :plain="!isTargetActive('image', idx, 'image_pos')" @click="togglePick('image', idx, 'image_pos')">
                    {{ isTargetActive('image', idx, 'image_pos') ? t('panel.picking') : t('panel.pickOrigin') }}
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="store.imageItems.length === 0" class="empty-tip">
            {{ t('panel.image.empty') }}
          </div>
        </div>
      </el-tab-pane>

      <!-- 4. 草稿快照与示例模板管理 -->
      <el-tab-pane :label="t('panel.tab.snapshot')" name="snapshot" class="tab-pane-content">
        <el-alert type="warning" :closable="false" show-icon class="snapshot-storage-tip">
          <template #title>
            <span class="tip-title warning-title">{{ t('panel.snapshot.storageTitle') }}</span>
          </template>
          <template #default>
            {{ t('panel.snapshot.storageBody') }}
          </template>
        </el-alert>

        <div class="tab-actions snapshot-actions">
          <el-button size="small" type="primary" @click="handleSaveSnapshot">
            {{ t('panel.snapshot.save') }}
          </el-button>

          <div class="io-btn-group">
            <el-upload ref="snapshotUploadRef" action="#" :auto-upload="false" :show-file-list="false"
              accept=".json,application/json" :on-change="handleImportSnapshotFile" class="snapshot-uploader-wrapper">
              <el-button size="small" plain>{{ t('panel.snapshot.import') }}</el-button>
            </el-upload>

            <el-button size="small" plain @click="handleExportAllSnapshots">
              {{ t('panel.snapshot.exportAll') }}
            </el-button>
          </div>
        </div>

        <div class="timeline-export-bar">
          <div class="timeline-export-left">
            <span class="timeline-export-title">{{ t('panel.timeline.title') }}</span>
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
              {{ isExportingTimeline ? t('panel.timeline.rendering') : t('panel.timeline.importBtn') }}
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
          <div class="section-sub-label">{{ t('panel.snapshot.myList', { count: store.snapshots.length }) }}</div>
          <div v-for="(snap, idx) in store.snapshots" :key="snap.id" class="item-card snapshot-card">
            <div class="item-card-header" style="margin-bottom: 0;">
              <div class="header-left">
                <span class="card-title">{{ snap.name }}</span>
                <el-tag v-if="getHiddenLayerCount(snap) > 0" size="small" type="info" effect="plain"
                  style="margin-left: 6px; font-size: 10px; height: 18px; padding: 0 5px;">
                  {{ t('panel.snapshot.hiddenCount', { count: getHiddenLayerCount(snap) }) }}
                </el-tag>
              </div>
              <div class="header-right">
                <el-button size="small" type="primary" link @click="handleLoadUserSnapshot(snap)">
                  {{ t('panel.snapshot.load') }}
                </el-button>
                <el-button size="small" type="success" link @click="handleDownloadSingleSnapshot(snap)">
                  {{ t('panel.snapshot.download') }}
                </el-button>
                <el-popconfirm :title="t('panel.snapshot.deleteConfirm')" :confirm-button-text="t('panel.confirmDelete')"
                  :cancel-button-text="t('panel.cancel')" confirm-button-type="danger"
                  @confirm="store.deleteSnapshot(idx)">
                  <template #reference>
                    <el-button size="small" type="danger" plain :icon="Delete" class="del-btn">
                      {{ t('panel.delete') }}
                    </el-button>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>

          <div v-if="store.snapshots.length === 0" class="empty-tip" style="padding: 20px 0;">
            {{ t('panel.snapshot.empty') }}
          </div>

          <div class="section-sub-label" style="margin-top: 16px;">{{ t('panel.snapshot.builtinTitle') }}</div>
          <div v-for="tpl in BUILTIN_TEMPLATES" :key="tpl.id" class="item-card template-card">
            <div class="item-card-header" style="margin-bottom: 4px;">
              <span class="card-title">{{ tpl.name }}</span>
              <el-button size="small" type="primary" plain class="rect-btn" @click="handleLoadBuiltinTemplate(tpl)">
                {{ t('panel.snapshot.applyTemplate') }}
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
import { ref, reactive, computed, nextTick } from 'vue'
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
import { t } from '../i18n/index.js'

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
  ElMessage.success(t('panel.msg.snapshotLoaded', { name: snap.name }))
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

const drawTypeMap = computed(() => ({
  dp: t('panel.draw.cmd.dp'),
  dl: t('panel.draw.cmd.dl'),
  dr: t('panel.draw.cmd.dr'),
  df: t('panel.draw.cmd.df'),
  dc: t('panel.draw.cmd.dc'),
  dfc: t('panel.draw.cmd.dfc'),
  dt: t('panel.draw.cmd.dt'),
  db: t('panel.draw.cmd.db')
}))

const getDrawTypeName = (type) => drawTypeMap.value[type] || type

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
    ElMessage.warning(t('panel.msg.unsupportedImage'))
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }

  if (store.imageStats.total >= 6) {
    ElMessage.warning(t('panel.msg.imageLimit'))
    if (imgLayerUploadRef.value) imgLayerUploadRef.value.clearFiles()
    return
  }
  if (isGif && store.imageStats.gifCount >= 3) {
    ElMessage.warning(t('panel.msg.gifLimit'))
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
        ElMessage.error(t('panel.msg.imageTooLarge', { sizeKb }))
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
          ? t('panel.msg.gifAdded', { width: decoded.width, height: decoded.height, frameCount: decoded.frameCount })
          : t('panel.msg.imageAdded', { width: decoded.width, height: decoded.height })
      )
    } catch (err) {
      ElMessage.error(t('panel.msg.imageDecodeFailed', { error: err.message }))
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
      message: t('panel.msg.textOrderTip'),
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
  ElMessage.success(t('panel.msg.textDuplicated', { index: idx + 1 }))
}

const handleAddDraw = (type) => {
  store.addDrawItem(type)
  scrollToCard(drawScrollRef, store.drawItems.length - 1)

  if (store.textItems.length > 0 || store.imageItems.length > 0) {
    ElMessage.info({
      message: t('panel.msg.drawOrderTip'),
      duration: 3500
    })
  }
}

const handleDuplicateDraw = (idx) => {
  if (store.drawItems.length >= 32) {
    ElMessage.warning(t('panel.msg.drawLimit'))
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
  ElMessage.success(t('panel.msg.drawDuplicated', { index: idx + 1 }))
}

const handleTextInput = (item, val) => {
  const sanitized = sanitizeAllowedText(val)
  if (sanitized !== val) {
    ElMessage.warning(t('panel.msg.textSanitized'))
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
  ElMessage.success(t('panel.msg.rectReset'))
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
    ElMessage.info(t('panel.msg.exitPaint'))
  } else {
    store.editingDbIndex = idx
    ElMessage.success(t('panel.msg.enterPaint'))
  }
}

const applyBmpPreset = (item, presetKey) => {
  const preset = PRESETS_8X8[presetKey]
  if (!preset) return
  item.params[2] = preset.width
  item.params[3] = preset.height
  item.params[4] = [...preset.data]
  ElMessage.success(t('panel.msg.presetLoaded', { name: preset.name }))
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
      ElMessage.success(t('panel.msg.bmpSampled', { w, h }))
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
  ElMessageBox.prompt(t('panel.msg.savePromptMsg'), t('panel.msg.savePromptTitle'), {
    confirmButtonText: t('panel.msg.saveConfirm'),
    cancelButtonText: t('panel.cancel'),
    inputValue: t('panel.msg.saveDefaultName')
  })
    .then(({ value }) => {
      store.saveSnapshot(value)
      ElMessage.success(t('panel.msg.snapshotSaved'))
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
    ElMessage.success(t('panel.msg.snapshotDownloaded', { fileName }))
  } catch (err) {
    ElMessage.error(t('panel.msg.downloadFailed', { error: err.message }))
  }
}

const handleExportAllSnapshots = () => {
  if (!store.snapshots || store.snapshots.length === 0) {
    ElMessage.warning(t('panel.msg.noSnapshotsExport'))
    return
  }
  try {
    const jsonStr = JSON.stringify(store.snapshots, null, 2)
    const timeStamp = formatDateTimeStamp()
    const fileName = `tc002_snapshots_backup_${timeStamp}.json`
    triggerBlobDownload(jsonStr, fileName)
    ElMessage.success(t('panel.msg.allSnapshotsExported', { count: store.snapshots.length }))
  } catch (err) {
    ElMessage.error(t('panel.msg.exportFailed', { error: err.message }))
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
      throw new Error(t('panel.msg.timelineNotArray'))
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

    ElMessage.success(t('panel.msg.timelineExported', { count: parsed.length, zipName }))
  } catch (err) {
    ElMessage.error(t('panel.msg.timelineExportFailed', { error: err.message }))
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
              name: item.name || t('panel.msg.importedSnapName', { index: store.snapshots.length + 1 }),
              data: item.data || {},
              ...(item.workspace ? { workspace: item.workspace } : {})
            })
            count++
          }
        })
        ElMessage.success(t('panel.msg.snapshotsImported', { count }))
      } else if (parsed && parsed.workspace) {
        const fallbackName = rawFile.name.replace(/\.[^/.]+$/, '') || t('panel.msg.defaultImportName')
        const importedSnap = {
          id: Date.now() + Math.random(),
          name: parsed.name || fallbackName,
          data: parsed.data || {},
          workspace: parsed.workspace
        }
        ElMessageBox.confirm(
          t('panel.msg.importWorkspaceConfirm', { name: importedSnap.name }),
          t('panel.msg.importWorkspaceTitle'),
          {
            confirmButtonText: t('panel.msg.loadAndSave'),
            cancelButtonText: t('panel.msg.saveOnly'),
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
              ElMessage.success(t('panel.msg.savedToList'))
            }
          })
      } else if (parsed && (parsed.text || parsed.draw || parsed.image || parsed.duration !== undefined)) {
        ElMessageBox.confirm(
          t('panel.msg.importPayloadConfirm'),
          t('panel.msg.importPayloadTitle'),
          {
            confirmButtonText: t('panel.msg.loadAndSave'),
            cancelButtonText: t('panel.msg.saveAsSnapshot'),
            distinguishCancelAndClose: true,
            type: 'info'
          }
        )
          .then(async () => {
            await store.updateFromJson(JSON.stringify(parsed))
            const name = rawFile.name.replace(/\.[^/.]+$/, '') || t('panel.msg.defaultImportPlan')
            store.saveSnapshot(name)
            for (const item of [...store.textItems, ...store.drawItems, ...store.imageItems]) {
              if (item) {
                collapsedCards[item.id] = item.visible === false
              }
            }
            ElMessage.success(t('panel.msg.payloadLoadedAndSaved'))
          })
          .catch((action) => {
            if (action === 'cancel') {
              const name = rawFile.name.replace(/\.[^/.]+$/, '') || t('panel.msg.defaultImportPlan')
              store.snapshots.push({
                id: Date.now() + Math.random(),
                name,
                data: JSON.parse(JSON.stringify(parsed))
              })
              ElMessage.success(t('panel.msg.savedToList'))
            }
          })
      } else {
        ElMessage.warning(t('panel.msg.unrecognizedFormat'))
      }
    } catch (err) {
      ElMessage.error(t('panel.msg.fileParseError', { error: err.message }))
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
  ElMessage.success(t('panel.msg.templateLoaded', { name: tpl.name }))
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
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.duration-icon {
  color: #00f2ff;
  flex-shrink: 0;
}

.duration-text-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.duration-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: 0;
}

.duration-title {
  font-size: 12px;
  font-weight: 600;
  color: #dce2f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.duration-badge {
  height: 18px;
  padding: 0 5px;
  font-size: 10px;
  white-space: nowrap;
  flex-shrink: 0;
}

.duration-desc {
  font-size: 10px;
  color: #7b8296;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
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