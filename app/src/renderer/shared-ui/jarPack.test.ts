import { describe, expect, it } from 'vitest'
import type { QuestionKind } from '../../shared/types'
import { packJar } from './jarPack'

const month = (days: number): QuestionKind[] =>
  Array.from({ length: days }, (_, i) => (['today', ...(i % 7 === 6 ? ['short'] : []), ...(i === 20 ? ['long'] : [])] as QuestionKind[])).flat()

describe('packJar', () => {
  it('한 달을 꽉 채워도 모든 구슬이 병 안에 있고 겹치지 않는다', () => {
    for (const kinds of [month(1), month(9), month(22), month(31), [...month(31), ...month(31)]]) {
      const p = packJar(kinds)
      expect(p).toHaveLength(kinds.length)
      p.forEach((a, i) => {
        expect(a.x - a.r).toBeGreaterThanOrEqual(6.7)
        expect(a.x + a.r).toBeLessThanOrEqual(108.3)
        expect(a.y + a.r).toBeLessThanOrEqual(153.5)
        p.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 0.01))
      })
    }
  })
})
