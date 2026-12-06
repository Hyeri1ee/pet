import type { GhostMood } from '../../shared/types'

export type VisualMood = Exclude<GhostMood, 'eat'>

interface Props {
  mood: VisualMood
  size?: number // px 너비
  facing?: 1 | -1
  children?: React.ReactNode
}

const INK = '#111'

export function Ghost({ mood, size = 100, facing = 1, children }: Props): JSX.Element {
  const happy = mood === 'happy'
  const sleep = mood === 'sleep'
  const surprised = mood === 'surprised'
  return (
    <div className={`ghost-box mood-${mood}`} style={{ width: size, height: size * 1.1 }}>
      <div className="g-float" style={{ width: '100%', height: '100%' }}>
        <svg viewBox="0 0 100 110" width={size} height={size * 1.1}>
          <g className="ghost-flip" style={{ transform: `scaleX(${facing})`, transformOrigin: '50px 55px' }}>
            {/* 몸 */}
            <path
              d="M22 62 C22 30 34 18 50 18 C66 18 78 30 78 62 L78 88 Q78 98 68 98 L32 98 Q22 98 22 88 Z"
              fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round"
            />
            {/* 헤드셋 */}
            <path d="M21 58 C16 8 84 8 79 58" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <rect x="12" y="50" width="12" height="24" rx="5" fill={INK} />
            <rect x="76" y="50" width="12" height="24" rx="5" fill={INK} />
            {/* 눈 */}
            {happy ? (
              <g fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round">
                <path d="M34 66 Q40 58 46 66" />
                <path d="M54 66 Q60 58 66 66" />
              </g>
            ) : sleep ? (
              <g stroke={INK} strokeWidth="3.5" strokeLinecap="round">
                <path d="M34 64 L46 64" />
                <path d="M54 64 L66 64" />
              </g>
            ) : (
              <g className={surprised ? undefined : 'eyes'} fill={INK}>
                <circle cx="40" cy="62" r={surprised ? 5 : 3.8} />
                <circle cx="60" cy="62" r={surprised ? 5 : 3.8} />
              </g>
            )}
            {surprised && <ellipse cx="50" cy="78" rx="3.5" ry="4.5" fill={INK} />}
            {/* 부가 연출 */}
            {mood === 'idle' && (
              <text className="note" x="86" y="28" fill={INK}>♪</text>
            )}
            {sleep && (
              <g>
                <text className="zzz" x="74" y="22" fontSize="14" fill={INK}>z</text>
                <text className="zzz" x="82" y="12" fontSize="10" fill={INK} style={{ animationDelay: '.8s' }}>Z</text>
              </g>
            )}
            {happy && (
              <g fill="#E5484D">
                <text className="heart" x="70" y="22" fontSize="16">♥</text>
                <text className="heart" x="18" y="26" fontSize="12" style={{ animationDelay: '.6s' }}>♥</text>
              </g>
            )}
          </g>
        </svg>
        {children}
      </div>
    </div>
  )
}
