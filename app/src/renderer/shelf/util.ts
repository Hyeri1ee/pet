import type { AnswerRecord } from '../../shared/types'

// shared/stats.ts 가 아직 없어도 동작하도록 선반 전용 로컬 헬퍼 (동일 시그니처)
export function groupByMonth(records: AnswerRecord[]): Record<string, AnswerRecord[]> {
  const out: Record<string, AnswerRecord[]> = {}
  for (const r of records) (out[r.date.slice(0, 7)] ??= []).push(r)
  return out
}

export function ballsOfDay(records: AnswerRecord[], date: string): AnswerRecord[] {
  return records.filter((r) => r.date === date).sort((a, b) => a.createdAt - b.createdAt)
}

export function topKeywords(records: AnswerRecord[], since: Date, limit = 6): { keyword: string; count: number }[] {
  const m = new Map<string, number>()
  for (const r of records) {
    if (new Date(r.date + 'T00:00:00') < since) continue
    for (const k of r.keywords) m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m.entries()].map(([keyword, count]) => ({ keyword, count })).sort((a, b) => b.count - a.count).slice(0, limit)
}

export const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
export const pad = (n: number): string => String(n).padStart(2, '0')
export const ymOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
export const dateOf = (d: Date): string => `${ymOf(d)}-${pad(d.getDate())}`
