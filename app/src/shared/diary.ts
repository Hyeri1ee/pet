// 이번 달의 일기(장기 지표): 달마다 정해 둔 첫 질문 1개 + 유령이 최대 2번 되묻기. Figma M-1~M-4.
import type { KeywordResult, Level } from './types'
import { extractKeywords } from './keywords'

export interface DiaryQuestion { topic: string; symbol: string; text: string }
/** index = 달(0 = 1월) */
export const DIARIES: DiaryQuestion[] = [
  { topic: '다짐', symbol: '씨앗 봉투', text: '올해가 끝날 때, 회사에서 어떤 모습이면 좋겠어?' },
  { topic: '연봉', symbol: '금화', text: '지금 받는 보상, 네가 하는 일에 걸맞다고 느껴?' },
  { topic: '인간관계', symbol: '동료', text: '요즘 회사에서 마음 편히 얘기할 수 있는 사람이 있어?' },
  { topic: '성장', symbol: '새싹', text: '작년의 너는 못 했는데 지금은 하는 일이 있어?' },
  { topic: '워라밸', symbol: '저울', text: '퇴근하고 나서도 너로 지낼 힘이 남아 있어?' },
  { topic: '중간 점검', symbol: '모래시계', text: '1월에 바랐던 모습, 지금 얼마나 가까워졌어?' },
  { topic: '복지', symbol: '우산', text: '회사가 너를 챙겨준다고 느낀 적 있어?' },
  { topic: '조직문화', symbol: '나침반', text: '우리 회사 일하는 방식, 너랑 잘 맞아?' },
  { topic: '일의 의미', symbol: '책갈피', text: '올해 한 일 중에 오래 기억하고 싶은 게 있어?' },
  { topic: '인정·승진', symbol: '계단', text: '네가 잘한 일, 회사가 제대로 알아주고 있어?' },
  { topic: '안정성', symbol: '등대', text: '내년 이맘때도 여기 있는 너를 상상하면 어때?' },
  { topic: '마무리', symbol: '별', text: '올해의 너에게 한마디 해준다면?' }
]

export const MAX_TURNS = 3
export const DIARY_MAX_CHARS = 40

export interface FollowUp { type: 'reason' | 'degree'; text: string }
export interface DiaryTurn { question: string; type: 'first' | 'reason' | 'degree'; answer: string }
export interface DiaryAnalysis extends KeywordResult {
  hasReason: boolean
  hasDegree: boolean
  nextQuestion: FollowUp | null
}

const REASON = /(때문|라서|해서|어서|아서|니까|덕분|는데|그래서|왜냐)/
const DEGREE = /(\d|조금|약간|살짝|많이|너무|완전|매우|진짜|정말|전혀|별로|꽤|엄청|아주)/

/** AI 가 없을 때(로컬 모드)의 단순 판단 */
export function analyzeLocal(answers: string[]): DiaryAnalysis {
  const all = answers.join(' ')
  const hasReason = REASON.test(all)
  const hasDegree = DEGREE.test(all)
  const nextQuestion: FollowUp | null = !hasReason
    ? { type: 'reason', text: '어떤 점이 제일 크게 남았어?' }
    : !hasDegree
      ? { type: 'degree', text: '그 마음은 어느 정도야?' }
      : null
  return { ...extractKeywords(all), hasReason, hasDegree, nextQuestion }
}

/** 다음에 물을 질문. null 이면 대화를 끝낸다 */
export function nextTurn(a: DiaryAnalysis, turnsDone: number): FollowUp | null {
  if (turnsDone >= MAX_TURNS || (a.hasReason && a.hasDegree)) return null
  return a.nextQuestion
}

/** 대화 전체의 색: 마지막으로 분석에 성공한 값, 하나도 없으면 보통 */
export const diaryLevel = (levels: Level[]): Level => levels[levels.length - 1] ?? 3

export const degreeAnswer = (percent: number): string => `${Math.round(percent)}%`
