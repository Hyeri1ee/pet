import { describe, it, expect } from 'vitest'
import { createSpeaker, situationForTime } from './dialogue'
import { minIntervalMs } from './frequency'
import { SHORT_QUESTIONS, LONG_QUESTIONS, TODAY_EMOJI_Q, TODAY_ONELINE_Q } from './questions'
describe('dialogue', () => {
  it('situations', () => {
    const at = (h: number) => situationForTime(new Date(2026, 5, 3, h, 0))
    expect([at(9), at(11), at(14), at(18), at(23), at(2)]).toEqual(['morning', 'beforeLunch', 'afternoon', 'beforeLeave', 'lateNight', 'lateNight'])
  })
  it('name substitution', () => { expect(createSpeaker().say('firstRun', { name: '몽이' })).toContain('몽이') })
  it('no immediate repeat', () => {
    const sp = createSpeaker({ rng: () => 0 })
    const a = sp.say('click', { name: 'x' }), b = sp.say('click', { name: 'x' }), c = sp.say('click', { name: 'x' })
    expect(new Set([a, b, c]).size).toBe(3)
  })
  it('always returns something', () => { const sp = createSpeaker(); for (let i = 0; i < 20; i++) expect(sp.say('pet', { name: 'x' })).toBeTruthy() })
  it('frequency', () => { expect(minIntervalMs(1)).toBeGreaterThan(minIntervalMs(5)); expect(minIntervalMs(1)).toBe(20 * 60000) })
  it('questions', () => { expect(SHORT_QUESTIONS).toHaveLength(5); expect(LONG_QUESTIONS).toHaveLength(3); expect(TODAY_EMOJI_Q).not.toBe(TODAY_ONELINE_Q) })
})
