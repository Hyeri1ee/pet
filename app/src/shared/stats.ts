import type { AnswerRecord, Level } from './types'
import { LONG_QUESTIONS, SHORT_QUESTIONS, TODAY_ONELINE_Q } from './questions'

const pad = (n: number) => String(n).padStart(2, '0')
const dstr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function groupByMonth(records: AnswerRecord[]): Record<string, AnswerRecord[]> {
  const out: Record<string, AnswerRecord[]> = {}
  for (const r of records) (out[r.date.slice(0, 7)] ??= []).push(r)
  return out
}

export function topKeywords(records: AnswerRecord[], since: Date, limit = 10, until?: Date): { keyword: string; count: number }[] {
  const from = dstr(since)
  const to = until ? dstr(until) : null
  const m = new Map<string, number>()
  for (const r of records) {
    if (r.date < from) continue
    if (to && r.date > to) continue
    for (const k of r.keywords) m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m.entries()]
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword))
    .slice(0, limit)
}

const ORDER = { today: 0, short: 1, long: 2 }

export function ballsOfDay(records: AnswerRecord[], date: string): AnswerRecord[] {
  return records
    .filter((r) => r.date === date)
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.createdAt - b.createdAt)
}

/** 기록이 있는 병(YYYY-MM) 중 이번 달을 뺀 것, 최신순 */
export function pastMonths(byMonth: Record<string, AnswerRecord[]>, curYm: string): string[] {
  return Object.keys(byMonth)
    .filter((ym) => ym !== curYm && byMonth[ym].length > 0)
    .sort((a, b) => (a < b ? 1 : -1))
}

/** 지난 병 캐러셀의 한 페이지. start가 범위를 넘으면 끝 페이지로 보정 */
export function carouselPage(past: string[], start: number, size: number): { visible: string[]; start: number; canPrev: boolean; canNext: boolean } {
  const maxStart = Math.max(0, past.length - size)
  const s = Math.min(start, maxStart)
  return { visible: past.slice(s, s + size), start: s, canPrev: s > 0, canNext: s < maxStart }
}

/**
 * 병 자세히의 '자주 나온 키워드' 집계 기간. 열어본 병(ym)의 달 안에서만 센다.
 * - month: 그 달 전체
 * - week: 기준일 포함 최근 7일 (기준일 = 이번 달 병이면 오늘, 지난 병이면 그 달 마지막 날), 달 안으로 제한
 */
export function keywordRange(ym: string, mode: 'week' | 'month', now: Date): { since: Date; until: Date } {
  const [y, m] = ym.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const last = new Date(y, m, 0)
  if (mode === 'month') return { since: first, until: last }
  const base = now.getFullYear() === y && now.getMonth() === m - 1 ? new Date(y, m - 1, now.getDate()) : last
  const weekStart = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 6)
  return { since: weekStart < first ? first : weekStart, until: base }
}

const SAMPLES: { level: Level; keywords: string[]; answer: string }[] = [
  { level: 5, keywords: ['칭찬', '성과'], answer: '팀장님이 잘했다고 했어' },
  { level: 5, keywords: ['퇴근', '취미'], answer: '칼퇴하고 운동 갔어' },
  { level: 4, keywords: ['점심', '동료'], answer: '동료랑 점심이 즐거웠어' },
  { level: 4, keywords: ['커피'], answer: '커피 마시며 쉬었어' },
  { level: 3, keywords: ['회의'], answer: '회의가 좀 있었어' },
  { level: 3, keywords: ['재택'], answer: '조용히 재택했어' },
  { level: 2, keywords: ['야근', '회의'], answer: '회의 끝나고 야근했어' },
  { level: 2, keywords: ['마감'], answer: '마감에 쫓겼어' },
  { level: 1, keywords: ['스트레스', '야근'], answer: '많이 지쳤어' },
  { level: 1, keywords: ['상사'], answer: '상사 말에 속상했어' },
  { level: 4, keywords: ['칭찬', '동료'], answer: '동료가 고맙다고 했어' },
  { level: 3, keywords: ['회의', '마감'], answer: '바쁘지만 괜찮았어' }
]

/**
 * 개발 버전에서 선반을 채워 보는 예시 구슬. 화면에만 쓰고 저장하지 않는다.
 * 올해 1월부터 어제까지: 날마다 조금씩 비우고, 수요일엔 편지, 27일엔 일기. 실제 기록이 있는 날은 넣지 않는다.
 */
export function sampleRecords(now: Date, real: AnswerRecord[]): AnswerRecord[] {
  const taken = new Set(real.map((r) => r.date))
  const out: AnswerRecord[] = []
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  for (let d = new Date(now.getFullYear(), 0, 1), i = 0; d < today; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), i++) {
    const date = dstr(d)
    if (taken.has(date) || (d.getDate() !== 27 && (i * 7) % 10 < 3)) continue // 열흘에 사흘쯤은 빈 날
    const add = (kind: AnswerRecord['kind'], question: string, n: number): void => {
      const x = SAMPLES[n % SAMPLES.length]
      out.push({ id: `sample-${date}-${kind}`, date, kind, question, answer: `(예시) ${x.answer}`, keywords: x.keywords, level: x.level, createdAt: d.getTime() })
    }
    add('today', TODAY_ONELINE_Q, Math.imul(i + 1, 0x9e3779b1) >>> 16) // 색이 고르게 섞이도록
    if (d.getDay() === 3) add('short', SHORT_QUESTIONS[i % SHORT_QUESTIONS.length], i + 1)
    if (d.getDate() === 27) add('long', LONG_QUESTIONS[d.getMonth()], d.getMonth())
  }
  return out
}
