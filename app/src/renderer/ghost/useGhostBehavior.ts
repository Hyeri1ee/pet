import { useCallback, useEffect, useRef, useState } from 'react'
import type { VisualMood } from './Ghost'
import { DRIFT_ROOM } from '../../shared/ghostLayout'
import { createClickGate } from '../../shared/clickGate'
import { CLICK_GATE_MS, FALL_MS, GRAVITY_SNAP_PX } from '../../shared/tuning'

// 둥실 떠다니기: 천천히 빨라졌다가 도착할 때 천천히 느려진다
const DRIFT_SPEED = 20 // 가장 빠를 때 초당 px
const DRIFT_EASE_S = 0.6 // 속도가 따라붙는 데 걸리는 시간(초)
const DRIFT_SLOW_PX = 30 // 도착 전 이만큼 남으면 느려진다
const DRIFT_MIN_PX = 60 // 이보다 가까운 곳으로는 떠나지 않는다

interface Opts {
  walk: boolean
  gravity: boolean
  busy: boolean // 질문/구슬 연출 중이면 떠다니지 않음
  sleeping: boolean
  onClickPart: (part: 'head' | 'body') => void
  onPet: () => void
}

type Bounds = Awaited<ReturnType<Window['api']['getBounds']>>

/** 떠다니기·드래그·클릭·쓰다듬기. 창 이동은 api.moveWindow */
export function useGhostBehavior(o: Opts) {
  const opts = useRef(o)
  opts.current = o
  const [walking, setWalking] = useState(false)
  const [facing, setFacing] = useState<1 | -1>(1)
  const [dragging, setDragging] = useState(false)
  const [forced, setForced] = useState<VisualMood | null>(null)
  const forcedTimer = useRef<number | undefined>(undefined)
  const bounds = useRef<Bounds | null>(null)
  const drag = useRef<{ sx: number; sy: number; wx: number; wy: number; moved: boolean } | null>(null)
  const pet = useRef<{ lastX: number; dir: number; times: number[]; lastFire: number }>({ lastX: 0, dir: 0, times: [], lastFire: 0 })

  const flash = useCallback((m: VisualMood, ms: number) => {
    window.clearTimeout(forcedTimer.current)
    setForced(m)
    forcedTimer.current = window.setTimeout(() => setForced(null), ms)
  }, [])

  const lastPart = useRef<'head' | 'body'>('body')
  const gate = useRef(createClickGate({
    delayMs: CLICK_GATE_MS,
    onSingle: () => { flash(lastPart.current === 'head' ? 'happy' : 'surprised', lastPart.current === 'head' ? 1500 : 900); opts.current.onClickPart(lastPart.current) },
    onDouble: () => window.api.openAlerts()
  }))

  // 떠다니기 루프. 창은 그대로 두고 창 안에서 .stage 만 민다: 창을 1px 씩 옮기면 뚝뚝 끊겨 보인다
  const drift = useRef(0)
  useEffect(() => {
    let target: number | null = null
    let pauseUntil = performance.now() + 3000
    let isWalking = false
    let speed = 0
    let last = performance.now()
    let sent = 0
    let raf = 0
    const setW = (w: boolean): void => {
      if (w !== isWalking) { isWalking = w; setWalking(w) }
    }
    const put = (x: number): void => {
      drift.current = x
      document.querySelector<HTMLElement>('.stage')?.style.setProperty('--drift', `${x}px`)
    }
    const stop = (now: number, rest: number): void => {
      if (isWalking) { put(Math.round(drift.current)); window.api.setDrift(drift.current) } // 멈추면 픽셀에 맞춰 또렷하게
      target = null
      speed = 0
      pauseUntil = Math.max(pauseUntil, now + rest)
      setW(false)
    }
    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { walk, busy, sleeping } = opts.current
      const b = bounds.current
      if (!b) return
      if (!walk || busy || sleeping || drag.current) { stop(now, 1500); return }
      if (target === null) {
        if (now < pauseUntil) return
        const half = (document.querySelector<HTMLElement>('.ghost-box')?.offsetWidth ?? 84) / 2
        const home = b.x + b.w / 2
        const min = Math.max(-DRIFT_ROOM, b.work.x + half - home)
        const max = Math.min(DRIFT_ROOM, b.work.x + b.work.w - half - home)
        const to = min + Math.random() * Math.max(0, max - min)
        if (Math.abs(to - drift.current) < DRIFT_MIN_PX) return // 다음 프레임에 다시 고른다
        target = to
        setFacing(to > drift.current ? 1 : -1)
        setW(true)
      }
      const dx = target - drift.current
      if (Math.abs(dx) < 0.5) { stop(now, 4000 + Math.random() * 9000); return }
      const want = DRIFT_SPEED * Math.max(0.1, Math.min(1, Math.abs(dx) / DRIFT_SLOW_PX))
      speed += (want - speed) * (1 - Math.exp(-dt / DRIFT_EASE_S))
      put(drift.current + Math.sign(dx) * Math.min(speed * dt, Math.abs(dx)))
      if (now - sent > 200) { sent = now; window.api.setDrift(Math.round(drift.current)) }
    }
    put(0)
    window.api.setDrift(0)
    void window.api.getBounds().then((b) => { bounds.current ??= b })
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onPointerDown = useCallback(async (e: React.PointerEvent) => {
    if (e.button !== 0) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { sx: e.screenX, sy: e.screenY, wx: 0, wy: 0, moved: false }
    const b = await window.api.getBounds()
    bounds.current = b
    if (drag.current) { drag.current.wx = b.x; drag.current.wy = b.y }
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const d = drag.current
    if (d) {
      const dx = e.screenX - d.sx, dy = e.screenY - d.sy
      if (!d.moved && Math.hypot(dx, dy) > 5) { d.moved = true; setDragging(true) }
      if (d.moved && bounds.current) {
        bounds.current.x = d.wx + dx
        bounds.current.y = d.wy + dy
        window.api.moveWindow(Math.round(bounds.current.x), Math.round(bounds.current.y))
      }
      return
    }
    // 좌우 쓰다듬기
    const p = pet.current
    const mx = e.clientX - p.lastX
    p.lastX = e.clientX
    if (Math.abs(mx) < 4) return
    const dir = Math.sign(mx)
    const now = Date.now()
    if (p.dir !== 0 && dir !== p.dir) {
      p.times = p.times.filter((t) => now - t < 1200)
      p.times.push(now)
      if (p.times.length >= 4 && now - p.lastFire > 4000) {
        p.lastFire = now
        p.times = []
        flash('happy', 2500)
        opts.current.onPet()
      }
    }
    p.dir = dir
  }, [flash])

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const el = e.currentTarget as HTMLElement
    if (d.moved && bounds.current) {
      const b = bounds.current
      let y = b.y
      // 중력: 바닥 근처에 놓았을 때만 바닥에 앉힘. 높이 놓으면 그 자리에 둠
      const ground = b.work.y + b.work.h - b.h
      setDragging(false)
      const startY = y
      if (opts.current.gravity && y > ground - GRAVITY_SNAP_PX) y = ground
      b.y = y
      window.api.savePosition(Math.round(b.x + drift.current + DRIFT_ROOM), Math.round(y)) // 다시 켜면 유령이 있던 자리에서 시작
      if (y === startY) window.api.moveWindow(Math.round(b.x), Math.round(y))
      else {
        // 낙하: ease-in(가속)으로 바닥까지
        const t0 = performance.now()
        const step = (now: number): void => {
          const k = Math.min(1, (now - t0) / FALL_MS)
          window.api.moveWindow(Math.round(b.x), Math.round(startY + (y - startY) * k * k))
          if (k < 1) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }
    } else {
      const r = el.getBoundingClientRect()
      lastPart.current = e.clientY - r.top < r.height * 0.45 ? 'head' : 'body'
      gate.current.click()
    }
  }, [])

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => { void onPointerDown(e) },
    onPointerMove,
    onPointerUp,
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); window.api.showContextMenu() }
  }
  const base: VisualMood = o.sleeping ? 'sleep' : walking ? 'walk' : 'idle'
  const mood: VisualMood = dragging && !o.sleeping ? 'surprised' : forced && !o.sleeping ? forced : base
  return { mood, facing, handlers, flash }
}
