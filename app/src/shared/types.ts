import type { DiaryAnalysis, DiaryTurn, FollowUp } from './diary'
// ===== 공유 계약 (모든 모듈이 이 파일을 기준으로 함. 수정 시 오케스트레이터에게 보고) =====

/** 5단계 결과. 1 매우 나쁨 … 5 매우 좋음 */
export type Level = 1 | 2 | 3 | 4 | 5
/** 오늘의 질문 / 단기지표(주 1회 수요일) / 장기지표(월 1회 마지막 근무 요일) */
export type QuestionKind = 'today' | 'short' | 'long'
/** today 질문의 형식: 이모지 날 / 한줄평 날 (번갈아) */
export type TodayFormat = 'emoji' | 'oneline'

export interface AnswerRecord {
  id: string
  date: string // YYYY-MM-DD (로컬)
  kind: QuestionKind
  question: string
  answer: string // 이모지 번호 문자열 또는 한줄평 원문 또는 게임 답변
  keywords: string[] // 한줄평 날만, 그 외 []
  level: Level
  createdAt: number
  turns?: DiaryTurn[] // 일기: 유령과 주고받은 대화
}

/** 서버에 없는 답의 부가 정보(질문 문구·키워드·대화). 서버 모드에서 기록에 덧씌운다 */
export interface AnswerDetail {
  question: string
  answer: string
  keywords: string[]
  turns?: DiaryTurn[]
}

/** 쓰다가 "다음에 할래" 한 일기 */
export interface DiaryDraft {
  date: string
  turns: DiaryTurn[]
  pending: FollowUp | 'analyzing' | null // analyzing = 답은 했지만 다음 질문을 아직 못 받음
  keywords: string[]
  level: Level | null
}

export interface Settings {
  askTime: string // 'HH:mm', 기본 '16:00'
  workDays: number[] // 0=일 … 6=토, 기본 [1,2,3,4,5]
  size: 'small' | 'normal' | 'large'
  opacity: number // 0.3~1
  walk: boolean // 걸어다니기
  gravity: boolean // 중력(작업표시줄 위에 앉음)
  talk: boolean
  talkFrequency: 1 | 2 | 3 | 4 | 5 // 1 드묾 … 5 잦음
  bubbleSeconds: number // 말풍선 유지 시간
  language: 'ko' | 'en'
  autoLaunch: boolean
  hideShortcut: string // 기본 'CommandOrControl+Alt+G'
  devMode: boolean // 개발 버전: 쪽지 계속 주기 + 예시 구슬
}

/** 개발/실사용이 서로 섞이지 않게 따로 보관하는 값 */
export interface ProfileData {
  records: AnswerRecord[]
  details?: Record<string, AnswerDetail>
  today: GhostInfo['today']
  short: EventState
  long: EventState
  diaryDraft?: DiaryDraft | null
}

/** 이벤트(단기/장기) 진행 상태 — 재출제 추적 */
export interface EventState {
  nextIndex: number // 다음에 낼 질문 번호(0부터, 순환)
  lastShownDate: string | null
  retryIndex: number | null // 답 못한 질문: 다음 주기에 한 번만 더
  retryDone: boolean
}

export interface GhostInfo {
  name: string
  hiddenUntil: number | null // epoch ms, null이면 보임. Infinity 대신 -1 = 다시 켤 때까지
  position: { x: number; y: number } | null
  today: { lastFormat: TodayFormat | null; lastDate: string | null }
  short: EventState
  long: EventState
  seenFirstRun: boolean
  diaryDraft?: DiaryDraft | null
}

export interface AppState {
  settings: Settings
  ghost: GhostInfo
  records: AnswerRecord[]
  details?: Record<string, AnswerDetail>
  profile?: 'dev' | 'real' // 지금 records·ghost 가 어느 쪽인지(없으면 real)
  stash?: ProfileData // 쓰지 않는 쪽
}

/** 오늘 떠야 할 질문 */
export interface DuePlan {
  order?: QuestionKind[] // 머리 위 아이콘 순서(없으면 오늘 → 편지 → 일기)
  today: { due: boolean; format: TodayFormat; question: string; deliveryId?: string } | null
  short: { due: boolean; index: number; question: string; isRetry: boolean; deliveryId?: string } | null
  long: { due: boolean; index: number; question: string; isRetry: boolean; deliveryId?: string } | null
}

export interface SubmitPayload {
  kind: QuestionKind
  question: string
  answer: string
  keywords: string[]
  level: Level
  index?: number // short/long 질문 번호
  isRetry?: boolean
  deliveryId?: string // 서버 연동 시 질문 배달 id
  turns?: DiaryTurn[]
}

export interface KeywordResult {
  keywords: string[]
  level: Level
}

export type GhostMood = 'idle' | 'walk' | 'sleep' | 'happy' | 'surprised' | 'eat'

/** preload가 window.api 로 노출하는 전체 인터페이스 */
export type HubTab = 'alerts' | 'shelf' | 'settings'

export interface Api {
  getState(): Promise<AppState>
  onState(cb: (s: AppState) => void): () => void
  getDue(): Promise<DuePlan>
  submitAnswer(p: SubmitPayload): Promise<AnswerRecord>
  extractKeywords(text: string): Promise<KeywordResult>
  diaryFollowup(question: string, turns: DiaryTurn[]): Promise<DiaryAnalysis>
  saveDiaryDraft(draft: DiaryDraft | null): Promise<void>
  /** 편지·일기 창 열기 (유령 창 → main) */
  openRecord(kind: 'short' | 'long'): void
  /** 답 저장이 끝난 창 → 유령이 구슬을 병에 넣는다 */
  finishRecord(level: Level, kind: QuestionKind): void
  onOrb(cb: (level: Level, kind: QuestionKind) => void): () => void
  onDueChanged(cb: () => void): () => void
  updateSettings(patch: Partial<Settings>): Promise<void>
  setName(name: string): Promise<void>
  markFirstRunSeen(): Promise<void>
  // 창
  openShelf(): void
  openSettings(): void
  openName(): void
  openAlerts(): void
  answerToday(): void
  onOpenToday(cb: () => void): () => void
  onTab(cb: (tab: HubTab) => void): () => void
  closeSelf(): void
  quit(): void
  hideGhost(ms: number | null): void // null = 다시 켤 때까지
  showGhost(): void
  showContextMenu(): void
  // 유령 창 제어
  getBounds(): Promise<{ x: number; y: number; w: number; h: number; work: { x: number; y: number; w: number; h: number }; flipped: boolean; drift: number }>
  onFlip(cb: (flipped: boolean) => void): () => void // 위에 자리가 없으면 카드를 유령 아래에
  moveWindow(x: number, y: number): void
  setIgnoreMouse(ignore: boolean): void // true면 클릭 통과(forward)
  setDrift(x: number): void // 유령이 창 가운데에서 떠난 거리
  savePosition(x: number, y: number): void
  // 시스템 이벤트 (main → renderer)
  onIdle(cb: (idle: boolean) => void): () => void
  onAskTime(cb: () => void): () => void // 질문 시각 도달/앱 시작 시 due 있으면
  onCommand(cb: (cmd: 'speak-wake' | 'speak-return' | 'speak-bye') => void): () => void
}

declare global {
  interface Window {
    api: Api
  }
}

export const LEVEL_COLORS: Record<Level, string> = {
  5: '#3D97F2', // 매우 좋음 파랑
  4: '#45BD5C', // 좋음 초록
  3: '#FFCB2E', // 보통 노랑
  2: '#FF8A2E', // 나쁨 주황
  1: '#EC3F46' // 매우 나쁨 빨강
}
export const LEVEL_STROKES: Record<Level, string> = { 5: '#163F8C', 4: '#125C33', 3: '#A3660A', 2: '#97390D', 1: '#7A1020' }
export const LEVEL_LABELS: Record<Level, string> = { 5: '매우 좋음', 4: '좋음', 3: '보통', 2: '나쁨', 1: '매우 나쁨' }
