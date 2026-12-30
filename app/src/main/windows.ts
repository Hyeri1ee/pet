import { app, BrowserWindow, screen, shell } from 'electron'
import { join } from 'path'
import { getState, mutate, onChange } from './store'
import { BODY_BOTTOM, DRIFT_ROOM, GHOST_RATIO, GHOST_SIZE, ghostShift } from '../shared/ghostLayout'
import { framed } from '../shared/windowFrame'
import type { HubTab } from '../shared/types'

export const GHOST_W = 552 + DRIFT_ROOM * 2 // 쪽지 카드 480 + 좌우 그림자 자리 36씩 + 떠다니는 자리
export const GHOST_H = 500
// 유령 몸통 기준 제한: 창은 화면 밖으로 나가도 몸통은 화면 안 어디든 갈 수 있게 한다.
// 저장·이동 좌표(logical)는 '유령이 창 바닥에 있는 보통 배치' 기준이고,
// 위에 자리가 없으면 창만 아래로 shift 해서 카드를 유령 아래에 띄운다.
function body(): { w: number; h: number; halfW: number; topGap: number } {
  const w = GHOST_SIZE[getState().settings.size] ?? GHOST_SIZE.normal
  const h = w * GHOST_RATIO
  return { w, h, halfW: w * 0.42, topGap: BODY_BOTTOM - h }
}
let shift = 0
let drift = 0 // 유령이 창 가운데에서 떠난 거리(화면이 알려 준다)
export const setDrift = (x: number): void => { drift = x }

let ghostWin: BrowserWindow | null = null
let watching = false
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

const workAt = (x: number, y: number): Electron.Rectangle =>
  screen.getDisplayNearestPoint({ x: Math.round(x + GHOST_W / 2 + drift), y: Math.round(y + BODY_BOTTOM - body().h / 2) }).workArea

function clampToWork(x: number, y: number): { x: number; y: number } {
  const w = workAt(x, y)
  const { halfW, topGap } = body()
  return {
    x: Math.min(Math.max(x, w.x - (GHOST_W / 2 + drift - halfW)), w.x + w.width - (GHOST_W / 2 + drift + halfW)),
    y: Math.min(Math.max(y, w.y - topGap), w.y + w.height - GHOST_H)
  }
}

const logicalBounds = (win: BrowserWindow): Electron.Rectangle => {
  const b = win.getBounds()
  return { ...b, y: b.y - shift }
}

/** logical 좌표로 창을 놓고, 필요하면 카드 방향을 뒤집는다 */
function place(win: BrowserWindow, x: number, y: number): void {
  const p = clampToWork(x, y)
  const next = ghostShift(p.y, workAt(p.x, p.y).y, body().h)
  const changed = (next > 0) !== (shift > 0)
  shift = next
  win.setPosition(Math.round(p.x), Math.round(p.y + shift))
  if (changed) win.webContents.send('flip', shift > 0)
}

export function createGhostWindow(): BrowserWindow {
  drift = 0
  const wa = screen.getPrimaryDisplay().workArea
  const saved = getState().ghost.position
  const pos = saved
    ? clampToWork(saved.x - DRIFT_ROOM, saved.y)
    : { x: wa.x + wa.width - GHOST_W + DRIFT_ROOM - 40, y: wa.y + wa.height - GHOST_H }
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
  shift = 0
  place(win, pos.x, pos.y)
  if (!watching) {
    watching = true
    // 크기를 바꾸면 유령 바닥은 그대로 두고 다시 배치
    let size = getState().settings.size
    onChange((st) => {
      const g = getGhostWindow()
      if (!g || st.settings.size === size) return
      const b = logicalBounds(g)
      size = st.settings.size
      place(g, b.x, b.y)
    })
  }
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
  place(w, x, y)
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
  flipped: boolean
  drift: number
} {
  const w = getGhostWindow()
  const b = w ? logicalBounds(w) : { x: 0, y: 0, width: GHOST_W, height: GHOST_H }
  const wa = workAt(b.x, b.y)
  return { x: b.x, y: b.y, w: b.width, h: b.height, work: { x: wa.x, y: wa.y, w: wa.width, h: wa.height }, flipped: shift > 0, drift }
}

/** 유령 옆(왼쪽, 공간 없으면 오른쪽)에 하단을 맞춰 배치. 유령 창이 없으면 null(기본 중앙) */
function placeBesideGhost(w: number, h: number): { x: number; y: number } | null {
  const g = getGhostWindow()
  if (!g) return null
  const b = logicalBounds(g)
  const wa = workAt(b.x, b.y)
  const cx = b.x + b.width / 2 + drift
  const half = body().w / 2 - 8 // 유령 몸통 반폭. 패널과의 간격은 창 안쪽 그림자 자리가 만든다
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
  const display = g ? screen.getDisplayMatching(logicalBounds(g)) : screen.getPrimaryDisplay()
  const hub = framed(480, 780)
  openSub('hub', 'shelf', { ...hub, height: Math.min(hub.height, display.workArea.height), title: '퇴근유령' }, tab)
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
  openSub('record', 'record', { ...framed(480, 464), title: kind === 'short' ? '이번 주의 편지' : '이번 달의 일기' }, kind)
}
export function closeRecord(): void {
  const w = subWins.record
  if (w && !w.isDestroyed()) w.close()
}
export const openName = (): void => openSub('name', 'name', { ...framed(480, 257), title: '이름 짓기' })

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
