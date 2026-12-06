import { useEffect, useState } from 'react'
import { useAppState } from '../shared-ui/useAppState'

export function App(): JSX.Element {
  const st = useAppState()
  const [name, setName] = useState('')
  const [init, setInit] = useState(false)
  useEffect(() => {
    if (st && !init) {
      setName(st.ghost.name)
      setInit(true)
    }
  }, [st, init])
  const ok = name.trim().length > 0
  const save = async (): Promise<void> => {
    if (!ok) return
    await window.api.setName(name.trim())
    window.api.closeSelf()
  }
  return (
    <div className="win">
      <div className="win-title">
        <span>이름 짓기</span>
        <button className="x-btn" onClick={() => window.api.closeSelf()}>×</button>
      </div>
      <div className="win-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          autoFocus
          value={name}
          maxLength={12}
          placeholder="이름 입력"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          style={{ border: '2px solid #111', borderRadius: 6, padding: '8px 10px', font: 'inherit', userSelect: 'text' }}
        />
        <div style={{ textAlign: 'right' }}>
          <button className="btn-primary" disabled={!ok} onClick={save}>저장</button>
        </div>
      </div>
    </div>
  )
}
