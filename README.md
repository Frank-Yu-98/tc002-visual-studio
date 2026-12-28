# Ulanzi TC002 Visual Studio · 像素屏可视化渲染与调试台

<p align="left">
  <img src="https://img.shields.io/badge/version-v2.3.0-blue" alt="Version" />
  <img src="https://img.shields.io/badge/firmware-TC002%202.0.0%2B-brightgreen" alt="Firmware" />
</p>

**简体中文** | [English](./README_EN.md)

适用于 **Ulanzi TC002 (52×16 RGB 像素桌面时钟)** 官方 **2.0.0+ 固件** 的所见即所得可视化编排、实时仿真渲染与在线硬件调试工具。

无需反复手写 JSON 坐标与像素数组，通过浏览器即可完成 **PNG / JPEG / GIF 动图解析、2.0.0+ 文本布局与独立滚动排版、温度单位（`℃` / `℉`）实机像素校准渲染、矢量点阵绘图、JSON 协议双向同步**，并支持通过 **HTTP** 或 **MQTT (WebSocket)** 直发至设备实时预览与遥测监控。

> **固件版本提示**：当前版本（`v2.0.0+` 及 Docker `:latest` 镜像）适配 **TC002 固件 `2.0.0` 及以上**，并支持旧版 `1.x` JSON 导入时自动无损迁移为新版格式。若设备仍停留在 `1.x` 旧固件且暂不升级，可拉取历史镜像 `frankyu1998/tc002-visual-studio:v1.0.0` 或下载对应 Release。

---

## 核心特性

- **1:1 物理点阵仿真舞台 (`52 × 16`)**
  - 精确模拟 LED 灯珠发光效果与硬件外观框架，支持 GIF 逐帧循环播放以及超宽文本 `speed` 独立循环滚动预览。
  - **实机级温度字形基线校准**：精准还原固件渲染规则——文本包含 `℃`（`U+2103`）或 `℉`（`U+2109`）时，温度字形自带左上角标志点并自适应扩张行高（`small` 字号 6 行、`big` 字号 11 行），其余普通字符自动下移 1 行保持底部对齐。
  - **主屏交互取点**：点击参数面板中的取点图标，可直接在仿真屏幕上点选像素坐标（`X: 0–51`, `Y: 0–15`）。
  - **位图主屏直画模式**：针对 `db` (RGB888 位图) 指令，支持直接在主屏像素网格上按住鼠标左键逐像素涂抹绘制（按 `ESC` 退出）。
- **全要素 2.0.0+ 图层编排与内置预设**
  - **App 存活时间 (`duration`)**：支持全局配置应用存活秒数（`0` 为永久驻留，正数从下发生效起倒计时自动销毁）。
  - **图像元素 (`image`)**：支持导入 PNG / JPEG / GIF 图片（最多处理前 6 项，其中 GIF ≤ 3 项，单包体积实时监控，超 `60 KB` 自动预警）；PNG 透明区域自动跳过绘制以保留下层内容。
  - **文本元素 (`text`)**：支持 `big`（10px）/ `small`（5px）字号、字符间距（`0–10px`）、`speed`（ms/px 独立滚动速率）、嵌套 `display.rect` 裁切视口及水平/垂直双轴独立「区域对齐 / 相对矩形偏移」定位；内置 ASCII（`0x20–0x7E`）与 `℃` / `℉` 字符校验及快捷插入按钮。
  - **绘图指令 (`draw`)**：完整支持 `dp`（点）、`dl`（直线）、`dr`（空心矩形）、`df`（填充矩形）、`dc`（空心圆）、`dfc`（填充圆）、`dt`（固定 `big` 字号文本，支持 `℃` / `℉`）及 `db`（8×8 图标预设/自定义位图，内置爱心、WiFi、小屋子、电池、太阳、音符、温度计、邮件图标）。
  - **紧凑折叠与全状态草稿快照**：支持规范提示栏收起、图层卡片手动折叠及「隐藏图层自动折叠」；保存/导出/导入草稿快照时完整保留所有显示与隐藏图层及 `duration` 状态，同时内置 4 套 2.0.0+ 动态示例模板。
- **所见即所得 JSON 协议编辑器**
  - 基于 CodeMirror 6 的暗黑语法高亮编辑器，与左侧表单及中央画布双向实时同步，自动兼容迁移粘贴进来的旧版 `1.x` JSON。
  - **视觉折叠优化**：超长 Base64 图片数据与位图数组在编辑器内自动折叠以保持代码清爽；点击「复制」、「导出」或下发设备时自动还原完整无损报文。
  - **纯净点阵贴图导出**：支持一键导出 `1x (52×16)`、`16x (832×256)`、`32x (1664×512)` 无抗锯齿硬边 PNG 贴图。
- **双模设备直发、版本检测与遥测控制**
  - **HTTP 局域网直发与同源代理**：支持一键推送画面（`POST /api/custom`）、应用切换（`POST /api/switchDiyApp`）、获取设备自定义应用列表（`GET /api/customList`）以及空画布安全注销应用；Docker 镜像内置同源 `/device-proxy/` 反向代理，解决浏览器跨源读取设备信息被 CORS 拦截的问题。
  - **固件版本自动检测 (`GET /getBase`)**：支持通过 HTTP 或 MQTT `[PREFIX]/getBase` 读取设备 `appVer`，若检测到 `1.x` 旧版固件自动弹出升级建议提示。
  - **MQTT (WebSocket) 推送与实时遥测**：支持通过 `ws://` / `wss://` 连接 EMQX / Mosquitto 等 Broker，向 `[PREFIX]/custom/[APP_NAME]` 发布画面报文，并自动订阅 `[PREFIX]/state` 与 `[PREFIX]/getBase` 实时显示设备电量与同步亮度。
  - **硬件状态与模拟控制**：支持屏幕亮度滑块调节（`POST /setConfig`）及旋钮（短按/长按/顺逆时针）、物理三按键（短按/长按）远程事件模拟（`POST /keyEvent`）。
  - **新手漫游引导**：内置 5 步交互式使用引导，首次访问自动触发，也可随时从顶部栏重新唤起。
- **支持导出不同大小/类别的图片供其他地方使用**
  - “PNG”：支持导出 PNG 图片；
  - “GIF/PNG 帧序列”：对于带动画的部分（如滚动的长文字、GIF 图等），支持导出 GIF 图或者是 PNG 帧序列，以供其他地方使用。
- **多语言国际化 (i18n)**：支持界面 **简体中文 / English** 一键切换，并自动记忆用户语言偏好。

---

## 技术栈

- **前端框架**：Vue 3 + Vite
- **状态管理**：Pinia + `localStorage` 本地配置与草稿自动持久化
- **UI 组件库**：Element Plus
- **代码编辑器**：CodeMirror 6 (`vue-codemirror` + `@codemirror/lang-json` + `@codemirror/theme-one-dark`)
- **通讯协议**：原生 `Fetch API` + `mqtt.js` (WebSocket)

---

## 快速开始与部署

### 方式一：Docker 一键部署（推荐 · 支持 `amd64` / `arm64`）

镜像内置轻量级 Nginx 服务（含局域网设备同源反向代理），支持 x86 服务器及树莓派、ARM 软路由等设备直接拉取运行：[Docker Hub](https://hub.docker.com/r/frankyu1998/tc002-visual-studio)

```bash
# 拉取最新镜像
docker pull frankyu1998/tc002-visual-studio:latest

# 启动容器（将宿主机 8080 端口映射到容器 80 端口）
docker run -d \
  --name tc002-visual-studio \
  --restart unless-stopped \
  -p 8080:80 \
  frankyu1998/tc002-visual-studio:latest

```

启动后，在局域网浏览器中访问 `http://<宿主机IP>:8080` 即可使用（纯局域网 HTTP 环境，可直接连通 TC002 的 HTTP 接口并读取设备版本与应用列表）。

如果使用 `docker-compose.yml` 部署：

```yaml
services:
  tc002-visual-studio:
    image: frankyu1998/tc002-visual-studio:latest
    container_name: tc002-visual-studio
    restart: unless-stopped
    ports:
      - "8080:80"

```

---

### 方式二：下载 Release 静态包 (`dist.zip`) 托管

如果你已在软路由、NAS 或 Linux 服务器上运行了 Nginx / Caddy / OpenResty 等 Web 服务，无需安装 Node.js 或 Docker，可直接下载预编译静态包：

1. 前往本仓库右侧的 **[Releases](https://www.google.com/search?q=https://github.com/Frank-Yu-98/tc002-visual-studio/releases)** 页面，下载最新版本的 **`dist.zip`**。
2. 解压至你的 Web 站点根目录（例如 `/var/www/tc002-visual-studio`）：

```bash
unzip -o dist.zip -d /var/www/tc002-visual-studio

```

3. 在 Nginx 中配置局域网 HTTP 站点及 `/device-proxy/` 同源代理（完整配置可参考仓库根目录的 `nginx.conf`）：

```nginx
server {
    listen 8080;
    server_name _;
    root /var/www/tc002-visual-studio;
    index index.html;

    location ~ ^/device-proxy/((?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)[0-9.]+)/(.*)$ {
        set $target_ip $1;
        set $target_path $2;
        proxy_set_header Host $target_ip;
        proxy_set_header Origin "";
        proxy_set_header Referer "";
        proxy_pass http://$target_ip/$target_path$is_args$args;
    }

    location / {
        try_files $uri$uri/ /index.html;
    }
}

```

---

### 方式三：本地源码开发与构建

#### 1. 本地开发运行

建议使用 `npm`（或 `pnpm`）安装依赖并启动开发服务器（内置 Vite 开发代理，可直接读取局域网设备 `/getBase` 与 `/api/customList`）：

```bash
# 克隆仓库
git clone [https://github.com/Frank-Yu-98/tc002-visual-studio.git](https://github.com/Frank-Yu-98/tc002-visual-studio.git)
cd tc002-visual-studio

# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

```

#### 2. 生产环境打包

```bash
npm run build

```

构建完成后，静态产物位于 `dist/` 目录，可直接部署至任意静态 Web 服务器或通过根目录下的 `Dockerfile` 构建镜像。

---

## 使用注意事项（Ulanzi TC002 2.0.0+ 固件规范）

1. **固件版本要求**：`duration` 存活时间、`fontSize`（`big`/`small`）、`display` 嵌套矩形布局、`speed` 独立滚动、PNG 透明通道叠加以及 `℃` / `℉` 温度单位均需要 **TC002 `2.0.0` 及以上版本固件**。可通过右侧「检测版本」按钮或连接 MQTT 自动检测当前设备固件版本。
2. **先切换应用再推送画面**：TC002 固件在接收到 `POST /api/custom?name=<app>` 时仅更新后台缓冲区，不会自动跳转屏幕；调试时请先点击 **「切到该应用」** 使设备进入自定义应用视图，再点击 **「推送画面」** 即可实时刷新。
3. **字符集限制**：官方固件内置字库仅支持 **ASCII 可见字符（`0x20–0x7E`）及温度单位 `℃` / `℉`**，不支持中文、Emoji 和其他特殊符号；工具已在输入与 JSON 解析层自动过滤非法字符。
4. **单包体积上限**：包含 Base64 图片或 GIF 动图时，建议将总 Payload 控制在 **60 KB** 以内，避免 ESP32 内存不足丢弃请求。
5. **HTTPS 混合内容限制**：由于 TC002 设备端仅提供局域网明文 `http://` 接口，若将本工具部署在 `https://` 域名下，浏览器会拦截向局域网 IP 发起的 HTTP 请求。建议通过局域网 `http://` 地址访问本工具，或改用 **MQTT (WebSocket)** 模式进行调试。
6. **MQTT WebSocket 端口**：浏览器环境仅支持通过 WebSocket 连接 MQTT Broker（非 `1883` TCP 端口）。若使用 Docker 部署 EMQX 或 Mosquitto，请确认已映射并放行 WS 端口（如 `8083`）及对应路径（如 `/mqtt`）。

---

## TC002 官方协议手册

* [Ulanzi TC002 HTTP & MQTT Protocol / TC002 HTTP 与 MQTT 协议](https://github.com/UlanziTechnology/Ulanzi-U-Clock-TC002/blob/main/protocol/Ulanzi_TC002_protocol-http-mqtt_CN.md)
