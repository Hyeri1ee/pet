import { useCallback, useEffect, useRef, useState } from 'react'
import { emojiToLevel, EMOJIS } from '../../shared/level'
import { isAmbiguous } from '../../shared/keywords'
import { TODAY_EMOJI_Q, TODAY_ONELINE_Q } from '../../shared/questions'
import { LEVEL_COLORS, LEVEL_LABELS, type DuePlan, type Level } from '../../shared/types'
import { Bubble } from './Bubble'
import { OrbInsert } from './OrbInsert'

type Phase =
  | { t: 'none' }
  | { t: 'ask' }
  | { t: 'making' } // "구슬을 만들고 있어!"
  | { t: 'result'; text: string }
  | { t: 'confirm'; preset: Level } // 점수가 애매할 때 한 번 되묻기
  | { t: 'orb' }
  | { t: 'fail' } // 키워드 추출 실패 → 안내 후 다시 입력

interface Props {
  onBusy: (b: boolean) => void
  setOffset: (x: number) => void
  setHeld: (c: string | null) => void
  askSignal: number // onAskTime 마다 증가
}

// 버튼은 디자인대로 '매우 좋음 → 매우 나쁨' 순서로 보여준다 (저장값은 1=나쁨 … 5=좋음 그대로)
const BUTTON_ORDER = [5, 4, 3, 2, 1]

const dayKey = (): string => new Date().toDateString()

export function QuestionFlow({ onBusy, setOffset, setHeld, askSignal }: Props): JSX.Element | null {
  const [due, setDue] = useState<DuePlan | null>(null)
  const [phase, setPhase] = useState<Phase>({ t: 'none' })
  const [text, setText] = useState('')
  const answer = useRef<{ answer: string; keywords: string[]; level: Level } | null>(null)
  const [recorded, setRecorded] = useState<Level | null>(null) // 편지·일기 창에서 이미 저장한 구슬
  const today = useRef(dayKey())
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number): void => { timers.current.push(window.setTimeout(fn, ms)) }

  const refresh = useCallback(() => { void window.api.getDue().then(setDue) }, [])
  useEffect(refresh, [refresh, askSignal])
  // 편지·일기 창이 닫히면 남은 아이콘을 다시 확인, 답을 저장했으면 구슬을 넣는다
  useEffect(() => window.api.onDueChanged(refresh), [refresh])
  const phaseRef = useRef<Phase['t']>('none')
  useEffect(() => window.api.onOrb((level) => {
    // 오늘의 질문이 구슬을 만드는 중이면 연출을 겹치지 않는다(저장은 이미 끝났다)
    if (phaseRef.current !== 'none' && phaseRef.current !== 'ask') { refresh(); return }
    setRecorded(level)
    setPhase({ t: 'orb' })
  }), [refresh])
  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  // 자정이 지나면 아이콘 제거
  useEffect(() => {
    const id = window.setInterval(() => {
      if (dayKey() !== today.current) {
        today.current = dayKey()
        setDue(null)
        setPhase((p) => (p.t === 'orb' || p.t === 'making' ? p : { t: 'none' }))
        refresh()
      }
    }, 30_000)
    return () => window.clearInterval(id)
  }, [refresh])

  useEffect(() => { phaseRef.current = phase.t; onBusy(phase.t !== 'none') }, [phase.t, onBusy])

  const todayDue = due?.today?.due ? due.today : null
  const format = todayDue?.format ?? 'emoji'
  const question = todayDue?.question || (format === 'emoji' ? TODAY_EMOJI_Q : TODAY_ONELINE_Q)

  const startMaking = (ans: string, keywords: string[], level: Level): void => {
    answer.current = { answer: ans, keywords, level }
    setPhase({ t: 'orb' })
  }

  const pickEmoji = (n: number): void => {
    startMaking(String(n), [], emojiToLevel(n))
  }

  const sendOneLine = async (): Promise<void> => {
    const v = text.trim()
    if (!v) return
    setPhase({ t: 'making' })
    let r: { keywords: string[]; level: Level }
    try {
      r = await window.api.extractKeywords(v)
    } catch {
      setPhase({ t: 'fail' })
      later(() => setPhase((p) => (p.t === 'fail' ? { t: 'ask' } : p)), 2600) // 입력은 그대로 두고 다시 시도
      return
    }
    answer.current = { answer: v, keywords: r.keywords, level: r.level }
    if (isAmbiguous(v, r)) {
      setPhase({ t: 'confirm', preset: r.level })
      return
    }
    const kw = r.keywords.length ? `${r.keywords.join(', ')}…\n` : ''
    setPhase({ t: 'result', text: `${kw}오늘의 구슬은 '${LEVEL_LABELS[r.level]}'이구나` })
    later(() => setPhase({ t: 'orb' }), 2600)
  }

  const confirmLevel = (level: Level): void => {
    if (answer.current) answer.current = { ...answer.current, level }
    setPhase({ t: 'orb' })
  }

  const finish = (): void => {
    const a = answer.current
    answer.current = null
    setPhase({ t: 'none' })
    if (recorded !== null) {
      setRecorded(null)
      refresh()
      return // 저장은 편지·일기 창에서 끝났고, 오늘 질문에 쓰던 글은 남긴다
    }
    setText('')
    if (a) {
      void window.api.submitAnswer({ kind: 'today', question, answer: a.answer, keywords: a.keywords, level: a.level, deliveryId: todayDue?.deliveryId }).finally(refresh)
    }
  }

  const clickLetter = (): void => {
    if (todayDue) setPhase({ t: 'ask' })
    else if (due?.short?.due) window.api.openRecord('short')
    else if (due?.long?.due) window.api.openRecord('long')
  }

  // 닫기·나중에 할래: 기록 없이 카드만 닫고 ✉️ 아이콘은 남긴다 (입력 중이던 글은 유지)
  const closeAsk = (): void => setPhase({ t: 'none' })

  // 머리 위 아이콘: 오늘 → 단기 → 장기 순으로 앞에 나오고, 남은 개수만큼 겹쳐 쌓는다(최대 3장, 숫자는 실제 개수)
  const pending = [
    todayDue ? '✉️' : null,
    due?.short?.due ? '📜' : null,
    due?.long?.due ? '📖' : null
  ].filter((x): x is string => !!x)
  const showIcon = phase.t === 'none' && pending.length > 0

  return (
    <>
      {showIcon && (
        <div className="letter" data-hit onClick={clickLetter} title="질문이 도착했어요" role="button">
          {pending.length > 2 && <span className="layer l3" />}
          {pending.length > 1 && <span className="layer l2" />}
          <span className="front">{pending[0]}</span>
          {pending.length > 1 && <span className="badge">{pending.length}</span>}
        </div>
      )}
      {phase.t === 'ask' && (
        <Bubble>
          <button className="close" aria-label="닫기" onClick={closeAsk}>✕</button>
          <div className="title">오늘의 질문</div>
          <div className="q">{question}</div>
          {format === 'emoji' ? (
            <>
              <div className="choices">
                {BUTTON_ORDER.map((n) => (
                  <button key={n} className="choice" title={`${EMOJIS[n - 1]} ${LEVEL_LABELS[emojiToLevel(n)]}`} onClick={() => pickEmoji(n)}>{EMOJIS[n - 1]}</button>
                ))}
              </div>
              <div className="caption"><span>{LEVEL_LABELS[5]}</span><span>{LEVEL_LABELS[1]}</span></div>
            </>
          ) : (
            <div className="row">
              <input
                autoFocus maxLength={40} value={text} placeholder="예: 회의만 하다 끝난 날"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void sendOneLine() }}
              />
              <button disabled={!text.trim()} onClick={() => void sendOneLine()}>보내기</button>
            </div>
          )}
          <button className="later" onClick={closeAsk}>나중에 할래</button>
        </Bubble>
      )}
      {phase.t === 'making' && <Bubble>구슬을 만들고 있어!</Bubble>}
      {phase.t === 'confirm' && (
        <Bubble>
          <div className="q">오늘 구슬이 '{LEVEL_LABELS[phase.preset]}' 맞아?</div>
          <div className="choices">
            {BUTTON_ORDER.map((n) => (
              <button key={n} className={'choice' + (n === phase.preset ? ' on' : '')} title={`${EMOJIS[n - 1]} ${LEVEL_LABELS[emojiToLevel(n)]}`} onClick={() => confirmLevel(emojiToLevel(n))}>{EMOJIS[n - 1]}</button>
            ))}
          </div>
        </Bubble>
      )}
      {phase.t === 'result' && <Bubble>{phase.text}</Bubble>}
      {phase.t === 'fail' && <Bubble>잠깐 문제가 생겼어. 다시 한 번 보내줄래?</Bubble>}
      {phase.t === 'orb' && (answer.current || recorded !== null) && (
        <OrbInsert color={LEVEL_COLORS[recorded ?? answer.current!.level]} setOffset={setOffset} setHeld={setHeld} onDone={finish} />
      )}
    </>
  )
}
