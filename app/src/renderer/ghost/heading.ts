// 헤딩 궤적: 손 → 머리 위로 던짐 → 머리로 튕김 → 병 입구 → 바닥에서 한 번 튐.
// 좌표는 병 왼쪽 아래가 (0, 0)이고 위로 갈수록 y 가 커진다. 점은 모두 구슬의 가운데다.
export interface Point { x: number; y: number }
export interface Flight { frames: Point[]; ms: number; hitAt: number }

const G = 1100 // px/s². 실제 중력보다 느려서 둥실한 느낌이 난다
const STEP = 1 / 60

/** a 에서 b 로 가는 포물선. 가로는 뒤로 갈수록 느려져 병 입구에서는 거의 곧게 떨어진다 */
function arc(a: Point, b: Point, peak: number, slow = 1): Point[] {
  const up = Math.sqrt((2 * (peak - a.y)) / G)
  const t = up + Math.sqrt((2 * (peak - b.y)) / G)
  const n = Math.max(2, Math.round(t / STEP))
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 1) / n
    const d = u * t - up
    return { x: a.x + (b.x - a.x) * (1 - (1 - u) ** slow), y: peak - (G * d * d) / 2 }
  })
}

export function headingFlight(o: { hand: Point; head: Point; jarW: number; jarH: number; orb: number }): Flight {
  const r = o.orb / 2
  const rest = { x: o.jarW / 2, y: o.jarH * 0.045 + r }
  const toss = arc(o.hand, o.head, o.head.y + 30)
  const shot = arc(o.head, rest, Math.max(o.head.y, o.jarH + r) + 24, 2.6)
  const hop = arc(rest, rest, rest.y + 7)
  const frames = [o.hand, ...toss, ...shot, ...hop]
  return { frames, ms: (frames.length - 1) * STEP * 1000, hitAt: toss.length * STEP * 1000 }
}
