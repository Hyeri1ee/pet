import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// renderer: 창 종류별 HTML 하나씩 (ghost / shelf / settings / name)
export default defineConfig({
  main: { build: { rollupOptions: { input: { index: resolve('src/main/index.ts') } } } },
  preload: { build: { rollupOptions: { input: { index: resolve('src/preload/index.ts') } } } },
  renderer: {
    root: 'src/renderer',
    plugins: [react()],
    build: {
      rollupOptions: {
        input: {
          ghost: resolve('src/renderer/ghost.html'),
          shelf: resolve('src/renderer/shelf.html'),
          settings: resolve('src/renderer/settings.html'),
          name: resolve('src/renderer/name.html')
        }
      }
    }
  }
})
