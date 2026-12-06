import { useEffect, useState } from 'react'

export function OrbSvg({ color, size = 22 }: { color: string; size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill={color} stroke="#111" strokeWidth="2" />
      <ellipse cx="8.5" cy="8" rx="3" ry="2" fill="#fff" opacity=".7" transform="rotate(-30 8.5 8)" />
    </svg>
  )
}

function JarSvg({ color, filled }: { color: string; filled: boolean }): JSX.Element {
  return (
    <svg width="64" height="78" viewBox="0 0 64 78">
      <rect x="14" y="2" width="36" height="9" rx="3" fill="#111" />
      <path d="M16 11 L16 18 C6 24 6 32 6 40 L6 66 Q6 74 14 74 L50 74 Q58 74 58 66 L58 40 C58 32 58 24 48 18 L48 11 Z"
        fill="#fff" fillOpacity=".85" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      {filled && (
        <g>
          <circle cx="32" cy="62" r="9" fill={color} stroke="#111" strokeWidth="2" />
          <ellipse cx="29" cy="58" rx="3" ry="2" fill="#fff" opacity=".7" />
        </g>
      )}
    </svg>
  )
}

interface Props {
  color: string
  setOffset: (x: number) => void
  setHeld: (c: string | null) => void
  onDone: () => void
}

const WALK_X = 66
const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 구슬 등장 → 유리병 등장 → 구슬 들고 걸어감 → 쏙 넣기 → 병 사라짐. 별도 창 없이 유령 주변에서 진행 */
export function OrbInsert({ color, setOffset, setHeld, onDone }: Props): JSX.Element {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const k = reduced() ? 0.4 : 1
    const ts: number[] = []
    const at = (ms: number, fn: () => void): void => { ts.push(window.setTimeout(fn, ms * k)) }
    setHeld(color)
    at(900, () => setStep(1)) // 병 등장
    at(1700, () => { setStep(2); setOffset(WALK_X) }) // 걸어감(1.3s transition)
    at(3200, () => { setStep(3); setHeld(null) }) // 쏙
    at(4100, () => setStep(4)) // 병 사라짐
    at(4800, () => { setOffset(0); onDone() })
    return () => { ts.forEach(window.clearTimeout); setHeld(null); setOffset(0) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      {step >= 1 && step < 5 && (
        <div className={`jar${step === 4 ? ' out' : ''}`}>
          <JarSvg color={color} filled={step >= 3} />
        </div>
      )}
      {step === 3 && (
        <div className="flyorb">
          <OrbSvg color={color} />
        </div>
      )}
    </>
  )
}
