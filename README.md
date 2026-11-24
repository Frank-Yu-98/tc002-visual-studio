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
  - **图层顺序、一键复制与草稿快照**：支持图层显隐切换、上下移动调整遮挡层级、一键复制文本/绘图图层，支持本地多份草稿快照保存与一键载入内置官方动态模板。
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

## 快速开始与部署

### 方式一：Docker 一键部署（推荐 · 支持 `amd64` / `arm64`）

镜像内置轻量级 Nginx 服务，支持 x86 服务器及树莓派、ARM 软路由等设备直接拉取运行：[Docker Hub](https://hub.docker.com/r/frankyu1998/tc002-visual-studio)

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

启动后，在局域网浏览器中访问 `http://<宿主机IP>:8080` 即可使用（纯局域网 HTTP 环境，可直接连通 TC002 的 HTTP 接口）。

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


3. 在 Nginx 中配置一个局域网 HTTP 站点指向该目录即可（参考配置）：
```nginx
server {
    listen 8080;
    server_name _;
    root /var/www/tc002-visual-studio;
    index index.html;

    location / {
        try_files $uri$uri/ /index.html;
    }
}

```


---

### 方式三：本地源码开发与构建

#### 1. 本地开发运行

建议使用 `npm`（或 `pnpm`）安装依赖并启动开发服务器：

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

构建完成后，静态产物位于 `dist/` 目录，可直接部署至任意静态 Web 服务器或自行通过根目录下的 `Dockerfile` 构建镜像。

---

## 使用注意事项（Ulanzi TC002 固件规范）

1. **先切换应用再推送画面**：TC002 固件在接收到 `POST /api/custom?name=<app>` 时仅更新后台缓冲区，不会自动跳转屏幕；调试时请先点击 **「切到该应用」** 使设备进入自定义应用视图，再点击 **「推送画面」** 即可实时刷新。


2. **字符集限制**：官方固件内置字库仅支持 **部分 ASCII 可见字符**，不支持中文、Emoji 和部分符号（5px/10px 字体支持的符号也有所不同）；工具已在输入与 JSON 解析层自动过滤非 ASCII 字符，部分字符 Web 端不展示时，推送到设备也不会展示。


3. **单包体积上限**：包含 Base64 图片或 GIF 动图时，建议将总 Payload 控制在 **60 KB** 以内，避免 ESP32 内存不足丢弃请求。


4. **HTTPS 混合内容限制**：由于 TC002 设备端仅提供局域网明文 `http://` 接口，若将本工具部署在 `https://` 域名下，浏览器会拦截向局域网 IP 发起的 HTTP 请求。建议通过局域网 `http://` 地址访问本工具，或改用 **MQTT (WebSocket)** 模式进行调试。


5. **MQTT WebSocket 端口**：浏览器环境仅支持通过 WebSocket 连接 MQTT Broker（非 `1883` TCP 端口）。若使用 Docker 部署 EMQX 或 Mosquitto，请确认已映射并放行 WS 端口（如 `8083`）及对应路径（如 `/mqtt`）。



---

## TC002 官方协议手册

* [Ulanzi TC002 HTTP & MQTT Protocol / TC002 HTTP 与 MQTT 协议](https://github.com/UlanziTechnology/Ulanzi-U-Clock-TC002/blob/main/protocol/Ulanzi_TC002_protocol-http-mqtt_CN.md)



