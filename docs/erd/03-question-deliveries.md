# 3. question_deliveries — 누구에게 언제 어떤 질문이 나왔나

> **개정 (2026-12-05)**: Figma `IA_To be` 기준. 기존 "매일 3개 뽑기 · `draw_group` 3개 묶음 · `skipped`" 는 **Figma To be에 없음 → 제외**
> 기획 근거: Figma `IA_To be` 3(오늘의 질문) · 4(단기지표) · 5(장기지표)
> 앞 단계: [users](01-users.md) · [questions](02-questions.md) / 다음 단계: [answers](04-answers.md)

## 왜 필요한가
- questions 는 질문 **10개의 원본 목록**일 뿐, **누구에게 어떤 질문이 나왔는지**는 모름
- "오늘 나에게 나온 질문", "이번 주 단기지표", "이번 달 장기지표" 를 기억하는 곳
- 이게 없으면 앱을 껐다 켜거나 여러 번 열 때마다 **질문이 다시 뽑혀서 바뀜**
- 답변(`answers`)은 이 "나온 질문" 한 줄에 **붙는 것** → 나오지 않은 질문에는 답할 수 없음

## 다른 테이블과 다른 점
- **기록 테이블**이라 `user_id` 가 있음 (RLS 로 내 것만 보임)
- 앱이 직접 `insert` · `update` 하지 않음. **DB 함수가 만들고 상태를 바꿈** (조작 방지)

## 언제 몇 줄이 생기나

| kind | 주기 | `period_key` | 줄 수 |
| --- | --- | --- | --- |
| `today` | 근무 요일마다 | `D:2026-12-02` | **하루 1줄** (이모지 ↔ 한줄평 교대) |
| `short` | 매주 수요일 (쉬면 다음 근무 요일) | `W:2026-W49` | **주 1줄** (단기지표 `seq` 순서대로) |
| `long` | 매달 마지막 근무 요일 | `M:2026-11` | **달 1줄** (장기지표 `seq` 순서대로) |

- 근무 요일이 아닌 날(기본: 토 · 일)은 **아무 줄도 안 생김**
- 같은 날 `today` + `short` (+ `long`) 이 **함께** 나올 수 있음 → 하루 최대 3줄 = 구슬도 최대 3개 ([balls](05-balls.md))

## 예시 데이터

사용자 `a1b2…` (근무 요일 월~금). 2026-11-25 ~ 12-04

| kind | 질문 (`code`) | period_key | status | is_reissue | delivered_at | expires_at |
| --- | --- | --- | --- | --- | --- | --- |
| short | SHORT_1 | `W:2026-W48` | pending (만료) | false | 11-25(수) 16:02 | 11-26 00:00 |
| long | LONG_1 | `M:2026-11` | answered | false | 11-30(월) 16:05 | 12-01 00:00 |
| today | TODAY_EMOJI | `D:2026-12-01` | answered | false | 12-01(화) 16:03 | 12-02 00:00 |
| today | TODAY_ONELINE | `D:2026-12-02` | answered | false | 12-02(수) 16:01 | 12-03 00:00 |
| short | SHORT_1 | `W:2026-W49` | answered | **true** | 12-02(수) 16:01 | 12-03 00:00 |
| today | TODAY_EMOJI | `D:2026-12-03` | pending (만료) | false | 12-03(목) 16:04 | 12-04 00:00 |
| today | TODAY_ONELINE | `D:2026-12-04` | answered | false | 12-04(금) 16:00 | 12-05 00:00 |

- 11-25 단기지표 1: 안 눌러서 **자정에 사라짐** (구슬 · 불이익 없음) → **다음 주(12-02)에 같은 질문이 한 번만 더** (`is_reissue = true`)
- 11-30(월) 은 11월의 마지막 근무 요일 → 장기지표 1 이 나옴. 이번 주 수요일(12-02)에는 오늘의 질문(한줄평) + 재출제된 단기지표 1 이 같이 나옴
- 12-03 오늘의 질문: 안 답함 → 구슬 없음. 다음 날은 **교대 순서대로** 한줄평 (건너뛰어도 순서는 이어짐)

## 칸(컬럼) 설명

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `id` | 이 "나온 질문" 한 줄의 고유 번호 | `d1e2f3a4-…` | uuid. answers 가 이 번호를 가리킴 |
| `user_id` | 누구에게 나왔나 | `a1b2…` | `auth.users` 의 id. 기본값 `auth.uid()` |
| `question_id` | 어떤 질문이 나왔나 | `q1a2…` | questions 의 id |
| `kind` | 질문 종류 (questions.kind 복사) | `today` / `short` / `long` | "같은 기간에 종류별 1줄" 을 DB 가 막으려고 복사해 둠. 함수가 채움 |
| `period_key` | 어느 기간의 질문인가 | `D:2026-12-02` / `W:2026-W49` / `M:2026-11` | `D:` 하루, `W:` ISO 주, `M:` 한 달. 사용자 현지 기준 |
| `status` | 지금 상태 | `pending` / `answered` | 아래 참고 |
| `is_reissue` | 재출제로 나온 것인가 | true / false | 안 답해서 **다음 주 · 다음 달에 한 번 더** 나온 질문이면 true. `today` 는 항상 false |
| `delivered_at` | 언제 나왔나 | 2026-12-02 16:01 | |
| `expires_at` | 언제까지 답할 수 있나 | 2026-12-03 00:00 | **나온 날 자정** (오늘 · 단기 · 장기 모두) |

### status 2가지

| 값 | 뜻 |
| --- | --- |
| `pending` | 나왔고 아직 답 안 함 |
| `answered` | 답함 (answers 에 한 줄 생김) |

- ~~`skipped`(장기 3개 중 고르지 않은 것)~~: **"3개 중 1개 고르기"가 Figma To be에 없음 → 제외.** 값을 뺌
- "**만료**" 는 칸으로 저장하지 않음: **`pending` 인데 `expires_at` 이 지난 것** = 만료. 자정에 값을 바꾸는 작업이 필요 없음
- 답 안 한 날: 구슬 없음 · 불이익 없음 · 질문 아이콘은 그날 자정에 사라짐 (Figma)

## 다른 테이블과 연결

```
auth.users ──< question_deliveries >── questions
  (누구에게)       (나온 질문 한 줄)       (어떤 질문)
                        │
                        └── answers.delivery_id  ← 답은 이 한 줄에 붙음 (4번)
```

- 사용자 1명 → 나온 질문 **여러 줄**
- 질문 1개 → 나온 질문 **여러 줄** (여러 사람 · 여러 날)
- 나온 질문 1줄 → 답변 **0개 또는 1개**

## 어떻게 만들어지나 (DB 함수)

| 언제 | 함수 | 하는 일 |
| --- | --- | --- |
| 질문 받을 시간 앞뒤 20분 사이(기본 오후 4시쯤)에 앱이 호출 | `draw_daily_questions()` | ① 오늘이 **근무 요일**인지 확인 (아니면 빈 결과). ② 오늘(`D:날짜`) 아직 안 뽑았으면 `today` 질문 1개 생성: **직전 `today` 질문과 반대 종류**(이모지 ↔ 한줄평), 처음이면 이모지. ③ **단기지표 날**이면 `short` 1줄도 생성. **이미 뽑았으면 같은 줄을 돌려줌** |
| 장기지표 날 (마지막 근무 요일) | `draw_monthly_questions()` | 이번 달(`M:연-월`) 아직 안 뽑았으면 `long` 1줄 생성. 이번 달 마지막 근무 요일이 **오늘**일 때만 뽑음. 이미 뽑았으면 같은 줄 |
| 사용자가 답할 때 | `submit_answer()` ([4번](04-answers.md)) | 내 질문인지 · `pending` 인지 · 만료 안 됐는지 확인 → 답 저장 + `answered` |

### `draw_daily_questions()` 가 단기지표를 고르는 법
1. **단기지표 날 판단**: 이번 주(ISO 주) 수요일이 근무 요일이면 수요일. 수요일에 쉬면 **그 주의 다음 근무 요일**. 이 주에 단기지표 줄이 이미 있으면 안 뽑음
2. **어떤 질문?** `ghost_events` (kind = `short`) 를 봄 ([6번](06-ghosts.md))
   - `reissue_question_id` 가 있고 (= 지난번 질문을 안 눌러서 만료) 지난번이 **재출제가 아니었으면** → 그 질문을 다시 냄 (`is_reissue = true`). 한 번 더 냈으니 `reissue_question_id` 를 비움
   - 아니면 `next_seq` 번 질문을 냄 → `next_seq` 를 1 올림 (5 다음은 1)
3. **재출제 후보 만들기**: 뽑을 때마다 **직전 단기지표 줄**을 확인해서 `pending` + 만료 + `is_reissue = false` 면 `reissue_question_id` 에 그 질문을 적어 둠
4. `last_shown_date` · `last_question_id` 갱신
- 장기(`draw_monthly_questions`) 도 같은 방식으로 `ghost_events` (kind = `long`) 의 `next_seq`(1~3) · 재출제를 씀. 재출제는 **다음 달 마지막 근무 요일**

## SQL 초안

```sql
create table question_deliveries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id  uuid not null references questions(id),
  kind         text not null check (kind in ('today', 'short', 'long')),
  period_key   text not null,                 -- 'D:2026-12-02' | 'W:2026-W49' | 'M:2026-11'
  status       text not null default 'pending'
               check (status in ('pending', 'answered')),
  is_reissue   boolean not null default false,
  delivered_at timestamptz not null default now(),
  expires_at   timestamptz not null,          -- 나온 날 자정 (사용자 현지)
  unique (user_id, kind, period_key)          -- 같은 기간에 종류별 1줄 (오늘 1 · 주 1 · 달 1)
);

-- 오늘(이번 주 · 이번 달)의 질문 조회 + 내 기록 조회용
create index on question_deliveries (user_id, period_key);
create index on question_deliveries (user_id, delivered_at desc);

alter table question_deliveries enable row level security;

-- 내 것만 읽기. insert / update / delete 정책은 만들지 않음 → 변경은 DB 함수(security definer)만
create policy "내 질문만 읽기" on question_deliveries
  for select to authenticated using (user_id = (select auth.uid()));
```

```sql
-- draw_daily_questions 뼈대 (설명용, 실제 구현은 개발 때)
create function draw_daily_questions() returns setof question_deliveries
language plpgsql security definer set search_path = '' as $$
declare
  v_tz    text;  v_today date;  v_work_days smallint[];
begin
  select timezone, work_days into v_tz, v_work_days from public.settings where user_id = auth.uid();
  v_today := (now() at time zone v_tz)::date;
  if not (extract(isodow from v_today)::int = any (v_work_days)) then return; end if;   -- 근무 요일 아님

  -- 1) today: 직전 today 질문과 반대 answer_type (처음이면 emoji)
  --    insert ... on conflict (user_id, kind, period_key) do nothing  → 여러 번 불러도 같은 줄
  -- 2) 단기지표 날이면 short: 재출제 우선, 아니면 ghost_events.next_seq 번
  -- 3) ghost_events (short) 의 last_shown_date · last_question_id · next_seq · reissue_question_id 갱신
  return query select * from public.question_deliveries
     where user_id = auth.uid() and delivered_at >= v_today and status = 'pending';
end $$;
```

- `unique (user_id, kind, period_key)` 가 중복을 막아 주고, 인덱스 역할도 함
- 읽기만 열어 둔 이유: 앱이 `status` 를 직접 `answered` 로 바꾸거나 질문을 골라 넣으면 **조작이 가능**해서

## 결정 · 메모
- **Figma 개정 (2026-12-05)**: 하루 3줄(단기 5개 중 3개 랜덤) → **하루 1줄(오늘의 질문) + 주 1줄(단기) + 달 1줄(장기)**
- **`draw_group` 삭제 · `skipped` 삭제**: 장기 "3개 묶음에서 1개 고르기" 가 없어서
- **`kind` 추가**: 오늘 / 단기 / 장기를 한 기간에 1줄씩만 두기 위한 열쇠. `questions.kind` 와 같은 값 (함수가 복사). 어긋날 위험은 함수만 쓰므로 낮음
- **`is_reissue` 추가**: Figma "다음 주 · 다음 달에 같은 질문이 한 번만 더". 재출제는 **한 번만** (재출제된 질문도 안 답하면 그냥 사라지고 다음 `seq` 로 넘어감)
- **재출제 상태는 `ghost_events` 에도 기록** ([6번](06-ghosts.md)): "이벤트별 마지막으로 뜬 날 · 다음 질문 · 다시 냈는지" (Figma 11. 저장되는 정보)
- **`expired` 를 저장하지 않음**: `pending` + `expires_at` 지남으로 판단
- **날짜 기준**: `D:` · `W:` · `M:` 의 날짜와 "자정"은 **사용자 현지 시간** (`settings.timezone`). 서버가 계산
- **근무 요일은 `settings.work_days`** ([8번](08-settings.md)): 기본 월~금. 함수가 읽음
- **미정 (Figma 에 없음, 임시로 아래처럼 둠)**
  - 재출제되는 주에 **새 단기지표도 같이 낼지** → 임시: **그 주 1개 자리에 재출제만** 냄 (주 1개 유지). 같이 내려면 `unique` 를 `(user_id, kind, period_key, is_reissue)` 로 완화
  - 5 → 1, 3 → 1 로 **처음부터 다시 도는지** → 임시: 돌아감 (`next_seq` 순환)
  - 수요일에 쉬는데 그 주에 근무 요일이 더 없으면 → 임시: 그 주는 건너뜀 (재출제 대상 아님)
  - 오늘의 질문 교대는 **직전 `today` 질문 기준**이라 주가 바뀌어도 이어짐 (월~금이면 3일 · 2일 → 다음 주는 반대로 시작)
  - 질문 도착 시각: `question_time` 앞뒤 20분 랜덤 ([08-settings](08-settings.md)). 컴퓨터가 꺼져 있었으면 켤 때 도착하는지는 [B-1](../기획정리_추가정리필요요소.md)
- ~~[A-1](../기획정리_추가정리필요요소.md) 최근 3일 가중치 · "5개 중 3개 랜덤"~~: **Figma To be에 없음 → 제외**

## 이해 확인

<details>
<summary>질문 3개 (펼치기, 개정 전 기록)</summary>

1. questions 만 있으면 안 되고 question_deliveries 가 따로 필요한 이유는?
2. 앱을 껐다 켜도 오늘 나온 질문이 바뀌지 않으려면 어떻게 해야 할까?
3. ~~이달의 질문 3개 중 1개에 답하면 나머지 2개는 어떤 상태가 될까?~~ (Figma 개정으로 삭제된 질문)

| # | 혜리 님 답 | 확인 |
| --- | --- | --- |
| 1 | | |
| 2 | | |
| 3 | | |

> ✅ question_deliveries 이해 완료 (2026-11-21). 2026-12-05 Figma 개정으로 구조가 바뀜

</details>
