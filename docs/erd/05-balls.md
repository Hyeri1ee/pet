# 5. balls — 구슬

> **개정 (2026-12-05)**: Figma `IA_To be` 기준. **`score`(퇴사각 지수 0~100) 삭제 → `level`(5단계) + `color`**, 구슬 종류 `short`/`long` → **`today`/`event`/`special`**, 구슬 1개 = 답 1개
> 기획 근거: Figma `IA_To be` 3 · 4 · 5 (구슬이 생기는 때), 6. 구슬 넣기 연출, 7. 유리병 선반
> 앞 단계: [answers](04-answers.md) / 다음 단계: [ghosts](06-ghosts.md)

## 왜 필요한가
- **유리병 선반에 진열되는 구슬**을 저장하는 곳. 색만 봐도 그 달의 분위기를 앎
- 구슬은 세 종류 (하루 최대 3개)

| kind | 이름 | 생기는 때 | 디자인 |
| --- | --- | --- | --- |
| `today` | 오늘의 구슬 | 오늘의 질문에 답하면 (근무 요일마다) | 5색 기본 구슬 |
| `event` | 이벤트 구슬 | 단기지표 이벤트에 답하면 (주 1회). 오늘의 구슬과 **따로 1개** (확정 필요) | 오늘의 구슬과 **같은 5색**, 단기지표임을 알 수 있는 **구분되는 디자인** |
| `special` | 특별한 구슬 | 장기지표 이벤트에 답하면 (월 1회). 위 둘과 **따로 1개 더** | **반짝이는 등 모양이 다름** |

- 질문 종류와의 대응: `today` ← `questions.kind = today`, `event` ← `short`, `special` ← `long`
- 답을 안 한 날 · 안 눌러서 사라진 이벤트: **구슬 없음** (줄이 없음, 불이익 없음)
- **구슬 1개 = 답 1개**: 기존 "오늘의 구슬에 답 1~3개를 담고 평균" 은 **Figma To be에 없음 → 제외**

## 구슬 색 = `level` 에서 결정 (색은 확정 필요)

| level | 이름 | color |
| --- | --- | --- |
| 5 | 아주 좋음 | `green` 초록 |
| 4 | 좋음 | `lime` 연두 |
| 3 | 보통 | `yellow` 노랑 |
| 2 | 나쁨 | `orange` 주황 |
| 1 | 아주 나쁨 | `red` 빨강 |

- `color` 는 `level` 에서 **자동 계산해 저장** (generated column). 색이 바뀌면 이 식만 고치면 됨. 종류별 모양(반짝임 등)은 `kind` 로 정해져서 저장하지 않음

## 예시 데이터

사용자 `a1b2…` 의 구슬 ([answers](04-answers.md) 예시와 이어짐)

| id | kind | ball_date | level | color |
| --- | --- | --- | --- | --- |
| `b1…` | special | 2026-11-30 | 4 | lime |
| `b2…` | today | 2026-12-01 | 3 | yellow |
| `b3…` | today | 2026-12-02 | 3 | yellow |
| `b4…` | event | 2026-12-02 | 2 | orange |
| `b5…` | today | 2026-12-04 | 4 | lime |

- 12-02 는 오늘의 구슬 + 이벤트 구슬 **2개**. 12-03 은 안 답해서 **구슬 없음**
- 12-02 의 이벤트 구슬 `b4…` 는 재출제된 단기지표 1 의 답

## 칸(컬럼) 설명

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `id` | 구슬 고유 번호 | `b2c3d4e5-…` | uuid. `answers.ball_id` 가 이 번호를 가리킴 |
| `user_id` | 누구의 구슬인가 | `a1b2…` | `auth.users` 의 id. 기본값 `auth.uid()` |
| `kind` | 구슬 종류 | `today` / `event` / `special` | 허용값 세 개만 |
| `ball_date` | 구슬이 생긴 날 (사용자 현지 날짜) | 2026-12-02 | 유리병이 날짜별로 펼쳐지는 기준. 한 달 = 유리병 1개 |
| `level` | 최종 결과 5단계 | 3 | `smallint check (1~5)`. 답의 `level` 과 같은 값 |
| `color` | 구슬 색 | `yellow` | `level` 에서 자동 (`green` · `lime` · `yellow` · `orange` · `red`) |
| `created_at` | 구슬이 생긴 시각 | 2026-12-02 16:10 | |

- ~~`score`(퇴사각 지수 0~100) · `updated_at`~~: 점수가 없고 구슬이 한 번 만들면 안 바뀌어서 **삭제**

## 유리병은 테이블이 아님
- "유리병 1개 = 한 달"은 **`ball_date` 의 달로 묶은 것**일 뿐이라 유리병 테이블은 만들지 않음

| 화면 (Figma 7. 유리병 선반) | 가져오는 방법 |
| --- | --- |
| 이번 달 병 (채우는 중) | `ball_date` 가 이번 달인 내 구슬 |
| 지난 달 병들 (선반에 순서대로) | `ball_date` 의 달별로 묶음 (구슬이 있는 달만) |
| 병을 눌렀을 때 날짜별로 펼치기 | 그 달의 구슬을 `ball_date` 순으로. 색은 `color` |
| 구슬을 눌렀을 때 | `answers` 에서 `ball_id = 그 구슬`: 오늘의 구슬은 **고른 이모지 또는 쓴 한줄평 + 키워드**, 이벤트 · 특별 구슬은 **그 질문의 답변** |
| 자주 나온 키워드 (이번 주 · 이번 달) | `answers.keywords` 를 풀어서 집계 ([answers](04-answers.md)) |

## 다른 테이블과 연결
> **구슬 하나에는 답이 정확히 1개 담긴다**

```
auth.users ──< balls ──1:1── answers ── question_deliveries
  (누구의)    (구슬)         (답 한 줄)     (나온 질문)
```

- 사용자 1명 → 구슬 **여러 개** (하루 최대 3개)
- 구슬 1개 → 답 **1개** (`answers.ball_id` unique)

## 어떻게 만들어지나 (DB 함수)

앱이 `balls` 를 직접 만들지 않음. [`submit_answer`](04-answers.md) 함수가 답을 저장하면서 같이 만듦

| 답한 질문 | 함수가 하는 일 |
| --- | --- |
| `today` (오늘의 질문) | `kind = today`, 답의 `level` 로 구슬 생성 → 구슬 넣기 연출 |
| `short` (단기지표) | `kind = event` 로 구슬 생성 → 연출 |
| `long` (장기지표) | `kind = special` 로 구슬 생성 → 연출 |

- 하루에 종류별 1개: `unique (user_id, ball_date, kind)` 가 보장 → 두 번 눌러도 구슬이 늘지 않음. 하루 최대 3개
- **구슬 넣기 연출은 저장하지 않음**: 함수가 "새 구슬 생김" 값만 돌려주고, 연출은 앱이 보여줌. 순서: 구슬 등장 → 유령 옆에 이번 달 유리병 등장 → 유령이 구슬 들고 병까지 감 → 병에 쏙 넣기 → 병 사라짐. **별도 창 여부는 미정** (Figma)
- 결과가 정해지면 **버튼 없이 바로** 연출 시작 (Figma)

## SQL 초안

```sql
create table balls (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('today', 'event', 'special')),
  ball_date  date not null,                    -- 사용자 현지 날짜
  level      smallint not null check (level between 1 and 5),
  color      text generated always as (
               case level when 5 then 'green' when 4 then 'lime' when 3 then 'yellow'
                          when 2 then 'orange' else 'red' end
             ) stored,                         -- 색은 확정 필요. 바꾸려면 이 식만 수정
  created_at timestamptz not null default now(),
  unique (user_id, ball_date, kind)            -- 하루에 종류별 1개 (최대 3개)
);
-- unique 인덱스가 (user_id, ball_date) 조회(유리병 · 선반)도 함께 처리함

alter table balls enable row level security;

-- 내 것만 읽기. insert / update / delete 정책은 만들지 않음 → 변경은 DB 함수만
create policy "내 구슬만 읽기" on balls
  for select to authenticated using (user_id = (select auth.uid()));
```

- **만드는 순서**: `balls` → `answers` (answers 가 `ball_id` 로 balls 를 가리키므로)
- 읽기만 열어 둔 이유: 앱이 구슬을 마음대로 만들거나 `level` 을 고치면 조작할 수 있어서

## 결정 · 메모
- **Figma 개정 (2026-12-05)**: 구슬 = **5단계 결과의 색**. `score` 삭제, `level` · `color` 추가. 종류 `short`/`long` → `today`/`event`/`special`
- **하루 1구슬 규칙은 "오늘의 구슬"로 유지** (Figma): 이벤트 구슬 · 특별한 구슬은 **따로** 최대 1개씩 → 하루 최대 3개
- **이벤트 구슬을 오늘의 구슬과 따로 1개 줄지는 Figma 에서 "확정 필요"**: 지금은 따로 1개로 설계. 합치기로 하면 `kind` 를 두 개로 줄이면 됨
- **구슬 색 5색은 Figma 에서 "확정 필요"**: `color` 식만 바뀜
- **`today` 구슬의 1일 1개**: 오늘의 질문이 하루 1개라 답도 최대 1개 → 구슬 1개
- ~~하루 평균 점수 → 구슬 · 퇴사각 지수 숫자~~: **Figma To be에 없음 → 제외**
- ~~답 1~3개를 한 구슬에 담기 · `updated_at`~~: 제외 (구슬 1개 = 답 1개)
- **답한 날만 구슬이 있음**: 구슬이 없는 날은 유리병에서 빈 자리로 보이게 앱이 처리
- **미정**
  - 구슬 넣기 연출이 별도 창인지 (Figma 미정)
  - 이벤트 · 특별 구슬의 구체적 디자인 (Figma "구분되는 디자인 필요")
  - `ball_date` 의 "하루"는 **사용자 현지 날짜** 기준 → `settings.timezone` ([03번 메모](03-question-deliveries.md))

## 이해 확인

<details>
<summary>질문 3개 (펼치기, 개정 전 기록)</summary>

1. `balls` 에 `kind` 칸이 필요한 이유는?
2. ~~하루에 오늘의 질문 3개에 모두 답해도 구슬이 1개만 생기는 건 어떻게 가능할까?~~ (개정으로 오늘의 질문이 하루 1개가 되어 의미가 바뀜)
3. 유리병(한 달)은 왜 따로 테이블을 만들지 않아도 될까?

| # | 혜리 님 답 | 확인 |
| --- | --- | --- |
| 1 | 구분 | ⭕ 맞음. 구슬 종류마다 모양과 생기는 규칙(하루 / 주 / 달)이 다름 |
| 2 | 외래키 | (개정 전 질문) |
| 3 | created_at으로 구분되기 때문에 | ○ 거의 맞음. 정확히는 **`ball_date`** 의 달로 묶음. `created_at` 은 UTC 라 월말에 어긋날 수 있음 (한국 12/1 00:30 = UTC 11/30 15:30) |

> ✅ balls 이해 완료 (2026-11-21). 2026-12-05 Figma 개정으로 `score` → `level` · `color`, 종류 3가지로 바뀜

</details>
