import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // GitHub Pages 部署在 https://Nemocccc.github.io/CarViewDemo/ 子路径下
  base: '/CarViewDemo/',
  plugins: [react()],
})
