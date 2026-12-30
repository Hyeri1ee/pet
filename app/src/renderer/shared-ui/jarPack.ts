import type { QuestionKind } from '../../shared/types'

/** 병(Figma 115×160) 안에 구슬을 쌓는 계산. 같은 기록이면 늘 같은 모양이 나온다 */
export interface Placed { x: number; y: number; r: number }

const RADIUS: Record<QuestionKind, number> = { today: 7.7, short: 10.4, long: 15.5 }
const LEFT = 6.8
const RIGHT = 108.2
const FLOOR = 153.4
const CORNER = 22.7 // 병 바닥 모서리 안쪽 반지름
const SHOULDER = 70 // 이 위로는 병이 좁아진다
const TOP = 46 // 구슬이 올라올 수 있는 가장 높은 곳(병목 아래)

function floorAt(x: number, r: number): number {
  const reach = CORNER - r
  const dx = Math.max(LEFT + CORNER - x, x - (RIGHT - CORNER), 0)
  return dx === 0 ? FLOOR - r : FLOOR - CORNER + Math.sqrt(Math.max(0, reach * reach - dx * dx))
}

function tryPack(radii: number[]): Placed[] | null {
  const out: Placed[] = []
  for (const [i, r] of radii.entries()) {
    let best: Placed | null = null
    const steps = Math.round((RIGHT - LEFT - 2 * r) * 2)
    for (let s = 0; s <= steps; s++) {
      // 왼쪽·오른쪽에서 번갈아 채워 한쪽으로 줄 서지 않게 한다
      const x = i % 2 ? RIGHT - r - s / 2 : LEFT + r + s / 2
      let y = floorAt(x, r)
      for (const o of out) {
        const dx = x - o.x
        const reach = o.r + r
        if (Math.abs(dx) < reach) y = Math.min(y, o.y - Math.sqrt(reach * reach - dx * dx))
      }
      const slope = Math.max(0, SHOULDER - y) * 0.67
      if (x - r < LEFT + slope || x + r > RIGHT - slope) continue
      if (!best || y > best.y + 0.01) best = { x, y, r }
    }
    if (!best || best.y - r < TOP) return null
    out.push(best)
  }
  return out
}

/** 기록 순서대로 떨어뜨려 쌓는다. 다 못 들어가면 조금씩 줄여서 다시 담는다 */
export function packJar(kinds: QuestionKind[]): Placed[] {
  // 하나뿐이면 가운데: 유령이 떨어뜨린 자리 그대로 놓인다
  if (kinds.length === 1) return [{ x: (LEFT + RIGHT) / 2, y: FLOOR - RADIUS[kinds[0]], r: RADIUS[kinds[0]] }]
  for (let k = 1; k > 0.3; k -= 0.05) {
    const done = tryPack(kinds.map((kind) => RADIUS[kind] * k))
    if (done) return done
  }
  return []
}
