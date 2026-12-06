import { useState } from 'react'
import { useAppState } from '../shared-ui/useAppState'

const DAYS = [
  { d: 1, l: '월' }, { d: 2, l: '화' }, { d: 3, l: '수' }, { d: 4, l: '목' },
  { d: 5, l: '금' }, { d: 6, l: '토' }, { d: 0, l: '일' }
]

export function App(): JSX.Element {
  const st = useAppState()
  const [tab, setTab] = useState<'days' | 'general'>('days')
  if (!st) return <div className="win" />
  const s = st.settings
  const toggle = (d: number): void => {
    const next = s.workDays.includes(d) ? s.workDays.filter((x) => x !== d) : [...s.workDays, d]
    if (next.length === 0) return
    window.api.updateSettings({ workDays: next.sort((a, b) => a - b) })
  }
  return (
    <div className="win">
      <div className="win-title">
        <span>설정</span>
        <button className="x-btn" onClick={() => window.api.closeSelf()}>×</button>
      </div>
      <div className="win-body">
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          <button className={'pill' + (tab === 'days' ? ' on' : '')} onClick={() => setTab('days')}>근무 요일</button>
          <button className={'pill' + (tab === 'general' ? ' on' : '')} onClick={() => setTab('general')}>일반</button>
        </div>
        {tab === 'days' ? (
          <>
            <div style={{ display: 'flex', gap: 8 }}>
              {DAYS.map(({ d, l }) => {
                const on = s.workDays.includes(d)
                return (
                  <button
                    key={d}
                    onClick={() => toggle(d)}
                    style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid #111', fontWeight: 800, background: on ? '#111' : '#fff', color: on ? '#fff' : '#111' }}
                  >
                    {l}
                  </button>
                )
              })}
            </div>
            <p className="muted">근무 요일에만 질문이 와요</p>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 20, fontWeight: 700 }}>
              <input type="checkbox" checked={s.autoLaunch} onChange={(e) => window.api.updateSettings({ autoLaunch: e.target.checked })} style={{ width: 16, height: 16, accentColor: '#111' }} />
              컴퓨터 켜면 자동 실행
            </label>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700 }}>
              질문 받을 시간
              <input
                type="time"
                value={s.askTime}
                onChange={(e) => e.target.value && window.api.updateSettings({ askTime: e.target.value })}
                style={{ border: '2px solid #111', borderRadius: 6, padding: '4px 8px', font: 'inherit' }}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700 }}>
              언어
              <div style={{ display: 'flex', gap: 6 }}>
                {(['ko', 'en'] as const).map((l) => (
                  <button key={l} className={'pill' + (s.language === l ? ' on' : '')} onClick={() => window.api.updateSettings({ language: l })}>
                    {l === 'ko' ? '한국어' : 'English'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
