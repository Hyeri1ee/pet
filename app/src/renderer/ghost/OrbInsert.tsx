import { useEffect, useState } from 'react'
import type { Level } from '../../shared/types'
import { Jar } from '../shared-ui/Jar'
import { Orb } from '../shared-ui/Orb'

interface Props {
  level: Level
  setOffset: (x: number) => void
  setHeld: (c: Level | null) => void
  onDone: () => void
}

// 병 왼쪽 끝(가운데 +140px) 바로 앞까지만 걸어가야 들고 있는 구슬이 병에 가리지 않는다
const ghostWidth = (): number => document.querySelector<HTMLElement>('.ghost-box')?.offsetWidth ?? 84
const walkTo = (): number => 130 - ghostWidth() / 2
const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 구슬 등장 → 유리병 등장 → 구슬 들고 걸어감 → 쏙 넣기 → 병 사라짐. 별도 창 없이 유령 주변에서 진행 */
export function OrbInsert({ level, setOffset, setHeld, onDone }: Props): JSX.Element {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const k = reduced() ? 0.4 : 1
    const ts: number[] = []
    const at = (ms: number, fn: () => void): void => { ts.push(window.setTimeout(fn, ms * k)) }
    setHeld(level)
    at(900, () => setStep(1)) // 병 등장
    at(1700, () => { setStep(2); setOffset(walkTo()) }) // 걸어감(1.3s transition)
    at(3200, () => { setStep(3); setHeld(null) }) // 쏙
    at(4100, () => setStep(4)) // 병 사라짐
    at(4800, () => { setOffset(0); onDone() })
    return () => { ts.forEach(window.clearTimeout); setHeld(null); setOffset(0) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 병과 날아가는 구슬은 유령 크기에 맞춘다(위치는 ghost.css 가 이 값으로 계산)
  const jar = Math.round(ghostWidth() * 0.6)
  const orb = Math.round(ghostWidth() * 0.22)
  const vars = { '--jw': `${jar}px`, '--orb': `${orb}px` } as React.CSSProperties

  return (
    <>
      {step >= 1 && step < 5 && (
        <div className={`jar${step === 4 ? ' out' : ''}`} style={vars}>
          <Jar orbs={step >= 4 ? [level] : []} width={jar} />
        </div>
      )}
      {step === 3 && (
        <div className="flyorb" style={vars}>
          <Orb level={level} size={orb} />
        </div>
      )}
    </>
  )
}
