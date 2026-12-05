# 퇴사각 펫 — 전체 ERD

> 활성 테이블 7개 + 보류 1개(`intimacy_logs`)를 하나로 합친 관계도. 각 테이블의 자세한 설명 · 예시 · SQL 은 [00-진행현황.md](00-진행현황.md) 의 문서를 봄
> **기준: Figma `IA_To be` (2026-12-05 개정, 팀 확정안)**. 기존 [기획정리.md](../기획정리.md) · [기획정리_추가정리필요요소.md](../기획정리_추가정리필요요소.md) 와 충돌하면 Figma 가 이김 · 기초: [Supabase 구조](00-supabase-구조.md)
> 그림 파일: [ERD.png](ERD.png)
> ⚠️ **ERD.png 는 개정 전(2026-11-21) 그림이라 아래 Mermaid · 표와 다름** (점수 `score`, `short`/`long` 구슬, 친밀도 포함). 이미지를 다시 만들 수 없어서 **이 문서의 Mermaid · 텍스트 도표가 최신**. PNG 는 나중에 새로 내보내야 함

## 한 줄 요약
- **사용자는 `auth.users`** (Supabase 가 관리) 하나. 그 사용자에게 **오늘의 질문 · 단기지표 · 장기지표**가 나오고(`question_deliveries`), 답하면(`answers`: 원문 + **5단계 `level`** + 한줄평 **키워드**) 그 답의 **구슬**(`balls`: 5단계 색)이 생김
- 유령 이름과 **이벤트 진행 정보**(마지막으로 뜬 날 · 다음 질문 · 재출제 여부)는 `ghosts` · `ghost_events`, 취향은 `settings`
- 질문 · 답 · 구슬 · 이벤트 진행은 **전부 DB 함수가 만들고 바꿈**. 앱은 읽기만 함 (조작 방지). 이름과 설정만 앱이 직접 바꿈
- 친밀도(`intimacy_logs`, `ghosts.intimacy_score` / `stage`, `add_intimacy`)는 **Figma To be에 없음 → 보류(MVP 제외)**

## 질문 · 구슬 규칙 (Figma 요약)

| 질문 kind | 언제 | 개수 | 답 모양 | 구슬 kind | 안 답하면 |
| --- | --- | --- | --- | --- | --- |
| `today` 오늘의 질문 | 근무 요일마다 (기본 월~금), 4시쯤 | 1개. **이모지 ↔ 한줄평 교대** | 이모지(😡😟😐🙂😄) / 한줄평 → 키워드 → 5단계 | `today` 오늘의 구슬 | 구슬 · 불이익 없음, 그날 자정 사라짐 |
| `short` 단기지표 | 매주 수요일 (쉬면 다음 근무 요일) | 1개. 1~5 **차례대로** | 게임 → 5단계 | `event` 이벤트 구슬 (같은 5색 + 구분 디자인) | 자정 사라지고 **다음 주에 한 번만 더** |
| `long` 장기지표 | 매달 마지막 근무 요일 | 1개. 1~3 **차례대로** | 게임 → 5단계 | `special` 특별한 구슬 (반짝임) | 자정 사라지고 **다음 달에 한 번만 더** |

- 5단계 `level`: 1 아주 나쁨 · 2 나쁨 · 3 보통 · 4 좋음 · 5 아주 좋음 → 구슬 색 빨강 · 주황 · 노랑 · 연두 · 초록 (색은 확정 필요)
- 하루 구슬 최대 3개 (오늘의 + 이벤트 + 특별). 구슬 1개 = 답 1개

## 관계도

```mermaid
erDiagram
    auth_users ||--|| ghosts : "유령 1마리"
    auth_users ||--|| settings : "설정 1세트"
    auth_users ||--o{ question_deliveries : "질문 받음"
    auth_users ||--o{ balls : "구슬"
    questions ||--o{ question_deliveries : "나옴"
    question_deliveries ||--o| answers : "답"
    balls ||--|| answers : "1구슬 = 1답"
    ghosts ||--o{ ghost_events : "단기 · 장기 진행 (2줄)"
    questions ||--o{ ghost_events : "마지막 · 재출제 질문"
    ghosts ||..o{ intimacy_logs : "보류 (Figma To be에 없음)"

    auth_users {
        uuid id PK "Supabase 관리"
        text email
        bool is_anonymous
    }
    questions {
        uuid id PK
        text code UK
        text kind "today | short | long"
        smallint seq "short 1~5, long 1~3, today null"
        text answer_type "emoji | text | game"
        text indicator
        text body
        text cycle "daily | weekly | monthly"
        text interaction_key "게임 연출 (추후)"
        jsonb config
        int sort_order
        bool is_active
        timestamptz created_at
    }
    question_deliveries {
        uuid id PK
        uuid user_id FK
        uuid question_id FK
        text kind "today | short | long"
        text period_key "D:날짜 | W:연-주 | M:연-월"
        text status "pending | answered"
        bool is_reissue "재출제로 나온 것"
        timestamptz delivered_at
        timestamptz expires_at "나온 날 자정"
    }
    answers {
        uuid id PK
        uuid delivery_id FK, UK
        uuid ball_id FK, UK
        uuid user_id FK
        text raw_value "이모지 | 한줄평 원문 | 게임 결과"
        smallint level "1~5 최종 결과"
        text_array keywords "한줄평 날만"
        date answer_date
        timestamptz created_at
    }
    balls {
        uuid id PK
        uuid user_id FK
        text kind "today | event | special"
        date ball_date
        smallint level "1~5"
        text color "level 에서 자동"
        timestamptz created_at
    }
    ghosts {
        uuid user_id PK, FK
        text name
        int intimacy_score "보류"
        smallint stage "보류"
        timestamptz created_at
        timestamptz updated_at
    }
    ghost_events {
        uuid user_id PK, FK
        text kind PK "short | long"
        date last_shown_date
        uuid last_question_id FK
        smallint next_seq "다음 질문 번호"
        uuid reissue_question_id FK "다시 낼 질문"
        bool last_was_reissue "직전이 재출제였나"
        timestamptz updated_at
    }
    intimacy_logs {
        uuid id PK "보류"
        uuid user_id FK
        text source "stroke | answer | presence"
        int amount
        int points
        date log_date
        timestamptz created_at
    }
    settings {
        uuid user_id PK, FK
        time question_time "질문 받을 시간"
        smallint_array work_days "근무 요일, 기본 월~금"
        text language
        bool auto_launch
        bool talk_enabled
        smallint talk_frequency "1~5"
        int bubble_seconds
        text ghost_size "small | normal | large"
        smallint opacity
        text movement
        bool gravity
        timestamptz hidden_until
        text hide_shortcut
        text timezone
        timestamptz created_at
        timestamptz updated_at
    }
```

- `answers` · `balls` · `question_deliveries` 에도 `user_id` 가 있음 (`auth.users.id` 를 가리킴, RLS 용)
- `ghost_events.user_id` 는 `ghosts.user_id` 를 가리킴. `(user_id, kind)` 가 기본키 (유령당 `short` · `long` 2줄)
- **보류 표시**: 점선(`..`) 관계 · `intimacy_logs` 전체 · `ghosts.intimacy_score` / `stage` 는 **Figma To be에 없음 → 보류(MVP 제외)**. 활성 흐름에서 쓰지 않음
- Mermaid 에는 배열 타입 기호가 없어서 `text_array` = `text[]`, `smallint_array` = `smallint[]`

## 관계 표

| 관계 | 연결 칸 | 뜻 |
| --- | --- | --- |
| `auth.users` 1 ↔ 1 `ghosts` | `ghosts.user_id` (기본키) | 사용자당 유령 1마리 |
| `auth.users` 1 ↔ 1 `settings` | `settings.user_id` (기본키) | 사용자당 설정 1세트 |
| `ghosts` 1 → 2 `ghost_events` | `ghost_events.(user_id, kind)` | 단기 · 장기 이벤트 진행 정보 |
| `auth.users` 1 → N `question_deliveries` | `user_id` | 근무 요일마다 질문, 주 · 달마다 이벤트 |
| `questions` 1 → N `question_deliveries` | `question_id` | 한 질문이 여러 사람 · 여러 번 나옴 |
| `question_deliveries` 1 → 0~1 `answers` | `answers.delivery_id` (unique) | 나온 질문에 답은 하나 (안 할 수도 있음) |
| `balls` 1 ↔ 1 `answers` | `answers.ball_id` (unique) | 구슬 1개 = 답 1개 |
| `questions` 1 → N `ghost_events` | `last_question_id` · `reissue_question_id` | 마지막으로 뜬 질문 · 다시 낼 질문 |
| ~~`ghosts` 1 → N `intimacy_logs`~~ | ~~`intimacy_logs.user_id`~~ | **보류(MVP 제외)** |

## 테이블 한눈에 보기

| # | 테이블 | 한 줄 설명 | 누가 채우나 | 앱 권한 | 문서 |
| --- | --- | --- | --- | --- | --- |
| – | `auth.users` | 사용자 (로그인 정보) | Supabase | 본인 정보만 | [01](01-users.md) |
| 2 | `questions` | 질문 10개 (오늘 2 + 단기 5 + 장기 3) | seed | 읽기 | [02](02-questions.md) |
| 3 | `question_deliveries` | 누구에게 언제 어떤 질문이 나왔나 (재출제 표시 포함) | DB 함수 | 읽기 | [03](03-question-deliveries.md) |
| 4 | `answers` | 내가 한 답 (원문 + 5단계 `level` + 한줄평 `keywords`) | DB 함수 | 읽기 | [04](04-answers.md) |
| 5 | `balls` | 구슬 (오늘의 · 이벤트 · 특별한), 5단계 색 | DB 함수 | 읽기 | [05](05-balls.md) |
| 6 | `ghosts` | 내 유령 (이름. 친밀도 칸은 보류) | 가입 트리거 | 읽기, **이름만 수정** | [06](06-ghosts.md) |
| 6-2 | `ghost_events` | 이벤트별 마지막으로 뜬 날 · 다음 질문 · 재출제 여부 | 가입 트리거 + DB 함수 | 읽기 | [06](06-ghosts.md) |
| 7 | ~~`intimacy_logs`~~ | **보류(MVP 제외)**: Figma To be에 없음 | – | – | [07](07-intimacy-logs.md) |
| 8 | `settings` | 메뉴 설정값 (질문 시간 · 근무 요일 · 크기 · 투명도 · 말 빈도 · 말풍선 시간 · 숨김 · 언어 · 자동 실행) | 가입 트리거 | 읽기 + **수정** | [08](08-settings.md) |

- 공통: `user_id` 로 "내 것만 보이게" RLS. `questions` 만 모두가 같이 읽는 공용 데이터라 `user_id` 가 없음
- `ghosts` · `settings` 는 사용자당 1줄이라 `user_id` 가 기본키, `ghost_events` 는 `(user_id, kind)` (나머지는 `id` uuid)

## 함수 · 트리거 한눈에 보기

| 이름 | 종류 | 하는 일 | 상태 | 문서 |
| --- | --- | --- | --- | --- |
| `draw_daily_questions()` | 함수 | 근무 요일이면 오늘의 질문 1개 (직전과 **반대 종류: 이모지 ↔ 한줄평**) 생성. **단기지표 날**이면 `short` 1개도 (재출제 우선, 아니면 `next_seq` 순서). 이미 뽑았으면 같은 줄 | 활성 | [03](03-question-deliveries.md) |
| `draw_monthly_questions()` | 함수 | **마지막 근무 요일**에 `long` 1개 (재출제 우선, 아니면 `next_seq` 순서) | 활성 | [03](03-question-deliveries.md) |
| `submit_answer()` | 함수 | 답 검증 → `level`(5단계) 확정 (이모지는 계산, 한줄평 · 게임은 앱이 보낸 값 검사) → 구슬 만들기 → `answers` 저장(`raw_value` · `level` · `keywords`) → 질문 `answered` → "새 구슬" 반환 | 활성 | [04](04-answers.md) · [05](05-balls.md) |
| `handle_new_user` | 트리거 (`auth.users` 에 줄이 생길 때) | `ghosts` · `settings` · `ghost_events`(short · long) 를 기본값으로 생성 | 활성 | [06](06-ghosts.md) · [08](08-settings.md) |
| ~~`add_intimacy()`~~ | 함수 | `stroke` · `presence` 로 친밀도 기록 쌓기 | **Figma To be에 없음 → 보류(MVP 제외)** | [07](07-intimacy-logs.md) |
| ~~`intimacy_stage(score)`~~ | 함수 | 점수 → 단계(1~5) | **보류** | [06](06-ghosts.md) |
| ~~`add_points_to_ghost`~~ | 트리거 (`intimacy_logs`) | `ghosts.intimacy_score` 에 점수를 더함 | **보류** | [07](07-intimacy-logs.md) |
| ~~`sync_ghost_stage`~~ | 트리거 (`ghosts.intimacy_score`) | `ghosts.stage` 를 점수로 다시 계산 | **보류** | [06](06-ghosts.md) |

## 데이터가 흐르는 모습

```
[근무 요일, 질문 받을 시간 ±20분 랜덤]
      │ 앱이 draw_daily_questions() 호출 (마지막 근무 요일이면 draw_monthly_questions() 도)
      ▼
question_deliveries
  ├─ today (하루 1줄: 이모지 ↔ 한줄평)
  ├─ short (수요일, 단기지표 1~5 차례대로)      ← ghost_events(short).next_seq / 재출제
  └─ long  (마지막 근무 요일, 장기지표 1~3 차례대로) ← ghost_events(long).next_seq / 재출제
      │ 질문 아이콘을 눌러 시작 → 사용자가 답함
      │   · 이모지: 5개 중 1개 → 바로 5단계 (확인 없이)
      │   · 한줄평: 한 줄 쓰기 → 키워드 뽑기 → 5단계 (→ 유령이 확인 말풍선: 미확정)
      │   · 게임(단기/장기): 게임 결과 → 5단계
      │ 앱이 submit_answer() 호출
      ▼
answers (raw_value + level + keywords) ──1:1──▶ balls (today / event / special, level 의 색)
      │                                              │
      └─ 구슬 넣기 연출 (버튼 없이 바로) ◀── "새 구슬 생김"
                                                     ▼
                                   유리병 선반: ball_date 의 달 = 병 1개, 구슬 색 · 날짜별 펼치기
                                   구슬을 누르면 이모지 / 한줄평 + 키워드, 이벤트 · 특별은 그 답변
                                   자주 나온 키워드 = answers.keywords 집계 (이번 주 · 이번 달)

답 안 한 날: 구슬 · 불이익 없음. 질문 아이콘은 자정에 사라짐
  └ 단기: 다음 주에 같은 질문 1회 / 장기: 다음 달에 같은 질문 1회 (ghost_events.reissue_question_id → question_deliveries.is_reissue)

(보류) 쓰다듬기 · 켜 두기 → add_intimacy() → intimacy_logs → ghosts.intimacy_score / stage   ← Figma To be에 없음
```

## 만드는 순서 (마이그레이션)

외래키가 가리키는 쪽을 먼저 만듦

| 순서 | 만들 것 | 이유 |
| --- | --- | --- |
| 1 | `questions` (+ seed 10개) | `question_deliveries` · `ghost_events` 가 가리킴 |
| 2 | `settings` | 가입 트리거가 insert 함 |
| 3 | `ghosts` | `ghost_events` 가 가리킴 (친밀도 칸은 보류지만 칸은 만듦) |
| 4 | `ghost_events` | `ghosts` · `questions` 가 있어야 함 |
| 5 | `handle_new_user` 트리거 | `ghosts` · `settings` · `ghost_events` 가 있어야 함 |
| 6 | `question_deliveries` | `questions` 가 있어야 함 |
| 7 | `balls` | `answers` 가 가리킴 |
| 8 | `answers` | `question_deliveries` · `balls` 가 있어야 함 |
| 9 | 함수 `draw_daily_questions` · `draw_monthly_questions` · `submit_answer` | 테이블이 다 있어야 함 |
| (보류) | `intimacy_logs` · `add_points_to_ghost` · `intimacy_stage` · `sync_ghost_stage` · `add_intimacy` | MVP 제외. 다시 쓸 때 [07](07-intimacy-logs.md) 참고 |

## 아직 정해지지 않은 것

테이블 **구조(칸)는 거의 확정**이고, 아래는 **값 · 규칙**이라 정해지면 함수나 seed 만 바뀜

| 항목 | 영향받는 곳 |
| --- | --- |
| 단기 · 장기 질문의 **문구 · 게임 내용** (Figma "나중에 추가") | `questions.body` · `interaction_key` · `config` |
| 게임 결과 → 5단계 변환 규칙, 한줄평 키워드 → 5단계 규칙 (AI 흐름은 [developEdge 제안](../developEdge/AI-키워드-추출-개발방법.md), 미확정) | `submit_answer` · `questions.config` |
| 한줄평 **"유령이 결과 확인" 말풍선** 유지 여부 (AI 오류가 심하지 않으면 없애는 방향) | 앱 로직 (저장 칸은 같음) |
| 이벤트 구슬을 오늘의 구슬과 **따로 1개** 줄지 (Figma "확정 필요") | `balls.kind` |
| 구슬 5색 · 이벤트 · 특별 구슬 디자인 | `balls.color` 식 · 앱 |
| 구슬 넣기 연출이 별도 창인지 | 앱 |
| 재출제되는 주 · 달에 **새 질문도 같이** 낼지 / 질문 순환(5 → 1) | `draw_daily_questions` · `unique` 규칙 ([03 메모](03-question-deliveries.md)) |
| 수요일에 쉬고 그 주에 근무 요일이 없는 경우 | `draw_daily_questions` |
| [B-1](../기획정리_추가정리필요요소.md) 컴퓨터가 꺼져 있었으면 켤 때 질문이 도착하는지 | 앱 로직 |
| [B-4](../기획정리_추가정리필요요소.md) 답변 수정 가능 여부 (Figma 언급 없음 → 수정 없음 유지) | `answers.updated_at` 추가 여부 |
| [B-9](../기획정리_추가정리필요요소.md) 첫 실행에 이름을 받는지 | `ghosts.name` 의 `not null` 여부 |
| [C-5](../기획정리_추가정리필요요소.md) 언어 범위 | `settings.language` 의 `check` |
| 말 거는 빈도 5단계 · 말풍선 시간 · 투명도 최소값의 실제 값 | 앱 · `settings` 기본값 |
| 기기마다 다른 설정(자동 실행 · 단축키 · 숨김) | 컴퓨터를 여러 대 쓰게 되면 `device_settings` 추가 ([08 메모](08-settings.md)) |

**Figma To be에 없어 제외된 것** (삭제하지 않고 문서에 취소선 · 보류로 남김): 친밀도(점수 · 단계 · `intimacy_logs`) · 쓰다듬기 · 친밀도별 말투 · "활동 중 시간" 집계 · 퇴사각 지수 숫자 · 0~100 점수 · `balls.score` · "장기 3개 중 1개 선택" · "단기 5개 중 3개 랜덤" · 하루 평균 점수 → 구슬 (해당 기획정리 항목 A-5 · A-9 · A-10 · B-10 은 보류)
