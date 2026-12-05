# 퇴사각 펫 (미정)

일하는 동안 바탕화면에 함께 떠 있는 유령 위젯.
유령은 화면을 돌아다니며 말을 걸고, 지울 파일을 먹어 주고, 근무 요일마다 오후 4시쯤 직장 생활에 대한 짧은 질문을 건넴.
답하면 그날의 구슬이 생기고, 구슬은 이번 달 유리병에 쌓임. 유리병 선반에서 지난 기록을 다시 볼 수 있음.

- 앱: Electron + React + TypeScript (macOS · Windows 10 · Windows 11)
- DB: Supabase (PostgreSQL) — 설계는 [docs/erd/ERD.md](docs/erd/ERD.md) (테이블 7개)
- 기획 기준: Figma `PET 위젯 IA` → `IA_To be` (2026-12-05). 문서와 Figma가 다르면 Figma가 우선

## 폴더 구조

```
pet/
├─ README.md                        # 프로젝트 소개 (이 문서)
├─ CONTRIBUTING.md                  # 개발 규칙: 브랜치 · 커밋 · 머지 · 태그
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

개발을 시작하면 아래 폴더가 추가될 예정 (자세한 내용은 [docs/기술스택.md](docs/기술스택.md)):

```
├─ app/                 # Electron 유령 앱 (main / renderer)
└─ supabase/            # 마이그레이션 · RLS · DB 함수 · seed (질문 · 대사 포함)
```

## 문서

| 문서 | 내용 |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 개발 규칙 |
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
