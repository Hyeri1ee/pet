import { useCallback, useEffect, useRef, useState } from 'react'
import type { VisualMood } from './Ghost'
import { createClickGate } from '../../shared/clickGate'
import { CLICK_GATE_MS, FALL_MS, GRAVITY_SNAP_PX } from '../../shared/tuning'

interface Opts {
  walk: boolean
  gravity: boolean
  busy: boolean // 질문/구슬 연출 중이면 걷지 않음
  sleeping: boolean
  onClickPart: (part: 'head' | 'body') => void
  onPet: () => void
}

type Bounds = Awaited<ReturnType<Window['api']['getBounds']>>

/** 걷기·드래그·클릭·쓰다듬기. 창 이동은 api.moveWindow */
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

  // 걷기 루프
  useEffect(() => {
    let target: number | null = null
    let pauseUntil = Date.now() + 3000
    let isWalking = false
    let alive = true
    const setW = (w: boolean): void => {
      if (w !== isWalking) { isWalking = w; setWalking(w) }
    }
    const tick = async (): Promise<void> => {
      const { walk, busy, sleeping } = opts.current
      if (!bounds.current) bounds.current = await window.api.getBounds()
      if (!alive || drag.current) return
      const b = bounds.current
      if (!walk || busy || sleeping) { setW(false); target = null; return }
      const now = Date.now()
      if (target === null) {
        setW(false)
        if (now < pauseUntil) return
        const half = (document.querySelector<HTMLElement>('.ghost-box')?.offsetWidth ?? 84) / 2
        const min = b.work.x - (b.w / 2 - half)
        const max = b.work.x + b.work.w - (b.w / 2 + half)
        target = min + Math.random() * Math.max(0, max - min)
      }
      const dx = target - b.x
      if (Math.abs(dx) <= 2) { target = null; pauseUntil = now + 4000 + Math.random() * 9000; setW(false); return }
      setW(true)
      setFacing(dx > 0 ? 1 : -1)
      b.x += Math.sign(dx) * Math.min(2, Math.abs(dx))
      window.api.moveWindow(Math.round(b.x), b.y)
    }
    const id = window.setInterval(() => { void tick() }, 40)
    return () => { alive = false; window.clearInterval(id) }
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
      window.api.savePosition(Math.round(b.x), Math.round(y))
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
