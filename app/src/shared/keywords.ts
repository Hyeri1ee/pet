import type { KeywordResult, Level } from './types'

interface Entry { words: string[]; kw: string; score: Level }
const DICT: Entry[] = [
  { words: ['야근', '철야'], kw: '야근', score: 1 },
  { words: ['칼퇴'], kw: '칼퇴', score: 5 },
  { words: ['퇴근'], kw: '퇴근', score: 4 },
  { words: ['회의', '미팅'], kw: '회의', score: 2 },
  { words: ['피곤', '졸려', '졸림', '지쳐', '지침', '힘들'], kw: '피곤', score: 2 },
  { words: ['뿌듯', '보람'], kw: '뿌듯', score: 5 },
  { words: ['점심', '맛점', '밥'], kw: '점심', score: 4 },
  { words: ['스트레스', '짜증', '화나', '빡'], kw: '스트레스', score: 1 },
  { words: ['월요일'], kw: '월요일', score: 2 },
  { words: ['금요일', '불금'], kw: '금요일', score: 5 },
  { words: ['상사', '팀장', '부장'], kw: '상사', score: 2 },
  { words: ['칭찬'], kw: '칭찬', score: 5 },
  { words: ['성공', '해냈', '끝냈', '완료'], kw: '성과', score: 5 },
  { words: ['실수', '버그', '장애', '에러'], kw: '실수', score: 1 },
  { words: ['보고'], kw: '보고', score: 2 },
  { words: ['커피'], kw: '커피', score: 4 },
  { words: ['평화', '여유', '한가'], kw: '여유', score: 5 },
  { words: ['바빴', '바쁘', '정신없', '폭주'], kw: '바쁨', score: 2 },
  { words: ['재밌', '즐거', '신나', '행복', '좋았', '좋아'], kw: '즐거움', score: 5 },
  { words: ['우울', '슬프', '외로', '싫'], kw: '우울', score: 1 },
  { words: ['무난', '그저그래', '평범', '보통'], kw: '보통', score: 3 }
]

function findHits(text: string): { kw: string; score: Level; pos: number }[] {
  const t = (text ?? '').replace(/\s+/g, '')
  const hits: { kw: string; score: Level; pos: number }[] = []
  for (const e of DICT) {
    let pos = -1
    for (const w of e.words) {
      const i = t.indexOf(w)
      if (i >= 0 && (pos < 0 || i < pos)) pos = i
    }
    if (pos >= 0) hits.push({ kw: e.kw, score: e.score, pos })
  }
  hits.sort((a, b) => a.pos - b.pos)
  return hits
}

export function extractKeywords(text: string): KeywordResult {
  const hits = findHits(text)
  const top = hits.slice(0, 3)
  if (hits.length === 0) return { keywords: [], level: 3 }
  const avg = hits.reduce((s, h) => s + h.score, 0) / hits.length
  return { keywords: top.map((h) => h.kw), level: Math.min(5, Math.max(1, Math.round(avg))) as Level }
}

/** 키워드 점수 차가 이 값 이상이면 좋은 말·나쁜 말이 섞인 것으로 본다 */
export const MIXED_SPREAD = 3

/**
 * 점수 판단이 애매한가? (애매할 때만 사용자에게 한 번 되묻는다)
 * - 분석 결과에 키워드가 하나도 없음
 * - 좋은 키워드와 나쁜 키워드가 섞여 점수 차가 큼 (예: 회의는 힘들었는데 칭찬받아 뿌듯)
 */
export function isAmbiguous(text: string, result: KeywordResult): boolean {
  if (result.keywords.length === 0) return true
  const scores = findHits(text).map((h) => h.score)
  if (scores.length < 2) return false
  return Math.max(...scores) - Math.min(...scores) >= MIXED_SPREAD
}
