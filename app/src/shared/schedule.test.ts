import { describe, it, expect } from 'vitest'
import { computeDue, applyAnswer, applyMissed, todayStr, defaultSettings, defaultGhost, syncProfile } from './schedule'
import type { AppState, AnswerRecord } from './types'
import { TODAY_EMOJI_Q, TODAY_ONELINE_Q } from './questions'

const st = (p: Partial<AppState> = {}): AppState => ({ settings: defaultSettings(), ghost: defaultGhost(), records: [], ...p })
// 2026-06: 1=월 2=화 3=수 4=목 5=금 6=토 8=월 30=화
const d = (day: number, h = 17, m = 0, mon = 5) => new Date(2026, mon, day, h, m)
const rec = (date: string, kind: AnswerRecord['kind']): AnswerRecord => ({ id: date + kind, date, kind, question: 'q', answer: 'a', keywords: [], level: 3, createdAt: 0 })

describe('todayStr', () => { it('local', () => expect(todayStr(d(3))).toBe('2026-06-03')) })

describe('today', () => {
  it('only on work days after askTime', () => {
    expect(computeDue(st(), d(2, 15, 59)).today?.due).toBe(false)
    expect(computeDue(st(), d(2, 16, 0)).today?.due).toBe(true)
    expect(computeDue(st(), d(6)).today?.due).toBe(false) // 토
  })
  it('alternates format', () => {
    expect(computeDue(st(), d(2)).today?.format).toBe('emoji')
    expect(computeDue(st(), d(2)).today?.question).toBe(TODAY_EMOJI_Q)
    const g = applyAnswer(defaultGhost(), { kind: 'today', question: TODAY_EMOJI_Q, answer: '3', keywords: [], level: 3 }, d(2))
    const s = st({ ghost: g })
    expect(computeDue(s, d(3)).today?.format).toBe('oneline')
    expect(computeDue(s, d(3)).today?.question).toBe(TODAY_ONELINE_Q)
    const g2 = applyAnswer(g, { kind: 'today', question: TODAY_ONELINE_Q, answer: 'x', keywords: [], level: 3 }, d(3))
    expect(computeDue(st({ ghost: g2 }), d(4)).today?.format).toBe('emoji')
  })
  it('not due after answering today', () => {
    const g = applyAnswer(defaultGhost(), { kind: 'today', question: TODAY_EMOJI_Q, answer: '3', keywords: [], level: 3 }, d(2))
    expect(computeDue(st({ ghost: g }), d(2, 20)).today?.due).toBe(false)
  })
})

describe('short (수요일)', () => {
  it('Wednesday only', () => {
    expect(computeDue(st(), d(2)).short?.due).toBe(false)
    expect(computeDue(st(), d(3)).short?.due).toBe(true)
    expect(computeDue(st(), d(4)).short?.due).toBe(false)
  })
  it('Wednesday off -> Thursday', () => {
    const s = st({ settings: { ...defaultSettings(), workDays: [1, 2, 4, 5] } })
    expect(computeDue(s, d(3)).short?.due).toBe(false)
    expect(computeDue(s, d(4)).short?.due).toBe(true)
  })
  it('already done this week', () => {
    expect(computeDue(st({ records: [rec('2026-06-03', 'short')] }), d(3)).short?.due).toBe(false)
  })
  it('answer advances index', () => {
    const g = applyAnswer(defaultGhost(), { kind: 'short', question: 'q', answer: 'a', keywords: [], level: 3, index: 0 }, d(3))
    expect(g.short.nextIndex).toBe(1)
    expect(computeDue(st({ ghost: g }), d(10)).short).toMatchObject({ due: true, index: 1, isRetry: false })
  })
  it('missed -> retry next week once', () => {
    const s = st()
    const due = computeDue(s, d(3))
    const g = applyMissed(s.ghost, due, d(3))
    expect(g.short).toMatchObject({ retryIndex: 0, retryDone: false, nextIndex: 1 })
    const next = computeDue(st({ ghost: g }), d(10))
    expect(next.short).toMatchObject({ due: true, index: 0, isRetry: true })
    // missed retry -> give up
    const g2 = applyMissed(g, next, d(10))
    expect(g2.short.retryDone).toBe(true)
    expect(computeDue(st({ ghost: g2 }), d(17)).short).toMatchObject({ due: true, index: 1, isRetry: false })
    // answered retry -> cleared, nextIndex untouched
    const g3 = applyAnswer(g, { kind: 'short', question: 'q', answer: 'a', keywords: [], level: 3, index: 0, isRetry: true }, d(10))
    expect(g3.short).toMatchObject({ retryIndex: null, nextIndex: 1 })
  })
})

describe('long (월 마지막 근무일)', () => {
  it('last work day: Tue 6/30', () => {
    expect(computeDue(st(), d(29)).long?.due).toBe(false)
    expect(computeDue(st(), d(30)).long?.due).toBe(true)
  })
  it('Dec 2026 ends Thu 31, Nov ends Mon 30', () => {
    expect(computeDue(st(), d(31, 17, 0, 11)).long?.due).toBe(true)
    expect(computeDue(st(), d(30, 17, 0, 10)).long?.due).toBe(true)
    expect(computeDue(st(), d(27, 17, 0, 10)).long?.due).toBe(false) // 금 11/27
  })
  it('month ends on weekend -> Friday', () => {
    expect(computeDue(st(), d(31, 17, 0, 6)).long?.due).toBe(true) // 7/31 금
    const s = st({ settings: { ...defaultSettings(), workDays: [1, 2, 3] } })
    expect(computeDue(s, d(29, 17, 0, 5)).long?.due).toBe(false)
  })
  it('same day as short -> both due', () => {
    // 2026-12-31 목: 근무 수~목이면 수요일 아님 -> 단기는 수요일(30) ... 월말이 수요일인 2027-03-31(수)
    const p = computeDue(st(), new Date(2027, 2, 31, 17))
    expect(p.short?.due).toBe(true)
    expect(p.long?.due).toBe(true)
  })
  it('missed -> retry next month', () => {
    const s = st()
    const g = applyMissed(s.ghost, computeDue(s, d(30)), d(30))
    // 일기 질문은 달에 묶인다: 6월(index 5)을 놓치면 7월에 6월 질문을 한 번 더
    expect(g.long).toMatchObject({ retryIndex: 5, retryDone: false, nextIndex: 6 })
    expect(computeDue(st({ ghost: g }), d(31, 17, 0, 6)).long).toMatchObject({ due: true, index: 5, isRetry: true })
  })
  it('already answered today', () => {
    expect(computeDue(st({ records: [rec('2026-06-30', 'long')] }), d(30)).long?.due).toBe(false)
  })
})

describe('개발 버전: 쪽지 계속 주기', () => {
  const sunday = new Date(2026, 11, 27, 3, 0) // 근무일도 아니고 질문 시각 전
  const state = { settings: defaultSettings(), ghost: defaultGhost(), records: [] as AnswerRecord[] }

  it('요일·시각·답한 기록과 상관없이 셋 다 나온다', () => {
    const d = computeDue(state, sunday, true)
    expect([d.today?.due, d.short?.due, d.long?.due]).toEqual([true, true, true])
    expect(d.order).toEqual(['today', 'short', 'long'])
  })

  it('가장 오래전에 답한 것이 먼저 오고, 편지·일기 질문은 다음 것으로 넘어간다', () => {
    const rec = (kind: AnswerRecord['kind'], createdAt: number) => ({ id: kind, date: '2026-12-27', kind, question: '', answer: '', keywords: [], level: 3 as const, createdAt })
    const ghost = applyAnswer(defaultGhost(), { kind: 'long', question: '', answer: '', keywords: [], level: 3, index: 0 }, sunday)
    const d = computeDue({ ...state, ghost, records: [rec('today', 1), rec('short', 2)] }, sunday, true)
    expect(d.order).toEqual(['long', 'today', 'short'])
    expect(d.long?.index).toBe(1)
  })
})

describe('syncProfile: 개발 버전 전환', () => {
  it('실제 기록은 따로 두었다가 끄면 그대로 돌아온다', () => {
    const real = { id: 'r', date: '2026-12-28', kind: 'today' as const, question: '', answer: '', keywords: [], level: 3 as const, createdAt: 1 }
    const state: AppState = { settings: { ...defaultSettings(), devMode: true }, ghost: { ...defaultGhost(), name: '뽀또' }, records: [real] }
    syncProfile(state)
    expect(state.records).toEqual([])
    state.records.push({ ...real, id: 'dev' })
    state.settings.devMode = false
    syncProfile(state)
    expect(state.records.map((r) => r.id)).toEqual(['r'])
    expect(state.ghost.name).toBe('뽀또')
    state.settings.devMode = true
    syncProfile(state)
    expect(state.records.map((r) => r.id)).toEqual(['dev'])
  })
})
