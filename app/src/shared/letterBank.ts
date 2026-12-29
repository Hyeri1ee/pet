// 이번 주의 편지(단기 지표) 질문 42개. 출처: 노션 "단기지표/장기지표" 문서, 답변 화면은 Figma W-1~W-5.
// level 은 5 = 좋은 상태. 좋고 나쁜 방향은 질문마다 다르므로 선택지마다 직접 적는다.
import type { Level } from './types'

export type LetterFormat = 'scale5' | 'choice5' | 'battery' | 'weather' | 'time'
export interface LetterOption { label: string; level: Level }
export interface Letter {
  category: string
  topic: string | null // 선반 주제별 묶음. null = 달력에서만
  text: string
  format: LetterFormat
  options: LetterOption[] // battery 는 []
  ends?: [string, string] // scale5 양끝 글
}

export const TOPICS = ['워라밸', '안정성', '인간관계', '일의 의미', '조직문화', '성장', '인정·승진'] as const
type Topic = (typeof TOPICS)[number] | null

const opts = (labels: string[], levels: number[]): LetterOption[] =>
  labels.map((label, i) => ({ label, level: levels[i] as Level }))
const UP = [1, 2, 3, 4, 5]
const DOWN = [5, 4, 3, 2, 1]

type Maker = (category: string) => Letter
const scale = (topic: Topic, text: string, lo: string, hi: string, levels: number[]): Maker => (category) => ({
  category, topic, text, format: 'scale5', ends: [lo, hi], options: opts(['1', '2', '3', '4', '5'], levels)
})
const choice = (topic: Topic, text: string, labels: string[], levels: number[]): Maker => (category) => ({
  category, topic, text, format: 'choice5', options: opts(labels, levels)
})
const battery = (topic: Topic, text: string): Maker => (category) => ({ category, topic, text, format: 'battery', options: [] })
const weather = (topic: Topic, text: string): Maker => (category) => ({
  category, topic, text, format: 'weather', options: opts(['맑음', '구름 조금', '비', '천둥번개'], [5, 4, 2, 1])
})
const time = (topic: Topic, text: string, first = '정시'): Maker => (category) => ({
  category, topic, text, format: 'time', options: opts([first, '30분까지', '1시간까지', '1시간 넘게'], [5, 4, 2, 1])
})

const COUNTS = ['0번', '1번', '2~3번', '4~5번', '셀 수 없음']

const GROUPS: [string, Maker[]][] = [
  ['퇴사 충동', [
    scale('안정성', '오늘 회사를 그만두고 싶다는 생각이 얼마나 들었나요?', '전혀', '하루 종일', DOWN),
    choice('안정성', '오늘 사직서가 머릿속에 몇 번 떠올랐나요?', COUNTS, DOWN),
    scale('안정성', '내일도 출근하는 내 모습, 괜찮게 그려지나요?', '전혀', '아주 괜찮음', UP),
    choice('안정성', '오늘 내 퇴사 온도는?', ['꽁꽁', '미지근', '따뜻', '뜨거움', '펄펄'], DOWN),
    choice('안정성', '지금 당장 그만둘 수 있다면?', ['절대 안 함', '고민만', '반반', '아마 그만둠', '바로 그만둠'], DOWN),
    scale('조직문화', '오늘 이 회사를 친구에게 추천할 수 있나요?', '절대', '적극 추천', UP)
  ]],
  ['업무 스트레스', [
    weather(null, '오늘 내 마음의 날씨는?'),
    scale(null, '오늘 업무로 받은 스트레스는 어느 정도였나요?', '거의 없음', '폭발 직전', DOWN),
    choice(null, '오늘 한숨은 몇 번 쉬었나요?', ['0번', '1~2번', '3~5번', '6~10번', '셀 수 없음'], DOWN),
    choice(null, '오늘 스트레스의 주범은?', ['마감', '사람', '회의', '예상 못 한 일', '없음'], [2, 2, 2, 2, 5]),
    choice(null, '오늘 몸이 보낸 신호는?', ['없음', '어깨 뭉침', '두통', '소화 불량', '전부 다'], [5, 3, 2, 2, 1]),
    scale('워라밸', '오늘 업무 중 마음 편히 숨 돌린 순간이 있었나요?', '전혀', '자주', UP)
  ]],
  ['업무량', [
    scale(null, '오늘 업무량은 감당할 수 있는 수준이었나요?', '전혀', '충분히', UP),
    choice(null, '오늘 일의 양을 접시에 담는다면?', ['텅 빔', '여유', '딱 맞음', '넘침', '쏟아짐'], [4, 5, 4, 2, 1]),
    battery(null, '오늘 할 일 목록, 얼마나 지웠나요?'),
    choice('조직문화', '오늘 갑자기 끼어든 일은 몇 개였나요?', ['0개', '1개', '2개', '3~4개', '5개 이상'], DOWN),
    choice('워라밸', '오늘 점심시간은 어땠나요?', ['온전히 쉼', '조금 늦게', '급하게 먹음', '자리에서 먹음', '못 먹음'], DOWN),
    scale('조직문화', '오늘 회의 때문에 내 일을 못 한 정도는?', '전혀', '회의만 함', DOWN)
  ]],
  ['야근·초과근무', [
    time('워라밸', '어제 예정보다 얼마나 늦게 퇴근했나요?'),
    time('워라밸', '어제 퇴근 후 업무 연락에 쓴 시간은?', '없음'),
    time('워라밸', '어제 일을 집에 가져갔나요?', '없음'),
    choice('워라밸', '어제 늦게 퇴근한 이유는?', ['정시 퇴근', '업무량', '갑작스런 요청', '눈치', '회의'], [5, 2, 2, 1, 2]),
    choice('워라밸', '이번 주 초과근무, 지금까지 몇 번이었나요?', ['0번', '1번', '2번', '3번', '4번 이상'], DOWN),
    scale('워라밸', "어제 퇴근하고 바로 '퇴근한 기분'이 들었나요?", '전혀', '완전히', UP)
  ]],
  ['감정 소모', [
    battery(null, '지금 마음 배터리는 몇 % 남았나요?'),
    scale(null, '오늘 직장에서 감정적으로 얼마나 지쳤나요?', '멀쩡함', '완전 방전', DOWN),
    choice('인간관계', '오늘 표정 관리가 필요했던 순간은 몇 번이었나요?', COUNTS, DOWN),
    scale('인간관계', '오늘 누군가의 말에 마음이 상한 정도는?', '전혀', '많이', DOWN),
    choice('인간관계', '오늘 내 감정을 가장 많이 쓰게 한 사람은?', ['상사', '동료', '고객·거래처', '타 부서', '없음'], [2, 2, 2, 2, 5]),
    choice('인간관계', '오늘 회사에서 웃은 횟수는?', COUNTS, UP)
  ]],
  ['성취감', [
    scale('일의 의미', '오늘 업무를 마치고 얼마나 뿌듯했나요?', '전혀', '아주 뿌듯', UP),
    scale('일의 의미', '오늘의 나에게 별점을 준다면?', '별 1개', '별 5개', UP),
    choice('일의 의미', '오늘 가장 뿌듯했던 건?', ['일을 끝냄', '칭찬받음', '문제 해결', '새로 배움', '딱히 없음'], [4, 5, 5, 5, 2]),
    scale('일의 의미', '오늘 한 일이 의미 있다고 느꼈나요?', '전혀', '매우', UP),
    battery('성장', '오늘 내 실력이 쓰인 정도는?'),
    choice('인정·승진', '오늘 누군가에게 고맙다는 말을 들은 횟수는?', ['0번', '1번', '2번', '3번', '4번 이상'], UP)
  ]],
  ['회복 상태', [
    scale('워라밸', '어제 퇴근 후에도 일 생각이 얼마나 났나요?', '전혀', '잠들 때까지', DOWN),
    battery('워라밸', '오늘 아침 출근 전 에너지는?'),
    choice('워라밸', '어제 저녁, 나를 위해 쓴 시간은?', ['없음', '30분 미만', '1시간', '2시간', '3시간 이상'], UP),
    scale('워라밸', '어젯밤 잠은 잘 잤나요?', '뒤척임', '푹 잠', UP),
    weather('워라밸', '오늘 아침 출근길 기분은?'),
    choice('워라밸', '어제 퇴근 후 나를 회복시킨 건?', ['운동', '취미', '사람 만남', '그냥 누워 있기', '회복 못 함'], [5, 5, 5, 3, 1])
  ]]
]

/** 주마다 분류가 돌아가도록 섞은 순서: 분류1의 1번, 분류2의 1번 … 분류1의 2번 … */
export const LETTERS: Letter[] = Array.from({ length: 6 }, (_, i) => GROUPS.map(([category, makers]) => makers[i](category))).flat()

export const batteryLevel = (percent: number): Level => (Math.min(4, Math.floor(Math.max(0, percent) / 20)) + 1) as Level

export const letterByText = (text: string): Letter | undefined => LETTERS.find((q) => q.text === text)
