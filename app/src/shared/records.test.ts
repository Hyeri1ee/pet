import { describe, it, expect } from 'vitest'
import { LETTERS, TOPICS, batteryLevel } from './letterBank'
import { DIARIES, analyzeLocal, nextTurn, diaryLevel, degreeAnswer } from './diary'
import { computeDue, defaultSettings, defaultGhost, letterIndex, diaryIndex } from './schedule'

describe('letter bank', () => {
  it('has 42 questions, 7 categories of 6, interleaved', () => {
    expect(LETTERS).toHaveLength(42)
    const cats = LETTERS.slice(0, 7).map((q) => q.category)
    expect(new Set(cats).size).toBe(7)
    for (const c of cats) expect(LETTERS.filter((q) => q.category === c)).toHaveLength(6)
  })
  it('every choice format has the right number of options with levels 1..5', () => {
    for (const q of LETTERS) {
      const n = q.format === 'choice5' || q.format === 'scale5' ? 5 : q.format === 'battery' ? 0 : 4
      expect(q.options, q.text).toHaveLength(n)
      for (const o of q.options) expect([1, 2, 3, 4, 5]).toContain(o.level)
    }
  })
  it('topic counts match the Figma topic columns', () => {
    const count = (t: string): number => LETTERS.filter((q) => q.topic === t).length
    expect(TOPICS.map(count)).toEqual([14, 5, 4, 4, 3, 1, 1])
    expect(LETTERS.filter((q) => q.topic === null)).toHaveLength(10)
  })
  it('battery percent maps to five levels', () => {
    expect([0, 19, 20, 50, 80, 100].map(batteryLevel)).toEqual([1, 1, 2, 3, 5, 5])
  })
})

describe('letter / diary rotation', () => {
  it('advances weekly and a reissue repeats the previous week', () => {
    const wed = new Date(2026, 11, 30, 17)
    const next = new Date(2027, 0, 6, 17)
    expect(letterIndex(next, false)).toBe((letterIndex(wed, false) + 1) % 42)
    expect(letterIndex(next, true)).toBe(letterIndex(wed, false))
  })
  it('diary question follows the calendar month', () => {
    expect(diaryIndex(new Date(2027, 1, 26), false)).toBe(1)
    expect(diaryIndex(new Date(2027, 0, 29), true)).toBe(11)
    expect(DIARIES).toHaveLength(12)
    expect(DIARIES[1].topic).toBe('연봉')
  })
  it('local mode uses the month question', () => {
    const due = computeDue({ settings: defaultSettings(), ghost: defaultGhost(), records: [] }, new Date(2026, 11, 31, 17))
    expect(due.long?.question).toBe(DIARIES[11].text)
  })
})

describe('diary conversation', () => {
  it('asks for a reason first, then a degree, and stops at three turns', () => {
    const a = analyzeLocal(['억울해'])
    expect(a).toMatchObject({ hasReason: false, hasDegree: false })
    expect(a.nextQuestion?.type).toBe('reason')
    const b = analyzeLocal(['억울해', '일은 늘었는데 연봉은 그대로라서'])
    expect(b.hasReason).toBe(true)
    expect(b.nextQuestion?.type).toBe('degree')
    expect(nextTurn(b, 2)).toEqual(b.nextQuestion)
    expect(nextTurn(b, 3)).toBeNull()
  })
  it('ends when reason and degree are both present', () => {
    expect(nextTurn(analyzeLocal(['일이 너무 많아서 힘들어']), 1)).toBeNull()
  })
  it('falls back to normal level and formats a degree answer', () => {
    expect(diaryLevel([])).toBe(3)
    expect(diaryLevel([2, 1])).toBe(1)
    expect(degreeAnswer(20)).toBe('20%')
  })
})
