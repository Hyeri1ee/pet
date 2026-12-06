# Supabase 연결 방법

앱은 `.env` 에 키가 있으면 서버 기준으로, 없으면 로컬 JSON 으로 동작한다.
서버 모드에서는 질문 배달·답 저장·구슬 생성·재출제를 DB 함수가 맡고 앱은 결과를 읽어 그린다.

## 1. 프로젝트 만들기 (직접)
1. supabase.com → New project (리전: Seoul). DB 비밀번호는 따로 보관.
2. Authentication → Sign In / Providers → **Anonymous sign-ins 켜기**.
3. SQL Editor 에 `migrations/0001_init.sql` 을 통째로 붙여 넣고 Run. (새 프로젝트에 한 번만)
4. Project Settings → API 에서 `Project URL`, `anon public` 키 복사. **service_role 은 쓰지 않는다.**

## 2. 앱에 키 넣기
```
cd app && cp .env.example .env     # 값 채우기. .env 는 git 에 올라가지 않음
npm run dev
```
첫 실행에 익명 로그인 → (로컬에 쌓인 오늘의 질문 기록이 있으면 한 번 서버로 이전) → 서버 상태 동기화.
확인: 대시보드 Authentication → Users 에 익명 사용자, 답하면 `answers` / `balls` 에 행이 생김.

## 3. 한줄평 키워드 (Edge Function + Gemini)
```
npm i -g supabase            # 또는 npx supabase
supabase login && supabase link --project-ref <프로젝트 ref>
supabase secrets set GEMINI_API_KEY=<구글 AI Studio 키>
supabase functions deploy extract-keywords
```
- 모델은 `gemini-flash-lite-latest` → `gemini-flash-latest` → … 순서로 시도(404·400이면 다음 후보, 429·503은 재시도, 요청당 6초 제한). 고정하려면 `supabase secrets set GEMINI_MODEL=<모델 id>`.
- 호출이 실패하면 유령이 "잠깐 문제가 생겼어" 라고 말하고 같은 입력으로 다시 보낼 수 있게 한다.

## 서버에 두지 않는 것
유령 숨김 상태·창 위치·첫 실행 여부는 기기마다 달라서 로컬에만 저장한다.
