import { describe, it, expect } from 'vitest'
import { emojiToLevel, levelColor, EMOJIS } from './level'
describe('level', () => {
  it('maps 1..5', () => { [1,2,3,4,5].forEach((n) => expect(emojiToLevel(n)).toBe(n)) })
  it('clamps', () => { expect(emojiToLevel(0)).toBe(1); expect(emojiToLevel(9)).toBe(5) })
  it('colors and emojis', () => { expect(levelColor(5)).toBe('#2EB872'); expect(levelColor(1)).toBe('#E5484D'); expect(EMOJIS).toHaveLength(5); expect(EMOJIS[0]).toBe('😡') })
})
