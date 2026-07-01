# .claude/ — 팀 스터디용 Claude Code 설정

이 폴더는 팀이 Claude Code의 서브에이전트·스킬·훅·슬래시커맨드를 실제로 만져보면서 배우는 Phase 2 학습
콘텐츠예요. 게시판 CRUD 앱(Phase 1)을 소재로 삼아 실전 패턴을 담았어요.

## 이원화 전략: 뭐가 Claude 전용이고 뭐가 공유인가

루트의 `claude-codex-strategy.md`에 정리된 원칙을 그대로 따라요.

- **Claude Code 전용** (Codex에는 없음/다름): `.claude/agents/*.md`(서브에이전트), `.claude/settings.json`(훅),
  `.claude/commands/*.md`(슬래시커맨드)
- **개방 표준, 양쪽 공유 가능**: `.claude/skills/*/SKILL.md`(Codex도 동일한 `SKILL.md` 포맷을 읽어요),
  MCP 서버 정의

즉 **"어떻게 자동으로 동작하게 할까"(에이전트 라우팅, 훅, 커맨드)는 Claude 전용 폴더에만 있고, "그 역할이
실제로 뭘 알아야 하는가"(컨벤션, 절차, 함정)는 SKILL.md에 있어서 Codex에서도 그대로 재사용할 수 있어요.**

```
.claude/
├── agents/            # Claude 전용: 언제 호출할지 + 도구 범위만 정의 (얇은 래퍼)
│   ├── frontend.md
│   ├── backend.md
│   └── db-manager.md
├── skills/            # 공유 가능: 실제 지식/컨벤션 (Codex도 재사용 가능한 SKILL.md)
│   ├── frontend-guide/
│   ├── backend-guide/
│   ├── db-guide/
│   └── add-board-feature/   # 계층을 가로지르는 워크플로 스킬
├── commands/          # Claude 전용: 자주 쓰는 절차를 슬래시커맨드로
│   ├── run-dev.md
│   └── reset-db.md
├── settings.json      # Claude 전용: 훅 등 팀 공유 설정 (커밋됨)
└── settings.local.json  # 개인 설정 (커밋 안 됨, 건드리지 않음)
```

## 서브에이전트 어떻게 호출하나

에이전트는 "계층 소유자"가 아니라 **"언제 호출하는가"** 기준으로 트리거를 잡았어요. 자연어로 요청하면
Claude가 `description`을 보고 자동으로 위임해요.

- `frontend` — React 컴포넌트/페이지/`api.js` 연동 작업 시 ("PostList에 검색창 추가해줘" 등)
- `backend` — FastAPI 엔드포인트/스키마/모델/pytest 작업 시 ("좋아요 API 추가해줘" 등)
- `db-manager` — 스키마 확인·psql 조회·docker compose(db) 운영 시 ("posts 테이블 구조 보여줘" 등)

명시적으로 부르고 싶으면 프롬프트에 `frontend 에이전트로`처럼 이름을 언급하면 돼요.

## 에이전트 ↔ 스킬 관계

각 에이전트 `.md` 파일은 일부러 짧아요. 실제 컨벤션/패턴/함정은 각자 짝지어진 스킬에 있어요.

| 에이전트 | 대응 스킬 | 도구 |
|----------|-----------|------|
| `frontend` | `frontend-guide` | Read, Edit, Write, Bash, Grep, Glob |
| `backend` | `backend-guide` | Read, Edit, Write, Bash, Grep, Glob |
| `db-manager` | `db-guide` | Read, Bash, Grep (Write/Edit 없음 — 아래 참고) |

`db-manager`는 의도적으로 Write/Edit이 빠져 있어요. DB는 잘못 건드리면 데이터가 날아가는 민감한 영역이라
조사와 명령 실행까지만 하고, 실제 스키마 코드 변경(`models.py`)은 항상 `backend` 에이전트를 거치게 했어요.

세 계층(DB→백엔드→프론트)을 가로지르는 기능 추가는 `add-board-feature` 스킬을 보면 "조회수 추가"라는
구체적 예시로 각 단계와 담당 에이전트가 정리되어 있어요.

## 슬래시 커맨드 써보기

- `/run-dev` — 백엔드+DB(Docker) 기동 → 프론트 로컬 기동 → 접속 URL 안내
- `/reset-db` — DB 볼륨 삭제 후 재기동 (스키마 변경 반영용, 데이터 전부 삭제됨 — 경고 포함)

## 훅 동작 확인해보기

`settings.json`에 `PostToolUse` 훅이 등록되어 있어서, Claude가 `Edit` 또는 `Write` 도구를 쓸 때마다
"커밋 전에 pytest/npm run build로 확인하세요"라는 한국어 리마인더가 non-blocking(항상 exit 0)으로 출력돼요.
아무 파일이나 수정해보면 바로 이 메시지가 뜨는 걸 볼 수 있어요. 팀 전체가 공유해야 하는 습관성 체크는
이렇게 훅으로 강제하지 않고 "리마인드"하는 정도로 가볍게 유지했어요.

## 더 읽어보기

- `/claude-codex-strategy.md` — 이 폴더 구조가 따르는 이원화 전략 전체 설명
- `/AGENTS.md` — 프로젝트 지침 단일 소스 (Claude Code는 `CLAUDE.md`의 `@AGENTS.md`로 읽어요)
- `docs/superpowers/specs/2026-07-01-board-crud-design.md` — Phase 1 앱 설계 + Phase 2 메모
