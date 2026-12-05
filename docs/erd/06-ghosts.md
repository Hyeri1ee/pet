# 6. ghosts — 내 유령 (+ `ghost_events` 이벤트 진행 정보)

> **개정 (2026-12-05)**: Figma `IA_To be` 기준. 유령 정보 = **이름 + 이벤트별 마지막으로 뜬 날 · 다음 질문 · 재출제 여부** (Figma 11. 저장되는 정보).
> **친밀도(`intimacy_score` · `stage`)는 Figma To be에 없음 → 보류(MVP 제외)**. 삭제하지 않고 표시만 함
> 기획 근거: Figma `IA_To be` 1. 유령 캐릭터, 4 · 5(재출제), 9. 우클릭 메뉴(이름 짓기 · 바꾸기), 11. 저장되는 정보
> 앞 단계: [balls](05-balls.md) / 다음 단계: [intimacy_logs (보류)](07-intimacy-logs.md) · [settings](08-settings.md)
> 미정 사항: [B-9 첫 실행(이름 짓기)](../기획정리_추가정리필요요소.md) · [A-8 용어(펫 vs 유령)](../기획정리_추가정리필요요소.md)

## 왜 필요한가
- 사용자마다 **유령이 1마리**. 그 유령의 **이름**을 저장하는 곳. 앱을 다시 켜거나 다른 컴퓨터에서 로그인해도 같은 이름이 이어짐
- 유령 **종류를 뽑는 기능은 없음** (유령 하나로 고정, A-7) → 종류 칸이 없음
- **단기 · 장기 이벤트의 진행 정보**(마지막으로 뜬 날, 다음 질문, 재출제 여부)도 "유령 정보"로 Figma 가 정함 → `ghost_events` 테이블 (유령당 2줄)

## 다른 테이블과 다른 점: 사용자당 딱 1줄, `user_id` 가 기본키
- 유령은 사용자 1명당 **정확히 1마리** → `id` 를 따로 만들지 않고 **`user_id` 자체를 기본키**로 씀 (공통 규칙의 `id` 예외)
- DB 가 "사용자 한 명에 유령 두 마리"를 **저절로 막아 줌**

## 예시 데이터 — `ghosts`

| user_id | name | created_at | (보류) intimacy_score | (보류) stage |
| --- | --- | --- | --- | --- |
| `a1b2…` | 몽글이 | 2026-11-18 09:00 | 130 | 2 |
| `c3d4…` | (이름 없음) | 2026-11-19 14:30 | 0 | 1 |

- 두 번째 줄: 방금 시작한 사용자. **유령은 있지만 이름은 아직 없음** (null)
- **(보류) 열**: `intimacy_score` · `stage` 는 **Figma To be에 없음 → 보류(MVP 제외)**. 칸은 남겨 두지만 **어떤 화면 · 함수도 쓰지 않음**

## 칸(컬럼) 설명 — `ghosts`

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `user_id` | 누구의 유령인가 (**기본키**) | `a1b2…` | `auth.users` 의 id. 사용자 1명당 1줄 |
| `name` | 유령 이름 | 몽글이 | 처음엔 비어 있을 수 있음(null). 우클릭 메뉴 "이름 짓기 / 바꾸기"로 사용자가 직접 바꿈. 길이 제한은 임시로 1~20자 |
| `created_at` | 유령이 처음 생긴 시각 | 2026-11-18 09:00 | |
| `updated_at` | 마지막으로 바뀐 시각 | 2026-11-21 16:10 | 이름이 바뀔 때 |
| ~~`intimacy_score`~~ | ~~친밀도 점수~~ | | **Figma To be에 없음 → 보류(MVP 제외).** 칸은 두되 기본값 0, 아무도 안 씀 |
| ~~`stage`~~ | ~~친밀도 단계 (1~5)~~ | | **Figma To be에 없음 → 보류(MVP 제외).** 칸은 두되 기본값 1 |

## `ghost_events` — 이벤트별 진행 정보 (유령당 2줄)

Figma 11: "유령 정보: 유령 이름, **이벤트별로 마지막으로 뜬 날과 다음 질문, 질문을 다시 냈는지 여부**"

### 예시 데이터 (사용자 `a1b2…`, 2026-12-04 기준)

| user_id | kind | last_shown_date | last_question_id | next_seq | reissue_question_id | last_was_reissue |
| --- | --- | --- | --- | --- | --- | --- |
| `a1b2…` | short | 2026-12-02 | SHORT_1 | 2 | (없음) | true |
| `a1b2…` | long | 2026-11-30 | LONG_1 | 2 | (없음) | false |

- `short`: 11-25 의 SHORT_1 을 안 눌러서 `reissue_question_id` = SHORT_1 이 됐고, 12-02 에 한 번 더 냄 → 비우고 `last_was_reissue = true`. 다음은 SHORT_2 (`next_seq = 2`)
- `long`: 11-30 에 LONG_1 이 나와서 답함. 다음 달 마지막 근무 요일(12-31)에 LONG_2

### 칸(컬럼) 설명

| 칸 | 뜻 | 예시 | 비고 |
| --- | --- | --- | --- |
| `user_id` | 누구의 유령인가 | `a1b2…` | `ghosts.user_id` 를 가리킴. `(user_id, kind)` 가 **기본키** |
| `kind` | 어떤 이벤트인가 | `short` / `long` | 오늘의 질문(`today`)은 교대만 하면 되고 재출제 · 순서가 없어서 **줄이 없음** (직전 `today` 질문으로 판단) |
| `last_shown_date` | 마지막으로 뜬 날 | 2026-12-02 | 사용자 현지 날짜. 이번 주 · 이번 달에 이미 떴는지 판단 |
| `last_question_id` | 마지막으로 뜬 질문 | `q…` | questions 의 id. 안 답하고 만료됐는지 확인할 때 씀 |
| `next_seq` | **다음에 나올 질문 번호** | 2 | short 1~5, long 1~3. 낼 때마다 1 올림 (끝에서 1 로 순환, 임시) |
| `reissue_question_id` | **다시 낼 질문** | `q…` / null | 지난번 질문이 안 눌려서 만료됐으면 그 질문. 다시 내면 null. null 이 아니면 **다음 주 · 다음 달에 한 번만 더** 나옴 |
| `last_was_reissue` | 직전에 낸 것이 재출제였나 | true / false | true 면 안 눌러도 **다시 재출제하지 않음** ("한 번만 더") |
| `updated_at` | 마지막으로 바뀐 시각 | | |

- 앱은 **읽기만**. 갱신은 `draw_daily_questions` · `draw_monthly_questions` ([03](03-question-deliveries.md)) 가 함 (조작 방지)

## 다른 테이블과 연결

```
auth.users ──1:1── ghosts ──1:2── ghost_events          (short · long 진행 정보)
                     ┆
                     ┆ (보류) ──< intimacy_logs          (Figma To be에 없음)
```

- `ghosts.user_id` 가 `auth.users.id` 를 가리킴
- `ghost_events.last_question_id` · `reissue_question_id` 가 `questions.id` 를 가리킴

## 어떻게 만들어지고 바뀌나

| 언제 | 누가 | 하는 일 |
| --- | --- | --- |
| 사용자가 처음 생길 때 (익명 로그인) | **DB 트리거** | `auth.users` 에 줄이 생기면 `ghosts`(이름 null) · `settings` · `ghost_events`(`short` · `long` 2줄, `next_seq = 1`) 를 자동으로 만듦 |
| 이름 짓기 / 바꾸기 | 앱이 직접 | `ghosts.name` 한 칸만 `update` |
| 단기 · 장기 질문이 나올 때 | **DB 함수** | `ghost_events` 의 마지막 날 · 질문 · 다음 번호 · 재출제를 갱신 |
| ~~쓰다듬기 · 질문 답변 · 나타나 있던 시간~~ | ~~DB 함수~~ | **보류(MVP 제외).** `intimacy_logs` · `intimacy_score` 갱신은 Figma To be에 없음 |

- 트리거로 만들기 때문에 **모든 사용자가 반드시 유령 1마리 + 이벤트 2줄**을 가짐

## SQL 초안

```sql
create table ghosts (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  name           text check (name is null or char_length(name) between 1 and 20),
  -- 보류(MVP 제외): Figma To be에 없음. 칸만 남겨 둠. 아무도 읽지 않고 쓰지 않음
  intimacy_score int  not null default 0 check (intimacy_score >= 0),
  stage          smallint not null default 1 check (stage between 1 and 5),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table ghost_events (
  user_id             uuid not null references ghosts(user_id) on delete cascade,
  kind                text not null check (kind in ('short', 'long')),
  last_shown_date     date,
  last_question_id    uuid references questions(id),
  next_seq            smallint not null default 1 check (next_seq between 1 and 5),   -- long 은 1~3 (함수가 지킴)
  reissue_question_id uuid references questions(id),       -- null 이 아니면 다음 주/달에 한 번 더
  last_was_reissue    boolean not null default false,
  updated_at          timestamptz not null default now(),
  primary key (user_id, kind)
);

-- 새 사용자가 생기면 유령 · 설정 · 이벤트 진행 정보도 자동으로
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ghosts (user_id) values (new.id);
  insert into public.settings (user_id) values (new.id);
  insert into public.ghost_events (user_id, kind) values (new.id, 'short'), (new.id, 'long');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

alter table ghosts enable row level security;
alter table ghost_events enable row level security;

create policy "내 유령 읽기" on ghosts
  for select to authenticated using (user_id = (select auth.uid()));

create policy "내 이벤트 정보 읽기" on ghost_events
  for select to authenticated using (user_id = (select auth.uid()));
-- ghost_events 는 insert / update / delete 정책 없음 → 변경은 DB 함수만

-- 이름만 고칠 수 있음: 정책 + 칸 단위 권한
create policy "내 유령 이름 바꾸기" on ghosts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke update on ghosts from authenticated;
grant  update (name) on ghosts to authenticated;   -- 나머지 칸은 앱이 못 고침
-- insert / delete 정책은 만들지 않음
```

```sql
-- (보류) 친밀도 단계 계산 · 동기화 트리거: Figma To be에 없음 → MVP 에서 만들지 않음
-- create function intimacy_stage(score int) returns smallint ... ;
-- create function sync_ghost_stage() returns trigger ... ;
-- create trigger ghost_stage_sync before insert or update of intimacy_score on ghosts ... ;
-- 원문은 git 기록 (2026-11-21 버전) 에 있음. 다시 쓸 때 [07-intimacy-logs.md] 와 함께 되살림
```

- **칸 단위 권한**을 쓰는 이유: RLS 는 "어느 줄"을 막고 "어느 칸"은 못 막음. 이름만 열어 줌
- 기본키가 `user_id` 라서 추가 인덱스 필요 없음. `ghost_events` 도 `(user_id, kind)` 기본키가 인덱스
- `updated_at` 은 이름을 바꿀 때 갱신하는 트리거가 필요함 → 구현 때 처리

## 결정 · 메모
- **Figma 개정 (2026-12-05)**: 유령 정보 = 이름 + 이벤트별 진행 정보. 친밀도는 **Figma To be에 없음 → 보류(MVP 제외)** (칸 · 테이블 · 함수는 삭제하지 않고 표시)
- **`ghost_events` 를 별도 테이블로**: `ghosts` 에 칸을 늘리면 `short_*` · `long_*` 로 반복됨. 이벤트가 늘면 줄만 추가. `today` 는 줄 없음 (교대만 하면 되어서)
- **`user_id` 를 기본키로 (공통 규칙의 `id` 예외)**: 사용자당 1마리라서
- **`name` 이 null 일 수 있음**: 첫 실행에 이름을 받는지가 미정([B-9](../기획정리_추가정리필요요소.md)). 비어 있으면 앱이 기본 호칭("유령")을 보여줌
- **legacy 와 달라진 점**: 레벨 · 경험치 + 애정도 → 친밀도 하나(2026-11-21) → **Figma 개정으로 친밀도도 보류**. 유령 종류 뽑기 없음
- **대사 · 행동 목록은 이 테이블 범위 밖**: Figma 의 행동(가만히 · 걷기 · 음악 · 졸기 · 파일 먹기 · 구슬 들기) · 말 거는 순간은 앱이 처리. 친밀도에 따른 말투 단계는 **Figma To be에 없음 → 제외**
- **메뉴 설정값(크기, 투명도, 말 거는 빈도 등)은 여기 두지 않음**: [settings](08-settings.md)
- **미정**
  - 이름 **길이 제한 · 금지어** (지금 1~20자는 임시)
  - 용어: "유령(ghost)" vs "펫(pet)" ([A-8](../기획정리_추가정리필요요소.md)). 테이블 이름은 `ghosts`
  - 순환(5 → 1) · 재출제 주의 새 질문 동시 출제 여부 ([03 메모](03-question-deliveries.md))

## 이해 확인

<details>
<summary>질문 3개 (펼치기, 개정 전 기록)</summary>

1. `ghosts` 에 `id` 칸 없이 `user_id` 가 기본키인 이유는?
2. 이름은 앱이 직접 바꾸게 하면서 점수(보류된 친밀도 포함)는 왜 못 고치게 할까?
3. ~~`stage`(단계)를 점수와 같이 저장하면 어긋날 수 있는데, 어긋나지 않게 하려면?~~ (친밀도 보류로 의미 없음)

| # | 혜리 님 답 | 확인 |
| --- | --- | --- |
| 1 | ghost는 유저 id 당 하나이므로 | ⭕ 맞음. 사용자당 1마리라 `user_id` 가 기본키가 되고, DB 가 "유령 두 마리"를 저절로 막아 줌 |
| 2 | 친밀도 점수를 바꾸면 신뢰성 x | ⭕ 맞음. 앱이 직접 고치면 규칙을 무시하고 조작할 수 있음. 이름은 다른 기록에 영향이 없어서 열어 둠 |
| 3 | stage는 친밀도 점수로만 변경 가능하도록 | (개정 전, 보류된 내용) |

> ✅ ghosts 이해 완료 (2026-11-21). 2026-12-05 Figma 개정으로 `ghost_events` 추가, 친밀도 보류

</details>
