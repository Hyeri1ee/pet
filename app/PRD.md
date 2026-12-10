# 퇴근 유령 데스크탑 앱 PRD (Ralph 방식)

기준: Figma IA `IA_To be` + 와이어프레임. **제외: 파일 먹기, 게임 답변(단기/장기지표의 게임 UI)** — 단기·장기 이벤트 *스케줄/구슬/기록*은 만들되 답변 UI는 일반 5지선다 질문 카드로 대체하지 않고 "준비 중" 자리만 둔다.
공유 계약: `src/shared/types.ts` (수정 금지). 스택: Electron + electron-vite + React + TS. 저장은 JSON 파일(Supabase는 후속).
규칙: 태스크 1개 = 영역 1개. 완료 시 `[x]`, `progress.txt`에 한 줄. 검증은 `Done when` 명령으로.

## A. 순수 로직 (src/shared/*.ts, 테스트 포함) — 담당 agent-A
- [x] A1 `level.ts`: 이모지 번호→Level, levelColor. Done when: `npx vitest run src/shared/level.test.ts` 통과
- [x] A2 `schedule.ts`: `computeDue(state, now)`: 근무 요일만, askTime 이후, 오늘의 질문 이모지/한줄평 교대, 수요일 단기(쉬면 다음 근무일, 미응답 시 다음 주 1회 재출제), 월 마지막 근무 요일 장기(미응답 시 다음 달 1회 재출제), 이미 답한 날 제외. `applyAnswer`/`applyMissed` 상태 갱신 함수. Done when: `npx vitest run src/shared/schedule.test.ts` 통과 (수요일/휴무/월말/재출제/교대 케이스)
- [x] A3 `keywords.ts`: 한줄평→{keywords, level} 로컬 휴리스틱(사전 기반, 야근·회의·뿌듯 등). Done when: `npx vitest run src/shared/keywords.test.ts` 통과
- [x] A4 `dialogue.ts`: 상황별 대사(첫 실행/출근/점심 전/오후/퇴근 전/늦은 밤/클릭/졸다 깸/질문 도착/무작위), 이름 치환, 같은 말 반복 방지 쿨다운 `createSpeaker`. `questions.ts`: today 이모지/한줄평 문구, 단기 1~5·장기 1~3 자리표시 질문. `frequency.ts` 말 거는 간격(5단계). Done when: `npx vitest run src/shared/dialogue.test.ts` 통과
- [x] A5 `stats.ts`: 월별 병 묶기(groupByMonth), 날짜별 구슬(오늘/이벤트/특별), 주/월 자주 나온 키워드 top. Done when: `npx vitest run src/shared/stats.test.ts` 통과

## B. 메인 프로세스 (src/main/*, src/preload/index.ts) — 담당 agent-B
- [x] B1 `store.ts`: userData/state.json 로드·저장·기본값(Settings/GhostInfo), 변경 브로드캐스트. A의 함수는 import해서만 사용(없으면 동일 시그니처 가정).
- [x] B2 `windows.ts`+`index.ts`: 유령 창(transparent, frameless, alwaysOnTop screen-saver 레벨, skipTaskbar, 작업표시줄 바로 위 workArea 하단 배치, 마지막 위치 복원, 크기=settings.size), 선반/설정/이름 창(frameless 아님 가능, 각자 html 로드), 단일 인스턴스.
- [x] B3 `ipc.ts`+`preload`: `Api` 전부 구현. extractKeywords는 shared/keywords 사용. submitAnswer는 record 저장 + applyAnswer. hideGhost(30분/1시간/3시간/null), 단축키 hideShortcut 토글, powerMonitor idle(300초) → onIdle, askTime 타이머 → onAskTime, 자정 질문 만료(applyMissed), 자동 실행(setLoginItemSettings).
- [x] B4 `menu.ts`+`tray.ts`: 우클릭 메뉴(기록 보기/이름 짓기·바꾸기/숨기기 30분·1시간·3시간·다시 켤 때까지/행동 및 크기 걷기·중력·크기·투명도/말하기 켜기끄기·빈도·말풍선 시간/설정/종료), 트레이(보이기·숨기기/기록 보기/설정/종료). 종료 시 인사 후 종료(onCommand 'speak-bye', 1.5초 뒤 quit).
- Done when (B 전체): `npx electron-vite build` 종료코드 0 이고 `out/main/index.js`, `out/preload/index.js` 존재, `npx tsc --noEmit` 에서 src/main·src/preload 오류 0

## C. 유령 렌더러 (src/renderer/ghost.html, ghost/*) — 담당 agent-C
- [x] C1 `Ghost.tsx`: SVG 유령(흰 몸·검은 외곽선·헤드셋), 상태 idle(헤드셋 음악 둥실)/walk/sleep(zZ)/happy(눈웃음+하트)/surprised/눈 깜빡임. 크기 prop. 투명 배경.
- [x] C2 `useGhostBehavior.ts`: 걷기(작업표시줄 위 왔다갔다, settings.walk), 가만히, 드래그(놓은 자리 저장, 작업표시줄 위로 스냅), 클릭 반응(머리/몸 구분 깜짝+한마디), 마우스 좌우 쓰다듬기, 더블클릭→openShelf, 우클릭→showContextMenu, 유령/말풍선/카드 영역 밖은 setIgnoreMouse(true), idle→졸기→깨서 한마디. 
- [x] C3 `Bubble.tsx`+`useTalk.ts`: 말풍선, dialogue.createSpeaker로 시간대·무작위 말 걸기(빈도 설정, 몇 초 뒤 사라짐), 첫 실행/출근/돌아옴/종료 인사.
- [x] C4 `QuestionFlow.tsx`: 질문 도착 아이콘(머리 위 편지 A안, 통통 튐) → 클릭 시 말풍선 안에서 답하기. 이모지 날: 이모지 5개 버튼(매우 좋음→매우 나쁨 순)을 누르면 확인 없이 구슬 단계로. 한줄평 날: 입력(40자, Enter)→extractKeywords→"회의, 피곤… 오늘의 구슬은 '나쁨'이구나" 말풍선→구슬 단계. 단, 키워드가 없거나 좋은/나쁜 키워드가 섞여 점수가 애매하면(`isAmbiguous`) 결과 말풍선 대신 "오늘 구슬이 '나쁨' 맞아?" 확인 카드(계산값 미리 선택)로 한 번 되묻는다. 자정 지나면 아이콘 사라짐. 단기/장기 도착 시 아이콘만 표시하고 "준비 중" 말풍선(게임 답변 제외).
- [x] C5 `OrbInsert.tsx`: 구슬 넣기 연출 5단계(구슬 등장→옆에 이번 달 유리병 등장→유령이 구슬 들고 병까지 걸어감→쏙 넣기→병 사라짐), 구슬 색=LEVEL_COLORS, 끝나면 submitAnswer 호출. 별도 창 없음.
- Done when (C 전체): `npx electron-vite build` 가 `out/renderer/ghost.html` 생성, `npx tsc --noEmit` 에서 src/renderer/ghost* 오류 0

## D. 선반·설정·이름 렌더러 (shelf.html, settings.html, name.html) — 담당 agent-D
- [x] D1 선반 창: 연도 ◀▶, 병 3칸×4(1달=병1개, 구슬 미니 표시), 이번 달 파란 테두리. 병 클릭→병 자세히(월 달력 월~금 열, 구슬 색, 오늘+이벤트 쌍/삼각 배치), 오른쪽 자주 나온 키워드(이번 주/이번 달 토글, 칩+횟수). 구슬 클릭→구슬 자세히(날짜 요일, 단계 라벨, 질문·내 답·결과·키워드, 이벤트/특별 구슬은 질문별 답변). 닫기 X.
- [x] D2 설정 창: 탭 근무 요일/일반. 월~일 원형 토글(기본 월~금, "근무 요일에만 질문이 와요"), 컴퓨터 켜면 자동 실행, 질문 받을 시간, 언어. updateSettings 즉시 반영.
- [x] D3 이름 짓기 창: 입력+저장→setName→closeSelf.
- [x] D4 공통 스타일 `renderer/common.css`(흑백 외곽선 와이어프레임 톤, 폰트 시스템), 구슬/병 SVG 컴포넌트 `renderer/shared-ui/Orb.tsx, Jar.tsx` (D가 소유, C의 OrbInsert는 자체 SVG 사용해 의존 없음).
- Done when (D 전체): `npx electron-vite build` 가 `out/renderer/shelf.html settings.html name.html` 생성, `npx tsc --noEmit` 에서 해당 파일 오류 0

## E. 통합 (오케스트레이터)
- [x] E1 `npx tsc --noEmit` 전체 0, `npx vitest run` 전체 통과, `npx electron-vite build` 성공
- [x] E2 앱 실제 실행 스모크: `npx electron-vite dev` 5초 구동 후 크래시 로그 없음
