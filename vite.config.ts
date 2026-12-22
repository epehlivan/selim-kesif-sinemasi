import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' => hem yerel (dev/preview) hem de GitHub Pages alt yollarında çalışır.
export default defineConfig({
  base: './',
  plugins: [react()],
})
