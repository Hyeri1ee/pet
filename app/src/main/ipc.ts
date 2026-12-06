import { app, BrowserWindow, ipcMain, powerMonitor, globalShortcut } from 'electron'
import { randomUUID } from 'crypto'
import type { Settings, SubmitPayload, AnswerRecord, AppState } from '../shared/types'
import { computeDue, applyAnswer, applyMissed, todayStr } from '../shared/schedule'
import { extractKeywords } from '../shared/keywords'
import { getState, mutate, saveState, onChange } from './store'
import {
  getGhostWindow, getBounds, moveGhost, savePosition, openShelf, openSettings, openName,
  hideGhost, showGhost, isHidden
} from './windows'
import { showContextMenu } from './menu'

let quitting = false
export function gracefulQuit(): void {
  if (quitting) return
  quitting = true
  getGhostWindow()?.webContents.send('command', 'speak-bye')
  setTimeout(() => app.quit(), 1500)
}

const sendGhost = (ch: string, ...a: unknown[]): void => getGhostWindow()?.webContents.send(ch, ...a)

export function toggleHide(): void {
  if (isHidden()) showGhost()
  else hideGhost(null)
}

function applyLoginItem(s: AppState): void {
  if (!app.isPackaged) return
  app.setLoginItemSettings({ openAtLogin: s.settings.autoLaunch })
}

let registeredShortcut = ''
function registerShortcut(): void {
  const key = getState().settings.hideShortcut
  if (key === registeredShortcut) return
  if (registeredShortcut) globalShortcut.unregister(registeredShortcut)
  registeredShortcut = ''
  try {
    if (key && globalShortcut.register(key, toggleHide)) registeredShortcut = key
  } catch {
    /* 잘못된 단축키 */
  }
}

let lastAskCheck = ''
let lastDate = todayStr(new Date())
function tick(): void {
  const now = new Date()
  const today = todayStr(now)
  // 자정 지나면 만료 처리
  if (today !== lastDate) {
    lastDate = today
    mutate((s) => {
      s.ghost = applyMissed(s.ghost, computeDue(s, new Date(now.getTime() - 86400000)), now)
    })
  }
  // hide 해제
  const h = getState().ghost.hiddenUntil
  if (h !== null && h !== -1 && h <= Date.now()) showGhost()
  // askTime
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const key = `${today} ${hm}`
  if (hm === getState().settings.askTime && key !== lastAskCheck) {
    lastAskCheck = key
    sendGhost('ask-time')
  }
}

export function setupIpc(): void {
  const h = ipcMain.handle.bind(ipcMain)
  h('getState', () => getState())
  h('getDue', () => computeDue(getState(), new Date()))
  h('submitAnswer', (_e, p: SubmitPayload): AnswerRecord => {
    const now = new Date()
    const rec: AnswerRecord = {
      id: randomUUID(), date: todayStr(now), kind: p.kind, question: p.question,
      answer: p.answer, keywords: p.keywords, level: p.level, createdAt: now.getTime()
    }
    mutate((s) => {
      s.records.push(rec)
      s.ghost = applyAnswer(s.ghost, p, now)
    })
    return rec
  })
  h('extractKeywords', (_e, t: string) => extractKeywords(t))
  h('updateSettings', (_e, patch: Partial<Settings>) => {
    const s = mutate((st) => {
      st.settings = { ...st.settings, ...patch }
    })
    applyLoginItem(s)
    registerShortcut()
  })
  h('setName', (_e, name: string) => {
    mutate((s) => {
      s.ghost.name = String(name).trim().slice(0, 20)
    })
  })
  h('markFirstRunSeen', () => {
    mutate((s) => {
      s.ghost.seenFirstRun = true
    })
  })
  h('getBounds', () => getBounds())

  const on = ipcMain.on.bind(ipcMain)
  on('openShelf', () => openShelf())
  on('openSettings', () => openSettings())
  on('openName', () => openName())
  on('closeSelf', (e) => {
    const w = BrowserWindow.fromWebContents(e.sender)
    if (w && w !== getGhostWindow()) w.close()
  })
  on('quit', () => gracefulQuit())
  on('hideGhost', (_e, ms: number | null) => hideGhost(ms))
  on('showGhost', () => showGhost())
  on('showContextMenu', () => showContextMenu())
  on('moveWindow', (_e, x: number, y: number) => moveGhost(x, y))
  on('setIgnoreMouse', (_e, ignore: boolean) => {
    getGhostWindow()?.setIgnoreMouseEvents(ignore, ignore ? { forward: true } : undefined)
  })
  on('savePosition', (_e, x: number, y: number) => savePosition(x, y))

  registerShortcut()
  applyLoginItem(getState())
  onChange(() => registerShortcut())

  // idle
  let idle = false
  setInterval(() => {
    const now = powerMonitor.getSystemIdleTime() >= 300
    if (now !== idle) {
      idle = now
      sendGhost('idle', idle)
      if (!idle) sendGhost('command', 'speak-return')
    }
  }, 5000)
  powerMonitor.on('unlock-screen', () => sendGhost('command', 'speak-return'))
  setInterval(tick, 15000)
  app.on('will-quit', () => globalShortcut.unregisterAll())
}

/** 렌더러 로드 후 호출: 앱 시작 시 due 있으면 알림 */
export function notifyStartup(): void {
  const w = getGhostWindow()
  if (!w) return
  w.webContents.once('did-finish-load', () => {
    setTimeout(() => {
      const d = computeDue(getState(), new Date())
      if (d.today?.due || d.short?.due || d.long?.due) w.webContents.send('ask-time')
      w.webContents.send('command', 'speak-wake')
    }, 800)
  })
}

export { saveState }
