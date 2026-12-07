/**
 * 经典 8x8 像素图标库 (RGB888 格式)
 * 数组长度固定为 64 (8 * 8)
 * 0x000000 代表完全熄灭 (透明黑)
 */
export const PRESETS_8X8 = {
  heart: {
    name: '爱心 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0xff0044, 0xff0044, 0x000000, 0x000000, 0xff0044, 0xff0044, 0x000000,
      0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044,
      0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044,
      0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044,
      0x000000, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0x000000,
      0x000000, 0x000000, 0xff0044, 0xff0044, 0xff0044, 0xff0044, 0x000000, 0x000000,
      0x000000, 0x000000, 0x000000, 0xff0044, 0xff0044, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000
    ]
  },
  wifi: {
    name: 'WiFi 信号 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000,
      0x00f2ff, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x00f2ff,
      0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000, 0x000000,
      0x000000, 0x00f2ff, 0x000000, 0x000000, 0x000000, 0x000000, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000, 0x000000,
      0x000000, 0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000
    ]
  },
  home: {
    name: '小屋子 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x000000, 0xff6600, 0xff6600, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0xff6600, 0xff6600, 0xff6600, 0xff6600, 0x000000, 0x000000,
      0x000000, 0xff6600, 0xff6600, 0xff6600, 0xff6600, 0xff6600, 0xff6600, 0x000000,
      0xff6600, 0xff6600, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xff6600, 0xff6600,
      0x000000, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0x000000,
      0x000000, 0xffffff, 0xffffff, 0xffcc00, 0xffcc00, 0xffffff, 0xffffff, 0x000000,
      0x000000, 0xffffff, 0xffffff, 0xffcc00, 0xffcc00, 0xffffff, 0xffffff, 0x000000,
      0x000000, 0xffffff, 0xffffff, 0xffcc00, 0xffcc00, 0xffffff, 0xffffff, 0x000000
    ]
  },
  battery: {
    name: '电池格 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x000000, 0x999999, 0x999999, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x999999, 0x999999, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x00ff66, 0x00ff66, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x00ff66, 0x00ff66, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x00ff66, 0x00ff66, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x00ff66, 0x00ff66, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x00ff66, 0x00ff66, 0x999999, 0x000000, 0x000000,
      0x000000, 0x000000, 0x999999, 0x999999, 0x999999, 0x999999, 0x000000, 0x000000
    ]
  },
  sun: {
    name: '小太阳 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x000000, 0xffbb00, 0xffbb00, 0x000000, 0x000000, 0x000000,
      0x000000, 0xffbb00, 0x000000, 0x000000, 0x000000, 0x000000, 0xffbb00, 0x000000,
      0x000000, 0x000000, 0xffbb00, 0xffbb00, 0xffbb00, 0xffbb00, 0x000000, 0x000000,
      0xffbb00, 0x000000, 0xffbb00, 0xffffff, 0xffffff, 0xffbb00, 0x000000, 0xffbb00,
      0xffbb00, 0x000000, 0xffbb00, 0xffffff, 0xffffff, 0xffbb00, 0x000000, 0xffbb00,
      0x000000, 0x000000, 0xffbb00, 0xffbb00, 0xffbb00, 0xffbb00, 0x000000, 0x000000,
      0x000000, 0xffbb00, 0x000000, 0x000000, 0x000000, 0x000000, 0xffbb00, 0x000000,
      0x000000, 0x000000, 0x000000, 0xffbb00, 0xffbb00, 0x000000, 0x000000, 0x000000
    ]
  },
  music: {
    name: '音符 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x00f2ff, 0x000000, 0x000000, 0x000000, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x00f2ff, 0x000000, 0x000000, 0x000000, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x00f2ff, 0x000000, 0x000000, 0x000000, 0x00f2ff, 0x000000,
      0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000,
      0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000, 0x00f2ff, 0x00f2ff, 0x00f2ff, 0x000000,
      0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000
    ]
  },
  temp: {
    name: '温度计 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x000000, 0xcccccc, 0xcccccc, 0x000000, 0x000000, 0x000000,
      0x000000, 0x000000, 0xcccccc, 0x000000, 0x000000, 0xcccccc, 0x000000, 0x000000,
      0x000000, 0x000000, 0xcccccc, 0xff3333, 0xff3333, 0xcccccc, 0x000000, 0x000000,
      0x000000, 0x000000, 0xcccccc, 0xff3333, 0xff3333, 0xcccccc, 0x000000, 0x000000,
      0x000000, 0xcccccc, 0xff3333, 0xff3333, 0xff3333, 0xff3333, 0xcccccc, 0x000000,
      0x000000, 0xcccccc, 0xff3333, 0xffffff, 0xff3333, 0xff3333, 0xcccccc, 0x000000,
      0x000000, 0xcccccc, 0xff3333, 0xff3333, 0xff3333, 0xff3333, 0xcccccc, 0x000000,
      0x000000, 0x000000, 0xcccccc, 0xcccccc, 0xcccccc, 0xcccccc, 0x000000, 0x000000
    ]
  },
  mail: {
    name: '邮件通知 (8×8)',
    width: 8,
    height: 8,
    data: [
      0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000,
      0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff,
      0x3399ff, 0xffffff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0xffffff, 0x3399ff,
      0x3399ff, 0x3399ff, 0xffffff, 0x3399ff, 0x3399ff, 0xffffff, 0x3399ff, 0x3399ff,
      0x3399ff, 0x3399ff, 0x3399ff, 0xffffff, 0xffffff, 0x3399ff, 0x3399ff, 0x3399ff,
      0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff,
      0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff, 0x3399ff,
      0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000
    ]
  }
}

function buildDemoPulseGifDataUrl() {
  const palette = [
    0x00, 0x00, 0x00,
    0xff, 0x00, 0x55,
    0x00, 0xf2, 0xff,
    0x00, 0xff, 0x66
  ]

  const frames = [
    [
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,
      0,0,0,1,1,0,0,0,
      0,0,0,1,1,0,0,0,
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0
    ],
    [
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,
      0,0,2,2,2,2,0,0,
      0,0,2,1,1,2,0,0,
      0,0,2,1,1,2,0,0,
      0,0,2,2,2,2,0,0,
      0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0
    ],
    [
      0,0,0,0,0,0,0,0,
      0,3,3,3,3,3,3,0,
      0,3,0,0,0,0,3,0,
      0,3,0,2,2,0,3,0,
      0,3,0,2,2,0,3,0,
      0,3,0,0,0,0,3,0,
      0,3,3,3,3,3,3,0,
      0,0,0,0,0,0,0,0
    ],
    [
      1,1,1,1,1,1,1,1,
      1,0,0,0,0,0,0,1,
      1,0,0,0,0,0,0,1,
      1,0,0,3,3,0,0,1,
      1,0,0,3,3,0,0,1,
      1,0,0,0,0,0,0,1,
      1,0,0,0,0,0,0,1,
      1,1,1,1,1,1,1,1
    ]
  ]

  const encodeLzw = (indices, minCodeSize = 2) => {
    const clearCode = 1 << minCodeSize
    const endCode = clearCode + 1
    let codeSize = minCodeSize + 1
    let nextCode = endCode + 1
    const dict = new Map()

    let bitBuf = 0
    let bitLen = 0
    const out = []

    const writeCode = (code) => {
      bitBuf |= code << bitLen
      bitLen += codeSize
      while (bitLen >= 8) {
        out.push(bitBuf & 0xff)
        bitBuf >>= 8
        bitLen -= 8
      }
    }

    writeCode(clearCode)
    let w = String(indices[0])

    for (let i = 1; i < indices.length; i++) {
      const k = String(indices[i])
      const wk = w + ',' + k
      if (dict.has(wk)) {
        w = wk
      } else {
        const wCode = w.includes(',') ? dict.get(w) : Number(w)
        writeCode(wCode)

        if (nextCode < 4096) {
          dict.set(wk, nextCode++)
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++
          }
        } else {
          writeCode(clearCode)
          dict.clear()
          codeSize = minCodeSize + 1
          nextCode = endCode + 1
        }
        w = k
      }
    }

    const lastCode = w.includes(',') ? dict.get(w) : Number(w)
    writeCode(lastCode)
    writeCode(endCode)
    if (bitLen > 0) {
      out.push(bitBuf & 0xff)
    }
    return out
  }

  const bytes = [
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
    0x08, 0x00, 0x08, 0x00, 0x91, 0x00, 0x00,
    ...palette,
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00
  ]

  for (const frame of frames) {
    bytes.push(0x21, 0xf9, 0x04, 0x00, 0x14, 0x00, 0x00, 0x00)
    bytes.push(0x2c, 0x00, 0x00, 0x00, 0x00, 0x08, 0x00, 0x08, 0x00, 0x00)
    bytes.push(0x02)

    const lzwData = encodeLzw(frame, 2)
    for (let offset = 0; offset < lzwData.length; offset += 255) {
      const chunk = lzwData.slice(offset, offset + 255)
      bytes.push(chunk.length, ...chunk)
    }
    bytes.push(0x00)
  }

  bytes.push(0x3b)

  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return 'data:image/gif;base64,' + btoa(binary)
}

const DEMO_PULSE_GIF_URL = buildDemoPulseGifDataUrl()

/**
 * 内置官方示例模板（符合 TC002 2.0.0+ 新协议规范）
 */
export const BUILTIN_TEMPLATES = [
  {
    id: 'tpl_gif_animation',
    name: 'GIF 帧动画 + 赛博看板 (动态演示)',
    desc: '底层 4 帧脉冲 GIF 动图 + 新版 display 居中文本 + 顶层边框',
    data: {
      image: [
        {
          data: DEMO_PULSE_GIF_URL,
          position: [4, 4]
        }
      ],
      text: [
        {
          content: 'LIVE',
          fontSize: 'big',
          color: '#00FF66',
          display: {
            rect: { x: 16, y: 3, w: 32, h: 10 },
            horizontal: 'center',
            vertical: 'middle'
          },
          charSpacing: 1
        }
      ],
      draw: [
        { dr: [0, 0, 52, 16, '#1E2433'] }
      ]
    }
  },
  {
    id: 'tpl_media_bar',
    name: '音乐滚动播放进度条 (speed 演示)',
    desc: '左侧音符图标 + 独立 speed 滚动歌名 + 底部双层进度条',
    data: {
      text: [
        {
          content: 'NOW PLAYING - ULANZI TC002 STUDIO',
          fontSize: 'small',
          color: '#FFFFFF',
          display: {
            rect: { x: 12, y: 2, w: 38, h: 6 },
            horizontal: 'left',
            vertical: 'top'
          },
          charSpacing: 1,
          speed: 70
        }
      ],
      draw: [
        { db: [2, 2, 8, 8, PRESETS_8X8.music.data] },
        { df: [12, 11, 38, 2, '#222633'] },
        { df: [12, 11, 24, 2, '#00FF66'] }
      ]
    }
  },
  {
    id: 'tpl_sys_monitor',
    name: '系统状态双栏监控 (℃ 温度字形)',
    desc: '顶部双行 small 指标 + 原生 ℃ 温度单位 + 右侧 WiFi 状态灯',
    data: {
      text: [
        {
          content: 'CPU 42%',
          fontSize: 'small',
          color: '#00F2FF',
          display: {
            rect: { x: 2, y: 2, w: 38, h: 6 },
            horizontal: 0,
            vertical: 0
          },
          charSpacing: 1
        },
        {
          content: 'GPU 68℃',
          fontSize: 'small',
          color: '#FF9900',
          display: {
            rect: { x: 2, y: 9, w: 38, h: 6 },
            horizontal: 0,
            vertical: 0
          },
          charSpacing: 1
        }
      ],
      draw: [
        { db: [42, 4, 8, 8, PRESETS_8X8.wifi.data] }
      ]
    }
  },
  {
    id: 'tpl_smart_home',
    name: '智能家居室温 + 电量看板',
    desc: '小屋子图标 + 大字号 ℃ 室温（11px 完整高度） + 电池格',
    data: {
      text: [
        {
          content: '24℃',
          fontSize: 'big',
          color: '#FFBB00',
          display: {
            rect: { x: 13, y: 2, w: 27, h: 11 },
            horizontal: 'center',
            vertical: 'middle'
          },
          charSpacing: 1
        }
      ],
      draw: [
        { db: [3, 4, 8, 8, PRESETS_8X8.home.data] },
        { db: [41, 4, 8, 8, PRESETS_8X8.battery.data] }
      ]
    }
  }
]