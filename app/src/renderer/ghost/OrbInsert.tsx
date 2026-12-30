import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Level, QuestionKind } from '../../shared/types'
import { Jar } from '../shared-ui/Jar'
import { Orb } from '../shared-ui/Orb'
import { Burst, burstMs } from './Burst'
import { headingFlight } from './heading'

export interface Made { level: Level; kind: QuestionKind }
/** 들고 있을 때 크기(유령 너비 대비). 편지·일기 구슬은 더 크다 */
export const HELD: Record<QuestionKind, number> = { today: 0.22, short: 0.28, long: 0.38 }

interface Props {
  made: Made
  setOffset: (x: number) => void
  setHeld: (c: Made | null) => void
  cheer: (ms: number) => void // 헤딩에 성공하면 기뻐한다
  onDone: () => void
}

// 병 왼쪽 끝(가운데 +140px) 바로 앞까지만 걸어가야 들고 있는 구슬이 병에 가리지 않는다
const ghostWidth = (): number => document.querySelector<HTMLElement>('.ghost-box')?.offsetWidth ?? 84
const walkTo = (): number => 130 - ghostWidth() / 2
const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 지금 이 순간부터 ms 뒤에 유령이 둥실 떠 있을 높이. ghost.css 의 float(2.8초, 3~13px)와 같은 박자 */
function floatAt(ms: number): number {
  const p = (((Number(document.timeline.currentTime) + ms) % 2800) / 2800) * 2
  const u = p < 1 ? p : 2 - p
  return 3 + 10 * (u * u * (3 - 2 * u))
}

/** 머리 위에서 구슬 탄생(Burst) → 손에 들고 병 옆으로 걸어감 → 머리로 헤딩 → 병에 골인 → 병 사라짐. 구슬 크기는 끝까지 같다 */
export function OrbInsert({ made, setOffset, setHeld, cheer, onDone }: Props): JSX.Element {
  const { level, kind } = made
  const [step, setStep] = useState(-1) // -1: 구슬 탄생 효과
  const jarRef = useRef<HTMLDivElement>(null)
  const orbRef = useRef<HTMLDivElement>(null)

  // 병은 구슬 중 가장 큰 일기 구슬도 입구를 지나는 크기다
  const jarW = Math.round(ghostWidth() * 0.8)
  const jarH = (jarW * 160) / 115
  const orb = Math.round(ghostWidth() * HELD[kind])

  useEffect(() => {
    const k = reduced() ? 0.4 : 1
    const ts: number[] = []
    const at = (ms: number, fn: () => void): void => { ts.push(window.setTimeout(fn, ms * k)) }
    const end = (ms: number): void => {
      at(ms, () => setStep(4)) // 병 사라짐
      at(ms + 600, () => { setOffset(0); onDone() })
    }
    const head = (): void => {
      const jar = jarRef.current?.getBoundingClientRect()
      const ghost = document.querySelector('.ghost-box')?.getBoundingClientRect()
      const held = document.querySelector('.held')?.getBoundingClientRect()
      setStep(3)
      setHeld(null)
      const el = orbRef.current
      if (!jar || !ghost || !el) return end(900)
      const at0 = (x: number, y: number): { x: number; y: number } => ({ x: x - jar.left, y: jar.bottom - y })
      const hand = held ? at0(held.left + held.width / 2, held.top + held.height / 2) : at0(ghost.right, ghost.bottom - 16)
      const crown = (ms: number): { x: number; y: number } => at0(ghost.left + ghost.width / 2, ghost.top - floatAt(ms) - orb / 2 + 2)
      // 닿는 순간의 머리 높이에 맞춘다
      const f = headingFlight({ hand, head: crown(headingFlight({ hand, head: crown(0), jarW, jarH, orb }).hitAt), jarW, jarH, orb })
      const pos = (p: { x: number; y: number }): string => `translate(${(p.x - orb / 2).toFixed(2)}px, ${(-p.y + orb / 2).toFixed(2)}px)`
      el.style.transform = pos(f.frames[f.frames.length - 1])
      if (reduced()) return end(900)
      el.animate({ transform: f.frames.map(pos) }, { duration: f.ms })
      // 웅크렸다가 닿는 순간 머리로 받아 올린다
      const crouch = 200
      document.querySelector('.ghost-box')?.animate(
        [
          { transform: 'none', easing: 'ease-in-out' },
          { transform: 'translateY(5px) scale(1.05, .92)', offset: 0.24, easing: 'ease-in' },
          { transform: 'none', offset: 0.36, easing: 'ease-out' },
          { transform: 'translateY(-11px) scale(.97, 1.04)', offset: 0.56, easing: 'ease-in-out' },
          { transform: 'none' }
        ],
        { duration: crouch / 0.36, delay: f.hitAt - crouch }
      )
      at(f.hitAt, () => cheer(f.ms - f.hitAt + 900))
      end(f.ms + 700)
    }
    // 머리 위 구슬을 손에 든 구슬로 바꿔 끼우고, 바뀐 구슬을 원래 자리에서 손까지 이어 움직인다
    const take = (): void => {
      const from = document.querySelector('.b-marble svg')?.getBoundingClientRect()
      flushSync(() => { setHeld(made); setStep(0) })
      const held = document.querySelector<HTMLElement>('.held')
      if (!from || !held || reduced()) return
      const to = held.getBoundingClientRect()
      const dx = from.left + from.width / 2 - (to.left + to.width / 2)
      const dy = from.top + from.height / 2 - (to.top + to.height / 2)
      const n = 40
      const frames = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n
        const down = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2
        const side = 1 - (1 - u) ** 2 // 옆으로 먼저 나가서 얼굴을 가리지 않는다
        const s = from.width / to.width
        return `translate(${(dx * (1 - side)).toFixed(2)}px, ${(dy * (1 - down)).toFixed(2)}px) scale(${(s + (1 - s) * down).toFixed(4)})`
      })
      held.animate({ transform: frames }, { duration: 520 })
      held.querySelector('.held-big')?.animate({ opacity: [1, 1, 0] }, { duration: 520 })
    }
    const T = burstMs(kind) + 380
    at(T - 300, take) // 빛이 다 사라진 뒤(burstMs + 50ms)에 내려온다
    at(T + 500, () => setStep(1)) // 병 등장
    at(T + 1300, () => { setStep(2); setOffset(walkTo()) }) // 걸어감(1.3s transition)
    at(T + 2800, head)
    return () => { ts.forEach(window.clearTimeout); setHeld(null); setOffset(0) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      {step < 0 && <Burst level={level} kind={kind} />}
      {step >= 1 && (
        <div ref={jarRef} className={`jar${step === 4 ? ' out' : ''}`} style={{ width: jarW, height: jarH }}>
          <Jar orbs={[]} width={jarW} part="back" />
          <div ref={orbRef} className="jar-orb" style={{ visibility: step >= 3 ? 'visible' : 'hidden' }}>
            <Orb level={level} variant={kind} size={orb} />
          </div>
          <Jar orbs={[]} width={jarW} part="front" />
        </div>
      )}
    </>
  )
}
