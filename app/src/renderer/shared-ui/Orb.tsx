import { LEVEL_COLORS, LEVEL_STROKES } from '../../shared/types'
import type { Level } from '../../shared/types'

export type OrbVariant = 'today' | 'short' | 'long'

interface Props {
  level?: Level | null // null/undefined = 빈 구슬
  size?: number
  variant?: OrbVariant
  title?: string
}

/** Figma Marble: 오늘 = 유리구슬, 편지 = 물결 무늬, 일기 = 반짝이는 큰 젤리 */
export function Orb({ level, size = 24, variant = 'today', title }: Props): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flex: 'none' }}>
      {title ? <title>{title}</title> : null}
      {level ? (
        <>
          <circle cx="12" cy="12" r="10.5" fill={LEVEL_COLORS[level]} stroke={LEVEL_STROKES[level]} strokeWidth="1.6" />
          <path d="M3.5 14.5a9 9 0 0 0 17 0c-3 3-14 3-17 0z" fill="#fff" opacity=".35" />
          {variant !== 'today' && (
            <path d="M3 13q2.2-3 4.500 0t4.500 0 4.500 0 4.500 0c-.5 5-4.500 8.500-9 8.500S3.500 18 3 13z" fill="#fff" opacity=".55" />
          )}
          <ellipse cx="8.5" cy="7.5" rx="3.2" ry="2" fill="#fff" opacity=".75" transform="rotate(-30 8.5 7.5)" />
          {variant === 'long' && <path d="M16.500 4.500l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff" />}
        </>
      ) : (
        <circle cx="12" cy="12" r="10" fill="none" stroke="#C4C4C4" strokeWidth="1.4" strokeDasharray="3 2.6" />
      )}
    </svg>
  )
}
