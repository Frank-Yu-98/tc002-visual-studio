import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // 部署在网关 http://192.168.3.100:8080/pixel_control/
  base: '/pixel_control/',
  plugins: [
    vue(),
    {
      name: 'tc002-device-proxy',
      configureServer(server) {
        server.middlewares.use('/device-proxy', async (req, res) => {
          // req.url 格式为 /192.168.3.45/getBase?_t=...
          const match = req.url?.match(/^\/((?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)[0-9.]+)\/(.*)$/)
          if (!match) {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Invalid LAN IP' }))
            return
          }
          const [, ip, pathAndQuery] = match
          try {
            const upstream = await fetch(`http://${ip}/${pathAndQuery}`, {
              method: req.method || 'GET'
            })
            const body = await upstream.text()
            res.statusCode = upstream.status
            res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
            res.end(body)
          } catch (err) {
            res.statusCode = 502
            res.end(JSON.stringify({ error: err.message }))
          }
        })
      }
    }
  ]
})