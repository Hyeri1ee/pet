// 이번 주의 편지(W-1~W-5) · 이번 달의 일기(M-1~M-4) 창
import { useEffect, useRef, useState } from 'react'
import { LETTERS, batteryLevel, letterByText, type Letter } from '../../shared/letterBank'
import { DIARY_MAX_CHARS, degreeAnswer, diaryLevel, nextTurn, type DiaryTurn, type FollowUp } from '../../shared/diary'
import { todayStr } from '../../shared/schedule'
import { LEVEL_LABELS, type DuePlan, type Level } from '../../shared/types'
import { Orb } from '../shared-ui/Orb'
import { Icon, NoteIcon, OptionArt } from './art'
import { GhostFace } from '../ghost/Ghost'
import { leaveWindow } from '../shared-ui/windowMotion'

type Kind = 'short' | 'long'
type Item = NonNullable<DuePlan['short']>

const kind: Kind = location.hash === '#long' ? 'long' : 'short'
const TITLE = { short: '이번 주의 편지', long: '이번 달의 일기' } as const
const openedOn = todayStr(new Date())

export function App(): JSX.Element {
  const [item, setItem] = useState<Item | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const [expired, setExpired] = useState(false)

  // 질문은 나온 날 자정에 사라진다. 열어 둔 창도 같이 만료
  useEffect(() => {
    const id = window.setInterval(() => { if (todayStr(new Date()) !== openedOn) setExpired(true) }, 15_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    void window.api.getDue().then((d) => setItem(d[kind]?.due ? d[kind] : null))
  }, [])

  return (
    <div className="panel">
      <header className="panel-top">
        <div>
          <div className="kicker"><NoteIcon kind={kind} size={32} />{TITLE[kind]}</div>
          {item?.isRetry && <div className="muted">{kind === 'short' ? '지난주' : '지난달'}에 못 한 질문 · 한 번 더</div>}
        </div>
        <button className="close" aria-label="닫기" disabled={saving} onClick={() => void leaveWindow()}><Icon name="x" /></button>
      </header>
      {item === null && <p className="q">지금은 답할 질문이 없어요</p>}
      {expired && <p className="q">자정이 지나 이 질문은 사라졌어요. 다음에 다시 만나요.</p>}
      {!expired && item && (kind === 'short' ? <LetterCard item={item} onSaving={setSaving} /> : <DiaryCard item={item} onSaving={setSaving} />)}
    </div>
  )
}

/** 답 저장 → 창을 닫고 유령이 구슬을 병에 넣는다. 실패하면 창에 남아 다시 시도할 수 있다 */
function useSubmit(item: Item, onSaving: (v: boolean) => void): { busy: boolean; failed: boolean; submit: (answer: string, level: Level, keywords?: string[], turns?: DiaryTurn[]) => Promise<boolean> } {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const submit = async (answer: string, level: Level, keywords: string[] = [], turns?: DiaryTurn[]): Promise<boolean> => {
    if (busy || todayStr(new Date()) !== openedOn) return false
    setBusy(true)
    onSaving(true)
    setFailed(false)
    try {
      await window.api.submitAnswer({
        kind, question: item.question, answer, keywords, level, index: item.index, isRetry: item.isRetry, deliveryId: item.deliveryId, turns
      })
      // 창이 닫히기 전에 임시 저장을 지운다
      if (kind === 'long') await window.api.saveDiaryDraft(null)
      void leaveWindow(() => window.api.finishRecord(level, kind))
      return true
    } catch {
      setFailed(true)
      setBusy(false)
      onSaving(false)
      return false
    }
  }
  return { busy, failed, submit }
}

const Failed = (): JSX.Element => <p className="error" role="alert">저장하지 못했어요. 다시 한 번 눌러 주세요.</p>
const Defer = ({ disabled }: { disabled?: boolean }): JSX.Element => <button className="defer" disabled={disabled} onClick={() => void leaveWindow()}>다음에 할래</button>

interface CardProps { item: Item; onSaving: (v: boolean) => void }

function LetterCard({ item, onSaving }: CardProps): JSX.Element {
  const letter: Letter = letterByText(item.question) ?? LETTERS[item.index % LETTERS.length]
  const { busy, failed, submit } = useSubmit(item, onSaving)
  const slider = letter.format === 'scale5' || letter.format === 'battery'
  const battery = letter.format === 'battery'
  const [value, setValue] = useState(battery ? 50 : 3)

  const level = battery ? batteryLevel(value) : letter.options[value - 1]?.level ?? 3
  const picked = battery ? `${value}%` : `${value}점`

  return (
    <>
      <p className="q">{letter.text}</p>
      {slider ? (
        <div className="slide">
          <output className="picked">{picked}</output>
          <input
            type="range" aria-label={letter.text}
            style={{ '--pct': `${battery ? value : (value - 1) * 25}%` } as React.CSSProperties}
            min={battery ? 0 : 1} max={battery ? 100 : 5} step={battery ? 5 : 1}
            value={value} onChange={(e) => setValue(Number(e.target.value))}
          />
          <div className="ends"><span>{letter.ends?.[0] ?? '0%'}</span><span>{letter.ends?.[1] ?? '100%'}</span></div>
        </div>
      ) : (
        <div className="cards">
          {letter.options.map((o, i) => (
            <button key={o.label} className="card" disabled={busy} onClick={() => void submit(o.label, o.level)}>
              <OptionArt letter={letter} index={i} />
              <span>{o.label}</span>
            </button>
          ))}
        </div>
      )}
      {failed && <Failed />}
      <footer className="actions">
        <Defer disabled={busy} />
        {slider && <button className="btn-primary" disabled={busy} onClick={() => void submit(picked, level)}>구슬 넣기</button>}
      </footer>
    </>
  )
}

type Step = { t: 'loading' } | { t: 'talk' } | { t: 'thinking' } | { t: 'done'; level: Level }

function DiaryCard({ item, onSaving }: CardProps): JSX.Element {
  const [turns, setTurns] = useState<DiaryTurn[]>([])
  const [pending, setPending] = useState<FollowUp>({ type: 'reason', text: item.question })
  const [step, setStep] = useState<Step>({ t: 'loading' })
  const [text, setText] = useState('')
  const [degree, setDegree] = useState(50)
  const found = useRef<{ keywords: string[]; levels: Level[] }>({ keywords: [], levels: [] })
  const { busy, failed, submit } = useSubmit(item, onSaving)

  // "다음에 할래" 로 남겨 둔 대화가 있으면 이어서
  useEffect(() => {
    void window.api.getState().then((s) => {
      const d = s.ghost.diaryDraft
      if (d && d.date === todayStr(new Date()) && d.turns[0]?.question === item.question) {
        setTurns(d.turns)
        found.current = { keywords: d.keywords, levels: d.level ? [d.level] : [] }
        if (d.pending === 'analyzing') { void ask(d.turns); return } // 분석 중에 닫았으면 다시 분석
        if (d.pending) setPending(d.pending)
        setStep(d.pending ? { t: 'talk' } : { t: 'done', level: diaryLevel(found.current.levels) })
      } else setStep({ t: 'talk' })
    })
  }, [item.question])

  const save = (next: DiaryTurn[], q: FollowUp | 'analyzing' | null): void => {
    const { keywords, levels } = found.current
    void window.api.saveDiaryDraft({ date: todayStr(new Date()), turns: next, pending: q, keywords, level: levels[levels.length - 1] ?? null })
  }

  const isDegree = turns.length > 0 && pending.type === 'degree'

  const answer = async (): Promise<void> => {
    const value = isDegree ? degreeAnswer(degree) : text.trim()
    if (!value) return
    const next: DiaryTurn[] = [...turns, { question: pending.text, type: turns.length ? pending.type : 'first', answer: value }]
    setTurns(next)
    setText('')
    await ask(next)
  }

  /** 방금 답까지의 대화를 분석해 다음 질문을 정한다 */
  async function ask(next: DiaryTurn[]): Promise<void> {
    setStep({ t: 'thinking' })
    save(next, 'analyzing') // 분석 중에 창을 닫아도 쓴 답은 남고, 다시 열면 이어서 분석
    let q: FollowUp | null = null
    try {
      const a = await window.api.diaryFollowup(item.question, next)
      found.current = { keywords: a.keywords, levels: [...found.current.levels, a.level] }
      q = nextTurn(a, next.length)
    } catch {
      /* AI 응답이 늦거나 실패하면 더 묻지 않는다 */
    }
    save(next, q)
    if (q) {
      setPending(q)
      setStep({ t: 'talk' })
    } else setStep({ t: 'done', level: diaryLevel(found.current.levels) })
  }

  if (step.t === 'loading') return <></>

  const lastMine = turns[turns.length - 1]

  return (
    <>
      <div className="talk" aria-live="polite">
        {step.t === 'done' ? (
          <>
            <Ghostly text="이야기해 줘서 고마워" />
            <div className="marble"><Orb size={96} level={step.level} variant="long" /><span>{LEVEL_LABELS[step.level]}</span></div>
          </>
        ) : (
          <>
            {/* 위에는 바로 앞 대화만 보인다 */}
            {lastMine && (
              <>
                <Ghostly text={lastMine.question} />
                <div className="mine sent">{lastMine.answer}</div>
              </>
            )}
            {step.t === 'thinking' ? (
              <Ghostly text="음…" />
            ) : (
              <>
                <Ghostly text={pending.text} hint={turns.length === 0 ? '짧게 적어도 돼. 한두 개만 더 물어볼게' : turns.length === 2 ? '마지막 질문이야' : undefined} />
                <div className="mine writing">
                  {isDegree ? (
                    <div className="slide">
                      <output className="picked">{degreeAnswer(degree)}</output>
                      <input type="range" aria-label={pending.text} min={0} max={100} step={5} value={degree} style={{ '--pct': `${degree}%` } as React.CSSProperties} onChange={(e) => setDegree(Number(e.target.value))} />
                    </div>
                  ) : (
                    <textarea
                      autoFocus rows={2} maxLength={DIARY_MAX_CHARS} value={text} aria-label={pending.text} placeholder="떠오르는 대로 적어줘"
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void answer() }
                      }}
                    />
                  )}
                  <div className="compose">
                    <span>{isDegree ? '' : `${text.length} / ${DIARY_MAX_CHARS}`}</span>
                    <button className="btn-primary" disabled={!isDegree && !text.trim()} onClick={() => void answer()}>답하기</button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
      {failed && <Failed />}
      <footer className="actions">
        {step.t === 'done' ? (
          <button className="btn-primary" disabled={busy} onClick={() => void submit(turns[0].answer, step.level, found.current.keywords, turns)}>병에 넣기</button>
        ) : (
          <>
            <Defer disabled={busy} />
            {turns.length > 0 && step.t === 'talk' && (
              <button className="defer" onClick={() => setStep({ t: 'done', level: diaryLevel(found.current.levels) })}>여기까지 할래</button>
            )}
          </>
        )}
      </footer>
    </>
  )
}

function Ghostly({ text, hint }: { text: string; hint?: string }): JSX.Element {
  return (
    <div className="theirs">
      <GhostFace />
      <div className="theirs-bubble">{text}{hint && <small>{hint}</small>}</div>
    </div>
  )
}
