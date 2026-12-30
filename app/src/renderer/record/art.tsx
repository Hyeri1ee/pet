// Figma Assets 의 아이콘·답 카드 그림. 도형 값은 shared-ui/figmaArt.ts 에 있다.
import type { Letter } from '../../shared/letterBank'
import type { Level } from '../../shared/types'
import { GhostFace, type Face } from '../ghost/Ghost'
import { FAVICON, NOTES, OPTIONS, type Shape } from '../shared-ui/figmaArt'
import { Shapes } from '../shared-ui/Shapes'

export type NoteKind = keyof typeof NOTES

/** Figma NoteIcon: 접은 쪽지 · 편지 봉투 · 책갈피 꽂힌 일기장 */
export function NoteIcon({ kind, size = 32 }: { kind: NoteKind; size?: number }): JSX.Element {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{ display: 'block', flex: 'none' }}><Shapes list={NOTES[kind]} /></svg>
}

export function Favicon({ size = 28 }: { size?: number }): JSX.Element {
  return <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden style={{ display: 'block' }}><Shapes list={FAVICON} /></svg>
}

/** Figma Icon: 24 틀을 20 으로 줄여 쓰고 선은 2 를 유지한다 */
export function Icon({ name }: { name: 'x' | 'prev' | 'next' }): JSX.Element {
  const d = { x: 'M18 6L6 18M6 6L18 18', prev: 'M15 18L9 12L15 6', next: 'M9 18L15 12L9 6' }[name]
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export const LEVEL_FACE: Record<Level, Face> = { 5: 'happy', 4: 'smile', 3: 'default', 2: 'tired', 1: 'sad' }

const Picture = ({ list }: { list: Shape[] }): JSX.Element => (
  <svg width="52" height="48" viewBox="0 0 52 48" aria-hidden style={{ display: 'block', overflow: 'visible' }}><Shapes list={list} /></svg>
)

export function OptionArt({ letter, index }: { letter: Letter; index: number }): JSX.Element {
  if (letter.format === 'weather') return <Picture list={OPTIONS.weather[index]} />
  if (letter.format === 'time') return <Picture list={OPTIONS.time[index]} />
  if (letter.text.includes('접시')) return <Picture list={OPTIONS.plate[index]} />
  return <GhostFace face={LEVEL_FACE[letter.options[index].level]} size={52} />
}
