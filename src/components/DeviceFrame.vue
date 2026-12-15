<template>
  <div class="hardware-stage">
    <div class="device-container">
      <!-- 顶部橙色按键/旋钮 -->
      <div class="top-knob-orange"></div>
      <!-- 顶部黑色横杆 -->
      <div class="top-bar-black"></div>

      <!-- 主体外壳（发光紧贴真实机身边界） -->
      <div class="device-body">
        <!-- 左侧红色侧键 -->
        <div class="left-red-button"></div>

        <!-- 屏幕框架与漫反射层 -->
        <div class="screen-frame">
          <slot></slot>
          <div class="screen-glare"></div>
        </div>

        <!-- 底部刻字铭牌 -->
        <div class="bezel-footer">
          <span class="brand-left">U-Clock <strong>TC002</strong></span>
          <span class="brand-right">Pixbar</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hardware-stage {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding-top: 25px;
  user-select: none;
  box-sizing: border-box;
}

.device-container {
  position: relative;
  width: 680px;
  max-width: 100%;
  box-sizing: border-box;
}

.top-knob-orange {
  position: absolute;
  top: -24px;
  left: 62px;
  width: 78px;
  height: 25px;
  background: linear-gradient(180deg, #ff6433 0%, #ee3e00 65%, #c83200 100%);
  border-radius: 7px 7px 0 0;
  box-shadow: 0 -3px 8px rgba(255, 68, 0, 0.35), inset 0 2px 2px rgba(255, 255, 255, 0.4);
  z-index: 1;
  pointer-events: none;
}

.top-knob-orange::before {
  content: "";
  position: absolute;
  top: 4px;
  left: 6px;
  right: 6px;
  bottom: 0;
  background: repeating-linear-gradient(
    90deg,
    transparent 0px,
    transparent 3px,
    rgba(0, 0, 0, 0.22) 3px,
    rgba(0, 0, 0, 0.22) 5px
  );
}

.top-bar-black {
  position: absolute;
  top: -12px;
  left: 200px;
  right: 70px;
  height: 13px;
  background: #16171a;
  border-radius: 5px 5px 0 0;
  border: 1px solid #33363f;
  border-bottom: none;
  z-index: 1;
  pointer-events: none;
}

.device-body {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  background: #0f1013;
  border: 4.5px solid #d4d7dc;
  border-radius: 8px;
  padding: 14px 16px 8px 16px;
  box-shadow:
    0 20px 45px rgba(0, 0, 0, 0.85),
    0 0 42px rgba(0, 242, 255, 0.08),
    0 0 80px rgba(0, 255, 102, 0.04),
    inset 0 0 0 1.5px #26272e;
  z-index: 2;
}

.left-red-button {
  position: absolute;
  left: -9px;
  top: 36px;
  width: 5px;
  height: 16px;
  background: #f20d24;
  border-radius: 3px 0 0 3px;
  pointer-events: none;
}

.screen-frame {
  position: relative;
  width: 100%;
  background: #000000;
  border-radius: 3px;
  overflow: hidden;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.95);
}

.screen-glare {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none !important;
  background: linear-gradient(
    118deg,
    rgba(255, 255, 255, 0.05) 0%,
    rgba(255, 255, 255, 0.02) 28%,
    transparent 50%
  );
}

.bezel-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  padding: 0 4px;
  pointer-events: none;
}

.brand-left,
.brand-right {
  font-size: 11px;
  color: #727785;
}

.brand-left strong {
  color: #9299a8;
  font-weight: 700;
}
</style>