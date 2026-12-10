import { Tray, Menu, nativeImage } from 'electron'
import { openShelf, openSettings, showGhost, hideGhost, isHidden } from './windows'
import { gracefulQuit } from './ipc'

let tray: Tray | null = null

// 16x16 흰 원 (임시 아이콘)
const ICON =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAbklEQVR4nGNkoBAwUqifYdAb8J+B4T8x6hgZGf8zMDAwMDEwMPwnxQBkzYwMDAz/cWlmZGT8TwwDmDDEcWlmYGBg+E8MAxgZGf/jMgDZAGINYEQ2gFgDGP8TcgFOA3Bp/s+AJwCQYwBZXkCOAQCY8iUR/XOcOwAAAABJRU5ErkJggg=='

export function setupTray(): void {
  const img = nativeImage.createFromBuffer(Buffer.from(ICON, 'base64'))
  tray = new Tray(img.isEmpty() ? nativeImage.createEmpty() : img)
  tray.setToolTip('퇴근 유령')
  const refresh = (): void => {
    tray?.setContextMenu(
      Menu.buildFromTemplate([
        { label: isHidden() ? '보이기' : '숨기기', click: () => (isHidden() ? showGhost() : hideGhost(null)) },
        { label: '선반 보기', click: openShelf },
        { label: '설정', click: openSettings },
        { type: 'separator' },
        { label: '종료', click: gracefulQuit }
      ])
    )
  }
  refresh()
  tray.on('click', () => (isHidden() ? showGhost() : hideGhost(null)))
  tray.on('right-click', () => {
    refresh()
    tray?.popUpContextMenu()
  })
}
