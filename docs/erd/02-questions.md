# 2. questions — 질문 목록

> **개정 (2026-12-05)**: Figma `IA_To be` 기준으로 전면 수정. 기존 "단기 5개 중 매일 3개 랜덤 · 장기 3개 중 1개 고르기 · 0~100 점수" 는 **Figma To be에 없음 → 제외**
> 기획 근거: Figma `IA_To be` 3. 오늘의 질문 · 4. 단기지표 이벤트 · 5. 장기지표 이벤트 (기존 [기획정리.md](../기획정리.md) 3 · 4 는 이 개정으로 대체)
> 배경: [Supabase 구조](00-supabase-구조.md) · 앞 단계: [users](01-users.md)

## 왜 필요한가
- 앱이 사용자에게 보여줄 **질문의 원본 목록**
- 누구에게 언제 어떤 질문이 나왔는지는 `question_deliveries`(3번), 사용자의 답은 `answers`(4번)에 따로 저장 → 여기에는 **질문 자체**만 둠
- 질문은 앱 코드가 아니라 **DB 테이블에 seed 로 넣음** → 나중에 관리자 웹에서 바로 수정 가능 ([A-7](../기획정리_추가정리필요요소.md) 결정)

## 질문 종류 3가지 (`kind`)

| kind | 이름 | 언제 | 몇 개 | 답하는 방식 |
| --- | --- | --- | --- | --- |
| `today` | 오늘의 질문 | **근무 요일마다** (기본 월~금), 질문 받을 시간쯤 | 하루 1개. **이모지 / 한줄평이 번갈아** (월~금이면 3일 · 2일) | 이모지 5개 중 1개 선택 / 한 줄 쓰기 |
| `short` | 단기지표 이벤트 | **매주 수요일** (쉬면 다음 근무 요일) | 1주 1개. 단기지표 **1~5가 차례대로** | 게임처럼 답함 (내용은 나중에 추가) |
| `long` | 장기지표 이벤트 | **한 달에 한 번, 마지막 근무 요일** (단기와 같은 날이면 함께) | 1달 1개. 장기지표 **1~3이 차례대로** | 게임처럼 답함 (내용은 나중에 추가) |

- `today` 는 질문이 **2개뿐** (이모지 질문 1 + 한줄평 질문 1). 날마다 번갈아 나옴
- `short` 5개 · `long` 3개는 **번호(`seq`) 순서대로** 한 개씩. 랜덤이 아님

## 다른 테이블과 다른 점: `user_id` 가 없음
- 질문은 **모든 사용자가 같이 보는 공용 데이터**라 "누구 것" 칸이 필요 없음 → 공통 규칙의 `user_id` 예외
- RLS: **로그인한 사람은 읽기만 가능**, 쓰기 · 수정 · 삭제 정책은 만들지 않음

## 예시 데이터 (seed 10개)

| kind | code | seq | answer_type | indicator | 질문 | cycle | interaction_key |
| --- | --- | --- | --- | --- | --- | --- | --- |
| today | TODAY_EMOJI | (없음) | emoji | 오늘의 기분 | 오늘 하루는 어땠나요? (😡😟😐🙂😄) | daily | (없음) |
| today | TODAY_ONELINE | (없음) | text | 오늘의 한줄평 | 오늘 하루 업무를 한 줄로 적어 주세요 | daily | (없음) |
| short | SHORT_1 | 1 | game | 단기지표 1 | (내용 추후 추가) | weekly | (추후) |
| short | SHORT_2 ~ SHORT_5 | 2~5 | game | 단기지표 2~5 | (내용 추후 추가) | weekly | (추후) |
| long | LONG_1 | 1 | game | 장기지표 1 | (내용 추후 추가) | monthly | (추후) |
| long | LONG_2 · LONG_3 | 2 · 3 | game | 장기지표 2 · 3 | (내용 추후 추가) | monthly | (추후) |

- 단기 · 장기 질문의 **문구 · 게임 연출 내용은 Figma 에서도 "나중에 추가"** → seed 의 `body` 는 임시 문구, `interaction_key` 는 비워 둠. 정해지면 값만 채움 (칸 구조는 안 바뀜)
- ~~기존 seed 8개 (RESIGN_URGE · WORK_STRESS · WORKLOAD · EMOTION_DRAIN · ACHIEVEMENT · WELFARE · CULTURE · STABILITY, 도장 · 풍선 · 서류 · HP · 선물상자 등 연출)~~ → **Figma To be에 없음 → 제외.** 지표 5개 · 3개의 내용이 정해질 때 참고 자료로만 남김 (DB 에는 넣지 않음)

## 칸(컬럼) 설명

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `id` | 질문 고유 번호 | `q1a2c3d4-…` | uuid |
| `code` | 질문을 가리키는 짧은 이름 | `TODAY_EMOJI` | 겹치지 않음(unique). seed 를 다시 넣어도 중복 안 되게 함 |
| `kind` | 질문 종류 | `today` / `short` / `long` | 허용값 세 개만 |
| `seq` | 같은 종류 안의 차례 | 1~5 (`short`) / 1~3 (`long`) / null (`today`) | **차례대로 1개씩** 나오는 기준. `(kind, seq)` unique |
| `answer_type` | 답하는 모양 | `emoji` / `text` / `game` | 이모지 선택 · 한 줄 쓰기 · 게임. 한줄평(`text`) 만 **키워드를 뽑음** |
| `indicator` | 항목 이름 | 단기지표 1 | 화면에 보여줄 이름 |
| `body` | 질문 문구 | 오늘 하루는 어땠나요? | 비어 있으면 안 됨 |
| `cycle` | 나오는 주기 | `daily` / `weekly` / `monthly` | `today` = daily, `short` = weekly, `long` = monthly |
| `interaction_key` | 게임 연출 종류 | (추후) | `game` 질문의 연출. 앱에 만들어진 연출 중 고름. 지금은 null |
| `config` | 연출별 세부값 (jsonb) | `{}` | 게임 규칙 · 5단계 변환 기준 등이 정해지면 채움. 지금은 빈 값 |
| `sort_order` | 표시 순서 | 1~10 | |
| `is_active` | 지금 쓰는 질문인지 | true / false | 질문을 지우지 않고 빼기 위해 |
| `created_at` | 만든 시각 | 2026-12-05 10:00 | |

- ~~`direction`(negative / positive, 점수 뒤집기)~~: 0~100 점수가 없어져서 **칸 삭제**. 결과는 5단계(`level`)로 바로 저장하고, 방향 보정은 5단계 변환 규칙(`config`)에서 함

## 다른 테이블과 연결
> **질문 하나는 여러 번 나올 수 있고, 여러 사람이 답할 수 있다**

```
questions (10개)
  └── question_deliveries.question_id   ← 누구에게 언제 나왔나 (3번)
  └── ghost_events.last_question_id / reissue_question_id   ← 이벤트별 마지막 · 재출제 질문 (6번)
```

- `answers` 는 질문을 직접 가리키지 않고 `delivery_id` → `question_deliveries` → `questions` 로 알 수 있음
- "오늘 어떤 질문이 나오는지"는 questions 가 아니라 **DB 함수**(`draw_daily_questions`, `draw_monthly_questions`)가 정하고, 결과가 `question_deliveries` 에 쌓임

## SQL 초안

```sql
create table questions (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique,
  kind            text not null check (kind in ('today', 'short', 'long')),
  seq             smallint,                    -- today 는 null
  answer_type     text not null check (answer_type in ('emoji', 'text', 'game')),
  indicator       text not null,
  body            text not null,
  cycle           text not null check (cycle in ('daily', 'weekly', 'monthly')),
  interaction_key text,                        -- game 연출. 지금은 null
  config          jsonb not null default '{}',
  sort_order      int  not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  unique (kind, seq),                          -- null 은 서로 다른 값이라 today 2개는 허용됨
  check ((kind = 'today' and seq is null) or (kind = 'short' and seq between 1 and 5)
         or (kind = 'long' and seq between 1 and 3))
);

alter table questions enable row level security;

-- 로그인한 사람(익명 로그인 포함)은 읽기만. insert/update/delete 정책은 만들지 않음
create policy "질문 읽기" on questions
  for select to authenticated using (true);

-- seed (일부)
insert into questions (code, kind, seq, answer_type, indicator, body, cycle, sort_order) values
  ('TODAY_EMOJI',   'today', null, 'emoji', '오늘의 기분',   '오늘 하루는 어땠나요?',                 'daily',   1),
  ('TODAY_ONELINE', 'today', null, 'text',  '오늘의 한줄평', '오늘 하루 업무를 한 줄로 적어 주세요', 'daily',   2),
  ('SHORT_1', 'short', 1, 'game', '단기지표 1', '(내용 추후 추가)', 'weekly',  3),
  -- SHORT_2 ~ SHORT_5, LONG_1 ~ LONG_3 도 같은 모양
  ('LONG_1',  'long',  1, 'game', '장기지표 1', '(내용 추후 추가)', 'monthly', 8);
```

- 읽기 정책을 `using (true)` 로 둔 이유: **과거 답변 화면에서 지금은 안 쓰는 질문의 문구도 보여줘야 함**. 쓰는 질문만 뽑는 건 DB 함수가 `is_active` 로 거름
- 인덱스: 10개 안팎이라 **기본키 + `code` · `(kind, seq)` unique 만으로 충분**

## 결정 · 메모
- **Figma 개정 (2026-12-05)**: `kind` 를 `short`/`long` 에서 `today`/`short`/`long` 으로 바꿈. 오늘의 질문 = `today`, 단기지표 = `short`(주 1회), 장기지표 = `long`(월 1회)
- **`seq` 를 넣음**: 단기 1~5 · 장기 1~3 이 "차례대로 1개씩"이라 순서를 칸으로 가짐. 어디까지 나왔는지는 `ghost_events.next_seq`
- **`answer_type` 을 넣음**: 이모지 / 한줄평 / 게임 구분용. `today` 의 교대는 이 값으로 확인 (이모지 ↔ 텍스트)
- **`direction` 삭제**: 점수가 없음. 5단계(1 아주 나쁨 … 5 아주 좋음) 변환 기준은 질문별 `config` 로 둘 수 있음 (게임 내용이 정해질 때)
- **지표 테이블 · 선택지 테이블은 여전히 없음**: 이모지 5개는 앱 상수 (😡😟😐🙂😄 → level 1~5). 게임 선택지는 `config`
- **문구가 바뀌는 경우**: 문구 수정 대신 새 질문을 추가하고 이전 질문은 `is_active = false` (같은 `seq` 를 쓰려면 이전 질문의 `seq` 를 비움)
- ~~장기 질문 "3개 중 1개 고르기" · 단기 "5개 중 3개 랜덤"~~: **Figma To be에 없음 → 제외** (순서대로 1개씩)
- **미정**: 단기 · 장기 질문의 실제 문구 · 게임 연출 · 게임 결과 → 5단계 변환 규칙 (Figma "내용은 나중에 추가")
- 기존 [A-6](../기획정리_추가정리필요요소.md) (장기 날짜) 는 Figma 로 **해결**: 매달 **마지막 근무 요일**

## 이해 확인

<details>
<summary>질문 3개 (펼치기, 개정 전 기록)</summary>

1. questions 에는 왜 `user_id` 칸이 없을까?
2. 질문을 지우지 않고 `is_active` 로 빼는 이유는?
3. 앱이 questions 에 새 질문을 `insert` 하려고 하면 어떻게 될까?

| # | 혜리 님 답 | 확인 |
| --- | --- | --- |
| 1 | | |
| 2 | | |
| 3 | | |

> ✅ questions 이해 완료 (2026-11-21). 2026-12-05 Figma 개정으로 구조가 바뀜 (위 질문의 답은 그대로 유효)

</details>
