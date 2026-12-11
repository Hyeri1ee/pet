import type { AnswerRecord } from './types'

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
