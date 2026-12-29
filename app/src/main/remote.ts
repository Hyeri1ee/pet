// Supabase 연동 (메인 프로세스 전용). 화면은 window.api(IPC)로만 접근한다.
// .env 의 MAIN_VITE_SUPABASE_URL / MAIN_VITE_SUPABASE_ANON_KEY 가 없거나 개발 버전이면 로컬 모드.
import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import WebSocket from 'ws'
import type { AnswerRecord, DuePlan, KeywordResult, Level, QuestionKind, Settings, SubmitPayload } from '../shared/types'
import { EMOJIS } from '../shared/level'
import { diaryIndex, letterIndex } from '../shared/schedule'
import { LONG_QUESTIONS, SHORT_QUESTIONS } from '../shared/questions'
import { analyzeLocal, type DiaryAnalysis, type DiaryTurn } from '../shared/diary'
import { getState, mutate } from './store'

const URL = import.meta.env.MAIN_VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.MAIN_VITE_SUPABASE_ANON_KEY as string | undefined
// 개발 버전은 서버가 정하는 출제 일정을 쓰지 않으므로 그동안은 로컬 모드
export const remoteOn = (): boolean => Boolean(URL && KEY) && !getState().settings.devMode

const DEFAULT_SHORTCUT = 'CommandOrControl+Alt+G'

// 세션(익명 로그인 토큰)을 userData 에 저장해 재실행해도 같은 사용자로 이어진다.
const authFile = (): string => join(app.getPath('userData'), 'supabase-auth.json')
const readAuth = (): Record<string, string> => {
  try { return JSON.parse(readFileSync(authFile(), 'utf8')) } catch { return {} }
}
const writeAuth = (o: Record<string, string>): void => {
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(authFile(), JSON.stringify(o))
}
const storage = {
  getItem: (k: string) => readAuth()[k] ?? null,
  setItem: (k: string, v: string) => writeAuth({ ...readAuth(), [k]: v }),
  removeItem: (k: string) => { const o = readAuth(); delete o[k]; writeAuth(o) }
}

let sb: SupabaseClient | null = null
function client(): SupabaseClient {
  if (!sb) throw new Error('supabase not configured')
  return sb
}

// ── 변환 (앱 Settings ↔ DB settings) ──
const toIso = (d: number): number => (d === 0 ? 7 : d)
const fromIso = (d: number): number => (d === 7 ? 0 : d)

/* eslint-disable @typescript-eslint/no-explicit-any */
function settingsFromRow(r: any, cur: Settings): Settings {
  return {
    ...cur,
    askTime: String(r.question_time).slice(0, 5),
    workDays: (r.work_days as number[]).map(fromIso).sort(),
    size: r.ghost_size,
    opacity: Math.min(1, Math.max(0.3, r.opacity / 100)),
    walk: r.movement === 'walk',
    gravity: r.gravity,
    talk: r.talk_enabled,
    talkFrequency: r.talk_frequency,
    bubbleSeconds: r.bubble_seconds,
    language: r.language,
    autoLaunch: r.auto_launch,
    hideShortcut: r.hide_shortcut ?? DEFAULT_SHORTCUT
  }
}

function settingsToRow(p: Partial<Settings>): Record<string, unknown> {
  const o: Record<string, unknown> = {}
  if (p.askTime !== undefined) o.question_time = p.askTime
  if (p.workDays !== undefined) o.work_days = p.workDays.map(toIso)
  if (p.size !== undefined) o.ghost_size = p.size
  if (p.opacity !== undefined) o.opacity = Math.round(p.opacity * 100)
  if (p.walk !== undefined) o.movement = p.walk ? 'walk' : 'still'
  if (p.gravity !== undefined) o.gravity = p.gravity
  if (p.talk !== undefined) o.talk_enabled = p.talk
  if (p.talkFrequency !== undefined) o.talk_frequency = p.talkFrequency
  if (p.bubbleSeconds !== undefined) o.bubble_seconds = p.bubbleSeconds
  if (p.language !== undefined) o.language = p.language
  if (p.autoLaunch !== undefined) o.auto_launch = p.autoLaunch
  if (p.hideShortcut !== undefined) o.hide_shortcut = p.hideShortcut === DEFAULT_SHORTCUT ? null : p.hideShortcut
  return o
}

function recordFromRow(r: any): AnswerRecord {
  const del = Array.isArray(r.question_deliveries) ? r.question_deliveries[0] : r.question_deliveries
  const q = Array.isArray(del?.questions) ? del.questions[0] : del?.questions
  return {
    id: r.id,
    date: r.answer_date,
    kind: (del?.kind ?? 'today') as QuestionKind,
    question: q?.body ?? '',
    answer: r.raw_value,
    keywords: r.keywords ?? [],
    level: r.level as Level,
    createdAt: new Date(r.created_at).getTime()
  }
}

// ── 시작: 익명 로그인 → (한 번) 로컬 기록 이전 → 서버 상태 가져오기 ──
let ready: Promise<void> = Promise.resolve()
/** 익명 로그인이 끝날 때까지 기다린다 (로그인 전 'anon' 권한으로 호출되어 거부되는 것을 막음). 실패해도 던지지 않는다. */
export const whenRemoteReady = (): Promise<void> => ready.catch(() => undefined)

/** pushLocal: 앱을 켠 채 개발 버전을 끈 경우, 그동안 바꾼 설정·이름을 서버에 먼저 올린다 */
export function initRemote(pushLocal = false): Promise<void> {
  ready = doInit(pushLocal)
  return ready
}

async function doInit(pushLocal: boolean): Promise<void> {
  if (!remoteOn()) return
  sb ??= createClient(URL!, KEY!, {
    auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    // Electron 메인(Node 20)에는 기본 WebSocket 이 없어 supabase-js 생성이 실패하므로 ws 를 넘긴다 (Realtime 은 쓰지 않음)
    realtime: { transport: WebSocket as never }
  })
  const { data } = await sb.auth.getSession()
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously()
    if (error) throw error
  }
  await migrateLegacy()
  if (pushLocal) {
    const { settings, ghost } = getState()
    await writeRow('settings', settingsToRow(settings))
    if (ghost.name) await writeRow('ghosts', { name: ghost.name })
  }
  await pullState()
}

const markerFile = (): string => join(app.getPath('userData'), 'legacy-imported')

/** 로컬 JSON 에 쌓인 오늘의 질문 기록을 서버로 한 번만 옮긴다 (서버 함수가 답이 없을 때만 받아줌). */
async function migrateLegacy(): Promise<void> {
  if (existsSync(markerFile())) return
  const items = getState().records
    .filter((r) => r.kind === 'today')
    .map((r) => {
      const isEmoji = r.keywords.length === 0 && /^[1-5]$/.test(r.answer)
      return {
        date: r.date, format: isEmoji ? 'emoji' : 'text',
        raw_value: isEmoji ? EMOJIS[Number(r.answer) - 1] : r.answer,
        level: r.level, keywords: r.keywords
      }
    })
  if (items.length) {
    const { error } = await client().rpc('import_legacy_records', { p: items })
    if (error) throw error
  }
  writeFileSync(markerFile(), new Date().toISOString())
}

/** 서버의 설정·이름·기록을 로컬 캐시(화면이 읽는 상태)로 가져온다. */
export async function pullState(): Promise<void> {
  const c = client()
  const [s, g, a] = await Promise.all([
    c.from('settings').select('*').single(),
    c.from('ghosts').select('name').single(),
    c.from('answers')
      .select('id, raw_value, level, keywords, answer_date, created_at, question_deliveries(kind, questions(body))')
      .order('answer_date', { ascending: true })
  ])
  if (s.error) throw s.error
  if (g.error) throw g.error
  if (a.error) throw a.error
  mutate((st) => {
    if (st.settings.devMode) return // 받아오는 사이에 개발 버전을 켠 경우
    st.settings = settingsFromRow(s.data, st.settings)
    st.ghost.name = g.data.name ?? st.ghost.name
    st.records = (a.data as any[]).map((row) => {
      const rec = recordFromRow(row)
      const detail = st.details?.[rec.id]
      return detail ? { ...rec, ...detail } : rec
    })
  })
}

// ── 질문 ──
let questionCache: Map<string, { body: string; answer_type: string; seq: number | null }> | null = null
async function questions(): Promise<NonNullable<typeof questionCache>> {
  if (questionCache) return questionCache
  const { data, error } = await client().from('questions').select('id, body, answer_type, seq')
  if (error) throw error
  questionCache = new Map(data.map((q: any) => [q.id, q]))
  return questionCache
}

const nowHm = (): string => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

async function missedDeliveryDate(kind: string, currentId: string): Promise<Date | null> {
  const { data } = await client().from('question_deliveries').select('delivered_at')
    .eq('kind', kind).eq('status', 'pending').eq('is_reissue', false).neq('id', currentId)
    .order('delivered_at', { ascending: false }).limit(1)
  return data?.[0] ? new Date(data[0].delivered_at as string) : null
}

export async function fetchDue(): Promise<DuePlan> {
  const none: DuePlan = { today: null, short: null, long: null }
  await whenRemoteReady()
  if (nowHm() < getState().settings.askTime) return none // 질문 받을 시간 전
  const { data, error } = await client().rpc('draw_daily_questions')
  if (error) throw error
  const qs = await questions()
  const plan: DuePlan = { ...none }
  for (const d of data as any[]) {
    const q = qs.get(d.question_id)
    if (!q) continue
    if (d.kind === 'today') {
      plan.today = { due: true, format: q.answer_type === 'emoji' ? 'emoji' : 'oneline', question: q.body, deliveryId: d.id }
    } else if (d.kind === 'short' || d.kind === 'long') {
      // 문구는 앱의 질문 목록에서 고른다(서버는 배달·재출제만 관리). 배달된 시각 기준이라 다시 열어도 같다
      // 재출제는 못 답했던 원래 배달 날짜의 질문 (몇 주 지났을 수 있다)
      const original = d.is_reissue ? await missedDeliveryDate(d.kind, d.id) : null
      const at = original ?? new Date(d.delivered_at)
      const fallback = d.is_reissue && !original
      const index = d.kind === 'short' ? letterIndex(at, fallback) : diaryIndex(at, fallback)
      const list = d.kind === 'short' ? SHORT_QUESTIONS : LONG_QUESTIONS
      plan[d.kind as 'short' | 'long'] = { due: true, index, question: list[index], isRetry: d.is_reissue, deliveryId: d.id }
    }
  }
  return plan
}

export async function submitRemote(p: SubmitPayload): Promise<AnswerRecord> {
  if (!p.deliveryId) throw new Error('deliveryId missing')
  await whenRemoteReady()
  const { data, error } = await client().rpc('submit_answer', {
    p_delivery_id: p.deliveryId, p_raw_value: p.answer, p_level: p.level, p_keywords: p.keywords
  })
  if (error) throw error
  mutate((s) => {
    s.details = { ...s.details, [data.id]: { question: p.question, answer: p.answer, keywords: p.keywords, turns: p.turns } }
  }, false)
  await pullState().catch((e) => console.error('pull after submit failed', e))
  return {
    id: data.id, date: data.answer_date, kind: p.kind, question: p.question, answer: p.answer,
    keywords: p.keywords, level: p.level, createdAt: Date.now()
  }
}

export async function extractRemote(text: string): Promise<KeywordResult> {
  const { data, error } = await client().functions.invoke('extract-keywords', { body: { text } })
  if (error || !data || !Array.isArray(data.keywords)) throw error ?? new Error('bad response')
  return { keywords: data.keywords, level: data.level as Level }
}

/** 되묻기. 함수가 아직 배포되지 않았으면 기기 안 규칙으로, 그 밖의 실패는 호출한 쪽에서 대화를 끝낸다 */
export async function followupRemote(question: string, turns: DiaryTurn[]): Promise<DiaryAnalysis> {
  const { data, error } = await client().functions.invoke('diary-followup', { body: { question, turns }, timeout: 9000 })
  if (error) {
    if ((error as any).context?.status === 404) return analyzeLocal(turns.map((t) => t.answer))
    throw error
  }
  if (!data || !Array.isArray(data.keywords)) throw new Error('bad response')
  return data as DiaryAnalysis
}

// ── 쓰기 (실패해도 앱이 멈추지 않게 로그만) ──
async function writeRow(table: 'settings' | 'ghosts', row: Record<string, unknown>): Promise<void> {
  const { data: u } = await client().auth.getUser()
  const { error } = await client().from(table).update(row).eq('user_id', u.user?.id ?? '')
  if (error) console.error(`${table} push failed`, error.message)
}

export function pushSettings(patch: Partial<Settings>): void {
  const row = settingsToRow(patch)
  if (Object.keys(row).length) void writeRow('settings', row)
}

export function pushName(name: string): void {
  void writeRow('ghosts', { name })
}
