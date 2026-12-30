// 구슬이 만들어진 순간의 리워드 효과 (Figma MarbleBurst). 선 없이 금빛만 쓴다
import { useId } from 'react'
import type { Level, QuestionKind } from '../../shared/types'
import { MARBLE_UNIT } from '../shared-ui/Marble'
import { Orb } from '../shared-ui/Orb'

interface Spec {
  ms: number // 전체 길이
  charge: number // 터지기 전에 빛이 모이는 시간
  lift: number // 유령 머리에서 구슬 가운데까지
  glow: number
  rays: [count: number, radius: number, from: number][]
  dots: [count: number, near: number, far: number]
  stars: [angle: number, radius: number, scale: number][]
}

const SPEC: Record<QuestionKind, Spec> = {
  today: { ms: 1300, charge: 0, lift: 58, glow: 70, rays: [], dots: [6, 53, 78], stars: [[-55, 67, 1], [150, 64, 0.75], [28, 73, 0.65]] },
  short: {
    ms: 2100, charge: 0, lift: 68, glow: 78, rays: [[14, 104, 0]], dots: [10, 52, 92],
    stars: [[-50, 74, 1.4], [-140, 70, 1], [20, 80, 0.9], [125, 76, 1.2], [75, 84, 0.6]]
  },
  long: {
    ms: 3000, charge: 550, lift: 92, glow: 104, rays: [[16, 128, 0], [11, 104, 9]], dots: [18, 62, 116],
    stars: [[-42, 96, 2], [-135, 92, 1.6], [8, 104, 1.1], [48, 98, 1.7], [135, 100, 1.4], [180, 90, 0.9], [-88, 106, 1], [92, 108, 0.8]]
  }
}

export const burstMs = (kind: QuestionKind): number => SPEC[kind].ms

const STAR = 'M0-10C.8-2.6 2.6-.8 10 0C2.6.8.8 2.6 0 10C-.8 2.6-2.6.8-10 0C-2.6-.8-.8-2.6 0-10Z'
const at = (r: number, deg: number): [number, number] => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]
const px = (n: number): string => `${n.toFixed(1)}px`

/** 폭과 길이가 제각각인 빛줄기 다발 */
function rayPath([count, radius, from]: Spec['rays'][number]): string {
  const turn = [0, 7, -5, 4, -8]
  const width = [7, 3.5, 10, 5]
  const length = [1, 0.76, 0.9, 0.68, 0.84]
  return Array.from({ length: count }, (_, i) => {
    const deg = from + (i * 360) / count + turn[i % 5]
    const r = radius * length[i % 5]
    const [a, b] = [at(r, deg - width[i % 4]), at(r, deg + width[i % 4])]
    return `M0 0L${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}Z`
  }).join('')
}

export function Burst({ level, kind }: { level: Level; kind: QuestionKind }): JSX.Element {
  const id = useId().replace(/:/g, '')
  const s = SPEC[kind]
  const [count, near, far] = s.dots
  const dots = Array.from({ length: count }, (_, i) => {
    const [x, y] = at(near + ((far - near) * ((i * 7) % count)) / count, i * 137.5 + 20)
    return { x, y, r: [2.4, 1.4, 3.2, 1.8][i % 4], pale: i % 3 === 0 }
  })
  const vars = { '--lift': px(s.lift), '--t0': `${s.charge}ms`, '--out': `${s.ms - 300}ms` } as React.CSSProperties
  return (
    <div className="burst" style={vars} aria-hidden>
      {s.charge > 0 && dots.slice(0, 12).map((d, i) => (
        <i key={i} className="b-gather" style={{ '--x': px(d.x), '--y': px(d.y), animationDelay: `${(i % 4) * 50}ms` } as React.CSSProperties} />
      ))}
      <div className="b-light">
        {s.rays.map((ray, i) => (
          <div key={i} className="b-rays">
            <svg className={i ? 'back' : ''} viewBox="-130 -130 260 260">
              <radialGradient id={`${id}r${i}`} cx="0" cy="0" r={ray[1]} gradientUnits="userSpaceOnUse"><stop offset=".15" stopColor="#FFD04F" /><stop offset="1" stopColor="#FFC02E" stopOpacity="0" /></radialGradient>
              <path d={rayPath(ray)} fill={`url(#${id}r${i})`} opacity={i ? 0.55 : 0.8} />
            </svg>
          </div>
        ))}
        <div className="b-glow" style={{ width: s.glow * 2, height: s.glow * 2, opacity: s.rays.length ? 0.8 : 1 }} />
        {dots.map((d, i) => (
          <i key={i} className="b-dot" style={{ '--x': px(d.x), '--y': px(d.y), width: d.r * 2, height: d.r * 2, background: d.pale ? '#FFE9A3' : '#FFCB3D', animationDelay: `calc(var(--t0) + ${(i % 5) * 60}ms), ${i * -230}ms` } as React.CSSProperties} />
        ))}
        {s.stars.map(([deg, r, k], i) => {
          const [x, y] = at(r, deg)
          return (
            <div key={i} className="b-star" style={{ '--x': px(x), '--y': px(y), width: 20 * k, height: 20 * k, animationDelay: `calc(var(--t0) + ${80 + (i % 4) * 70}ms)` } as React.CSSProperties}>
              <svg viewBox="-10 -10 20 20" style={{ animationDuration: `${640 + ((i * 3) % 5) * 90}ms`, animationDelay: `${i * -370}ms` }}>
                <radialGradient id={`${id}s${i}`} cx="0" cy="0" r="9" gradientUnits="userSpaceOnUse"><stop offset=".38" stopColor="#fff" /><stop offset=".7" stopColor="#FFEFB0" /><stop offset="1" stopColor="#FFD04A" /></radialGradient>
                <path d={STAR} fill={`url(#${id}s${i})`} />
              </svg>
            </div>
          )
        })}
      </div>
      {s.charge > 0 && <div className="b-flash" />}
      <div className="b-marble"><Orb level={level} variant={kind} size={MARBLE_UNIT[kind]} /></div>
    </div>
  )
}
