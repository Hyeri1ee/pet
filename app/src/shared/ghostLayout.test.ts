import { describe, expect, it } from 'vitest'
import { BODY_BOTTOM, CARD_ROOM, GHOST_SIZE, STAGE_PAD, ghostShift } from './ghostLayout'

describe('ghostLayout', () => {
  const H = 70
  const WORK_TOP = 39
  const yForGhostTop = (top: number): number => top - BODY_BOTTOM + H

  it('크기 단계는 작게·보통·크게', () => {
    expect(GHOST_SIZE).toEqual({ small: 68, normal: 84, large: 100 })
  })

  it('위에 자리가 넉넉하면 뒤집지 않는다', () => {
    expect(ghostShift(yForGhostTop(WORK_TOP + CARD_ROOM), WORK_TOP, H)).toBe(0)
  })

  it('자리가 모자라면 뒤집고, 유령의 화면 위치는 그대로다', () => {
    const y = yForGhostTop(WORK_TOP)
    const shift = ghostShift(y, WORK_TOP, H)
    expect(shift).toBeGreaterThan(0)
    expect(y + shift + STAGE_PAD).toBe(WORK_TOP)
  })
})
