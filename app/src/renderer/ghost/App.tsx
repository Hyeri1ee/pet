import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState } from '../../shared/types'
import { Bubble } from './Bubble'
import { Ghost } from './Ghost'
import { MARBLE_UNIT } from '../shared-ui/Marble'
import { Orb } from '../shared-ui/Orb'
import { HELD, type Made } from './OrbInsert'
import { QuestionFlow } from './QuestionFlow'
import { useGhostBehavior } from './useGhostBehavior'
import { useTalk } from './useTalk'
import { BYE_SHOW_MS } from '../../shared/tuning'
import { GHOST_RATIO, GHOST_SIZE } from '../../shared/ghostLayout'

// 유령·그림자·머리 위 알림은 나타난 때가 달라도 같은 박자로 둥실거려야 간격이 일정하다
const FLOATING = ['float', 'follow', 'shadow']
const syncFloat = (e: React.AnimationEvent): void => {
  if (!FLOATING.includes(e.animationName)) return
  for (const a of (e.target as Element).getAnimations()) {
    if (a instanceof CSSAnimation && FLOATING.includes(a.animationName) && a.playState === 'running') a.startTime = 0
  }
}

export function App(): JSX.Element {
  const [state, setState] = useState<AppState | null>(null)
  const [sleeping, setSleeping] = useState(false)
  const [busy, setBusy] = useState(false)
  const [offset, setOffset] = useState(0)
  const [held, setHeld] = useState<Made | null>(null)
  const [expect, setExpect] = useState(false)
  const [askSignal, setAskSignal] = useState(0)
  const settings = state?.settings ?? null
  const name = state?.ghost.name ?? '유령'

  useEffect(() => {
    void window.api.getState().then(setState)
    return window.api.onState(setState)
  }, [])

  const talk = useTalk(settings, name, busy || sleeping)
  const { say, show } = talk

  const beh = useGhostBehavior({
    walk: settings?.walk ?? true,
    gravity: settings?.gravity ?? true,
    busy,
    sleeping,
    onClickPart: (part) => { if (!busy) { say(part === 'head' ? 'headClick' : 'click', 2500) } },
    onPet: () => { if (!busy) say('pet', 2500) }
  })
  const { flash } = beh
  const cheer = useCallback((ms: number) => flash('happy', ms), [flash])

  // 시스템 이벤트
  useEffect(() => window.api.onIdle((idle) => {
    setSleeping(idle)
    if (!idle) { flash('surprised', 800); say('wake', 3000) }
  }), [flash, say])
  useEffect(() => window.api.onAskTime(() => { setAskSignal((n) => n + 1); say('question', 3500) }), [say])
  useEffect(() => window.api.onCommand((cmd) => {
    if (cmd === 'speak-wake') say('morning', 4000)
    else if (cmd === 'speak-return') say('return', 4000)
    else if (cmd === 'speak-bye') { flash('happy', BYE_SHOW_MS); say('bye', BYE_SHOW_MS) }
  }), [flash, say])

  // 첫 실행 인사
  const greeted = useRef(false)
  useEffect(() => {
    if (state && !greeted.current) {
      greeted.current = true
      if (!state.ghost.seenFirstRun) { say('firstRun', 6000); void window.api.markFirstRunSeen() }
    }
  }, [state, say])

  const [flipped, setFlipped] = useState(false)
  useEffect(() => {
    void window.api.getBounds().then((b) => setFlipped(b.flipped))
    return window.api.onFlip(setFlipped)
  }, [])

  // 유령·말풍선·질문 UI 영역에서만 마우스를 받는다
  useEffect(() => {
    let ignoring = true
    window.api.setIgnoreMouse(true)
    const move = (e: MouseEvent): void => {
      const el = document.elementFromPoint(e.clientX, e.clientY)
      const hit = !!el?.closest('[data-hit]')
      if (hit === ignoring) { ignoring = !hit; window.api.setIgnoreMouse(ignoring) }
    }
    document.addEventListener('mousemove', move)
    return () => document.removeEventListener('mousemove', move)
  }, [])

  const onBusy = useCallback((b: boolean) => setBusy(b), [])
  const size = GHOST_SIZE[settings?.size ?? 'normal']
  const opacity = settings?.opacity ?? 1

  return (
    <div className={flipped ? 'stage flipped' : 'stage'} onAnimationStart={syncFloat} style={{ opacity, '--gh': `${size * GHOST_RATIO}px` } as React.CSSProperties}>
      <QuestionFlow onBusy={onBusy} setOffset={setOffset} setHeld={setHeld} cheer={cheer} askSignal={askSignal} setExpect={setExpect} />
      {talk.text && !busy && <Bubble>{talk.text}</Bubble>}
      <div className="mover" style={{ transform: `translateX(${offset}px)` }}>
        <div data-hit {...beh.handlers}>
          <Ghost mood={beh.mood} size={size} facing={beh.facing} expect={expect}>
            {held && (
              <div className="held">
                <Orb level={held.level} variant={held.kind} size={Math.round(size * HELD[held.kind])} />
                <div className="held-big"><Orb level={held.level} variant={held.kind} size={MARBLE_UNIT[held.kind]} /></div>
              </div>
            )}
          </Ghost>
        </div>
      </div>
    </div>
  )
}
