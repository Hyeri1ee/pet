import { sampleRecords } from './stats'
import { describe, it, expect } from 'vitest'
import { groupByMonth, topKeywords, ballsOfDay, pastMonths, keywordRange, carouselPage } from './stats'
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
  it('topKeywords until', () => {
    expect(topKeywords(recs, new Date(2026, 5, 1), 10, new Date(2026, 5, 5))).toEqual([{ keyword: '야근', count: 1 }, { keyword: '회의', count: 1 }])
  })
  it('pastMonths excludes current, newest first', () => {
    const g = { '2026-04': [recs[0]], '2026-06': [recs[1]], '2026-05': [recs[0]], '2026-03': [] as AnswerRecord[] }
    expect(pastMonths(g, '2026-06')).toEqual(['2026-05', '2026-04'])
  })
  it('keywordRange: past month stays inside that month', () => {
    const now = new Date(2026, 11, 10)
    expect(keywordRange('2026-06', 'month', now)).toEqual({ since: new Date(2026, 5, 1), until: new Date(2026, 5, 30) })
    expect(keywordRange('2026-06', 'week', now)).toEqual({ since: new Date(2026, 5, 24), until: new Date(2026, 5, 30) })
  })
  it('keywordRange: current month week ends today and is clipped to month start', () => {
    expect(keywordRange('2026-12', 'week', new Date(2026, 11, 10))).toEqual({ since: new Date(2026, 11, 4), until: new Date(2026, 11, 10) })
    expect(keywordRange('2026-12', 'week', new Date(2026, 11, 3))).toEqual({ since: new Date(2026, 11, 1), until: new Date(2026, 11, 3) })
  })
  it('carouselPage: empty, within size, last page, clamped start', () => {
    const p = ['a', 'b', 'c', 'd', 'e']
    expect(carouselPage([], 0, 3)).toEqual({ visible: [], start: 0, canPrev: false, canNext: false })
    expect(carouselPage(['a', 'b'], 0, 3)).toEqual({ visible: ['a', 'b'], start: 0, canPrev: false, canNext: false })
    expect(carouselPage(p, 2, 3)).toEqual({ visible: ['c', 'd', 'e'], start: 2, canPrev: true, canNext: false })
    expect(carouselPage(p, 9, 3)).toEqual({ visible: ['c', 'd', 'e'], start: 2, canPrev: true, canNext: false })
    expect(carouselPage(p, 1, 3)).toEqual({ visible: ['b', 'c', 'd'], start: 1, canPrev: true, canNext: true })
  })
})

describe('sampleRecords', () => {
  const now = new Date(2026, 11, 29)
  const all = sampleRecords(now, [])

  it('올해 1월부터 어제까지 달마다 채우고, 편지·일기 구슬도 섞인다', () => {
    expect(new Set(all.map((r) => r.date.slice(0, 7))).size).toBe(12)
    expect(all.every((r) => r.date >= '2026-01-01' && r.date < '2026-12-29')).toBe(true)
    expect(new Set(all.map((r) => r.kind))).toEqual(new Set(['today', 'short', 'long']))
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
  })

  it('실제 기록이 있는 날은 비워 둔다', () => {
    const day = all[0]
    expect(sampleRecords(now, [day]).some((r) => r.date === day.date)).toBe(false)
  })
})
