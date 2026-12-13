# 개발 규칙

1인 개발 기준. 브랜치 · 커밋 · 머지 · 태그 규칙을 정리함.

## 1. 브랜치 전략 — GitHub Flow

```
main ─────●──────────────●──────────────●─────  (항상 실행 가능한 상태)
           \            /  \            /
            feat/pet-drag    fix/idle-time
            (PR → squash merge)
```

1. `main` 은 **항상 실행되는 상태**로 유지하고, **직접 커밋하지 않음**
2. 작업은 항상 최신 `main` 에서 브랜치를 따서 시작
3. 작업이 끝나면 **PR 생성 → 셀프 체크 → Squash merge**
4. 머지한 브랜치는 삭제
5. 배포 시점에 `main` 에 태그를 붙임

> 예외: 첫 커밋(`v0.1`)은 저장소 생성 시 `main` 에 직접 올림

## 2. 브랜치 이름 규칙

`<종류>/<짧은-설명>` — 소문자, 단어 사이는 하이픈(`-`)

| 종류 | 용도 | 예시 |
| --- | --- | --- |
| `feat/` | 새 기능 | `feat/transparent-pet-window` |
| `fix/` | 버그 수정 | `fix/idle-time-macos` |
| `docs/` | 문서 | `docs/erd-update` |
| `refactor/` | 동작 변화 없는 구조 개선 | `refactor/scoring-module` |
| `chore/` | 설정 · 빌드 · 패키지 | `chore/setup-electron-vite` |
| `db/` | DB 마이그레이션 · RLS · 함수 | `db/postgres-schema` |

- 이슈를 쓰면 번호를 앞에 붙임: `feat/12-pet-drag`
- 브랜치 하나 = 작업 하나. 여러 작업을 섞지 않음

## 3. 커밋 메시지 규칙 — Conventional Commits

```
<type>(<scope>): <제목>

<본문 — 무엇을, 왜 바꿨는지 (선택)>
```

| type | 의미 |
| --- | --- |
| `feat` | 새 기능 |
| `fix` | 버그 수정 |
| `docs` | 문서만 변경 |
| `refactor` | 동작 변화 없는 코드 구조 변경 |
| `style` | 포맷 · 세미콜론 등 (동작 변화 없음) |
| `test` | 테스트 추가 · 수정 |
| `chore` | 빌드 · 설정 · 패키지 |
| `perf` | 성능 개선 |

- `scope` 는 선택: `pet`, `dashboard`, `db`, `admin`, `scoring` 등
- **커밋 메시지(제목 · 본문)는 한국어로 작성**. `type` · `scope` 와 코드 · 파일 이름은 영어 그대로 씀
- 제목은 50자 이내, 마침표 없음
- 예시
  - `feat(pet): 투명 창에서 펫 드래그 기능 추가`
  - `fix(db): 경험치 역분개 시 UNIQUE 충돌 수정`
  - `docs: ERD 에 관리자 감사 로그 추가`

## 4. PR · 머지 규칙

- **머지 방식은 Squash merge 만 사용** → PR 하나가 `main` 에 커밋 하나로 들어감
- **PR 제목 = Conventional Commits 형식** (squash 후 그대로 `main` 의 커밋 메시지가 됨)
- 작업 브랜치 안의 커밋은 자유롭게 (`wip`, `오타` 등 괜찮음)
- 머지 전 셀프 체크
  - [ ] 앱이 실행되는가
  - [ ] PR 제목이 커밋 규칙에 맞는가
  - [ ] 관련 문서(ERD · 기술스택 등)를 같이 고쳤는가
  - [ ] `.env`, 키 같은 비밀 값이 들어가지 않았는가

## 5. 태그(버전) 규칙

- 형식: **`v<major>.<minor>`** — 예: `v0.1`, `v0.2`, `v1.0`
- 배포할 때마다 **두 번째 자리 +1** (기능 추가든 버그 수정이든 동일)
  - `v0.1` → `v0.2` → `v0.3` …
- `v1.0` = 첫 정식 출시. 그 전(MVP)까지는 `v0.x`
- 태그는 항상 **`main` 에, 메시지 있는 태그(annotated)** 로 붙임
- **앱 버전과의 대응**: Electron `package.json` 의 `version` 은 세 자리여야 하므로
  **태그 `v0.2` = `package.json` 버전 `0.2.0`** 으로 맞춤

## 6. 작업 흐름 예시

```bash
# 1. 최신 main 에서 브랜치 생성
git switch main
git pull
git switch -c feat/pet-drag

# 2. 작업 · 커밋 (브랜치 안에서는 자유롭게)
git add .
git commit -m "feat(pet): 드래그 이벤트 처리"

# 3. 푸시 후 PR 생성 (제목은 Conventional Commits 형식)
git push -u origin feat/pet-drag
gh pr create --title "feat(pet): 투명 창에서 펫 드래그 기능 추가" --fill

# 4. 셀프 체크 후 squash merge + 브랜치 삭제
gh pr merge --squash --delete-branch

# 5. 배포할 때 태그
git switch main
git pull
git tag -a v0.2 -m "v0.2: 펫 드래그 기능"
git push origin v0.2
```

## 개발 환경 실행

필요: Node.js 20 이상, Supabase 프로젝트 (URL · anon key)

```bash
git clone https://github.com/Hyeri1ee/pet.git
cd pet/app
npm install
cp .env.example .env     # MAIN_VITE_SUPABASE_URL, MAIN_VITE_SUPABASE_ANON_KEY 입력
npm run dev              # 개발 모드로 유령 실행
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 모드 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run pack:mac` | macOS dmg 생성 (`app/release/`) |
| `npm test` | 테스트 |
| `npm run typecheck` | 타입 검사 |

## 폴더 구조

```
pet/
├─ README.md / README.en.md         # 사용자용 소개 · 설치 (한국어 / 영어)
├─ CONTRIBUTING.md                  # 개발 규칙 (이 문서)
├─ app/                            # Electron 유령 앱
└─ docs/                            # 설계 문서
   ├─ 기획정리.md                    # 기획 정리 (유령 데스크톱 위젯, 최신 기준)
   ├─ 기획정리_추가정리필요요소.md     # 결정 필요 항목 · 임시 결정 기록
   ├─ 기획정리_임시결정안.md           # 미정 항목 임시 결정안 (legacy, 팀 확정 아님)
   ├─ 기술스택.md                    # 기술 스택 결정과 검토 기록
   ├─ developEdge/                  # 개발 방법 제안 (미확정)
   │  └─ AI-키워드-추출-개발방법.md    # 한줄평 → 키워드 + 5단계 추출 제안
   └─ erd/                          # DB 설계 (테이블 7개, 최신 기준)
      ├─ ERD.md                     # 전체 관계도 · 함수 · 트리거 · 마이그레이션 순서
      ├─ ERD.png                    # 관계도 이미지
      ├─ 00-진행현황.md               # 진행 현황 · 공통 규칙 · 전체 그림
      ├─ 00-supabase-구조.md          # Supabase 기초 (auth / public, API, RLS, 인덱스)
      └─ 01 ~ 08-*.md               # 테이블별 설계 (users, questions, question_deliveries,
                                    #   answers, balls, ghosts(+ghost_events), settings)
```

회의록(`docs/회의/`)은 `.gitignore`로 제외되어 저장소에 올라가지 않음.

앱 코드는 `app/`에 있음 (Electron 유령 앱, main / renderer). Supabase 마이그레이션 · RLS · DB 함수 · seed는 `app/supabase/`에 둠 (자세한 내용은 [docs/기술스택.md](docs/기술스택.md)).

## 문서

| 문서 | 내용 |
| --- | --- |
| [docs/기획정리.md](docs/기획정리.md) | **기획 기준 문서.** 유령 · 오늘의 질문 · 이벤트 질문 · 구슬 · 유리병 선반 · 메뉴 |
| [docs/기획정리_추가정리필요요소.md](docs/기획정리_추가정리필요요소.md) | 결정이 필요한 항목 · 임시 결정 기록 |
| [docs/erd/ERD.md](docs/erd/ERD.md) | **DB 설계 기준 문서.** 테이블 7개의 관계도 · DB 함수 · 트리거 · 아직 정해지지 않은 값 |
| [docs/erd/00-진행현황.md](docs/erd/00-진행현황.md) | 테이블별 설계 문서 목록과 진행 상태 |
| [docs/기술스택.md](docs/기술스택.md) | 언어 · 프레임워크 · DB 선택 이유 |
| [docs/developEdge/AI-키워드-추출-개발방법.md](docs/developEdge/AI-키워드-추출-개발방법.md) | AI 키워드 추출 제안 (미확정) |

> [!NOTE]
> 친밀도 · 점수 · 퇴사각 지수는 2026-12-05에 폐기됨. 관련 테이블(`intimacy_logs`)과 함수 · 트리거도 삭제됨

> [!WARNING]
> 기획정리_추가정리필요요소.md 의 ✅ 결정은 ERD 설계를 위한 임시 결정
> 임시결정안과 AI 키워드 추출은 팀 확정이 아님. 값(색 · 규칙 등) 일부는 미정 ([docs/erd/ERD.md](docs/erd/ERD.md) "아직 정해지지 않은 것")
