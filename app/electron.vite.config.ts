import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// renderer: 창 종류별 HTML 하나씩 (ghost / shelf / settings / name)
export default defineConfig({
  // main/preload 는 node_modules 의존성을 번들하지 않고 런타임에 require (ws 의 선택 의존성 bufferutil 해석 오류 방지)
  main: { plugins: [externalizeDepsPlugin()], build: { rollupOptions: { input: { index: resolve('src/main/index.ts') } } } },
  preload: { plugins: [externalizeDepsPlugin()], build: { rollupOptions: { input: { index: resolve('src/preload/index.ts') } } } },
  renderer: {
    root: 'src/renderer',
    plugins: [react()],
    build: {
      rollupOptions: {
        input: {
          ghost: resolve('src/renderer/ghost.html'),
          shelf: resolve('src/renderer/shelf.html'),
          settings: resolve('src/renderer/settings.html'),
          name: resolve('src/renderer/name.html'),
          record: resolve('src/renderer/record.html')
        }
      }
    }
  }
})
