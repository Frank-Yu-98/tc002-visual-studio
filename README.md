# Ulanzi TC002 Visual Studio · 像素屏可视化渲染与调试台

适用于 **Ulanzi TC002 (52×16 RGB 像素桌面时钟)** 官方原厂固件的所见即所得可视化编排、实时仿真渲染与在线硬件调试工具。

无需反复手写 JSON 坐标与像素数组，通过浏览器即可完成 **图像 / GIF 动图解析、ASCII 文本排版、矢量点阵绘图、JSON 协议双向同步**，并支持通过 **HTTP** 或 **MQTT (WebSocket)** 直发至设备实时预览。

---

## 核心特性

- **1:1 物理点阵仿真舞台 (`52 × 16`)**
  - 精确模拟 LED 灯珠发光效果与硬件外观框架，支持 GIF 逐帧循环播放。
  - **主屏交互取点**：点击参数面板中的取点图标，可直接在仿真屏幕上点选像素坐标（`X: 0–51`, `Y: 0–15`）。
  - **位图主屏直画模式**：针对 `db` (RGB888 位图) 指令，支持直接在主屏像素网格上按住鼠标左键逐像素涂抹绘制（按 `ESC` 退出）。
- **全要素图层编排与内置预设**
  - **图像元素 (`image`)**：支持导入 PNG / GIF 图片并自动提取像素帧（最大 6 个图像元素，单包体积实时监控，超 `60 KB` 自动预警）。
  - **文本元素 (`text`)**：支持 `5px` / `10px` 字体高度、字符间距（`0–10px`）、自定义视口 `rect` 裁剪与自动对齐（`left/center/right`、`top/middle/bottom`），内置 ASCII 可见字符（`0x20–0x7E`）实时过滤校验。
  - **绘图指令 (`draw`)**：完整支持 `dp`（点）、`dl`（直线）、`dr`（空心矩形）、`df`（填充矩形）、`dc`（空心圆）、`dfc`（填充圆）、`dt`（固定 10px 文本）及 `db`（8×8 图标预设/自定义位图，内置爱心、WiFi、小屋子、电池、太阳、音符、温度计、邮件图标）。
  - **图层顺序与草稿快照**：支持图层显隐切换、上下移动调整遮挡层级，支持本地多份草稿快照保存与一键载入内置官方动态模板。
- **所见即所得 JSON 协议编辑器**
  - 基于 CodeMirror 6 的暗黑语法高亮编辑器，与左侧表单及中央画布双向实时同步。
  - **视觉折叠优化**：超长 Base64 图片数据与位图数组在编辑器内自动折叠以保持代码清爽；点击「复制」、「导出」或下发设备时自动还原完整无损报文。
  - **纯净点阵贴图导出**：支持一键导出 `1x (52×16)`、`16x (832×256)`、`32x (1664×512)` 无抗锯齿硬边 PNG 贴图。
- **双模设备直发与远程硬件控制**
  - **HTTP 局域网直发**：支持一键推送画面（`POST /api/custom`）、应用切换（`POST /api/switchDiyApp`）、查看/选择设备已创建的 Custom App 列表（`GET /api/customList`）以及空画布安全注销应用。
  - **MQTT (WebSocket) 推送**：支持通过 `ws://` / `wss://` 连接 EMQX / Mosquitto 等 Broker，向 `[PREFIX]/custom/[APP_NAME]` 发布画面报文。
  - **硬件状态与模拟控制**：支持三档屏幕亮度滑块调节（`POST /setConfig`）及旋钮（短按/长按/顺逆时针）、物理三按键（短按/长按）远程事件模拟（`POST /keyEvent`）。
  - **新手漫游引导**：内置 5 步交互式使用引导，首次访问自动触发，也可随时从顶部栏重新唤起。

---

## 技术栈

- **前端框架**：Vue 3 + Vite
- **状态管理**：Pinia + `localStorage` 本地配置与草稿自动持久化
- **UI 组件库**：Element Plus 
- **代码编辑器**：CodeMirror 6 (`vue-codemirror` + `@codemirror/lang-json` + `@codemirror/theme-one-dark`)
- **通讯协议**：原生 `Fetch API` + `mqtt.js` (WebSocket)

---

## 快速开始

### 1. 本地开发运行

建议使用 `pnpm`（或 `npm`）安装依赖并启动开发服务器：

```bash
# 克隆仓库
git clone https://github.com/Frank-Yu-98/tc002-visual-studio.git

cd tc002-visual-studio

# 安装依赖
pnpm install

# 启动本地开发服务器
pnpm dev

```

### 2. 生产环境打包

```bash
pnpm build

```

构建完成后，静态产物位于 `dist/` 目录，可直接部署至任意静态 Web 服务器（如 Nginx、Caddy、GitHub Pages）或打包为 Docker 镜像使用。


---

## 使用注意事项（Ulanzi TC002 固件规范）

1. **先切换应用再推送画面**：TC002 固件在接收到 `POST /api/custom?name=<app>` 时仅更新后台缓冲区，不会自动跳转屏幕；调试时请先点击 **「切到该应用」** 使设备进入自定义应用视图，再点击 **「推送画面」** 即可实时刷新。
2. **字符集限制**：官方固件内置字库仅支持 **部分 ASCII 可见字符**，不支持中文、Emoji和部分字符（5/10号字体支持的符号也有所不同）；工具已在输入与 JSON 解析层自动过滤非 ASCII 字符，部分字符 Web 端不展示时，推送到设备也不会展示。
3. **单包体积上限**：包含 Base64 图片或 GIF 动图时，建议将总 Payload 控制在 **60 KB** 以内，避免 ESP32 内存不足丢弃请求。
4. **HTTPS 混合内容限制**：由于 TC002 设备端仅提供局域网明文 `http://` 接口，若将本工具部署在 `https://` 域名下，浏览器会拦截向局域网 IP 发起的 HTTP 请求。建议通过局域网 `http://` 地址访问本工具，或改用 **MQTT (WebSocket)** 模式进行调试。
5. **MQTT WebSocket 端口**：浏览器环境仅支持通过 WebSocket 连接 MQTT Broker（非 `1883` TCP 端口）。若使用 Docker 部署 EMQX 或 Mosquitto，请确认已映射并放行 WS 端口（如 `8083`）及对应路径（如 `/mqtt`）。

---

## TC002 手册：

- [Ulanzi TC002 HTTP & MQTT Protocol / TC002 HTTP 与 MQTT 协议](https://github.com/UlanziTechnology/Ulanzi-U-Clock-TC002/blob/main/protocol/Ulanzi_TC002_protocol-http-mqtt_CN.md)




