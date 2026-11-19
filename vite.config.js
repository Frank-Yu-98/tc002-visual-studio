import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // 部署在网关 http://192.168.3.100:8080/pixel_control/
  base: '/pixel_control/',
})
