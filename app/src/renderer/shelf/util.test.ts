import { describe, expect, it } from 'vitest'
import { dateOf, weekLabel, weekOf } from './util'

describe('한 주 보기', () => {
  it('일요일부터 토요일까지 7일', () => {
    const days = weekOf(new Date(2026, 11, 17)).map(dateOf)
    expect(days).toHaveLength(7)
    expect([days[0], days[6]]).toEqual(['2026-12-13', '2026-12-19'])
  })
  it('일요일과 토요일도 같은 주에 든다', () => {
    expect(dateOf(weekOf(new Date(2026, 11, 13))[0])).toBe('2026-12-13')
    expect(dateOf(weekOf(new Date(2026, 11, 19))[0])).toBe('2026-12-13')
  })
  it('해가 걸친 주도 이어지고, 끝 달을 함께 적는다', () => {
    const days = weekOf(new Date(2026, 11, 30))
    expect(dateOf(days[6])).toBe('2027-01-02')
    expect(weekLabel(days)).toBe('12월 27일 – 1월 2일')
    expect(weekLabel(weekOf(new Date(2026, 11, 17)))).toBe('12월 13일 – 19일')
  })
})
