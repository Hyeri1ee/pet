import { LEVEL_COLORS } from '../../shared/types'
import type { Level } from '../../shared/types'

interface Props {
  orbs: Level[]
  width?: number
  highlight?: boolean
  onClick?: () => void
}

/** 유리병 SVG. 구슬을 바닥부터 쌓아 미니 표시 */
export function Jar({ orbs, width = 56, highlight, onClick }: Props): JSX.Element {
  const stroke = highlight ? '#2F6BFF' : '#111'
  const cols = 4
  const r = 5.5
  return (
    <svg
      width={width}
      height={width * 1.25}
      viewBox="0 0 56 70"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default', display: 'block' }}
    >
      <rect x="17" y="2" width="22" height="7" rx="2" fill="#fff" stroke="#111" strokeWidth="2.5" />
      <path d="M14 11 H42 Q50 13 50 24 V60 Q50 67 43 67 H13 Q6 67 6 60 V24 Q6 13 14 11 Z" fill="#fff" stroke={stroke} strokeWidth={highlight ? 4 : 2.5} />
      {orbs.slice(0, 24).map((lv, i) => {
        const row = Math.floor(i / cols)
        const col = i % cols
        return <circle key={i} cx={13 + col * 10 + (row % 2) * 2.5} cy={59 - row * 9.5} r={r} fill={LEVEL_COLORS[lv]} stroke="#111" strokeWidth="1.3" />
      })}
    </svg>
  )
}
