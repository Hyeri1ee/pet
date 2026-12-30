import type { GhostMood } from '../../shared/types'
import { GHOST_RATIO } from '../../shared/ghostLayout'
import { FACES, GHOST, SMALL_FACES, THREE_QUARTER, type Shape } from '../shared-ui/figmaArt'
import { Shapes } from '../shared-ui/Shapes'

export type VisualMood = Exclude<GhostMood, 'eat'>
export type Face = keyof typeof SMALL_FACES

interface Props {
  mood: VisualMood
  size?: number // px 너비
  facing?: 1 | -1
  expect?: boolean // 답하기 창이 열려 있을 때
  children?: React.ReactNode
}

/** Figma GhostFace: 답 카드·대화에 쓰는 작은 얼굴(헤드셋 없음) */
export function GhostFace({ face = 'default', size = 36 }: { face?: Face; size?: number }): JSX.Element {
  return (
    <svg width={size} height={(size * 59) / 64} viewBox="0 0 64 59" aria-hidden style={{ display: 'block', flex: 'none', overflow: 'visible' }}>
      <Shapes list={SMALL_FACES[face]} />
    </svg>
  )
}

const FACE: Record<VisualMood, keyof typeof FACES> = { idle: 'default', walk: 'default', sleep: 'sleep', happy: 'shy', surprised: 'surprised' }
const LINE = 1.1 // 앱의 유령(68~100px)은 Figma md(100) 선 두께를 쓴다: lg 의 1.1배
const FX_CLASS: Partial<Record<VisualMood, string>> = { idle: 'note', sleep: 'zzz', happy: 'heart' }

/** 눈과 깜빡임 */
const Eyes = ({ eyes, lids }: { eyes: Shape[]; lids: Shape[] }): JSX.Element => (
  <>
    <g className="eyes"><Shapes list={eyes} /></g>
    <g className="lids"><Shapes list={lids} line={LINE} /></g>
  </>
)

/** Figma GhostTurn 반측면: 돌아다닐 때 가는 쪽을 본다 */
const Walking = (): JSX.Element => (
  <>
    <Shapes list={THREE_QUARTER.back} line={LINE} />
    <Shapes list={THREE_QUARTER.body} line={LINE} />
    <Shapes list={THREE_QUARTER.cheeks} />
    <Eyes eyes={THREE_QUARTER.eyes} lids={THREE_QUARTER.lids} />
    <Shapes list={THREE_QUARTER.headset} line={LINE} />
  </>
)

/** Figma Ghost: 몸 → 볼·눈·입 → 헤드셋, 머리 옆 효과는 뒤집히지 않게 따로 */
export function Ghost({ mood, size = 168, facing = 1, expect, children }: Props): JSX.Element {
  const waiting = expect && mood === 'idle'
  const face = waiting ? 'expect' : FACE[mood]
  const { cheeks, eyes, face: features, fx } = FACES[face]
  const blinks = eyes.length > 0 && face !== 'surprised'
  const effects = !waiting && mood === 'idle' ? FACES.smile.fx : fx // 평소에는 헤드셋에서 음표가 떠오른다
  const height = size * GHOST_RATIO
  return (
    <div className={`ghost-box mood-${mood}`} style={{ width: size, height, '--dir': facing } as React.CSSProperties}>
      <div className="g-shadow" />
      <div className="g-float" style={{ width: '100%', height: '100%' }}>
        <svg viewBox="0 0 200 166" width={size} height={height}>
          <g className="ghost-flip" style={{ transform: `scaleX(${facing})`, transformOrigin: '100px 90px' }}>
            {mood === 'walk' ? <Walking /> : (
              <>
                <Shapes list={GHOST.body} line={LINE} />
                <Shapes list={cheeks} />
                {blinks ? <Eyes eyes={eyes} lids={FACES.blink.face} /> : <Shapes list={eyes} />}
                <Shapes list={features} line={LINE} />
                <Shapes list={GHOST.headset} line={LINE} />
              </>
            )}
          </g>
          {effects.map((s, i) => (
            <g key={i} className={waiting ? undefined : FX_CLASS[mood]} style={i ? { animationDelay: `${i * 0.8}s` } : undefined}><Shapes list={[s]} /></g>
          ))}
        </svg>
        {children}
      </div>
    </div>
  )
}
