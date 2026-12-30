import { useLayoutEffect, useRef, useState } from 'react'

const LINE = 1.5 // --stroke-ink
const R = 18 - LINE / 2 // 바깥 모서리 18

/** Figma SpeechBubble(Tail=Center): 상자와 꼬리를 한 선으로 그려 이음매가 없다. 꼬리는 상자 아래로 나온다 */
function outline(w: number, h: number): string {
  const [l, t, r, b, x] = [LINE / 2, LINE / 2, w - LINE / 2, h - LINE / 2, w / 2 - 11]
  return `M${l + R} ${t}H${r - R}A${R} ${R} 0 0 1 ${r} ${t + R}V${b - R}A${R} ${R} 0 0 1 ${r - R} ${b}`
    + `H${x + 22}c-1.7 0-2.7.6-3.6 1.7l-6 6.9c-.93 1.07-1.87 1.07-2.8 0l-6-6.9c-.9-1.1-1.9-1.7-3.6-1.7`
    + `H${l + R}A${R} ${R} 0 0 1 ${l} ${b - R}V${t + R}A${R} ${R} 0 0 1 ${l + R} ${t}Z`
}

export function Bubble({ children }: { children: React.ReactNode }): JSX.Element {
  const box = useRef<HTMLDivElement>(null)
  const [[w, h], setSize] = useState([0, 0])
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = (): void => setSize([el.offsetWidth, el.offsetHeight])
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return (
    <div ref={box} className="bubble" data-hit>
      {w > 0 && <svg width={w} height={h} aria-hidden><path d={outline(w, h)} /></svg>}
      {children}
    </div>
  )
}
