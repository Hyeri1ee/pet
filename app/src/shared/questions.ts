import { LETTERS } from './letterBank'
import { DIARIES } from './diary'

export const TODAY_EMOJI_Q = '오늘 회사생활 어땠어?'
export const TODAY_ONELINE_Q = '오늘 회사를 한 줄로 말하면?'
export const SHORT_QUESTIONS: string[] = LETTERS.map((q) => q.text)
export const LONG_QUESTIONS: string[] = DIARIES.map((q) => q.text)
