import type { AppState, DuePlan, EventState, GhostInfo, Settings, SubmitPayload, TodayFormat, QuestionKind } from './types'
import { LONG_QUESTIONS, SHORT_QUESTIONS, TODAY_EMOJI_Q, TODAY_ONELINE_Q } from './questions'
import { DEV_MODE_DEFAULT } from './tuning'

const pad = (n: number) => String(n).padStart(2, '0')
export const todayStr = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function defaultSettings(): Settings {
  return {
    askTime: '16:00', workDays: [1, 2, 3, 4, 5], size: 'normal', opacity: 1, walk: true, gravity: true,
    talk: true, talkFrequency: 3, bubbleSeconds: 6, language: 'ko', autoLaunch: false,
    hideShortcut: 'CommandOrControl+Alt+G', devMode: DEV_MODE_DEFAULT
  }
}

const defEvent = (): EventState => ({ nextIndex: 0, lastShownDate: null, retryIndex: null, retryDone: false })
export function defaultGhost(): GhostInfo {
  return {
    name: '', hiddenUntil: null, position: null, today: { lastFormat: null, lastDate: null },
    short: defEvent(), long: defEvent(), seenFirstRun: false
  }
}

/** 월요일 시작 주의 월요일 날짜 문자열 */
function weekKey(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
  return todayStr(m)
}
const weekKeyStr = (s: string) => weekKey(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)))
const monthOf = (s: string) => s.slice(0, 7)

function isWorkDay(set: Settings, d: Date) {
  return set.workDays.includes(d.getDay())
}

/** 이번 주 단기 출제일: 수요일 이후(수~일) 첫 근무일 */
function isShortDay(set: Settings, d: Date): boolean {
  if (!isWorkDay(set, d)) return false
  const dow = (d.getDay() + 6) % 7 // 월0 … 일6
  if (dow < 2) return false
  for (let w = 2; w < dow; w++) {
    if (set.workDays.includes((w + 1) % 7)) return false
  }
  return true
}

/** 이번 달 마지막 근무일인가 */
function isLongDay(set: Settings, d: Date): boolean {
  if (!isWorkDay(set, d)) return false
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  for (let day = d.getDate() + 1; day <= last; day++) {
    if (isWorkDay(set, new Date(d.getFullYear(), d.getMonth(), day))) return false
  }
  return true
}

/** 1970-01-05(월)부터 센 주 번호. 서버 연동 모드에서 기기 상태 없이 이번 주 편지를 고른다. 재출제는 지난주 것 */
export function letterIndex(now: Date, isReissue: boolean): number {
  const monday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const week = Math.round((monday - Date.UTC(1970, 0, 5)) / (7 * 86400000))
  const n = SHORT_QUESTIONS.length
  return (((week - (isReissue ? 1 : 0)) % n) + n) % n
}

/** 일기는 달마다 정해진 질문. 재출제는 지난달 것 */
export function diaryIndex(now: Date, isReissue: boolean): number {
  return (now.getMonth() + (isReissue ? 11 : 0)) % 12
}

function pickEvent(st: EventState, n: number) {
  if (st.retryIndex !== null && !st.retryDone) return { index: st.retryIndex % n, isRetry: true }
  return { index: st.nextIndex % n, isRetry: false }
}

/** 개발 버전용: 셋 다 항상 낸다. 가장 오래전에 답한 것부터, 편지·일기는 답할 때마다 다음 질문 */
function alwaysDue(state: AppState): DuePlan {
  const { ghost, records } = state
  const format: TodayFormat = ghost.today.lastFormat === 'emoji' ? 'oneline' : 'emoji'
  const s = ghost.short.nextIndex % SHORT_QUESTIONS.length
  const l = ghost.long.nextIndex % LONG_QUESTIONS.length
  const lastAnswered = (k: QuestionKind): number => Math.max(0, ...records.filter((r) => r.kind === k).map((r) => r.createdAt))
  return {
    today: { due: true, format, question: format === 'emoji' ? TODAY_EMOJI_Q : TODAY_ONELINE_Q },
    short: { due: true, index: s, question: SHORT_QUESTIONS[s], isRetry: false },
    long: { due: true, index: l, question: LONG_QUESTIONS[l], isRetry: false },
    order: (['today', 'short', 'long'] as const).slice().sort((a, b) => lastAnswered(a) - lastAnswered(b))
  }
}

export function computeDue(state: AppState, now: Date, always = false): DuePlan {
  if (always) return alwaysDue(state)
  const { settings: set, ghost, records } = state
  const today = todayStr(now)
  const [hh, mm] = set.askTime.split(':').map(Number)
  const afterAsk = now.getHours() * 60 + now.getMinutes() >= hh * 60 + (mm || 0)
  const work = isWorkDay(set, now)
  const answered = (k: 'today' | 'short' | 'long') => records.some((r) => r.date === today && r.kind === k)

  const format: TodayFormat = ghost.today.lastFormat === 'emoji' ? 'oneline' : 'emoji'
  const todayDue = work && afterAsk && ghost.today.lastDate !== today && !answered('today')

  const sPick = pickEvent(ghost.short, SHORT_QUESTIONS.length)
  const shortDone =
    ghost.short.lastShownDate === today || answered('short') ||
    (ghost.short.lastShownDate !== null && weekKeyStr(ghost.short.lastShownDate) === weekKey(now)) ||
    records.some((r) => r.kind === 'short' && weekKeyStr(r.date) === weekKey(now))
  const shortDue = work && afterAsk && isShortDay(set, now) && !shortDone

  // 일기 질문은 달에 묶인다(재출제만 저장해 둔 지난 질문)
  const retry = ghost.long.retryIndex !== null && !ghost.long.retryDone
  const lPick = { index: retry ? ghost.long.retryIndex! % LONG_QUESTIONS.length : diaryIndex(now, false), isRetry: retry }
  const longDone =
    ghost.long.lastShownDate === today || answered('long') ||
    (ghost.long.lastShownDate !== null && monthOf(ghost.long.lastShownDate) === monthOf(today)) ||
    records.some((r) => r.kind === 'long' && monthOf(r.date) === monthOf(today))
  const longDue = work && afterAsk && isLongDay(set, now) && !longDone

  return {
    today: { due: todayDue, format, question: format === 'emoji' ? TODAY_EMOJI_Q : TODAY_ONELINE_Q },
    short: { due: shortDue, index: sPick.index, question: SHORT_QUESTIONS[sPick.index], isRetry: sPick.isRetry },
    long: { due: longDue, index: lPick.index, question: LONG_QUESTIONS[lPick.index], isRetry: lPick.isRetry }
  }
}

function answerEvent(st: EventState, n: number, p: SubmitPayload, today: string): EventState {
  const index = p.index ?? st.nextIndex
  if (p.isRetry) return { ...st, retryIndex: null, retryDone: false, lastShownDate: today }
  return { ...st, nextIndex: (index + 1) % n, lastShownDate: today }
}

export function applyAnswer(ghost: GhostInfo, p: SubmitPayload, now: Date): GhostInfo {
  const today = todayStr(now)
  if (p.kind === 'today') {
    const format: TodayFormat = p.question === TODAY_EMOJI_Q ? 'emoji' : 'oneline'
    return { ...ghost, today: { lastFormat: format, lastDate: today } }
  }
  if (p.kind === 'short') return { ...ghost, short: answerEvent(ghost.short, SHORT_QUESTIONS.length, p, today) }
  return { ...ghost, long: answerEvent(ghost.long, LONG_QUESTIONS.length, p, today) }
}

function missEvent(st: EventState, n: number, d: { index: number; isRetry: boolean }, today: string): EventState {
  if (d.isRetry) return { ...st, retryDone: true, lastShownDate: today }
  return { ...st, retryIndex: d.index, retryDone: false, nextIndex: (d.index + 1) % n, lastShownDate: today }
}

export function applyMissed(ghost: GhostInfo, due: DuePlan, now: Date): GhostInfo {
  const today = todayStr(now)
  let g = ghost
  if (due.short?.due) g = { ...g, short: missEvent(g.short, SHORT_QUESTIONS.length, due.short, today) }
  if (due.long?.due) g = { ...g, long: missEvent(g.long, LONG_QUESTIONS.length, due.long, today) }
  return g
}

/** 개발 버전을 켜고 끌 때 기록과 진행 상태를 통째로 바꿔 끼운다. 이미 맞으면 아무것도 안 한다 */
export function syncProfile(s: AppState): void {
  const want = s.settings.devMode ? 'dev' : 'real'
  if ((s.profile ?? 'real') === want) return
  const { today, short, long, diaryDraft } = s.ghost
  const current = { records: s.records, details: s.details, today, short, long, diaryDraft }
  const fresh = defaultGhost()
  const next = s.stash ?? { records: [], details: {}, today: fresh.today, short: fresh.short, long: fresh.long, diaryDraft: null }
  s.records = next.records
  s.details = next.details
  s.ghost = { ...s.ghost, today: next.today, short: next.short, long: next.long, diaryDraft: next.diaryDraft }
  s.stash = current
  s.profile = want
}
