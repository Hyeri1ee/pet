import { useId } from 'react'
import type { Level, QuestionKind } from '../../shared/types'
import { MARBLE_UNIT, MarbleArt, MarbleDefs } from './Marble'

interface Props {
  level?: Level | null // null/undefined = 빈 구슬
  size?: number
  variant?: QuestionKind
  title?: string
}

// Figma 는 작은 구슬일수록 선을 상대적으로 굵게 쓴다(18→1.6 · 36→2.4, 24→1.75 · 48→2.5, 36→2 · 72→3.05)
const LINE: Record<QuestionKind, (px: number) => number> = {
  today: (px) => 0.8 + px * 0.0444,
  short: (px) => 1 + px * 0.03125,
  long: (px) => 0.95 + px * 0.0292
}

/** Figma Marble: 쪽지 = 유리구슬, 편지 = 물결 띠, 일기 = 반짝이는 큰 구슬 */
export function Orb({ level, size = 24, variant = 'today', title }: Props): JSX.Element {
  const prefix = useId().replace(/:/g, '')
  if (!level) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flex: 'none' }}>
        {title ? <title>{title}</title> : null}
        <circle cx="12" cy="12" r="10" fill="none" style={{ stroke: 'var(--fl-stroke-empty)' }} strokeWidth="2" strokeDasharray="3 2.6" />
      </svg>
    )
  }
  const unit = MARBLE_UNIT[variant]
  const k = unit / size
  return (
    <svg width={size} height={size} viewBox={`0 0 ${unit} ${unit}`} style={{ display: 'block', flex: 'none', overflow: 'visible' }}>
      {title ? <title>{title}</title> : null}
      <defs><MarbleDefs prefix={prefix} kind={variant} level={level} /></defs>
      <MarbleArt prefix={prefix} kind={variant} level={level} line={LINE[variant](size) * k} shine={(1.35 + size * 0.03) * k} />
    </svg>
  )
}
