import { app, BrowserWindow, screen, shell } from 'electron'
import { join } from 'path'
import { getState, mutate } from './store'
import type { HubTab } from '../shared/types'

export const GHOST_W = 480
export const GHOST_H = 500
// 유령 몸통 기준 제한: 창은 화면 밖으로 나가도 몸통은 화면 안 어디든 갈 수 있게 한다.
// (normal 기준 몸통 140x140, 창 안에서 가로 중앙, 바닥은 창 위 494px 지점)
const SCALE = { small: 136 / 168, normal: 1, large: 200 / 168 }
const BODY_BOTTOM = 494 // 창 위쪽 끝 ~ 몸통 바닥
function body(): { halfW: number; topGap: number } {
  const k = SCALE[getState().settings.size] ?? 1
  return { halfW: 70 * k, topGap: BODY_BOTTOM - 140 * k }
}

let ghostWin: BrowserWindow | null = null
const subWins: Record<string, BrowserWindow | null> = {}

function load(win: BrowserWindow, page: string, hash = ''): void {
  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/${page}.html#${hash}`)
  } else {
    win.loadFile(join(__dirname, `../renderer/${page}.html`), { hash })
  }
}

const preload = (): string => join(__dirname, '../preload/index.js')

export function getGhostWindow(): BrowserWindow | null {
  return ghostWin && !ghostWin.isDestroyed() ? ghostWin : null
}

function clampToWork(x: number, y: number): { x: number; y: number } {
  const d = screen.getDisplayNearestPoint({ x: x + GHOST_W / 2, y: y + GHOST_H / 2 })
  const w = d.workArea
  const { halfW, topGap } = body()
  return {
    x: Math.min(Math.max(x, w.x - (GHOST_W / 2 - halfW)), w.x + w.width - (GHOST_W / 2 + halfW)),
    y: Math.min(Math.max(y, w.y - topGap), w.y + w.height - GHOST_H)
  }
}

export function createGhostWindow(): BrowserWindow {
  const wa = screen.getPrimaryDisplay().workArea
  const saved = getState().ghost.position
  const pos = saved
    ? clampToWork(saved.x, saved.y)
    : { x: wa.x + wa.width - GHOST_W - 40, y: wa.y + wa.height - GHOST_H }
  const win = new BrowserWindow({
    x: Math.round(pos.x),
    y: Math.round(pos.y),
    width: GHOST_W,
    height: GHOST_H,
    transparent: true,
    frame: false,
    resizable: false,
    enableLargerThanScreen: true, // macOS: 창이 화면 밖(메뉴바 위)으로 나가도록 허용
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    focusable: true,
    webPreferences: { preload: preload(), contextIsolation: true, nodeIntegration: false, sandbox: false }
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  win.once('ready-to-show', () => {
    const h = getState().ghost.hiddenUntil
    if (h === null || (h !== -1 && h <= Date.now())) win.showInactive()
  })
  win.on('closed', () => (ghostWin = null))
  load(win, 'ghost')
  ghostWin = win
  return win
}

export function moveGhost(x: number, y: number): void {
  const w = getGhostWindow()
  if (!w) return
  const p = clampToWork(x, y)
  w.setPosition(Math.round(p.x), Math.round(p.y))
}

export function savePosition(x: number, y: number): void {
  mutate((s) => {
    s.ghost.position = { x, y }
  }, false)
}

export function getBounds(): {
  x: number
  y: number
  w: number
  h: number
  work: { x: number; y: number; w: number; h: number }
} {
  const w = getGhostWindow()
  const b = w ? w.getBounds() : { x: 0, y: 0, width: GHOST_W, height: GHOST_H }
  const d = screen.getDisplayNearestPoint({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
  const wa = d.workArea
  return { x: b.x, y: b.y, w: b.width, h: b.height, work: { x: wa.x, y: wa.y, w: wa.width, h: wa.height } }
}

/** 유령 옆(왼쪽, 공간 없으면 오른쪽)에 하단을 맞춰 배치. 유령 창이 없으면 null(기본 중앙) */
function placeBesideGhost(w: number, h: number): { x: number; y: number } | null {
  const g = getGhostWindow()
  if (!g) return null
  const b = g.getBounds()
  const wa = screen.getDisplayNearestPoint({ x: b.x + b.width / 2, y: b.y + b.height / 2 }).workArea
  const cx = b.x + b.width / 2
  const half = 90 // 유령 몸통 반폭 + 여백
  let x = cx - half - w
  if (x < wa.x) x = cx + half
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - w)
  const y = Math.min(Math.max(b.y + b.height - h, wa.y), wa.y + wa.height - h)
  return { x: Math.round(x), y: Math.round(y) }
}

function openSub(key: string, page: string, opts: { width: number; height: number; title: string }, hash = ''): void {
  const ex = subWins[key]
  if (ex && !ex.isDestroyed()) {
    if (ex.isMinimized()) ex.restore()
    ex.show()
    ex.focus()
    return
  }
  const at = placeBesideGhost(opts.width, opts.height)
  const win = new BrowserWindow({
    width: opts.width,
    height: opts.height,
    ...(at ?? {}),
    title: opts.title,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    autoHideMenuBar: true,
    alwaysOnTop: key === 'name',
    webPreferences: { preload: preload(), contextIsolation: true, nodeIntegration: false, sandbox: false }
  })
  win.setAlwaysOnTop(true, 'screen-saver', 1)
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('closed', () => {
    subWins[key] = null
    // 편지·일기 창이 닫히면 유령이 남은 질문을 다시 확인한다
    if (key === 'record') getGhostWindow()?.webContents.send('due-changed')
  })
  load(win, page, hash)
  subWins[key] = win
}

/** 알림·선반·설정 통합 창. 이미 열려 있으면 탭만 바꾼다 */
function openHub(tab: HubTab): void {
  const ex = subWins.hub
  if (ex && !ex.isDestroyed()) ex.webContents.send('tab', tab)
  const g = getGhostWindow()
  const display = g ? screen.getDisplayMatching(g.getBounds()) : screen.getPrimaryDisplay()
  const height = Math.min(680, display.workArea.height)
  openSub('hub', 'shelf', { width: 500, height, title: '퇴근유령' }, tab)
}
export const openAlerts = (): void => openHub('alerts')
export const openShelf = (): void => openHub('shelf')
export const openSettings = (): void => openHub('settings')
export function openRecord(kind: 'short' | 'long'): void {
  const ex = subWins.record
  if (ex && !ex.isDestroyed()) {
    ex.focus()
    return
  }
  openSub('record', 'record', { width: 480, height: 520, title: kind === 'short' ? '이번 주의 편지' : '이번 달의 일기' }, kind)
}
export const openName = (): void => openSub('name', 'name', { width: 360, height: 230, title: '이름 짓기' })

export function showGhost(): void {
  mutate((s) => {
    s.ghost.hiddenUntil = null
  })
  getGhostWindow()?.showInactive()
}

export function hideGhost(ms: number | null): void {
  mutate((s) => {
    s.ghost.hiddenUntil = ms === null ? -1 : Date.now() + ms
  })
  getGhostWindow()?.hide()
}

export const isHidden = (): boolean => !getGhostWindow()?.isVisible()

export function quitApp(): void {
  app.quit()
}
