# study-2nd-ai-playground

로그인 없는 게시판 CRUD 앱 + 팀 AI 코파일럿 스터디 플레이그라운드.

## 빠른 시작

### 1) 백엔드 + DB (Docker)

    docker compose up -d --build

- API: http://localhost:8000  (문서: http://localhost:8000/docs)

### 2) 프론트 (로컬)

    cd frontend
    npm install
    npm run dev

- 화면: http://localhost:5173

## 구조

- `backend/` FastAPI + SQLAlchemy + PostgreSQL
- `frontend/` Vite + React
- `docs/superpowers/` 설계(spec)·계획(plan) 문서

## 테스트

    cd backend && python -m pytest

---

## 용어 정리 (간단 사전)

AI 코파일럿을 처음 쓰는 팀원을 위한 최소 설명이에요.

| 용어 | 한 줄 뜻 | 사는 곳 | Claude/Codex 공용? |
|------|----------|---------|:---:|
| **지침 파일** | "이 프로젝트에서 뭘 하라"는 자연어 규칙 | `AGENTS.md`(단일 소스), `CLAUDE.md`(`@import`) | 내용 공용 |
| **스킬 (Skill)** | "이럴 땐 이렇게" 하는 재사용 지식/절차 묶음 | `.claude/skills/<이름>/SKILL.md` | ✅ 공용(개방 표준) |
| **슬래시 커맨드 (Command)** | 자주 쓰는 작업을 `/이름`으로 부르는 단축 명령 | `.claude/commands/<이름>.md` | ⚠️ 도구별 다름 |
| **서브에이전트 (Subagent)** | 특정 역할을 맡겨 격리 실행하는 보조 에이전트 | `.claude/agents/<이름>.md` | ❌ Claude 전용 |
| **훅 (Hook)** | 특정 시점(예: 파일 수정 후)에 자동 실행되는 명령 | `.claude/settings.json`의 `hooks` | ❌ Claude 전용 |
| **MCP** | 외부 도구/서버를 연결하는 표준 프로토콜 | `.mcp.json`(Claude) / `config.toml`(Codex) | ✅ 서버 공용 |

> 핵심 원칙: **지침(무엇을 하라)은 `AGENTS.md` 하나로 통일**하고, **동작 설정(어떻게)은 도구별로** 관리해요.
> 그래서 **역할 지식은 `SKILL.md`(공용)에 두고**, 서브에이전트는 그 스킬을 부르는 얇은 래퍼로 둬요.
> 자세한 이원화 전략은 [claude-codex-strategy.md](claude-codex-strategy.md) 참고. (이 파일은 `.gitignore`로 로컬 보관)

---

## 스킬 · 커맨드 · 서브에이전트 굴리는 법

### Claude Code

| 대상 | 부르는 법 | 예시 |
|------|-----------|------|
| **스킬** | 상황에 맞으면 Claude가 **자동 호출**. 직접 시키려면 이름을 말해요. | "`add-board-feature` 스킬로 조회수 필드 추가해줘" |
| **슬래시 커맨드** | 프롬프트에 `/이름` 입력 | `/run-dev` , `/reset-db` |
| **서브에이전트** | description이 맞으면 **자동 위임**. 직접 시키려면 역할을 지정. | "`frontend` 서브에이전트로 목록 페이지 고쳐줘" |
| (관리) | 등록된 에이전트/스킬 확인 | `/agents` , `/skills` |

- 이 레포에선 위 파일들이 `.claude/`에 있어서 **프로젝트를 열면 자동 인식**돼요.
- **훅**은 부르는 게 아니라 자동 발동해요. 예: 이 레포는 파일을 `Edit/Write`하면 "커밋 전 테스트 확인" 리마인더가 떠요(`.claude/settings.json`).

### Codex CLI

| 대상 | 부르는 법 | 비고 |
|------|-----------|------|
| **스킬** | `$스킬이름` 으로 호출 (`SKILL.md` 개방 표준 그대로 재사용) | 예: `$add-board-feature` — **경로만 인식시키면 Claude용과 같은 파일 사용** |
| **슬래시 커맨드** | Codex는 커스텀 프롬프트(`~/.codex/prompts/`)를 접고 **Skills 사용을 권장** | `.claude/commands/*.md`는 그대로는 안 됨 → 필요하면 SKILL.md로 옮겨요 |
| **서브에이전트** | **대응 개념 없음** | Claude 전용 기능이라 Codex에선 스킬/지침으로 대체 |
| **지침** | `AGENTS.md`를 **자동으로 상위 탐색**해 읽음 | Claude는 `CLAUDE.md`의 `@AGENTS.md`로 읽음 |

> 정리: **스킬(SKILL.md)과 MCP는 두 도구에서 공유**, **슬래시 커맨드는 변환 필요**, **서브에이전트·훅은 Claude 전용**이에요.
> 그래서 팀 공용 지식은 되도록 `SKILL.md`에 담아두면 도구를 바꿔도 재사용돼요.
