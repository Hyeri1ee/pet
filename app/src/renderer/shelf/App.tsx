// 통합 창 '퇴근유령': 알림 · 선반 · 설정
import { Fragment, useCallback, useDeferredValue, useEffect, useRef, useState } from 'react'
import { LEVEL_LABELS } from '../../shared/types'
import type { AnswerRecord, DuePlan, HubTab, Level } from '../../shared/types'
import { KEYWORD_CHIPS } from '../../shared/tuning'
import { sampleRecords } from '../../shared/stats'
import { useAppState } from '../shared-ui/useAppState'
import { Jar } from '../shared-ui/Jar'
import { Orb } from '../shared-ui/Orb'
import { Ghost, GhostFace } from '../ghost/Ghost'
import { Favicon, Icon, NoteIcon, type NoteKind } from '../record/art'
import { SettingsTab } from '../settings/App'
import { leaveWindow } from '../shared-ui/windowMotion'
import { ballsOfDay, dateOf, groupByMonth, keywordRange, pad, topKeywords, WEEKDAY, weekLabel, weekOf, ymOf } from './util'

const TABS: [HubTab, string][] = [['alerts', '알림'], ['shelf', '선반'], ['settings', '설정']]
const KIND_LABEL = { today: '오늘의 쪽지', short: '이번 주의 편지', long: '이번 달의 일기' } as const
const tabFromHash = (): HubTab => TABS.find(([t]) => `#${t}` === location.hash)?.[0] ?? 'alerts'

export function App(): JSX.Element {
  const st = useAppState()
  const [tab, setTab] = useState<HubTab>(tabFromHash)
  // 흰 칸이 먼저 미끄러지고, 무거운 내용은 뒤따라 그린다
  const shown = useDeferredValue(tab)
  const [due, setDue] = useState<DuePlan | null>(null)
  // 늦게 도착한 이전 응답은 버린다
  const seq = useRef(0)
  const refresh = useCallback(() => {
    const me = ++seq.current
    const apply = (d: DuePlan | null): void => { if (me === seq.current) setDue(d) }
    window.api.getDue().then(apply).catch(() => apply(null))
  }, [])
  useEffect(() => window.api.onTab(setTab), [])
  // 질문에 영향을 주는 값이 바뀔 때만 다시 받는다(슬라이더를 끌 때마다 부르지 않게, 저장 반영을 잠깐 기다림)
  const dueKey = st ? `${st.settings.devMode}|${st.records.length}|${st.settings.askTime}|${st.settings.workDays.join()}` : ''
  useEffect(() => {
    const id = window.setTimeout(refresh, 300)
    return () => window.clearTimeout(id)
  }, [refresh, dueKey])
  // 창을 켜 둔 채 질문 시각·자정이 지나는 경우
  useEffect(() => {
    const id = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  const alerts = toAlerts(due)
  return (
    <div className="panel hub">
      <div className="panel-top">
        <div className="hub-title"><Favicon />퇴근유령</div>
        <button className="close" aria-label="닫기" onClick={() => void leaveWindow()}><Icon name="x" /></button>
      </div>
      <div className="seg tabs">
        {TABS.map(([t, label]) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {label}{t === 'alerts' && alerts.length > 0 && <i className="red-dot" />}
          </button>
        ))}
      </div>
      <div className="hub-body">
        {shown === 'alerts' && <Alerts items={alerts} />}
        {shown === 'shelf' && st && <Shelf records={st.settings.devMode ? [...sampleRecords(new Date(), st.records), ...st.records] : st.records} dev={st.settings.devMode} />}
        {shown === 'settings' && <SettingsTab />}
      </div>
    </div>
  )
}

interface Alert { kind: NoteKind; title: string; sub: string; answer: () => void }

function toAlerts(due: DuePlan | null): Alert[] {
  const out: Alert[] = []
  if (due?.today?.due) out.push({ kind: 'today', title: KIND_LABEL.today, sub: `${due.today.format === 'emoji' ? '표정 고르기' : '한줄평'} · 오늘 자정까지`, answer: () => void leaveWindow(() => window.api.answerToday()) })
  if (due?.short?.due) out.push({ kind: 'short', title: KIND_LABEL.short, sub: due.short.isRetry ? '지난주에 못 한 질문 · 한 번 더' : '이번 주 질문', answer: () => window.api.openRecord('short') })
  if (due?.long?.due) out.push({ kind: 'long', title: KIND_LABEL.long, sub: due.long.isRetry ? '지난달에 못 한 질문 · 한 번 더' : '이번 달 질문', answer: () => window.api.openRecord('long') })
  return out
}

function Alerts({ items }: { items: Alert[] }): JSX.Element {
  if (items.length === 0) {
    return (
      <div className="empty">
        <Ghost mood="sleep" size={100} />
        <b>새 쪽지가 없어요</b>
        <span className="muted">근무 요일 정해 둔 시간에 쪽지를 가져올게요</span>
      </div>
    )
  }
  return (
    <div className="alerts">
      {items.map((a) => (
        <div key={a.kind} className="alert">
          <span className="alert-icon"><NoteIcon kind={a.kind} size={32} /></span>
          <div><b>{a.title}</b><span className="muted">{a.sub}</span></div>
          <button className="btn-primary" onClick={a.answer}>답하기</button>
        </div>
      ))}
    </div>
  )
}

type Tone = 'good' | 'neutral' | 'bad'
const TONES: [Tone | 'all', string][] = [['all', '전체'], ['good', '좋음'], ['neutral', '중립'], ['bad', '나쁨']]

/** 키워드 색: 그 키워드가 담긴 구슬들의 평균 결과 */
function toneOf(records: AnswerRecord[], keyword: string): Tone {
  const lv = records.filter((r) => r.keywords.includes(keyword)).map((r) => r.level)
  const avg = lv.reduce((a, b) => a + b, 0) / (lv.length || 1)
  return avg >= 3.5 ? 'good' : avg <= 2.5 ? 'bad' : 'neutral'
}

type Period = 'week' | 'month' | 'year'

function Shelf({ records, dev }: { records: AnswerRecord[]; dev: boolean }): JSX.Element {
  const now = new Date()
  const [period, setPeriod] = useState<Period>('month')
  const [cursor, setCursor] = useState(now)
  const [day, setDay] = useState<string | null>(null)

  if (day) {
    return (
      <>
        <div className="nav">
          <button className="close" aria-label="뒤로" onClick={() => setDay(null)}><Icon name="prev" /></button>
          <b>{formatDate(day)}</b>
          <span className="spacer" />
        </div>
        <DayDetail recs={ballsOfDay(records, day)} />
      </>
    )
  }

  const body = useDeferredValue(period)
  const [y, m] = [cursor.getFullYear(), cursor.getMonth()]
  const days = weekOf(cursor)
  const step = (n: number): void => setCursor(
    period === 'week' ? new Date(y, m, cursor.getDate() + n * 7) : new Date(y + (period === 'year' ? n : 0), m + (period === 'month' ? n : 0), 1)
  )
  const show = (p: Period): void => {
    // 이번 달을 보다가 한 주를 누르면 이번 주부터 보여 준다
    if (p === 'week' && period !== 'week' && ymOf(cursor) === ymOf(now)) setCursor(now)
    setPeriod(p)
  }
  return (
    <>
      {dev && <p className="muted">개발버전: (예시) 구슬을 함께 보여줘요</p>}
      <div className="seg small">
        {([['week', '한 주'], ['month', '한 달'], ['year', '1년']] as const).map(([v, l]) => (
          <button key={v} aria-pressed={period === v} onClick={() => show(v)}>{l}</button>
        ))}
      </div>
      <div className="nav">
        <button className="close" aria-label="이전" onClick={() => step(-1)}><Icon name="prev" /></button>
        <b>{period === 'week' ? weekLabel(days) : `${y}년${period === 'month' ? ` ${m + 1}월` : ''}`}</b>
        <button className="close" aria-label="다음" onClick={() => step(1)}><Icon name="next" /></button>
      </div>
      {body === 'week' && <Week records={records} days={days} onDay={setDay} />}
      {body === 'month' && <Month records={records} month={cursor} onDay={setDay} />}
      {body === 'year' && <Year records={records} year={y} onMonth={(i) => { setCursor(new Date(y, i, 1)); setPeriod('month') }} />}
    </>
  )
}

function DayCell({ date, records, onDay }: { date: Date; records: AnswerRecord[]; onDay: (d: string) => void }): JSX.Element {
  const key = dateOf(date)
  const today = dateOf(new Date())
  const balls = ballsOfDay(records, key)
  return (
    <button className={'day' + (key > today ? ' future' : '') + (key === today ? ' today' : '')} disabled={!balls.length} onClick={() => onDay(key)}>
      <span>{date.getDate()}</span>
      <span className="balls">
        {balls.slice(-4).map((b) => <Orb key={b.id} size={balls.length > 1 ? 15 : 24} level={b.level} variant={b.kind} title={b.question} />)}
        {!balls.length && key <= today && <Orb size={24} />}
      </span>
    </button>
  )
}

const Weekdays = (): JSX.Element => <>{WEEKDAY.map((d) => <span key={d} className="weekday">{d}</span>)}</>

function Keywords({ records, since, until }: { records: AnswerRecord[]; since: Date; until: Date }): JSX.Element {
  const [tone, setTone] = useState<Tone | 'all'>('all')
  const keywords = topKeywords(records, since, Infinity, until)
    .map((k) => ({ ...k, tone: toneOf(records, k.keyword) }))
    .filter((k) => tone === 'all' || k.tone === tone)
    .slice(0, KEYWORD_CHIPS)
  return (
    <section className="keywords">
      <h3>자주 나온 키워드</h3>
      <div className="chips">
        {TONES.map(([v, l]) => <button key={v} className={`chip ${v}`} aria-pressed={tone === v} onClick={() => setTone(v)}>{v !== 'all' && <i className="dot" />}{l}</button>)}
      </div>
      <div className="chips">
        {keywords.length === 0 && <span className="muted">아직 키워드가 없어요</span>}
        {keywords.map((k) => <span key={k.keyword} className={`tag ${k.tone}`}>{k.keyword} {k.count}</span>)}
      </div>
    </section>
  )
}

/** Figma F7-9: 그 주의 달력 한 줄 · 키워드 · 기록 목록 */
function Week({ records, days, onDay }: { records: AnswerRecord[]; days: Date[]; onDay: (d: string) => void }): JSX.Element {
  const recs = days.flatMap((d) => ballsOfDay(records, dateOf(d))).reverse()
  return (
    <>
      <div className="calendar">
        <Weekdays />
        {days.map((d) => <DayCell key={dateOf(d)} date={d} records={records} onDay={onDay} />)}
      </div>
      <Keywords records={records} since={days[0]} until={days[6]} />
      <section className="keywords">
        <h3>이 주의 기록</h3>
        {recs.length === 0 && <span className="muted">아직 기록이 없어요</span>}
        {recs.map((r) => (
          <button key={r.id} className="week-record" onClick={() => onDay(r.date)}>
            <Orb size={36} level={r.level} variant={r.kind} />
            <span>
              <span><b>{LEVEL_LABELS[r.level as Level]}</b><span className="muted">{formatDate(r.date)}</span></span>
              {/* 표정으로 답한 날은 답이 번호라서 질문을 보여 준다 */}
              <span className="week-answer">{/^\d+$/.test(r.answer) ? r.question : r.answer}</span>
            </span>
          </button>
        ))}
      </section>
    </>
  )
}

function Month({ records, month, onDay }: { records: AnswerRecord[]; month: Date; onDay: (d: string) => void }): JSX.Element {
  const [y, m] = [month.getFullYear(), month.getMonth()]
  const last = new Date(y, m + 1, 0).getDate()
  const range = keywordRange(ymOf(month), 'month', new Date())
  return (
    <>
      <div className="calendar">
        <Weekdays />
        {Array.from({ length: new Date(y, m, 1).getDay() }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: last }, (_, i) => <DayCell key={i} date={new Date(y, m, i + 1)} records={records} onDay={onDay} />)}
      </div>
      <Keywords records={records} since={range.since} until={range.until} />
    </>
  )
}

function Year({ records, year, onMonth }: { records: AnswerRecord[]; year: number; onMonth: (m: number) => void }): JSX.Element {
  const byMonth = groupByMonth(records)
  // 구슬이 수백 개라 그리는 순간이 무겁다. 빈 병을 먼저 보이고, 탭이 다 미끄러진 뒤 구슬을 채운다
  const [filled, setFilled] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setFilled(true), 280)
    return () => window.clearTimeout(id)
  }, [])
  const cur = ymOf(new Date())
  return (
    <div className="year">
      {[0, 4, 8].map((from) => {
        const months = [0, 1, 2, 3].map((n) => ({ i: from + n, ym: `${year}-${pad(from + n + 1)}` }))
        return (
          <div key={from}>
            <div className="shelf-jars">
              {months.map(({ i, ym }) => {
                const orbs = (byMonth[ym] ?? []).map((r) => ({ level: r.level as Level, kind: r.kind }))
                return (
                  <button key={ym} aria-label={`${i + 1}월`} onClick={() => onMonth(i)}>
                    <Jar orbs={filled ? orbs : []} width={71.3} lid={ym < cur && orbs.length > 0} />
                  </button>
                )
              })}
            </div>
            <div className="shelf-board" />
            <div className="shelf-labels" aria-hidden>
              {months.map(({ i, ym }) => <span key={ym} className={ym === cur ? 'month-label now' : 'month-label'}>{i + 1}월</span>)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Figma F7-3-1: 구슬 결과 카드 + 그날 나눈 대화 */
function DayDetail({ recs }: { recs: AnswerRecord[] }): JSX.Element {
  return (
    <>
      {recs.map((r) => {
        const talk = r.turns?.length ? r.turns : [{ question: r.question, answer: r.answer }]
        return (
          <div key={r.id} className="record">
            <div className="record-top">
              <Orb size={36} level={r.level} variant={r.kind} />
              <div>
                <b>{LEVEL_LABELS[r.level as Level]}</b>
                <span className="muted">{KIND_LABEL[r.kind]}</span>
              </div>
            </div>
            <div className="talk">
              {talk.map((t, i) => (
                <Fragment key={i}>
                  <div className="theirs"><GhostFace /><div className="theirs-bubble">{t.question}</div></div>
                  <div className="mine sent">{t.answer}</div>
                </Fragment>
              ))}
            </div>
            {r.keywords.length > 0 && <div className="chips">{r.keywords.map((k) => <span key={k} className="tag">{k}</span>)}</div>}
          </div>
        )
      })}
    </>
  )
}

function formatDate(date: string): string {
  const d = new Date(date + 'T00:00:00')
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`
}
