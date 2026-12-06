-- 퇴근 유령 초기 스키마. docs/erd 기준(Figma IA_To be 2026-12-05).
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣어 한 번 실행. (재실행 안전하지 않음: 새 프로젝트용)
-- 전제: Authentication > Providers > Anonymous sign-ins 켜기

-- ───────── 테이블 (의존 순서) ─────────
create table questions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('today','short','long')),
  seq smallint,
  answer_type text not null check (answer_type in ('emoji','text','game')),
  indicator text not null,
  body text not null,
  cycle text not null check (cycle in ('daily','weekly','monthly')),
  interaction_key text,
  config jsonb not null default '{}',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (kind, seq),
  check ((kind='today' and seq is null) or (kind='short' and seq between 1 and 5) or (kind='long' and seq between 1 and 3))
);

create table settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  question_time time not null default '16:00',
  work_days smallint[] not null default '{1,2,3,4,5}',
  language text not null default 'ko',
  auto_launch boolean not null default false,
  talk_enabled boolean not null default true,
  talk_frequency smallint not null default 3 check (talk_frequency between 1 and 5),
  bubble_seconds int not null default 5 check (bubble_seconds > 0),
  ghost_size text not null default 'normal' check (ghost_size in ('small','normal','large')),
  opacity smallint not null default 100 check (opacity between 0 and 100),
  movement text not null default 'walk' check (movement in ('walk','still')),
  gravity boolean not null default true,
  hidden_until timestamptz,
  hide_shortcut text,
  timezone text not null default 'Asia/Seoul',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(work_days) between 1 and 7 and work_days <@ array[1,2,3,4,5,6,7]::smallint[])
);

create table ghosts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text check (name is null or char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table ghost_events (
  user_id uuid not null references ghosts(user_id) on delete cascade,
  kind text not null check (kind in ('short','long')),
  last_shown_date date,
  last_question_id uuid references questions(id),
  next_seq smallint not null default 1 check (next_seq between 1 and 5),
  reissue_question_id uuid references questions(id),
  last_was_reissue boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

create table balls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('today','event','special')),
  ball_date date not null,
  level smallint not null check (level between 1 and 5),
  color text generated always as (
    case level when 5 then 'green' when 4 then 'lime' when 3 then 'yellow' when 2 then 'orange' else 'red' end
  ) stored,
  created_at timestamptz not null default now(),
  unique (user_id, ball_date, kind)
);

create table question_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id uuid not null references questions(id),
  kind text not null check (kind in ('today','short','long')),
  period_key text not null,
  status text not null default 'pending' check (status in ('pending','answered')),
  is_reissue boolean not null default false,
  delivered_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (user_id, kind, period_key)
);
create index on question_deliveries (user_id, period_key);
create index on question_deliveries (user_id, delivered_at desc);

create table answers (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null unique references question_deliveries(id) on delete cascade,
  ball_id uuid not null unique references balls(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  raw_value text not null,
  level smallint not null check (level between 1 and 5),
  keywords text[],
  answer_date date not null,
  created_at timestamptz not null default now()
);
create index on answers (user_id, answer_date);

-- ───────── RLS: 읽기 위주, 쓰기는 DB 함수만 ─────────
alter table questions enable row level security;
alter table settings enable row level security;
alter table ghosts enable row level security;
alter table ghost_events enable row level security;
alter table balls enable row level security;
alter table question_deliveries enable row level security;
alter table answers enable row level security;

create policy "질문 읽기" on questions for select to authenticated using (true);
create policy "내 설정 읽기" on settings for select to authenticated using (user_id = (select auth.uid()));
create policy "내 설정 바꾸기" on settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "내 유령 읽기" on ghosts for select to authenticated using (user_id = (select auth.uid()));
create policy "내 유령 이름 바꾸기" on ghosts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "내 이벤트 정보 읽기" on ghost_events for select to authenticated using (user_id = (select auth.uid()));
create policy "내 구슬만 읽기" on balls for select to authenticated using (user_id = (select auth.uid()));
create policy "내 질문만 읽기" on question_deliveries for select to authenticated using (user_id = (select auth.uid()));
create policy "내 답변만 읽기" on answers for select to authenticated using (user_id = (select auth.uid()));

revoke update on ghosts from authenticated;
grant update (name) on ghosts to authenticated;

-- ───────── 가입 시 유령·설정·이벤트 진행 자동 생성 ─────────
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ghosts (user_id) values (new.id);
  insert into public.settings (user_id) values (new.id);
  insert into public.ghost_events (user_id, kind) values (new.id, 'short'), (new.id, 'long');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ───────── 질문 배달: 오늘 날짜 기준 pending 질문을 만들어(이미 있으면 그대로) 돌려줌 ─────────
create function draw_daily_questions() returns setof question_deliveries
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_tz text; v_work smallint[]; v_today date; v_dow int; v_exp timestamptz;
  v_last_type text; v_type text; v_q uuid;
  v_wk text; v_mo text; v_first_wd int; v_last_wd date;
  v_ev public.ghost_events; v_prev public.question_deliveries; v_reissue boolean; v_n int;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select timezone, work_days into v_tz, v_work from public.settings where user_id = v_uid;
  v_today := (now() at time zone v_tz)::date;
  v_dow := extract(isodow from v_today)::int;
  if not (v_dow = any (v_work)) then return; end if;           -- 근무 요일이 아님
  v_exp := (v_today + 1)::timestamp at time zone v_tz;           -- 나온 날 자정

  -- 1) today: 직전 today 와 반대 형식(처음이면 emoji)
  select q.answer_type into v_last_type
    from public.question_deliveries d join public.questions q on q.id = d.question_id
   where d.user_id = v_uid and d.kind = 'today' and d.period_key <> 'D:' || v_today
   order by d.delivered_at desc limit 1;
  v_type := case v_last_type when 'emoji' then 'text' else 'emoji' end;
  select id into v_q from public.questions where kind = 'today' and answer_type = v_type and is_active limit 1;
  insert into public.question_deliveries (user_id, question_id, kind, period_key, expires_at)
    values (v_uid, v_q, 'today', 'D:' || v_today, v_exp)
    on conflict (user_id, kind, period_key) do nothing;

  -- 2) short: 이번 주 수요일(쉬면 그 뒤 첫 근무일부터), 주 1회
  v_wk := 'W:' || to_char(v_today, 'IYYY-"W"IW');
  select min(d) into v_first_wd from unnest(v_work) d where d >= 3;
  if v_first_wd is not null and v_dow >= v_first_wd
     and not exists (select 1 from public.question_deliveries where user_id = v_uid and kind = 'short' and period_key = v_wk) then
    select * into v_ev from public.ghost_events where user_id = v_uid and kind = 'short' for update;
    -- 지난 배달이 답 없이 만료됐고 재출제가 아니었다면 이번에 한 번만 더
    select * into v_prev from public.question_deliveries
     where user_id = v_uid and kind = 'short' order by delivered_at desc limit 1;
    if found and v_prev.status = 'pending' and v_prev.expires_at < now() and not v_prev.is_reissue then
      v_ev.reissue_question_id := v_prev.question_id;
    end if;
    if v_ev.reissue_question_id is not null then
      v_q := v_ev.reissue_question_id; v_reissue := true;
      update public.ghost_events set reissue_question_id = null, last_was_reissue = true,
        last_shown_date = v_today, last_question_id = v_q, updated_at = now()
       where user_id = v_uid and kind = 'short';
    else
      select id into v_q from public.questions where kind = 'short' and seq = v_ev.next_seq;
      v_reissue := false;
      update public.ghost_events set next_seq = (v_ev.next_seq % 5) + 1, last_was_reissue = false,
        last_shown_date = v_today, last_question_id = v_q, updated_at = now()
       where user_id = v_uid and kind = 'short';
    end if;
    insert into public.question_deliveries (user_id, question_id, kind, period_key, is_reissue, expires_at)
      values (v_uid, v_q, 'short', v_wk, v_reissue, v_exp) on conflict do nothing;
  end if;

  -- 3) long: 이번 달 마지막 근무 요일, 월 1회
  v_mo := 'M:' || to_char(v_today, 'YYYY-MM');
  select max(d::date) into v_last_wd
    from generate_series(date_trunc('month', v_today)::date,
                         (date_trunc('month', v_today) + interval '1 month - 1 day')::date, interval '1 day') d
   where extract(isodow from d)::int = any (v_work);
  if v_today = v_last_wd
     and not exists (select 1 from public.question_deliveries where user_id = v_uid and kind = 'long' and period_key = v_mo) then
    select * into v_ev from public.ghost_events where user_id = v_uid and kind = 'long' for update;
    select * into v_prev from public.question_deliveries
     where user_id = v_uid and kind = 'long' order by delivered_at desc limit 1;
    if found and v_prev.status = 'pending' and v_prev.expires_at < now() and not v_prev.is_reissue then
      v_ev.reissue_question_id := v_prev.question_id;
    end if;
    if v_ev.reissue_question_id is not null then
      v_q := v_ev.reissue_question_id; v_reissue := true;
      update public.ghost_events set reissue_question_id = null, last_was_reissue = true,
        last_shown_date = v_today, last_question_id = v_q, updated_at = now()
       where user_id = v_uid and kind = 'long';
    else
      select id into v_q from public.questions where kind = 'long' and seq = v_ev.next_seq;
      v_reissue := false;
      update public.ghost_events set next_seq = (v_ev.next_seq % 3) + 1, last_was_reissue = false,
        last_shown_date = v_today, last_question_id = v_q, updated_at = now()
       where user_id = v_uid and kind = 'long';
    end if;
    insert into public.question_deliveries (user_id, question_id, kind, period_key, is_reissue, expires_at)
      values (v_uid, v_q, 'long', v_mo, v_reissue, v_exp) on conflict do nothing;
  end if;

  return query select * from public.question_deliveries
   where user_id = v_uid and status = 'pending' and expires_at > now();
end $$;

-- ───────── 답 저장: 5단계 + 구슬 생성 + 배달 완료 ─────────
create function submit_answer(p_delivery_id uuid, p_raw_value text, p_level smallint default null, p_keywords text[] default null)
returns answers
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  d public.question_deliveries; v_type text; v_tz text; v_date date; v_level smallint; v_ball uuid; v_ans public.answers;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select * into d from public.question_deliveries where id = p_delivery_id and user_id = v_uid for update;
  if not found then raise exception 'delivery not found'; end if;
  if d.status = 'answered' then raise exception 'already answered'; end if;
  if d.expires_at <= now() then raise exception 'expired'; end if;
  select answer_type into v_type from public.questions where id = d.question_id;
  select timezone into v_tz from public.settings where user_id = v_uid;
  v_date := (now() at time zone v_tz)::date;

  if v_type = 'emoji' then
    v_level := case p_raw_value when '😡' then 1 when '😟' then 2 when '😐' then 3 when '🙂' then 4 when '😄' then 5
                 when '1' then 1 when '2' then 2 when '3' then 3 when '4' then 4 when '5' then 5 end;
    p_keywords := null;
  else
    v_level := p_level;
    if v_type = 'text' then p_keywords := coalesce(p_keywords, '{}'); else p_keywords := null; end if;
  end if;
  if v_level is null or v_level not between 1 and 5 then raise exception 'invalid level'; end if;

  insert into public.balls (user_id, kind, ball_date, level)
    values (v_uid, case d.kind when 'today' then 'today' when 'short' then 'event' else 'special' end, v_date, v_level)
    returning id into v_ball;
  insert into public.answers (delivery_id, ball_id, user_id, raw_value, level, keywords, answer_date)
    values (d.id, v_ball, v_uid, left(p_raw_value, 200), v_level, p_keywords, v_date)
    returning * into v_ans;
  update public.question_deliveries set status = 'answered' where id = d.id;
  return v_ans;
end $$;

-- ───────── 로컬 테스트 기록 한 번 이전 (답이 하나도 없을 때만, today 만) ─────────
create function import_legacy_records(p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); r jsonb; v_q uuid; v_del uuid; v_ball uuid; v_n int := 0; v_date date; v_type text;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if exists (select 1 from public.answers where user_id = v_uid) then return 0; end if;
  for r in select * from jsonb_array_elements(p) loop
    v_del := null;
    v_date := (r->>'date')::date;
    v_type := case when (r->>'format') = 'emoji' then 'emoji' else 'text' end;
    select id into v_q from public.questions where kind = 'today' and answer_type = v_type limit 1;
    insert into public.question_deliveries (user_id, question_id, kind, period_key, status, expires_at)
      values (v_uid, v_q, 'today', 'D:' || v_date, 'answered', (v_date + 1)::timestamp at time zone 'Asia/Seoul')
      on conflict (user_id, kind, period_key) do nothing returning id into v_del;
    if v_del is null then continue; end if;
    insert into public.balls (user_id, kind, ball_date, level) values (v_uid, 'today', v_date, (r->>'level')::smallint)
      returning id into v_ball;
    insert into public.answers (delivery_id, ball_id, user_id, raw_value, level, keywords, answer_date)
      values (v_del, v_ball, v_uid, left(r->>'raw_value', 200), (r->>'level')::smallint,
              case when v_type = 'text' then array(select jsonb_array_elements_text(coalesce(r->'keywords', '[]'::jsonb))) end, v_date);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

revoke execute on function draw_daily_questions(), submit_answer(uuid, text, smallint, text[]), import_legacy_records(jsonb) from public, anon;
grant execute on function draw_daily_questions(), submit_answer(uuid, text, smallint, text[]), import_legacy_records(jsonb) to authenticated;

-- ───────── 질문 시드 (단기·장기 내용은 추후) ─────────
insert into questions (code, kind, seq, answer_type, indicator, body, cycle, sort_order) values
  ('TODAY_EMOJI','today',null,'emoji','오늘의 기분','오늘 회사생활 어땠어?','daily',1),
  ('TODAY_ONELINE','today',null,'text','오늘의 한줄평','오늘 회사를 한 줄로 말하면?','daily',2),
  ('SHORT_1','short',1,'game','단기지표 1','(내용 추후 추가)','weekly',3),
  ('SHORT_2','short',2,'game','단기지표 2','(내용 추후 추가)','weekly',4),
  ('SHORT_3','short',3,'game','단기지표 3','(내용 추후 추가)','weekly',5),
  ('SHORT_4','short',4,'game','단기지표 4','(내용 추후 추가)','weekly',6),
  ('SHORT_5','short',5,'game','단기지표 5','(내용 추후 추가)','weekly',7),
  ('LONG_1','long',1,'game','장기지표 1','(내용 추후 추가)','monthly',8),
  ('LONG_2','long',2,'game','장기지표 2','(내용 추후 추가)','monthly',9),
  ('LONG_3','long',3,'game','장기지표 3','(내용 추후 추가)','monthly',10);
