import type { GhostMood } from '../../shared/types'
import { GHOST_RATIO } from '../../shared/ghostLayout'

export type VisualMood = Exclude<GhostMood, 'eat'>
export type Face = 'default' | 'smile' | 'happy' | 'sad' | 'tired' | 'sleep' | 'surprised'

interface Props {
  mood: VisualMood
  size?: number // px 너비
  facing?: 1 | -1
  expect?: boolean // 답할 질문이 있을 때
  children?: React.ReactNode
}

// Figma Ghost(200×160) 좌표를 보고 그린 값
const INK = '#1F1418'
const CREAM = '#FFF8EE'
const EYE = '#4A2420'
const BLUSH = '#F5C4C4'
const BODY = 'M100 27C62 27 38 58 29 95C24 112 21 124 21 135C21 151 32 157 45 156C56 155 63 151 69 147C77 158 88 163 100 163C112 163 123 158 131 147C137 151 144 155 155 156C168 157 179 151 179 135C179 124 176 112 171 95C162 58 138 27 100 27Z'

const line = { fill: 'none', stroke: EYE, strokeWidth: 4, strokeLinecap: 'round' } as const

function Expression({ face }: { face: Face }): JSX.Element {
  const eyes =
    face === 'sleep' ? (
      <g {...line}><path d="M74 85q7 6 14 0" /><path d="M112 85q7 6 14 0" /></g>
    ) : face === 'tired' ? (
      <g {...line}><path d="M75 86h12" /><path d="M113 86h12" /></g>
    ) : (
      <g className="eyes" fill={EYE}>
        <ellipse cx="81" cy="85" rx={face === 'surprised' ? 5 : 3.8} ry={face === 'surprised' ? 6 : 5} />
        <ellipse cx="119" cy="85" rx={face === 'surprised' ? 5 : 3.8} ry={face === 'surprised' ? 6 : 5} />
      </g>
    )
  return (
    <g>
      <ellipse cx="67" cy="96" rx="9.5" ry="6.5" fill={BLUSH} />
      <ellipse cx="133" cy="96" rx="9.5" ry="6.5" fill={BLUSH} />
      {eyes}
      {face === 'smile' && <path d="M93 93q7 7 14 0" {...line} />}
      {face === 'happy' && <path d="M90 92q10-4 20 0q-2 13-10 13t-10-13z" fill="#C9484F" stroke={EYE} strokeWidth="3.5" strokeLinejoin="round" />}
      {face === 'sad' && <path d="M93 100q7-7 14 0" {...line} />}
      {face === 'surprised' && <ellipse cx="100" cy="99" rx="5" ry="6" fill="#C9484F" stroke={EYE} strokeWidth="3" />}
    </g>
  )
}

/** 답 카드·대화에 쓰는 작은 얼굴(헤드셋 없음) */
export function GhostFace({ face = 'default', size = 36 }: { face?: Face; size?: number }): JSX.Element {
  return (
    <svg width={size} height={size * 0.92} viewBox="14 20 172 150" aria-hidden style={{ display: 'block', flex: 'none' }}>
      <path d={BODY} fill={CREAM} stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <Expression face={face} />
    </svg>
  )
}

const FACE: Record<VisualMood, Face> = { idle: 'default', walk: 'default', sleep: 'sleep', happy: 'smile', surprised: 'surprised' }

export function Ghost({ mood, size = 168, facing = 1, expect, children }: Props): JSX.Element {
  const face: Face = expect && (mood === 'idle' || mood === 'walk') ? 'happy' : FACE[mood]
  const height = size * GHOST_RATIO
  return (
    <div className={`ghost-box mood-${mood}`} style={{ width: size, height }}>
      <div className="g-float" style={{ width: '100%', height: '100%' }}>
        <svg viewBox="0 0 200 166" width={size} height={height}>
          <g className="ghost-flip" style={{ transform: `scaleX(${facing})`, transformOrigin: '100px 90px' }}>
            <path d={BODY} fill={CREAM} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
            <path d="M36 66C44 26 70 9 100 9s56 17 64 57" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" />
            <path d="M36 66C44 26 70 9 100 9s56 17 64 57" fill="none" stroke="#3B3034" strokeWidth="6" strokeLinecap="round" />
            {[{ x: 33, r: 20, h: 27 }, { x: 167, r: -20, h: 173 }].map((e) => (
              <g key={e.x}>
                <rect x={e.x - 12} y="50" width="24" height="42" rx="11" fill="#3B3034" stroke={INK} strokeWidth="5" transform={`rotate(${e.r} ${e.x} 71)`} />
                <path d={`M${e.h} 62l-3 10`} stroke="#8A7E82" strokeWidth="4" strokeLinecap="round" />
              </g>
            ))}
            <Expression face={face} />
          </g>
          {mood === 'idle' && (
            <path className="note" d="M172 34V14l16-4v19m-16 5a5 4 0 1 1-1-1m17-4a5 4 0 1 1-1-1" fill="#8CC8F5" stroke="#3D82C4" strokeWidth="3.5" strokeLinejoin="round" />
          )}
          {mood === 'sleep' && (
            <g fill="#A79BE0" fontWeight="800">
              <text className="zzz" x="162" y="34" fontSize="28">Z</text>
              <text className="zzz" x="180" y="16" fontSize="20" style={{ animationDelay: '.8s' }}>Z</text>
            </g>
          )}
          {mood === 'happy' && (
            <path className="heart" d="M176 38c-14-9-16-22-7-23 4 0 6 3 7 5 1-2 3-5 7-5 9 1 7 14-7 23z" fill="#FFB7C0" stroke="#D0576B" strokeWidth="3.5" strokeLinejoin="round" />
          )}
          {expect && (mood === 'idle' || mood === 'walk') && (
            <g stroke="#D08A1C" strokeWidth="6" strokeLinecap="round"><path d="M165 22l5-13M176 31l11-10M181 45l13-3" /></g>
          )}
        </svg>
        {children}
      </div>
    </div>
  )
}
