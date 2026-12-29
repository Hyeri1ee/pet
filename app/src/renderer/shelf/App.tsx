import { useState } from 'react'
import { LEVEL_COLORS, LEVEL_LABELS } from '../../shared/types'
import type { AnswerRecord, Level } from '../../shared/types'
import { KEYWORD_CHIPS, SHELF_CAROUSEL } from '../../shared/tuning'
import { useAppState } from '../shared-ui/useAppState'
import { Jar } from '../shared-ui/Jar'
import { Orb } from '../shared-ui/Orb'
import { ballsOfDay, carouselPage, dateOf, groupByMonth, keywordRange, pad, pastMonths, topKeywords, WEEKDAY, ymOf } from './util'

type Home = 'month' | 'year' // 선반 첫 화면: 이번 달 크게(기본) / 1년 보기
type View = { v: 'home' } | { v: 'jar'; ym: string } | { v: 'orb'; ym: string; date: string }


const variantOf = (k: AnswerRecord['kind']): 'today' | 'short' | 'long' => (k === 'today' ? 'today' : k)
const KIND_LABEL = { today: '오늘의 질문', short: '이번 주의 편지', long: '이번 달의 일기' } as const

export function App(): JSX.Element {
  const st = useAppState()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [home, setHome] = useState<Home>('month')
  const [view, setView] = useState<View>({ v: 'home' })
  const [carouselStart, setCarouselStart] = useState(0)
  const [kwMode, setKwMode] = useState<'week' | 'month'>('week')
  if (!st) return <div className="win" />
  const byMonth = groupByMonth(st.records)
  const curYm = ymOf(now)

  const title = view.v === 'home' ? '유리병 선반' : view.v === 'jar' ? `${+view.ym.slice(5)}월 병` : formatDate(view.date)
  const back = (): void => setView(view.v === 'orb' ? { v: 'jar', ym: view.ym } : { v: 'home' })

  return (
    <div className="win">
      <div className="win-title">
        <span>
          {view.v !== 'home' && <button className="back-btn" onClick={back}>◀ 뒤로</button>}
          {title}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {view.v === 'home' && (
            <>
              <button className={'pill' + (home === 'year' ? ' on' : '')} onClick={() => setHome('year')}>1년</button>
              <button className={'pill' + (home === 'month' ? ' on' : '')} onClick={() => setHome('month')}>이번 달</button>
            </>
          )}
          <button className="x-btn" onClick={() => window.api.closeSelf()}>×</button>
        </span>
      </div>
      <div className="win-body">
        {view.v === 'home' && home === 'month' && (
          <MonthHome
            ym={curYm}
            recs={byMonth[curYm] ?? []}
            past={pastMonths(byMonth, curYm)}
            byMonth={byMonth}
            start={carouselStart}
            setStart={setCarouselStart}
            onOpen={(ym) => setView({ v: 'jar', ym })}
          />
        )}
        {view.v === 'home' && home === 'year' && (
          <div>
            <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15, marginBottom: 8 }}>
              <button className="x-btn" onClick={() => setYear(year - 1)}>◀</button>
              <span style={{ margin: '0 12px' }}>{year}</span>
              <button className="x-btn" onClick={() => setYear(year + 1)}>▶</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px 0' }}>
              {Array.from({ length: 12 }, (_, i) => {
                const ym = `${year}-${pad(i + 1)}`
                const recs = byMonth[ym] ?? []
                return (
                  <div key={ym} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderBottom: '3px solid #111', padding: '6px 0 2px' }}>
                    <Jar orbs={recs.map((r) => r.level)} width={64} highlight={ym === curYm} onClick={() => setView({ v: 'jar', ym })} />
                    <span className="muted" style={{ fontWeight: 700 }}>{i + 1}월</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {view.v === 'jar' && (
          <JarDetail
            ym={view.ym}
            recs={byMonth[view.ym] ?? []}
            all={st.records}
            workDays={st.settings.workDays}
            kwMode={kwMode}
            setKwMode={setKwMode}
            onOrb={(date) => setView({ v: 'orb', ym: view.ym, date })}
          />
        )}
        {view.v === 'orb' && <OrbDetail recs={ballsOfDay(st.records, view.date)} />}
      </div>
    </div>
  )
}

function formatDate(date: string): string {
  const d = new Date(date + 'T00:00:00')
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`
}

function JarDetail(p: {
  ym: string
  recs: AnswerRecord[]
  all: AnswerRecord[]
  workDays: number[]
  kwMode: 'week' | 'month'
  setKwMode: (m: 'week' | 'month') => void
  onOrb: (date: string) => void
}): JSX.Element {
  const [y, m] = p.ym.split('-').map(Number)
  const cols = [1, 2, 3, 4, 5, 6, 0].filter((d) => p.workDays.includes(d) || p.recs.some((r) => new Date(r.date + 'T00:00:00').getDay() === d))
  const last = new Date(y, m, 0).getDate()
  // 주 단위 행 구성 (월요일 시작)
  const weeks: (string | null)[][] = []
  for (let day = 1; day <= last; day++) {
    const dt = new Date(y, m - 1, day)
    const dow = dt.getDay()
    if (!cols.includes(dow)) continue
    if (weeks.length === 0 || dow === cols[0] || weeks[weeks.length - 1][cols.indexOf(dow)] !== null) weeks.push(cols.map(() => null))
    weeks[weeks.length - 1][cols.indexOf(dow)] = dateOf(dt)
  }
  const range = keywordRange(p.ym, p.kwMode, new Date())
  const kws = topKeywords(p.all, range.since, KEYWORD_CHIPS, range.until)

  return (
    <div style={{ display: 'flex', gap: 12, height: '100%' }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols.length}, 1fr)`, gap: 6, textAlign: 'center' }}>
          {cols.map((d) => <div key={d} className="muted" style={{ fontWeight: 700 }}>{WEEKDAY[d]}</div>)}
          {weeks.flat().map((date, i) => {
            const balls = date ? ballsOfDay(p.recs, date) : []
            return (
              <div key={i} onClick={() => date && balls.length && p.onOrb(date)} style={{ minHeight: 44, display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center', alignContent: 'center', cursor: balls.length ? 'pointer' : 'default' }}>
                {date && balls.length === 0 && <Orb size={26} />}
                {balls.map((b) => <Orb key={b.id} size={balls.length > 1 ? 20 : 26} level={b.level} variant={variantOf(b.kind)} title={b.question} />)}
              </div>
            )
          })}
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          구슬 {p.recs.length}개<br />
          ● 오늘의 질문 &nbsp; ✦ 특별한 구슬 (단기·장기)
        </p>
      </div>
      <div style={{ width: 190, borderLeft: '3px solid #111', paddingLeft: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 6 }}>자주 나온 키워드</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <button className={'pill' + (p.kwMode === 'week' ? ' on' : '')} onClick={() => p.setKwMode('week')}>이번 주</button>
          <button className={'pill' + (p.kwMode === 'month' ? ' on' : '')} onClick={() => p.setKwMode('month')}>이번 달</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {kws.length === 0 && <span className="muted">아직 키워드가 없어요</span>}
          {kws.map((k) => <span key={k.keyword} className="pill">{k.keyword} {k.count}</span>)}
        </div>
      </div>
    </div>
  )
}

function MonthHome(p: {
  ym: string
  recs: AnswerRecord[]
  past: string[]
  byMonth: Record<string, AnswerRecord[]>
  start: number
  setStart: (n: number) => void
  onOpen: (ym: string) => void
}): JSX.Element {
  const { visible, start, canPrev, canNext } = carouselPage(p.past, p.start, SHELF_CAROUSEL)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <Jar orbs={p.recs.map((r) => r.level)} width={150} highlight onClick={() => p.onOpen(p.ym)} />
      <div style={{ fontWeight: 800, fontSize: 15 }}>{+p.ym.slice(5)}월 · 구슬 {p.recs.length}개</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', justifyContent: 'center', borderTop: '3px solid #111', paddingTop: 10 }}>
        <button className="x-btn" disabled={!canPrev} onClick={() => p.setStart(start - 1)} aria-label="더 최근 병">‹</button>
        {visible.length === 0 && <span className="muted">지난 병이 아직 없어요</span>}
        {visible.map((ym) => (
          <div key={ym} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Jar orbs={(p.byMonth[ym] ?? []).map((r) => r.level)} width={52} onClick={() => p.onOpen(ym)} />
            <span className="muted" style={{ fontWeight: 700 }}>{+ym.slice(5)}월</span>
          </div>
        ))}
        <button className="x-btn" disabled={!canNext} onClick={() => p.setStart(start + 1)} aria-label="더 오래된 병">›</button>
      </div>
      <p className="muted">지난 병은 아래에서 넘겨보고, 위 버튼으로 1년 보기를 열 수 있어요</p>
    </div>
  )
}

function OrbDetail({ recs }: { recs: AnswerRecord[] }): JSX.Element {
  if (recs.length === 0) return <p className="muted">기록이 없어요</p>
  // 하루에 구슬이 여러 개여도 슬라이드 없이 세로로 나열하고, 넘치면 창 본문(.win-body)이 스크롤된다
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {recs.map((r) => (
        <div key={r.id} style={{ borderBottom: '2px solid #111', paddingBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Orb size={30} level={r.level} variant={variantOf(r.kind)} />
            <b style={{ fontSize: 15 }}>{LEVEL_LABELS[r.level as Level]}</b>
            <span className="pill" style={{ marginLeft: 'auto' }}>{KIND_LABEL[r.kind]}</span>
          </div>
          <div className="muted">{r.question}</div>
          {r.turns?.length ? (
            r.turns.map((t, i) => (
              <div key={i} style={{ margin: '4px 0', userSelect: 'text' }}>
                {i > 0 && <div className="muted">{t.question}</div>}
                <div style={{ fontWeight: 800, fontSize: 15 }}>"{t.answer}"</div>
              </div>
            ))
          ) : (
            <div style={{ fontWeight: 800, fontSize: 15, margin: '4px 0', userSelect: 'text' }}>"{r.answer}"</div>
          )}
          {r.keywords.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {r.keywords.map((k) => <span key={k} className="pill">{k}</span>)}
            </div>
          )}
          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, color: LEVEL_COLORS[r.level] === '' ? '#000' : '#111' }}>
            결과 · {LEVEL_LABELS[r.level as Level]}
          </div>
        </div>
      ))}
    </div>
  )
}
