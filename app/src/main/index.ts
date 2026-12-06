import { app } from 'electron'
import { loadState } from './store'
import { createGhostWindow, getGhostWindow, openSettings } from './windows'
import { setupIpc, notifyStartup } from './ipc'
import { setupTray } from './tray'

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
    createGhostWindow()
    notifyStartup()
    setupTray()
  })
  // 유령 창만 남아도 트레이로 계속 동작
  app.on('window-all-closed', () => {
    /* keep running */
  })
}
export { openSettings }
