// Figma 아이콘·답 카드 그림을 보고 직접 그린 것. SVG 파일은 내려받지 않았다.
import type { Letter } from '../../shared/letterBank'
import type { Level } from '../../shared/types'
import { GhostFace, type Face } from '../ghost/Ghost'

const INK = '#1F1418'
const YELLOW = '#FFD45C'
const stroke = { stroke: INK, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

export type NoteKind = 'today' | 'short' | 'long'
export function NoteIcon({ kind, size = 22 }: { kind: NoteKind; size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: 'block', flex: 'none' }}>
      {kind === 'today' && (
        // 접은 쪽지: 네모 쪽지를 비스듬히 접은 모양
        <g {...stroke} fill="#fff"><path d="M4 7l13-4 3 14-13 4z" /><path d="M4 7l9 6 4-10M13 13l-6 8" fill="none" /><path d="M13 13l7 4-13 4z" fill={YELLOW} /></g>
      )}
      {kind === 'short' && (
        <g {...stroke} fill="#fff"><rect x="2.500" y="5" width="19" height="14" rx="2.500" /><path d="M3 7l9 6 9-6" fill="none" /><circle cx="12" cy="13" r="2.600" fill={YELLOW} /></g>
      )}
      {kind === 'long' && (
        <g {...stroke} fill="#fff"><path d="M6 3h13v18H7a2 2 0 0 1-2-2V4z" /><path d="M10 3v10l2.500-2 2.500 2V3" fill={YELLOW} /></g>
      )}
    </svg>
  )
}

export function Favicon({ size = 26 }: { size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden style={{ display: 'block' }}>
      <circle cx="128" cy="128" r="128" fill="#FFD65C" />
      <path d="M60 126C75 86 99 71 128 71s53 15 68 55C204 143 210 165 210 186C213 209 183 219 161 200C145 221 111 221 95 200C72 219 45 211 46 186C46 165 52 143 60 126Z" fill="#FFF8EE" stroke="#1F1418" strokeWidth="9" strokeLinejoin="round" />
      <path d="M50 128C52 76 82 42 128 42s76 34 78 86" fill="none" stroke="#1F1418" strokeWidth="14" />
      <rect x="32" y="117" width="35" height="52" rx="17" fill="#1F1418" />
      <rect x="189" y="117" width="35" height="52" rx="17" fill="#1F1418" />
      <ellipse cx="106.5" cy="139" rx="9" ry="11.5" fill="#1F1418" />
      <ellipse cx="149.5" cy="139" rx="9" ry="11.5" fill="#1F1418" />
      <ellipse cx="92.5" cy="165" rx="12" ry="9" fill="#F5A9A5" />
      <ellipse cx="163.5" cy="165" rx="12" ry="9" fill="#F5A9A5" />
    </svg>
  )
}

export function Icon({ name }: { name: 'x' | 'prev' | 'next' }): JSX.Element {
  const d = { x: 'M6 6l12 12M18 6L6 18', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7' }[name]
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export const LEVEL_FACE: Record<Level, Face> = { 5: 'happy', 4: 'smile', 3: 'default', 2: 'tired', 1: 'sad' }

const cloud = 'M9 26a6 6 0 0 1 1-12 8 8 0 0 1 15-1 6.500 6.500 0 0 1 1 13z'
function Weather({ i }: { i: number }): JSX.Element {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden {...stroke} fill="#fff">
      {i === 0 && <><circle cx="18" cy="18" r="7" fill={YELLOW} /><path d="M18 4v4M18 28v4M4 18h4M28 18h4M8 8l3 3M25 25l3 3M28 8l-3 3M11 25l-3 3" /></>}
      {i === 1 && <><circle cx="24" cy="12" r="6" fill={YELLOW} /><path d={cloud} /></>}
      {i === 2 && <><path d={cloud} transform="translate(0 -5)" fill="#DCE7F5" /><path d="M12 26l-2 5M19 26l-2 5M26 26l-2 5" stroke="#3D82C4" /></>}
      {i === 3 && <><path d={cloud} transform="translate(0 -5)" fill="#C9C6D6" /><path d="M19 20l-5 8h4l-2 6 7-9h-4l3-5z" fill={YELLOW} /></>}
    </svg>
  )
}

function Time({ i }: { i: number }): JSX.Element {
  const bg = ['#CFE3FB', '#FFD9A8', '#B4ADE0', '#5B5590'][i]
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...stroke}>
      <rect x="2" y="2" width="30" height="30" rx="7" fill={bg} />
      {i === 0 && <circle cx="17" cy="13" r="5" fill={YELLOW} />}
      {i === 1 && <path d="M10 24a7 7 0 0 1 14 0z" fill="#FF9E4F" />}
      {i >= 2 && <path d="M21 8a8 8 0 1 0 5 12 7 7 0 0 1-5-12z" fill={YELLOW} />}
      {i < 3 && <path d="M3 25h28" />}
    </svg>
  )
}

/** 접시에 담긴 양 0~4단계 */
function Plate({ i }: { i: number }): JSX.Element {
  const dots = [[17, 23], [11, 23], [23, 23], [14, 17], [20, 17], [17, 11], [5, 23], [29, 23], [11, 11], [17, 5]].slice(0, [0, 1, 3, 6, 10][i])
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...stroke}>
      <path d="M2 27q15 8 30 0z" fill="#fff" />
      {dots.map(([x, y], n) => <circle key={n} cx={x} cy={y} r="3.200" fill={YELLOW} />)}
    </svg>
  )
}

export function OptionArt({ letter, index }: { letter: Letter; index: number }): JSX.Element {
  if (letter.format === 'weather') return <Weather i={index} />
  if (letter.format === 'time') return <Time i={index} />
  if (letter.text.includes('접시')) return <Plate i={index} />
  return <GhostFace face={LEVEL_FACE[letter.options[index].level]} />
}
