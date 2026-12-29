// 통합 창 '퇴근유령': 알림 · 선반 · 설정
import { useCallback, useEffect, useRef, useState } from 'react'
import { LEVEL_LABELS } from '../../shared/types'
import type { AnswerRecord, DuePlan, HubTab, Level } from '../../shared/types'
import { KEYWORD_CHIPS } from '../../shared/tuning'
import { sampleRecords } from '../../shared/stats'
import { useAppState } from '../shared-ui/useAppState'
import { Jar } from '../shared-ui/Jar'
import { Orb } from '../shared-ui/Orb'
import { Ghost } from '../ghost/Ghost'
import { Favicon, Icon, NoteIcon, type NoteKind } from '../record/art'
import { SettingsTab } from '../settings/App'
import { ballsOfDay, dateOf, groupByMonth, keywordRange, pad, topKeywords, WEEKDAY, ymOf } from './util'

const TABS: [HubTab, string][] = [['alerts', '알림'], ['shelf', '선반'], ['settings', '설정']]
const KIND_LABEL = { today: '오늘의 쪽지', short: '이번 주의 편지', long: '이번 달의 일기' } as const
const tabFromHash = (): HubTab => TABS.find(([t]) => `#${t}` === location.hash)?.[0] ?? 'alerts'

export function App(): JSX.Element {
  const st = useAppState()
  const [tab, setTab] = useState<HubTab>(tabFromHash)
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
        <button className="close" aria-label="닫기" onClick={() => window.api.closeSelf()}><Icon name="x" /></button>
      </div>
      <div className="seg tabs">
        {TABS.map(([t, label]) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {label}{t === 'alerts' && alerts.length > 0 && <i className="red-dot" />}
          </button>
        ))}
      </div>
      <div className="hub-body">
        {tab === 'alerts' && <Alerts items={alerts} />}
        {tab === 'shelf' && st && <Shelf records={st.settings.devMode ? [...sampleRecords(new Date(), st.records), ...st.records] : st.records} dev={st.settings.devMode} />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  )
}

interface Alert { kind: NoteKind; title: string; sub: string; answer: () => void }

function toAlerts(due: DuePlan | null): Alert[] {
  const out: Alert[] = []
  if (due?.today?.due) out.push({ kind: 'today', title: KIND_LABEL.today, sub: `${due.today.format === 'emoji' ? '표정 고르기' : '한줄평'} · 오늘 자정까지`, answer: () => window.api.answerToday() })
  if (due?.short?.due) out.push({ kind: 'short', title: KIND_LABEL.short, sub: due.short.isRetry ? '지난주에 못 한 질문 · 한 번 더' : '이번 주 질문', answer: () => window.api.openRecord('short') })
  if (due?.long?.due) out.push({ kind: 'long', title: KIND_LABEL.long, sub: due.long.isRetry ? '지난달에 못 한 질문 · 한 번 더' : '이번 달 질문', answer: () => window.api.openRecord('long') })
  return out
}

function Alerts({ items }: { items: Alert[] }): JSX.Element {
  if (items.length === 0) {
    return (
      <div className="empty">
        <Ghost mood="sleep" size={132} />
        <b>새 쪽지가 없어요</b>
        <span className="muted">근무 요일 정해 둔 시간에 쪽지를 가져올게요</span>
      </div>
    )
  }
  return (
    <div className="alerts">
      {items.map((a) => (
        <div key={a.kind} className="alert">
          <span className="alert-icon"><NoteIcon kind={a.kind} size={26} /></span>
          <div><b>{a.title}</b><span className="muted">{a.sub}</span></div>
          <button className="btn-primary" onClick={a.answer}>답하기</button>
        </div>
      ))}
    </div>
  )
}

type Tone = 'good' | 'neutral' | 'bad'
const TONES: [Tone | 'all', string][] = [['all', '전체'], ['good', '● 좋음'], ['neutral', '● 중립'], ['bad', '● 나쁨']]

/** 키워드 색: 그 키워드가 담긴 구슬들의 평균 결과 */
function toneOf(records: AnswerRecord[], keyword: string): Tone {
  const lv = records.filter((r) => r.keywords.includes(keyword)).map((r) => r.level)
  const avg = lv.reduce((a, b) => a + b, 0) / (lv.length || 1)
  return avg >= 3.5 ? 'good' : avg <= 2.5 ? 'bad' : 'neutral'
}

function Shelf({ records, dev }: { records: AnswerRecord[]; dev: boolean }): JSX.Element {
  const now = new Date()
  const [period, setPeriod] = useState<'month' | 'year'>('month')
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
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

  const step = (n: number): void => setCursor(new Date(cursor.getFullYear() + (period === 'year' ? n : 0), cursor.getMonth() + (period === 'month' ? n : 0), 1))
  return (
    <>
      {dev && <p className="muted">개발버전: (예시) 구슬을 함께 보여줘요</p>}
      <div className="seg small">
        {([['month', '한 달'], ['year', '1년']] as const).map(([v, l]) => (
          <button key={v} aria-pressed={period === v} onClick={() => setPeriod(v)}>{l}</button>
        ))}
      </div>
      <div className="nav">
        <button className="close" aria-label="이전" onClick={() => step(-1)}><Icon name="prev" /></button>
        <b>{cursor.getFullYear()}년{period === 'month' && ` ${cursor.getMonth() + 1}월`}</b>
        <button className="close" aria-label="다음" onClick={() => step(1)}><Icon name="next" /></button>
      </div>
      {period === 'month'
        ? <Month records={records} month={cursor} onDay={setDay} />
        : <Year records={records} year={cursor.getFullYear()} onMonth={(m) => { setCursor(new Date(cursor.getFullYear(), m, 1)); setPeriod('month') }} />}
    </>
  )
}

function Month({ records, month, onDay }: { records: AnswerRecord[]; month: Date; onDay: (d: string) => void }): JSX.Element {
  const [tone, setTone] = useState<Tone | 'all'>('all')
  const y = month.getFullYear()
  const m = month.getMonth()
  const today = dateOf(new Date())
  const blanks = month.getDay()
  const last = new Date(y, m + 1, 0).getDate()
  const range = keywordRange(ymOf(month), 'month', new Date())
  const keywords = topKeywords(records, range.since, Infinity, range.until)
    .map((k) => ({ ...k, tone: toneOf(records, k.keyword) }))
    .filter((k) => tone === 'all' || k.tone === tone)
    .slice(0, KEYWORD_CHIPS)
  return (
    <>
      <div className="calendar">
        {WEEKDAY.map((d) => <span key={d} className="weekday">{d}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: last }, (_, i) => {
          const date = dateOf(new Date(y, m, i + 1))
          const balls = ballsOfDay(records, date)
          return (
            <button key={date} className={'day' + (date > today ? ' future' : '') + (date === today ? ' today' : '')} disabled={!balls.length} onClick={() => onDay(date)}>
              <span>{i + 1}</span>
              <span className="balls">
                {balls.slice(-4).map((b) => <Orb key={b.id} size={balls.length > 1 ? 15 : 24} level={b.level} variant={b.kind} title={b.question} />)}
                {!balls.length && date <= today && <Orb size={22} />}
              </span>
            </button>
          )
        })}
      </div>
      <h3>자주 나온 키워드</h3>
      <div className="chips">
        {TONES.map(([v, l]) => <button key={v} className={`chip ${v}`} aria-pressed={tone === v} onClick={() => setTone(v)}>{l}</button>)}
      </div>
      <div className="chips">
        {keywords.length === 0 && <span className="muted">아직 키워드가 없어요</span>}
        {keywords.map((k) => <span key={k.keyword} className={`tag ${k.tone}`}>{k.keyword} {k.count}</span>)}
      </div>
    </>
  )
}

function Year({ records, year, onMonth }: { records: AnswerRecord[]; year: number; onMonth: (m: number) => void }): JSX.Element {
  const byMonth = groupByMonth(records)
  const cur = ymOf(new Date())
  return (
    <div className="year">
      {Array.from({ length: 12 }, (_, i) => {
        const ym = `${year}-${pad(i + 1)}`
        const orbs = (byMonth[ym] ?? []).map((r) => r.level)
        return (
          <button key={ym} onClick={() => onMonth(i)}>
            <Jar orbs={orbs} width={68} lid={ym < cur && orbs.length > 0} />
            <span className={ym === cur ? 'month-label now' : 'month-label'}>{i + 1}월</span>
          </button>
        )
      })}
    </div>
  )
}

function DayDetail({ recs }: { recs: AnswerRecord[] }): JSX.Element {
  return (
    <>
      <h3>이날의 구슬</h3>
      {recs.map((r) => (
        <div key={r.id} className="record">
          <div className="record-top">
            <Orb size={36} level={r.level} variant={r.kind} />
            <div>
              <b>{LEVEL_LABELS[r.level as Level]}</b>
              <span className="muted">{KIND_LABEL[r.kind]}</span>
            </div>
          </div>
          <div className="muted">{r.question}</div>
          {r.turns?.length ? (
            r.turns.map((t, i) => (
              <div key={i}>
                {i > 0 && <div className="muted">{t.question}</div>}
                <div className="said">“{t.answer}”</div>
              </div>
            ))
          ) : (
            <div className="said">“{r.answer}”</div>
          )}
          <div className="chips">{r.keywords.map((k) => <span key={k} className="tag">{k}</span>)}</div>
        </div>
      ))}
    </>
  )
}

function formatDate(date: string): string {
  const d = new Date(date + 'T00:00:00')
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`
}
