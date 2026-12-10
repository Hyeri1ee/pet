import { LEVEL_COLORS } from '../../shared/types'
import type { Level } from '../../shared/types'

export type OrbVariant = 'today' | 'short' | 'long'

interface Props {
  level?: Level | null // null/undefined = 빈 구슬
  size?: number
  variant?: OrbVariant
  title?: string
}

/** 흑백 외곽선 구슬. 단기·장기(특별한 구슬)는 ✦ 장식이 붙는다 */
export function Orb({ level, size = 24, variant = 'today', title }: Props): JSX.Element {
  const fill = level ? LEVEL_COLORS[level] : '#fff'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flex: 'none' }}>
      {title ? <title>{title}</title> : null}
      <circle cx="12" cy="12" r="10" fill={fill} stroke="#111" strokeWidth="2" />
      <ellipse cx="9" cy="9" rx="2.2" ry="1.6" fill="#fff" opacity=".7" />
      {variant !== 'today' && (
        <path d="M20 1 L21.2 4 L24 5 L21.2 6 L20 9 L18.8 6 L16 5 L18.8 4 Z" fill="#fff" stroke="#111" strokeWidth="1" />
      )}
    </svg>
  )
}
