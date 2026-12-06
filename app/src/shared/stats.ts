import type { AnswerRecord } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
const dstr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function groupByMonth(records: AnswerRecord[]): Record<string, AnswerRecord[]> {
  const out: Record<string, AnswerRecord[]> = {}
  for (const r of records) (out[r.date.slice(0, 7)] ??= []).push(r)
  return out
}

export function topKeywords(records: AnswerRecord[], since: Date, limit = 10): { keyword: string; count: number }[] {
  const from = dstr(since)
  const m = new Map<string, number>()
  for (const r of records) {
    if (r.date < from) continue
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
