import { Tray, Menu, nativeImage } from 'electron'
import { openShelf, openSettings, showGhost, hideGhost, isHidden } from './windows'
import { gracefulQuit } from './ipc'

let tray: Tray | null = null

// 피그마 Favicon 유령 32px (메뉴바에는 16pt 로 보인다)
const ICON =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAABWdJREFUWEfFV39MlGUc/zzHyQkl8kNljZqNrV+3WaKJsAyqZavWKBLoQAptARpLT2akLHFJA6PC05YKtMIkvIC6pMzN2gyycYqAgV1qy+WKPyhOEOXHwXFPPs97z9373i+PtuazvXvf93m+Pz7f5/t9vt/vQxDkoJacuwBVKkATQYkWBPcCmOtkvwKKcyDUApBTgKONaBt/C0Y0uRERteSuBJAOIA1A3I3onev9AFoBmIi24btAPH4B0As58bCr1gEoBBARpGIlGcEIKGqgduwndzde9CXDJwBqefFpgG4E8MR/UuzNdAwgu4n24LeeS14AqGV1OgjZDooH/Ck3nxniS+Ye6c2Gfm18YKwEP4PSt4j2M5OcUAGAW05ohT/lhk8ugj2BBgPiFwwHQUrlO+EC4PT5Pl/bzixmipnFSQlRXhaLnWB04tu4ZymSFku0HuMY1I71IibcACy5VQBe96SWWx3QOidjkPTvEm1DCWPhAPhRI2gB9Y72O1O+56LlFglL2Vtupdh6Nq/b0OXFJzNuBEAGO6ICwF4A6/1ZLyznrjg4LJGpY5CUvMzFYqj+0OUaRi9AMJcZdy/15Yp9RNvwKnFmuOOeSUZspVDOY+Asgb6kTKFYLpmBYI/g0W3s4jHhJx76r2fMRwm15L5yXXmdJ0TB/Ef741IAWsJh/KIp8FFzrupWZSFJO8YDlrkiwC7kE2pZXQuQfE/JzPeMkfl4JsqFHAFCxAszxHvQOkJ/yT0Bgofki8J/bCuZ9friIv7MZJg7OqHLzONG+HUDxU/MBYMAYuTCi7b34cjxASmoNmRDX7JtJrpdtLrMNbBfu4DTfcOuuPAQZGUAplhMs4W/rTbUGi/hU9NfmJx0cNpVGc/ifUMl/56enobVehm2CRsGBv7Bg8sS+Pzpzh7Exs6HZrYG0dFRUKu5OHxUU4+3y1l6AUJDVXgp/XYU6BZiQYxG4LArAAwM2rD8+R8VIHdW7YAuJ4PPXR25ikXa5YiMisQbWzchOyeTzx9qbMY7lbswPDSMPstJzImYw+eNjS3YUlKmkHfyy4cRO08JQOECkXgE13vVFcjIeo7/jlwZQXLiYxgdHUPpm5tRsO5lPl+7/2MYqveCEOB4+1EsiJ3P51uavsLm4lIFAI9gtHoFYSAA1kEr6moPoKf7DDKy0pGZxfoUoLnJhJYmExKWLEZ+QR5i5kkhdUMAUhC6j+Hl4SksSWtTIDZ8UIW0R1bAceUqqM0GMkuNyfBwjKtDXIoYsDD7NELHxkCn7CAaDVRz56D1hxPQv8ZTvmt0t6YiOnKW858dQ1kiGh2fxuff9KPm0CVcm1DjyadWIm9NDhbddw9s7R0cAEJCMDslGSQ8TCGYjo1jor0DcEyDhGqgSUlG36/ncaC+EV8fPoKoCBUKsxfihWficEtYiOBliYg3m4pUXGY4D3rrCpRXuI/fZHcv7H/2Q31HHEKX3K9QLn780WwrLUdv5xEcrkmU80mpmM1QS66iGOk2WZCUmq5MPg4HqN3OCygJFVuoxEEn2YmmIOwYqlSuRZaUDDu3wrhLK2eQipETAOt8W0TzyQDot1T6LTo+zQ8wyQqUuc3kBiA1q+5y7AThakh48Tk3D8bmeoVYZom8BHvqZOvmjlNeaZuX6qGj8lZN2ZBwAFIbzlsyVy0oLkJSsuQ3Q9UO/jZ3/u6zNohSLECJ2iFAyc6/75ZM2gV3U8qr2FkVzF3sjgHo826TKqOs22F1ggFiVrMh6j7fwd4JwDEu8a6NlzqnQE2pQB5MW853wtmAiibVTwPq9lIwbbkbxE28mLhAiKsZQaGvZjXIk8Caz5lfzeTCb9rl1NPC/+t6/i+WpqwfmTCscgAAAABJRU5ErkJggg=='

export function setupTray(): void {
  const img = nativeImage.createFromBuffer(Buffer.from(ICON, 'base64'), { scaleFactor: 2 })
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
