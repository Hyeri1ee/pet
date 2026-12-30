import { app, BrowserWindow, ipcMain, powerMonitor, globalShortcut } from 'electron'
import { randomUUID } from 'crypto'
import type { Settings, SubmitPayload, AnswerRecord, AppState } from '../shared/types'
import { computeDue, applyAnswer, applyMissed, syncProfile, todayStr } from '../shared/schedule'
import { extractKeywords } from '../shared/keywords'
import { getState, mutate, saveState, onChange } from './store'
import {
  getGhostWindow, getBounds, moveGhost, setDrift, savePosition, openShelf, openSettings, openName,
  hideGhost, showGhost, isHidden, openRecord, openAlerts, closeRecord
} from './windows'
import { showContextMenu } from './menu'
import { remoteOn, initRemote, fetchDue, submitRemote, extractRemote, followupRemote, pushSettings, pushName } from './remote'
import { analyzeLocal, type DiaryTurn } from '../shared/diary'
import { EMOJIS } from '../shared/level'
import { IDLE_SLEEP_SEC, QUIT_DELAY_MS } from '../shared/tuning'

let quitting = false
export function gracefulQuit(): void {
  if (quitting) return
  quitting = true
  getGhostWindow()?.webContents.send('command', 'speak-bye')
  setTimeout(() => app.quit(), QUIT_DELAY_MS)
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
    if (!remoteOn() && !getState().settings.devMode) {
      mutate((s) => {
        // 어제의 마지막 시각 기준으로 봐야 '질문 시각이 지난 뒤 안 답한 것'이 잡힌다
        const lastNight = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59)
        s.ghost = applyMissed(s.ghost, computeDue(s, lastNight), lastNight)
      })
    }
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

/** 개발 버전을 켜고 끈 뒤: 다른 쪽 질문이 화면에 남지 않게 답 창은 닫고 유령은 새로 띄운다 */
function switchMode(): void {
  closeRecord()
  if (remoteOn()) void initRemote(true).catch((e) => console.error('supabase init failed:', e?.message ?? e))
  getGhostWindow()?.webContents.reload()
}

export function setupIpc(): void {
  const h = ipcMain.handle.bind(ipcMain)
  h('getState', () => getState())
  h('getDue', async () => {
    if (!remoteOn()) return computeDue(getState(), new Date(), getState().settings.devMode)
    try { return await fetchDue() } catch (e) { console.error('getDue failed', e); return { today: null, short: null, long: null } }
  })
  h('submitAnswer', async (_e, p: SubmitPayload): Promise<AnswerRecord> => {
    if (remoteOn()) {
      // 이모지 답은 서버가 이모지에서 level 을 계산하므로 번호를 이모지로 바꿔 보낸다
      const answer = p.keywords.length === 0 && /^[1-5]$/.test(p.answer) ? EMOJIS[Number(p.answer) - 1] : p.answer
      return submitRemote({ ...p, answer })
    }
    const now = new Date()
    const rec: AnswerRecord = {
      id: randomUUID(), date: todayStr(now), kind: p.kind, question: p.question,
      answer: p.answer, keywords: p.keywords, level: p.level, createdAt: now.getTime(), turns: p.turns
    }
    mutate((s) => {
      s.records.push(rec)
      s.ghost = applyAnswer(s.ghost, p, now)
    })
    return rec
  })
  h('extractKeywords', (_e, t: string) => (remoteOn() ? extractRemote(t) : extractKeywords(t)))
  h('diaryFollowup', (_e, question: string, turns: DiaryTurn[]) =>
    remoteOn() ? followupRemote(question, turns) : analyzeLocal(turns.map((t) => t.answer)))
  h('saveDiaryDraft', (_e, draft) => {
    mutate((s) => {
      s.ghost.diaryDraft = draft
    }, false)
  })
  h('updateSettings', (_e, patch: Partial<Settings>) => {
    const wasDev = getState().settings.devMode
    const s = mutate((st) => {
      st.settings = { ...st.settings, ...patch }
      syncProfile(st)
    })
    applyLoginItem(s)
    registerShortcut()
    if (s.settings.devMode !== wasDev) switchMode()
    else if (remoteOn()) pushSettings(patch)
  })
  h('setName', (_e, name: string) => {
    mutate((s) => {
      s.ghost.name = String(name).trim().slice(0, 20)
    })
    if (remoteOn() && String(name).trim()) pushName(String(name).trim().slice(0, 20))
  })
  h('markFirstRunSeen', () => {
    mutate((s) => {
      s.ghost.seenFirstRun = true
    })
  })
  h('getBounds', () => getBounds())

  const on = ipcMain.on.bind(ipcMain)
  on('openShelf', () => openShelf())
  on('openAlerts', () => openAlerts())
  // 알림 탭의 [답하기]: 통합 창을 닫고 유령이 오늘의 쪽지를 묻는다
  on('answerToday', (e) => {
    const w = BrowserWindow.fromWebContents(e.sender)
    if (w && w !== getGhostWindow()) w.close()
    showGhost()
    sendGhost('open-today')
  })
  on('openSettings', () => openSettings())
  on('openName', () => openName())
  on('openRecord', (_e, kind: 'short' | 'long') => openRecord(kind))
  on('finishRecord', (e, level: number, kind: 'short' | 'long') => {
    BrowserWindow.fromWebContents(e.sender)?.close()
    sendGhost('orb', level, kind)
  })
  on('closeSelf', (e) => {
    const w = BrowserWindow.fromWebContents(e.sender)
    if (w && w !== getGhostWindow()) w.close()
  })
  on('quit', () => gracefulQuit())
  on('hideGhost', (_e, ms: number | null) => hideGhost(ms))
  on('showGhost', () => showGhost())
  on('showContextMenu', () => showContextMenu())
  on('moveWindow', (_e, x: number, y: number) => moveGhost(x, y))
  on('setDrift', (_e, x: number) => setDrift(x))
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
    const now = powerMonitor.getSystemIdleTime() >= IDLE_SLEEP_SEC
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
export function notifyStartup(remoteReady: Promise<void> = Promise.resolve()): void {
  const w = getGhostWindow()
  if (!w) return
  w.webContents.once('did-finish-load', () => {
    setTimeout(async () => {
      await remoteReady // 서버 로그인·동기화가 끝난 뒤(실패해도 진행)
      let d
      try { d = remoteOn() ? await fetchDue() : computeDue(getState(), new Date(), getState().settings.devMode) } catch { d = null }
      if (d && (d.today?.due || d.short?.due || d.long?.due)) w.webContents.send('ask-time')
      w.webContents.send('command', 'speak-wake')
    }, 800)
  })
}

export { saveState }
