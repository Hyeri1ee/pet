// 와이어프레임 v2 임시값 모음. 값은 논의 문서 확정 전까지 여기서만 바꾼다.
export const IDLE_SLEEP_SEC = 300 // 3-7 졸음(자리 비움) 기준(미정)
export const GRAVITY_SNAP_PX = 80 // 3-7 중력: 바닥에서 이 거리 안이면 바닥에 붙임(미정)
export const KEYWORD_CHIPS = 8 // 선반 키워드 칩 개수(미정)
export const SHELF_CAROUSEL = 6 // 선반 지난 병 캐러셀에 한 번에 보이는 병 수(미정)
export const MIXED_SPREAD = 3 // 키워드 점수 차가 이 값 이상이면 좋은 말·나쁜 말 섞임(미정)
export const BYE_SHOW_MS = 2200 // 종료 인사 말풍선·표정 표시 시간
export const QUIT_DELAY_MS = 2400 // 종료 인사 후 실제 종료까지 지연(BYE_SHOW_MS보다 길어야 함)
export const CLICK_GATE_MS = 250 // F2 더블클릭 판정 대기 시간
// 설정의 '개발 버전' 기본값. 켜면 쪽지를 계속 주고 예시 구슬을 보여주며 서버 연동을 끈다. 배포할 때 false 로.
export const DEV_MODE_DEFAULT = true
export const FALL_MS = 350 // 드래그 후 바닥으로 떨어지는 시간(미정)
