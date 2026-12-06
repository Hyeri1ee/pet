import { describe, it, expect } from 'vitest'
import { groupByMonth, topKeywords, ballsOfDay } from './stats'
import type { AnswerRecord } from './types'
const r = (id: string, date: string, kind: AnswerRecord['kind'], keywords: string[] = [], createdAt = 0): AnswerRecord =>
  ({ id, date, kind, question: 'q', answer: 'a', keywords, level: 3, createdAt })
const recs = [r('1', '2026-05-30', 'today', ['회의']), r('2', '2026-06-02', 'long'), r('3', '2026-06-02', 'today', ['회의', '야근']), r('4', '2026-06-02', 'short'), r('5', '2026-06-10', 'today', ['야근', '피곤', '회의'])]
describe('stats', () => {
  it('groupByMonth', () => { const g = groupByMonth(recs); expect(Object.keys(g).sort()).toEqual(['2026-05', '2026-06']); expect(g['2026-06']).toHaveLength(4) })
  it('topKeywords since', () => {
    expect(topKeywords(recs, new Date(2026, 5, 1))).toEqual([{ keyword: '야근', count: 2 }, { keyword: '회의', count: 2 }, { keyword: '피곤', count: 1 }])
    expect(topKeywords(recs, new Date(2026, 4, 1), 1)).toEqual([{ keyword: '회의', count: 3 }])
  })
  it('ballsOfDay order', () => { expect(ballsOfDay(recs, '2026-06-02').map((x) => x.kind)).toEqual(['today', 'short', 'long']); expect(ballsOfDay(recs, '2026-01-01')).toEqual([]) })
})
