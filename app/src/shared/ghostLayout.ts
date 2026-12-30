// 유령 크기와 유령 창 배치 계산.
// 보통은 유령이 창 바닥에 있고 카드가 위에 뜬다. 유령 위에 카드가 들어갈 자리가 없으면
// 유령을 창 위쪽에 두고 카드를 아래에 띄운다. 이때 창만 옮기고 유령의 화면 위치는 그대로다.
import type { Settings } from './types'

export const GHOST_SIZE: Record<Settings['size'], number> = { small: 68, normal: 84, large: 100 } // px 너비
export const GHOST_RATIO = 0.83 // 높이 / 너비
export const DRIFT_ROOM = 320 // 유령이 창 안에서 좌우로 떠다니는 폭. 창을 옮기지 않아야 움직임이 매끄럽다
export const BODY_BOTTOM = 494 // 보통 배치: 창 위쪽 끝 ~ 유령 바닥
export const STAGE_PAD = 16 // 뒤집은 배치: 창 위쪽 끝 ~ 유령 머리(둥실 떠오를 자리 포함)
export const CARD_ROOM = 382 // 카드가 온전히 보이는 데 필요한 높이

/**
 * @param logicalY 보통 배치일 때의 창 y (저장·이동은 모두 이 좌표를 쓴다)
 * @returns shift: 실제 창 y = logicalY + shift (0이면 보통 배치)
 */
export function ghostShift(logicalY: number, workTop: number, ghostH: number): number {
  const ghostTop = logicalY + BODY_BOTTOM - ghostH
  return ghostTop - workTop < CARD_ROOM ? Math.round(BODY_BOTTOM - ghostH - STAGE_PAD) : 0
}
