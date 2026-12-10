import { LEVEL_COLORS, type Level } from './types'

/** UI 버튼 순서: 저장값 1=매우 나쁨 … 5=매우 좋음 (버튼은 좋음→나쁨 순으로 표시) */
export const EMOJIS: string[] = ['😡', '😟', '😐', '🙂', '😄']

export function emojiToLevel(n: number): Level {
  const v = Math.round(Number(n))
  if (!Number.isFinite(v)) return 3
  return Math.min(5, Math.max(1, v)) as Level
}

export function levelColor(l: Level): string {
  return LEVEL_COLORS[l]
}
