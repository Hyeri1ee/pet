// 통합 창의 '설정' 탭
import type { Settings } from '../../shared/types'
import { useAppState } from '../shared-ui/useAppState'

const DAYS = [
  { d: 1, l: '월' }, { d: 2, l: '화' }, { d: 3, l: '수' }, { d: 4, l: '목' },
  { d: 5, l: '금' }, { d: 6, l: '토' }, { d: 0, l: '일' }
]
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const timeLabel = (t: string): string => {
  const [h, m] = t.split(':').map(Number)
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`
}
const save = (patch: Partial<Settings>): void => void window.api.updateSettings(patch)

function Switch({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }): JSX.Element {
  return (
    <label className="row">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => set(e.target.checked)} />
    </label>
  )
}

function Slider(p: { label: string; value: number; min: number; max: number; step: number; show: string; ends?: [string, string]; set: (v: number) => void }): JSX.Element {
  return (
    <div className="row col">
      <div className="row-top"><span>{p.label}</span><span className="value">{p.show}</span></div>
      <input type="range" aria-label={p.label} min={p.min} max={p.max} step={p.step} value={p.value} onChange={(e) => p.set(Number(e.target.value))}
        style={{ '--pct': `${((p.value - p.min) / (p.max - p.min)) * 100}%` } as React.CSSProperties} />
      {p.ends && <div className="row-top muted"><span>{p.ends[0]}</span><span>{p.ends[1]}</span></div>}
    </div>
  )
}

export function SettingsTab(): JSX.Element {
  const st = useAppState()
  if (!st) return <div />
  const s = st.settings
  const toggle = (d: number): void => {
    const next = s.workDays.includes(d) ? s.workDays.filter((x) => x !== d) : [...s.workDays, d]
    if (next.length) save({ workDays: next.sort((a, b) => a - b) })
  }
  const times = TIMES.includes(s.askTime) ? TIMES : [...TIMES, s.askTime].sort()
  const freq = s.talkFrequency <= 2 ? '드물게' : s.talkFrequency === 3 ? '보통' : '자주'
  return (
    <div className="settings">
      <h3>실행</h3>
      <div className="group">
        <div className="row col">
          <label className="row-top">
            <span>개발 버전</span>
            <input type="checkbox" role="switch" className="switch" checked={s.devMode} onChange={(e) => save({ devMode: e.target.checked })} />
          </label>
          <span className="muted">{s.devMode ? '현재는 개발버전이므로 계속 쪽지 나옴' : '정해 둔 요일과 시간에만 쪽지가 와요'}</span>
        </div>
        {!s.devMode && (
          <label className="row">
            <span>질문 받을 시간</span>
            <select value={s.askTime} onChange={(e) => save({ askTime: e.target.value })}>
              {times.map((t) => <option key={t} value={t}>{timeLabel(t)}</option>)}
            </select>
          </label>
        )}
        <div className="row col">
          <span>근무 요일</span>
          <div className="days">
            {DAYS.map(({ d, l }) => (
              <button key={d} aria-pressed={s.workDays.includes(d)} onClick={() => toggle(d)}>{l}</button>
            ))}
          </div>
          <span className="muted">{s.devMode ? '개발버전에서는 요일과 상관없이 나와요' : '근무 요일에만 질문이 와요'}</span>
        </div>
        <Switch label="컴퓨터 켜면 자동 실행" on={s.autoLaunch} set={(v) => save({ autoLaunch: v })} />
      </div>
      <h3>캐릭터</h3>
      <div className="group">
        <Switch label="떠다니기" on={s.walk} set={(v) => save({ walk: v })} />
        <Switch label="중력" on={s.gravity} set={(v) => save({ gravity: v })} />
        <div className="row">
          <span>크기</span>
          <div className="seg">
            {([['small', '작게'], ['normal', '보통'], ['large', '크게']] as const).map(([v, l]) => (
              <button key={v} aria-pressed={s.size === v} onClick={() => save({ size: v })}>{l}</button>
            ))}
          </div>
        </div>
        <Slider label="투명도" min={0.3} max={1} step={0.1} value={s.opacity} show={`${Math.round(s.opacity * 100)}%`} set={(v) => save({ opacity: Math.round(v * 10) / 10 })} />
      </div>
      <h3>말하기</h3>
      <div className="group">
        <Switch label="말하기" on={s.talk} set={(v) => save({ talk: v })} />
        <Slider label="말 거는 빈도" min={1} max={5} step={1} value={s.talkFrequency} show={freq} ends={['가끔', '자주']} set={(v) => save({ talkFrequency: v as Settings['talkFrequency'] })} />
        <Slider label="말풍선 시간" min={2} max={12} step={1} value={s.bubbleSeconds} show={`${s.bubbleSeconds}초`} set={(v) => save({ bubbleSeconds: v })} />
      </div>
      <h3>기타</h3>
      <div className="group">
        <button className="row" onClick={() => window.api.openName()}>
          <span>유령 이름</span><span className="value">{st.ghost.name || '짓기'} ›</span>
        </button>
        <div className="row">
          <span>언어</span>
          <div className="seg">
            {([['ko', '한국어'], ['en', 'English']] as const).map(([v, l]) => (
              <button key={v} aria-pressed={s.language === v} onClick={() => save({ language: v })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="row"><span>숨기기 단축키</span><span className="value">{s.hideShortcut.replace('CommandOrControl', 'Ctrl/⌘')}</span></div>
      </div>
    </div>
  )
}
