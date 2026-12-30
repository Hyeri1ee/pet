// 창 열기·닫기 모션: 유령 쪽 모서리에서 커지고, 같은 모서리로 작아진다 (Figma 플로팅 창 규격 '움직임')
import { WINDOW_INSET } from '../../shared/windowFrame'

const SMALL = 'scale(.06)'
const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const root = (): HTMLElement => document.getElementById('root')!

/** 유령이 있는 쪽 모서리를 기준점으로 잡는다. 유령은 떠다니므로 열 때와 닫을 때 각각 다시 본다 */
async function aimAtGhost(): Promise<void> {
  const g = await window.api.getBounds().catch(() => null)
  const right = !g || g.x + g.w / 2 + g.drift > window.screenX + window.outerWidth / 2
  const bottom = !g || g.y + g.h - 70 > window.screenY + window.outerHeight / 2
  const x = right ? `calc(100% - ${WINDOW_INSET.side}px)` : `${WINDOW_INSET.side}px`
  const y = bottom ? `calc(100% - ${WINDOW_INSET.bottom}px)` : `${WINDOW_INSET.top}px`
  root().style.transformOrigin = `${x} ${y}`
}

/** 창은 숨은 채로 먼저 그려진다. 실제로 화면에 나온 뒤에 시작해야 앞부분이 잘리지 않는다 */
const shown = (): Promise<void> => new Promise((resolve) => {
  if (document.hasFocus()) return resolve()
  window.addEventListener('focus', () => resolve(), { once: true })
  window.setTimeout(resolve, 600)
})

/** 첫 내용을 그리는 일이 끝날 때까지 잠깐(길어도 0.25초) 기다린다. 겹치면 커지는 모션이 끊긴다 */
const calm = (): Promise<void> => new Promise((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => requestIdleCallback(() => resolve(), { timeout: 250 })))
})

export async function enterWindow(): Promise<void> {
  const el = root()
  el.style.opacity = '.01' // 0이면 그림을 미리 그려 두지 않아, 커지기 시작할 때 끊긴다
  await Promise.all([shown(), aimAtGhost(), window.api.getState(), document.fonts.ready])
  await calm()
  el.style.opacity = ''
  if (reduced()) el.animate({ opacity: [0, 1] }, 120)
  else el.animate(
    [{ transform: SMALL, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.32, .72, 0, 1)' }
  )
}

let leaving = false
/** 작아지는 모션이 끝나면 done(창을 닫는 요청)을 부른다 */
export async function leaveWindow(done: () => void = () => window.api.closeSelf()): Promise<void> {
  if (leaving) return
  leaving = true
  const el = root()
  el.style.pointerEvents = 'none'
  await aimAtGhost()
  const motion = reduced()
    ? el.animate({ opacity: [1, 0] }, { duration: 120, fill: 'forwards' })
    : el.animate(
        [{ transform: 'scale(1)', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: SMALL, opacity: 0 }],
        { duration: 260, easing: 'cubic-bezier(.4, 0, .7, .2)', fill: 'forwards' }
      )
  await motion.finished.catch(() => undefined)
  done()
}
