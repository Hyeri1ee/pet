export type Situation =
  | 'firstRun' | 'morning' | 'beforeLunch' | 'afternoon' | 'beforeLeave' | 'lateNight'
  | 'click' | 'wake' | 'question' | 'random' | 'return' | 'bye' | 'pet'

const LINES: Record<Situation, string[]> = {
  firstRun: ['안녕! 나는 {name}(이)야. 앞으로 잘 부탁해!', '처음 뵙겠습니다, {name}예요. 같이 일해요!'],
  morning: ['좋은 아침! 오늘도 힘내자.', '{name}(이)가 출근 응원할게!', '커피 한 잔 하고 시작할까?'],
  beforeLunch: ['슬슬 점심 생각나지 않아?', '배고프다... 오늘 점심 뭐 먹지?', '조금만 더 하면 점심시간이야!'],
  afternoon: ['오후엔 졸리지... 스트레칭 한번 해봐.', '물 한 잔 마시고 가자.', '조금만 버티면 퇴근이야.'],
  beforeLeave: ['퇴근이 코앞이야!', '오늘 하루 수고 많았어.', '정리하고 칼퇴 가보자!'],
  lateNight: ['아직도 일해? 이제 좀 쉬어.', '늦었어, 푹 자야 해.', '오늘도 고생 많았어. 얼른 쉬자.'],
  click: ['앗, 깜짝이야!', '왜 불렀어?', '{name}(이)야~ 무슨 일이야?', '헤헤, 간지러워!'],
  wake: ['으음... 졸다 깼네.', '앗, 잠깐 졸았다!', '어... 나 안 잤어!'],
  question: ['질문이 도착했어!', '잠깐, 물어볼 게 있어!', '편지가 왔어, 확인해볼래?'],
  random: ['오늘 뭐 하고 있어?', '{name}(이)는 여기 있어.', '잠깐 쉬어가도 좋아.', '허리 한번 펴볼까?', '음악 듣는 중이야~'],
  return: ['돌아왔구나! 보고 싶었어.', '어서 와, 기다렸어!', '왔어? 반가워!'],
  bye: ['내일 또 보자!', '잘 가, 수고했어!', '안녕~ 또 만나!'],
  pet: ['기분 좋아~', '헤헤, 더 쓰다듬어줘!', '으음, 좋다...']
}

export function situationForTime(now: Date): Situation {
  const h = now.getHours()
  if (h >= 5 && h < 11) return 'morning'
  if (h === 11) return 'beforeLunch'
  if (h >= 12 && h < 17) return 'afternoon'
  if (h >= 17 && h < 20) return 'beforeLeave'
  return 'lateNight'
}

export function createSpeaker(opts?: { cooldownMs?: number; rng?: () => number }) {
  const cooldownMs = opts?.cooldownMs ?? 60_000
  const rng = opts?.rng ?? Math.random
  const RECENT = 3
  const history: { text: string; t: number }[] = []
  return {
    say(s: Situation, ctx: { name: string; now?: Date }): string {
      const now = (ctx.now ?? new Date()).getTime()
      const all = LINES[s].map((l) => l.replace(/\{name\}/g, ctx.name || '유령'))
      const recent = history.slice(-RECENT)
      let pool = all.filter(
        (l) => !recent.some((h) => h.text === l) && !history.some((h) => h.text === l && now - h.t < cooldownMs)
      )
      if (pool.length === 0) pool = all.filter((l) => history[history.length - 1]?.text !== l)
      if (pool.length === 0) pool = all
      const text = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
      history.push({ text, t: now })
      if (history.length > 30) history.shift()
      return text
    }
  }
}
