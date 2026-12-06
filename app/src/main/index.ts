import { app } from 'electron'
import { loadState } from './store'
import { createGhostWindow, getGhostWindow, openSettings } from './windows'
import { setupIpc, notifyStartup } from './ipc'
import { setupTray } from './tray'
import { initRemote } from './remote'

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    getGhostWindow()?.showInactive()
  })
  app.whenReady().then(() => {
    if (process.platform === 'darwin') app.dock?.hide()
    loadState()
    setupIpc()
    // 창은 바로 띄우고, 서버 로그인·동기화는 뒤에서(실패하면 로컬 캐시로 계속)
    const remoteReady = initRemote().catch((e) => console.error('supabase init failed:', e?.message ?? e))
    createGhostWindow()
    notifyStartup(remoteReady)
    setupTray()
  })
  // 유령 창만 남아도 트레이로 계속 동작
  app.on('window-all-closed', () => {
    /* keep running */
  })
}
export { openSettings }
