import { useEffect, useState } from 'react'
import { useAppState } from '../shared-ui/useAppState'
import { Icon } from '../record/art'
import { leaveWindow } from '../shared-ui/windowMotion'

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
    void leaveWindow()
  }
  return (
    <div className="panel name">
      <div className="panel-top">
        <div className="q">이름 짓기</div>
        <button className="close" aria-label="닫기" onClick={() => void leaveWindow()}><Icon name="x" /></button>
      </div>
      <div className="field-top">유령 이름<span className={name.length >= 10 ? 'max' : ''}>{name.length} / 10</span></div>
      <input
        className="field" autoFocus value={name} maxLength={10} placeholder="이름 입력"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void save() }}
      />
      <div className="actions"><button className="btn-primary" disabled={!ok} onClick={save}>저장</button></div>
    </div>
  )
}
