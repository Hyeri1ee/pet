import { useCallback, useEffect, useRef, useState } from 'react'
import { emojiToLevel, EMOJIS } from '../../shared/level'
import { isAmbiguous } from '../../shared/keywords'
import { TODAY_EMOJI_Q, TODAY_ONELINE_Q } from '../../shared/questions'
import { LEVEL_LABELS, type DuePlan, type Level } from '../../shared/types'
import { Bubble } from './Bubble'
import { GhostFace } from './Ghost'
import { Icon, LEVEL_FACE, NoteIcon } from '../record/art'
import { Orb } from '../shared-ui/Orb'
import { OrbInsert, type Made } from './OrbInsert'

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
  setHeld: (c: Made | null) => void
  cheer: (ms: number) => void
  askSignal: number // onAskTime 마다 증가
  setExpect: (v: boolean) => void // 답하기 창이 열려 있으면 유령이 기대하는 표정
}

// 버튼은 디자인대로 '매우 좋음 → 매우 나쁨' 순서로 보여준다 (저장값은 1=나쁨 … 5=좋음 그대로)
const BUTTON_ORDER: Level[] = [5, 4, 3, 2, 1]
const MAX_LINE = 40

const dayKey = (): string => new Date().toDateString()

export function QuestionFlow({ onBusy, setOffset, setHeld, cheer, askSignal, setExpect }: Props): JSX.Element | null {
  const [due, setDue] = useState<DuePlan | null>(null)
  const [phase, setPhase] = useState<Phase>({ t: 'none' })
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState<Level>(3) // 애매할 때 고른 구슬
  const answer = useRef<{ answer: string; keywords: string[]; level: Level } | null>(null)
  const [recorded, setRecorded] = useState<Made | null>(null) // 편지·일기 창에서 이미 저장한 구슬
  const today = useRef(dayKey())
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number): void => { timers.current.push(window.setTimeout(fn, ms)) }

  const refresh = useCallback(() => { void window.api.getDue().then(setDue) }, [])
  useEffect(refresh, [refresh, askSignal])
  // 편지·일기 창이 닫히면 남은 아이콘을 다시 확인, 답을 저장했으면 구슬을 넣는다
  useEffect(() => window.api.onDueChanged(refresh), [refresh])
  const phaseRef = useRef<Phase['t']>('none')
  useEffect(() => window.api.onOrb((level, kind) => {
    // 오늘의 질문이 구슬을 만드는 중이면 연출을 겹치지 않는다(저장은 이미 끝났다)
    if (phaseRef.current !== 'none' && phaseRef.current !== 'ask') { refresh(); return }
    setRecorded({ level, kind })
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
      setChosen(r.level)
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

  // 통합 창의 [답하기]
  // 유령이 갖고 있던 질문 목록은 오래됐을 수 있으니 다시 받은 뒤에 연다
  useEffect(() => window.api.onOpenToday(() => {
    void window.api.getDue().then((d) => {
      setDue(d)
      if (d.today?.due && phaseRef.current === 'none') setPhase({ t: 'ask' })
    })
  }), [])

  const clickLetter = (): void => {
    const next = pending[0]
    if (next === 'today') setPhase({ t: 'ask' })
    else if (next) window.api.openRecord(next)
  }

  // 닫기·나중에 할래: 기록 없이 카드만 닫고 ✉️ 아이콘은 남긴다 (입력 중이던 글은 유지)
  const [leaving, setLeaving] = useState(false)
  const closeAsk = (): void => {
    if (leaving) return
    setLeaving(true)
    // 작아지는 모션(ghost.css sheet-out)이 끝나면 치운다
    window.setTimeout(() => {
      setLeaving(false)
      setPhase((p) => (p.t === 'ask' ? { t: 'none' } : p))
    }, 260)
  }

  // 머리 위 아이콘: 오늘 → 편지 → 일기 순, 2개 이상이면 빨간 숫자
  const pending = (due?.order ?? (['today', 'short', 'long'] as const)).filter((k) => due?.[k]?.due)
  const showIcon = phase.t === 'none' && pending.length > 0
  const answering = phase.t === 'ask' || phase.t === 'confirm'
  useEffect(() => { setExpect(answering) }, [answering, setExpect])

  const header = (title: string, onClose: () => void): JSX.Element => (
    <>
      <div className="panel-top">
        <div className="kicker"><NoteIcon kind="today" size={32} />오늘의 쪽지</div>
        <button className="close" aria-label="닫기" onClick={onClose}><Icon name="x" /></button>
      </div>
      <div className="q">{title}</div>
    </>
  )

  return (
    <>
      {showIcon && (
        <button className="letter" data-hit onClick={clickLetter} title="질문이 도착했어요" aria-label={`질문 ${pending.length}개 도착`}>
          <NoteIcon kind={pending[0]} size={32} />
          {pending.length > 1 && <span className="badge">{pending.length}</span>}
        </button>
      )}
      {phase.t === 'ask' && (
        <div className={'panel sheet' + (leaving ? ' leaving' : '')} data-hit>
          {header(question, closeAsk)}
          {format === 'emoji' ? (
            <>
              <div className="cards">
                {BUTTON_ORDER.map((n) => (
                  <button key={n} className="card" data-level={n} onClick={() => pickEmoji(n)}>
                    <GhostFace face={LEVEL_FACE[n]} size={52} />
                    <span><i className="dot" />{LEVEL_LABELS[n]}</span>
                  </button>
                ))}
              </div>
              <div className="actions"><button className="defer" onClick={closeAsk}>다음에 할래</button></div>
            </>
          ) : (
            <>
              <div className="field-top">한 줄 답변<span className={text.length >= MAX_LINE ? 'max' : ''}>{text.length} / {MAX_LINE}</span></div>
              <input
                className="field" autoFocus maxLength={MAX_LINE} value={text} placeholder="오늘을 한 줄로 적어 주세요"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void sendOneLine() }}
              />
              <div className="actions">
                <button className="defer" onClick={closeAsk}>다음에 할래</button>
                <button className="btn-primary" disabled={!text.trim()} onClick={() => void sendOneLine()}>보내기</button>
              </div>
            </>
          )}
        </div>
      )}
      {phase.t === 'making' && <Bubble>구슬을 만들고 있어!</Bubble>}
      {phase.t === 'confirm' && (
        <div className="panel sheet confirm" data-hit>
          {header(`오늘 구슬이 '${LEVEL_LABELS[phase.preset]}' 맞아?`, () => confirmLevel(phase.preset))}
          <div className="quote">“{answer.current?.answer}”<div>{answer.current?.keywords.map((k) => <span key={k} className="tag">{k}</span>)}</div></div>
          <div className="cards">
            {BUTTON_ORDER.map((n) => (
              <button key={n} className={'card' + (n === chosen ? ' on' : '')} data-level={n} aria-pressed={n === chosen} onClick={() => setChosen(n)}>
                <Orb size={32} level={n} />
                <span><i className="dot" />{LEVEL_LABELS[n]}</span>
              </button>
            ))}
          </div>
          <div className="actions"><button className="btn-primary" onClick={() => confirmLevel(chosen)}>이대로 넣기</button></div>
        </div>
      )}
      {phase.t === 'result' && <Bubble>{phase.text}</Bubble>}
      {phase.t === 'fail' && <Bubble>잠깐 문제가 생겼어. 다시 한 번 보내줄래?</Bubble>}
      {phase.t === 'orb' && (answer.current || recorded !== null) && (
        <OrbInsert made={recorded ?? { level: answer.current!.level, kind: 'today' }} setOffset={setOffset} setHeld={setHeld} cheer={cheer} onDone={finish} />
      )}
    </>
  )
}
