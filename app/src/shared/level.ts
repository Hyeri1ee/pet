import { LEVEL_COLORS, type Level } from './types'

/** UI 버튼 순서: 1=아주 나쁨 … 5=아주 좋음 */
export const EMOJIS: string[] = ['😡', '😟', '😐', '🙂', '😄']

export function emojiToLevel(n: number): Level {
  const v = Math.round(Number(n))
  if (!Number.isFinite(v)) return 3
  return Math.min(5, Math.max(1, v)) as Level
}

export function levelColor(l: Level): string {
  return LEVEL_COLORS[l]
}
