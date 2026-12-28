# Ulanzi TC002 Visual Studio · Pixel Matrix Visual Studio & Debugger

<p align="left">
  <img src="https://img.shields.io/badge/version-v2.3.0-blue" alt="Version" />
  <img src="https://img.shields.io/badge/firmware-TC002%202.0.0%2B-brightgreen" alt="Firmware" />
</p>

[简体中文](./README.md) | **English**

A WYSIWYG visual layout editor, real-time simulator, and online hardware debugger designed for the **Ulanzi TC002 (52×16 RGB Pixel Clock)** running official **2.0.0+ firmware**.

Stop hand-writing JSON coordinates and pixel arrays. Parse **PNG / JPEG / GIF animations**, arrange **2.0.0+ text layouts with independent scrolling**, preview **calibrated `℃` / `℉` glyphs**, draw **vector primitives & bitmaps**, keep everything **two-way synced with JSON**, and push directly to your device over **HTTP** or **MQTT (WebSocket)** with live telemetry.

> **Firmware Notice**: The current release (`v2.0.0+` and Docker `:latest` image) targets **TC002 firmware `2.0.0` or newer**, and automatically migrates imported legacy `1.x` JSON payloads. If your device is still on `1.x` firmware, pull the legacy image `frankyu1998/tc002-visual-studio:v1.0.0` or download the matching Release.

---

## Key Features

- **1:1 LED Matrix Simulation Stage (`52 × 16`)**
  - Accurately simulates physical LED glow and bezel framing, with frame-by-frame GIF playback and independent `speed` scrolling preview for overflowing text.
  - **Hardware-Calibrated Temperature Glyphs**: Matches firmware rendering rules—when text contains `℃` (`U+2103`) or `℉` (`U+2109`), the line height expands (`6px` for `small`, `11px` for `big`) and regular characters shift down by `1px` to stay bottom-aligned.
  - **Interactive Coordinate Picking**: Click any pick icon in the control panel to select pixel coordinates (`X: 0–51`, `Y: 0–15`) directly on the stage.
  - **Bitmap Direct Paint Mode**: For `db` (RGB888 bitmap) commands, hold left-click on the matrix grid to paint pixels directly (press `ESC` to exit).
- **Full 2.0.0+ Layer Editor & Built-in Presets**
  - **App Lifetime (`duration`)**: Configure global auto-destroy duration in seconds (`0` = persistent, positive values count down from push time).
  - **Image Layers (`image`)**: Import PNG / JPEG / GIF files (up to 6 items, GIF ≤ 3, live payload size monitor with `60 KB` warning). Transparent PNG pixels are skipped to preserve lower layers.
  - **Text Layers (`text`)**: Supports `big` (`10px`) / `small` (`5px`), character spacing (`0–10px`), independent scrolling `speed` (ms/px), nested `display.rect` clipping viewports, and per-axis alignment or offset positioning. Built-in ASCII (`0x20–0x7E`) + `℃` / `℉` validation and quick-insert buttons.
  - **Draw Commands (`draw`)**: Full support for `dp` (pixel), `dl` (line), `dr` (hollow rect), `df` (filled rect), `dc` (hollow circle), `dfc` (filled circle), `dt` (big text with `℃` / `℉`), and `db` (8×8 presets/custom RGB888 bitmaps including Heart, WiFi, Home, Battery, Sun, Music, Thermometer, and Mail).
  - **Collapsible UI & Full-State Snapshots**: Collapsible protocol notice bars, manual card folding, and auto-collapse for hidden layers. Saved/exported/imported snapshots preserve all visible and hidden layers plus `duration`. Includes 4 built-in 2.0.0+ dynamic templates.
- **WYSIWYG JSON Protocol Editor**
  - CodeMirror 6 dark editor synced two-way with the form panel and live canvas, automatically migrating pasted `1.x` JSON.
  - **Visual Folding**: Long Base64 strings and bitmap arrays are visually folded for readability and automatically restored on copy, export, or device push.
  - **Crisp Matrix Export**: One-click hard-edged PNG export at `1x (52×16)`, `16x (832×256)`, and `32x (1664×512)`.
- **Dual-Mode Push, Firmware Detection & Telemetry**
  - **HTTP Direct & Same-Origin Proxy**: Push screens (`POST /api/custom`), switch apps (`POST /api/switchDiyApp`), list device custom apps (`GET /api/customList`), and safely unregister apps with an empty payload. Docker image includes a `/device-proxy/` reverse proxy to bypass browser CORS restrictions.
  - **Firmware Version Check (`GET /getBase`)**: Automatically checks `appVer` over HTTP or MQTT `[PREFIX]/getBase` and warns if `1.x` firmware is detected.
  - **MQTT (WebSocket) & Live Telemetry**: Connect via `ws://` / `wss://` to EMQX / Mosquitto, publish to `[PREFIX]/custom/[APP_NAME]`, and auto-subscribe to `[PREFIX]/state` and `[PREFIX]/getBase` for live battery and brightness sync.
  - **Brightness & Key Simulation**: Remote brightness slider (`POST /setConfig`) plus knob (short/long press, CW/CCW) and physical key (short/long press) event triggers (`POST /keyEvent`).
  - **Guided Tour**: Built-in 5-step interactive walkthrough on first visit, re-launchable from the top bar.
- **Multi-Format Media Export**
  - **PNG**: Export static pixel-crisp PNG snapshots at multiple scales.
  - **GIF / PNG Frame Sequence**: Export animated scenes (scrolling text, GIFs, or batch `timeline.json` payloads) as animated GIFs or ZIP-packaged PNG sequences.
- **Internationalization (i18n)**: Switch between **简体中文** and **English** with automatic preference persistence.

---

## Tech Stack

- **Frontend**: Vue 3 + Vite
- **State Management**: Pinia + `localStorage` persistence
- **UI Library**: Element Plus
- **Code Editor**: CodeMirror 6 (`vue-codemirror` + `@codemirror/lang-json` + `@codemirror/theme-one-dark`)
- **Protocols**: Native `Fetch API` + `mqtt.js` (WebSocket)

---

## Quick Start & Deployment

### Option 1: Docker One-Click Deploy (Recommended · `amd64` / `arm64`)

The image bundles a lightweight Nginx server with a built-in same-origin `/device-proxy/` for x86 servers, Raspberry Pi, and ARM routers: [Docker Hub](https://hub.docker.com/r/frankyu1998/tc002-visual-studio)

```bash
# Pull the latest image
docker pull frankyu1998/tc002-visual-studio:latest

# Start the container (mapping host port 8080 to container port 80)
docker run -d \
  --name tc002-visual-studio \
  --restart unless-stopped \
  -p 8080:80 \
  frankyu1998/tc002-visual-studio:latest

```

Open `http://<HOST_IP>:8080` in your LAN browser to start debugging.

Using `docker-compose.yml`:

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

### Option 2: Host Release Static Bundle (`dist.zip`)

If you already run Nginx / Caddy / OpenResty on a router, NAS, or Linux server, download the prebuilt bundle directly:

1. Go to **[Releases](https://www.google.com/search?q=https://github.com/Frank-Yu-98/tc002-visual-studio/releases)** and download the latest **`dist.zip`**.
2. Extract it to your web root (e.g. `/var/www/tc002-visual-studio`):

```bash
unzip -o dist.zip -d /var/www/tc002-visual-studio

```

3. Configure Nginx with the `/device-proxy/` reverse proxy (see `nginx.conf` in the repository root for the full config):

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

### Option 3: Local Development & Build

#### 1. Local Dev Server

Use `npm` (or `pnpm`) to install dependencies and start the Vite dev server (includes built-in dev proxy for `/getBase` and `/api/customList`):

```bash
# Clone the repo
git clone [https://github.com/Frank-Yu-98/tc002-visual-studio.git](https://github.com/Frank-Yu-98/tc002-visual-studio.git)
cd tc002-visual-studio

# Install dependencies
npm install

# Start dev server
npm run dev

```

#### 2. Production Build

```bash
npm run build

```

Build output is placed in `dist/`, ready for any static web server or the root `Dockerfile`.

---

## Notes (Ulanzi TC002 2.0.0+ Firmware Spec)

1. **Firmware Requirement**: `duration`, `fontSize` (`big`/`small`), `display` nested layout, `speed` independent scrolling, PNG alpha compositing, and `℃` / `℉` glyphs all require **TC002 firmware `2.0.0+`**. Check your version via the **Probe** button or by connecting MQTT.
2. **Switch App Before Pushing**: `POST /api/custom?name=<app>` updates the background buffer without switching the screen. Click **Switch App** first, then click **Push Screen** for live updates.
3. **Character Set**: Official built-in fonts only support **printable ASCII (`0x20–0x7E`) plus `℃` / `℉`**. Non-supported characters are filtered automatically in both UI inputs and JSON parsing.
4. **Payload Size Limit**: Keep total JSON payload size under **60 KB** (especially with Base64 images/GIFs) to avoid ESP32 memory drops.
5. **HTTPS Mixed Content**: Because the TC002 exposes plain LAN `http://` endpoints, browsers block HTTP calls from `https://` pages. Access this tool over LAN `http://` or use **MQTT (WebSocket)** instead.
6. **MQTT WebSocket Port**: Browsers can only connect to MQTT brokers via WebSocket (not TCP port `1883`). Ensure your broker exposes a WS port (e.g. `8083`) and path (e.g. `/mqtt`).

---

## Official TC002 Protocol Manual

* [Ulanzi TC002 HTTP & MQTT Protocol](https://github.com/UlanziTechnology/Ulanzi-U-Clock-TC002/blob/main/protocol/Ulanzi_TC002_protocol-http-mqtt_CN.md)

