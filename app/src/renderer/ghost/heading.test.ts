import { describe, expect, it } from 'vitest'
import { headingFlight } from './heading'

// 유령 크기(작게·보통·크게) × 구슬 크기(쪽지·편지·일기)
const cases = [68, 84, 100].flatMap((g) => [0.22, 0.28, 0.38].map((k) => ({ g, orb: Math.round(g * k), jarW: Math.round(g * 0.8) })))

describe('헤딩 궤적', () => {
  it.each(cases)('유령 $g, 구슬 $orb: 병 입구를 지나 병 안에 멈춘다', ({ g, orb, jarW }) => {
    const jarH = (jarW * 160) / 115
    const head = { x: -10 - g / 2, y: g * 0.83 + 8 + orb / 2 }
    const f = headingFlight({ hand: { x: -10, y: 18 }, head, jarW, jarH, orb })
    const neck = jarH * (1 - 24 / 160)
    const hit = Math.round(f.hitAt / (1000 / 60))
    expect(f.frames[hit].y).toBeCloseTo(head.y, 0)
    // 입구 높이에 닿은 뒤로는 구슬이 병 목(안쪽 너비 66/115)을 벗어나지 않는다
    const inside = f.frames.slice(hit).filter((p, i, all) => p.y - orb / 2 < neck && all.slice(0, i).some((q) => q.y > jarH))
    expect(inside.length).toBeGreaterThan(5)
    for (const p of inside) {
      expect(p.x - orb / 2).toBeGreaterThan(jarW * (24.5 / 115))
      expect(p.x + orb / 2).toBeLessThan(jarW * (90.5 / 115))
    }
    const last = f.frames[f.frames.length - 1]
    expect(last.y - orb / 2).toBeCloseTo(jarH * 0.045, 0)
  })
})
