# 4. answers — 내가 한 답변

> **개정 (2026-12-05)**: Figma `IA_To be` 기준. **0~100 `score` 를 없애고 `level`(5단계) + `keywords`(한줄평 키워드)** 로 바꿈
> 기획 근거: Figma `IA_To be` 3 · 4 · 5, 11. 저장되는 정보 ("날짜, 질문 종류, 질문, 답변, 한줄평 키워드, 최종 결과(5단계), 구슬 색")
> 앞 단계: [question_deliveries](03-question-deliveries.md) / 다음 단계: [balls](05-balls.md)

## 왜 필요한가
- 사용자가 질문에 **실제로 한 답**을 저장하는 곳 (앱의 핵심 기록)
- 구슬을 눌렀을 때 보이는 "그날 고른 이모지 · 쓴 한줄평과 키워드", 자주 나온 키워드가 전부 여기서 나옴
- question_deliveries 는 "나온 질문", answers 는 "그 질문에 한 답" → **나오지 않은 질문에는 답이 있을 수 없음**

## 최종 결과 = 5단계 `level`

| level | 이름 | 이모지 | 구슬 색 (확정 필요) |
| --- | --- | --- | --- |
| 5 | 아주 좋음 | 😄 | 초록 |
| 4 | 좋음 | 🙂 | 연두 |
| 3 | 보통 | 😐 | 노랑 |
| 2 | 나쁨 | 😟 | 주황 |
| 1 | 아주 나쁨 | 😡 | 빨강 |

- 이모지 · 한줄평 · 게임 **모두 마지막에 같은 5단계**로 바뀜 → 구슬 색이 같은 기준
- ~~퇴사각 지수 숫자 · 0~100 점수 · 변환(도장 · 풍선 · 서류 · HP · 3지선다)~~: **Figma To be에 없음 → 제외.** 결과는 5단계 + 구슬 색으로만 저장

## 질문 종류별로 저장되는 모양

| kind | answer_type | `raw_value` (원본) | `level` | `keywords` |
| --- | --- | --- | --- | --- |
| today | emoji | `😟` (고른 이모지) | 2 (이모지에서 바로. **확인 없이 넘어감**) | null |
| today | text | `오늘도 야근해서 힘들었지만 마지막에 뿌듯` (쓴 한 줄) | 4 (키워드 → 5단계, 필요하면 사용자가 바로잡음) | `{야근,뿌듯함}` |
| short | game | 게임 결과 (모양은 게임이 정해지면) | 3 (게임 → 5단계) | null |
| long | game | 게임 결과 | 5 | null |

- **`keywords` 는 한줄평 날(`today` + `text`)만** 채움. 나머지는 null
- 한줄평 흐름 (Figma): **한 줄 쓰기 → 키워드 뽑기 → 5단계로 나누기 → 유령이 결과 확인하기(말풍선)**. DB 에는 **최종 값만** 저장 (`raw_value` 원문 + `keywords` + `level`)
- "유령이 결과 확인하기"(예: '나쁨'이 맞나요?) 는 **미확정** (AI 오류가 심하지 않으면 없애는 방향, [AI-키워드-추출-개발방법.md](../developEdge/AI-키워드-추출-개발방법.md) 제안). 있든 없든 **저장되는 칸은 같음**
- `confidence` · LLM 관련 칸은 **넣지 않음** (Figma 에 없음. 제안 문서에만 남김)
- 답 안 한 날 · 만료된 질문은 **answers 에 줄이 없음** (deliveries 에만 있음)

## 예시 데이터

사용자 `a1b2…` (3번 예시와 이어짐)

| delivery (질문) | raw_value | level | keywords | answer_date |
| --- | --- | --- | --- | --- |
| LONG_1 (장기지표 1) | (게임 결과) | 4 | null | 2026-11-30 |
| TODAY_EMOJI | `😐` | 3 | null | 2026-12-01 |
| TODAY_ONELINE | `회의만 하다 하루 끝, 그래도 점심은 맛있었음` | 3 | `{회의,점심}` | 2026-12-02 |
| SHORT_1 (재출제) | (게임 결과) | 2 | null | 2026-12-02 |
| TODAY_ONELINE | `야근 확정인데 팀원들이 도와줘서 뿌듯` | 4 | `{야근,뿌듯함}` | 2026-12-04 |

- 2026-12-02 에는 한줄평 + 단기지표 답이 **둘 다** 있음 → 구슬도 2개 (`today` + `event`)

## 칸(컬럼) 설명

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `id` | 답변 고유 번호 | `a9b8c7d6-…` | uuid |
| `delivery_id` | 어떤 "나온 질문"에 한 답인가 | `d1e2f3a4-…` | question_deliveries 의 id. **unique** → 한 번 나온 질문엔 답 하나 |
| `ball_id` | 어떤 구슬에 담기나 | `b5c6…` | balls 의 id. **unique** → 답 1개 = 구슬 1개 (구슬이 먼저 만들어짐) |
| `user_id` | 누가 답했나 | `a1b2…` | `auth.users` 의 id. 기본값 `auth.uid()`. RLS 용 |
| `raw_value` | 사용자가 한 답 (원본, 문자열) | `😐` / `회의만 하다 …` | 이모지 문자 · 쓴 한 줄 · 게임 결과. **화면 표시 · 5단계 재계산용** |
| `level` | **최종 결과 5단계** | 3 | `smallint check (1~5)`. 1 아주 나쁨 … 5 아주 좋음. 구슬 색의 기준 |
| `keywords` | 한줄평에서 뽑은 키워드 | `{회의,점심}` | `text[]`. 한줄평 날만, 그 외 null. 자주 나온 키워드 모아 보기에 씀 |
| `answer_date` | 답한 날 (사용자 현지 날짜) | 2026-12-02 | 유리병 선반이 날짜로 모으는 기준 |
| `created_at` | 답한 시각 | 2026-12-02 16:10 | |

### 원본(raw_value)과 결과(level)를 둘 다 저장하는 이유
- **원본**: 사용자가 실제로 한 것 (고른 이모지, 쓴 한줄평). 구슬을 눌렀을 때 그대로 보여줌
- **결과**: 5단계. 변환 규칙(게임 → 5단계, 키워드 → 5단계)을 나중에 바꿔도 **원본이 있어서 다시 계산**할 수 있음

## 다른 테이블과 연결

```
auth.users ──< answers >── question_deliveries ── questions
 (누가)        (답 한 줄)      (나온 질문 한 줄)       (어떤 질문)
                  │
                  └── answers.ball_id → balls  ← 답이 담기는 구슬 ([balls](05-balls.md))
```

- 나온 질문 1줄 → 답변 **0개 또는 1개**. 답 1개 → 구슬 **1개**
- 질문이 무엇인지 · 질문 종류(오늘/단기/장기)는 `delivery_id` → `question_deliveries` → `questions` 로 알 수 있어서 **answers 에 `question_id` · `kind` 를 따로 두지 않음**

## 어떻게 저장되나 (DB 함수)

앱이 `answers` 에 직접 `insert` 하지 않고 **답변 함수**를 부름 (아무 질문에나 답하기 · 결과 조작 방지)

```js
await supabase.rpc('submit_answer', { delivery_id: '…', raw_value: '😟' })                                  // 이모지: level 은 함수가 이모지에서 계산
await supabase.rpc('submit_answer', { delivery_id: '…', raw_value: '야근해서 힘듦', level: 2, keywords: ['야근'] }) // 한줄평: 키워드 · 5단계는 앱(AI)이 보냄
await supabase.rpc('submit_answer', { delivery_id: '…', raw_value: '…', level: 4 })                          // 게임: 5단계는 게임 결과에서
```

함수가 하는 일:

1. 내 질문인가? `pending` 인가? 만료(`expires_at`) 안 됐는가? 확인
2. 값이 맞는 형태인가? (이모지 질문이면 😡😟😐🙂😄 중 하나, 한줄평이면 비어 있지 않은 글 + `keywords` 개수 제한, `level` 은 1~5)
3. **`level` 확정**: 이모지는 함수가 계산. 한줄평 · 게임은 앱이 보낸 값을 검사해서 사용
4. **구슬 만들기** ([balls](05-balls.md)): 질문 종류에 맞는 구슬(`today` / `event` / `special`) 을 `level` 로 생성
5. `answers` 에 한 줄 저장 (`ball_id` 포함)
6. `question_deliveries.status` 를 `answered` 로
7. 함수가 **"새 구슬이 생겼다"** 를 돌려줌 → 앱이 구슬 넣기 연출을 보여줌 (버튼 없이 바로)
- ~~8. 친밀도 요인 `answer` 쌓기 (`intimacy_logs`)~~: **Figma To be에 없음 → 보류(MVP 제외).** 호출하지 않음

## SQL 초안

```sql
create table answers (
  id          uuid primary key default gen_random_uuid(),
  delivery_id uuid not null unique references question_deliveries(id) on delete cascade,
  ball_id     uuid not null unique references balls(id) on delete cascade,   -- balls 를 먼저 만들 것
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  raw_value   text not null,                 -- 사용자가 한 답 원본: '😐' | '한 줄 글' | 게임 결과
  level       smallint not null check (level between 1 and 5),   -- 1 아주 나쁨 … 5 아주 좋음
  keywords    text[],                        -- 한줄평 날만. 그 외 null
  answer_date date not null,                 -- 사용자 현지 날짜
  created_at  timestamptz not null default now()
);

-- 날짜로 조회 (유리병 선반 · 하루 기록 · 이번 주/달 자주 나온 키워드)
create index on answers (user_id, answer_date);

alter table answers enable row level security;

-- 내 것만 읽기. insert / update / delete 정책은 만들지 않음 → 변경은 DB 함수만
create policy "내 답변만 읽기" on answers
  for select to authenticated using (user_id = (select auth.uid()));
```

```sql
-- 자주 나온 키워드 (이번 주 / 이번 달 한줄평) — 선반 화면용
select k as keyword, count(*) as cnt
from public.answers a, unnest(a.keywords) as k
where a.user_id = (select auth.uid())
  and a.answer_date >= date_trunc('month', current_date)      -- 이번 주면 'week'
group by k
order by cnt desc
limit 10;
```

- `delivery_id` 의 unique 가 "한 번 나온 질문엔 답 하나" 를 DB 가 보장. `ball_id` 의 unique 가 "답 하나 = 구슬 하나" 를 보장
- 인덱스는 공통 규칙의 `(user_id, created_at)` 대신 **`(user_id, answer_date)`**: 화면이 날짜로 조회해서. 키워드 집계는 데이터가 적어 GIN 인덱스 없이도 충분 (느려지면 `keywords` 에 GIN 추가)

## 결정 · 메모
- **Figma 개정 (2026-12-05)**: `score numeric (0~100)` **삭제** → `level smallint (1~5)` + `keywords text[]` 추가. `raw_value` 는 그대로 유지 (이모지 · 한줄평 원문 · 게임 결과)
- **`ball_id` 가 unique**: 이제 구슬 1개 = 답 1개 (오늘의 구슬에 답 1~3개가 섞이던 구조는 **Figma To be에 없음 → 제외**). 하루 구슬 최대 3개 = 오늘의 + 이벤트 + 특별
- **`confidence` · LLM 칸 없음**: Figma 에 없음. 키워드 추출 방법 제안은 [developEdge 문서](../developEdge/AI-키워드-추출-개발방법.md)(미확정)에만 있음
- **한줄평 "결과 확인" 말풍선은 미확정**: 사용자가 5단계를 바로잡는 경우도 최종 `level` 한 칸만 저장하면 됨 (AI 원래 값은 저장하지 않음)
- **`updated_at` 을 두지 않음**: 답변 수정 가능 여부는 Figma 언급 없음 ([B-4](../기획정리_추가정리필요요소.md)). 보수적으로 **한 번 답하면 끝** 유지. 한줄평 결과 확인에서 바로잡는 것은 저장 **전**의 일
- **`level` 을 앱이 보내는 한계**: 한줄평 · 게임은 5단계 변환을 앱(또는 Edge Function)이 하므로 조작 가능성이 남음. 함수는 범위(1~5)와 `answer_type` 일치만 검사. 개인 기록이라 얻는 이득이 없어서 허용
- ~~퇴사각 지수 계산 ([A-10](../기획정리_추가정리필요요소.md)) · 답변 → 점수 변환 ([A-9](../기획정리_추가정리필요요소.md))~~: **Figma To be에 없음 → 제외.** 대신 남은 미정: 게임 결과 → 5단계 변환 규칙 · 키워드 → 5단계 규칙(AI 제안은 developEdge)

## 이해 확인

<details>
<summary>질문 3개 (펼치기, 개정 전 기록)</summary>

1. 점수(`score`)만 저장하지 않고 원본 값(`raw_value`)도 같이 저장하는 이유는? (→ 지금은 `level` + `raw_value`)
2. `delivery_id` 를 unique 로 두면 어떤 일이 막힐까?
3. 앱이 `answers` 에 직접 insert 하지 못하게 하고 DB 함수로만 저장하게 하는 이유는?

| # | 혜리 님 답 | 확인 |
| --- | --- | --- |
| 1 | 나중에 가공하기 위해서 | ⭕ 맞음. 변환 규칙이 바뀌면 원본으로 다시 계산하고, 화면에 원문을 다시 보여줄 때도 씀 |
| 2 | 다음날 같은 deliver_id 못 사용 | △ 방향은 비슷함. 정확히는 **같은 나온 질문에 답이 두 번 저장되는 것(중복 답변)** 을 막음 (버튼 두 번 누름, 요청 재전송 등) |
| 3 | unique? → (다시) 조작 방지 | ⭕ 맞음. 앱이 직접 insert 하면 안 나온 · 만료된 질문에 답하거나 결과를 마음대로 보낼 수 있음 → 함수가 확인 |

> ✅ answers 이해 완료 (2026-11-21). 2026-12-05 Figma 개정으로 `score` → `level` · `keywords` 로 바뀜

</details>
