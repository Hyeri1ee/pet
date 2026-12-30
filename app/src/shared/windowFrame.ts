// 창 그림자(Figma Shadow/Floating)가 창 끝에서 잘리지 않게 둘레에 비워 두는 자리(px).
// tokens.css 의 --window-inset 과 같은 값이어야 한다.
export const WINDOW_INSET = { top: 16, side: 36, bottom: 48 }

/** 앱 화면 배율(Figma 변수 scale/ui). tokens.css 의 --ui-scale 과 같은 값이어야 한다 */
export const UI_SCALE = 0.88

/** 눈에 보이는 패널 크기(Figma 값) → 실제 창 크기 */
export const framed = (w: number, h: number): { width: number; height: number } => ({
  width: Math.round((w + WINDOW_INSET.side * 2) * UI_SCALE),
  height: Math.round((h + WINDOW_INSET.top + WINDOW_INSET.bottom) * UI_SCALE)
})
