# 게시판 CRUD 앱 설계 (Phase 1)

> 팀 AI 스터디 플레이그라운드의 **기반 앱**. 로그인 없는 게시판 CRUD를
> frontend(Vite + React) / backend(FastAPI + PostgreSQL) 로 최대한 간단히 만든다.
> 이 앱 위에서 Phase 2에 서브에이전트·스킬·훅·슬래시커맨드 스터디 콘텐츠를 얹는다.

- 작성일: 2026-07-01
- 범위: Phase 1 (게시판 앱)만. AI 스캐폴딩은 Phase 2 별도 스펙.

## 목표와 원칙

- **최대한 간단히**: 팀원이 AI/개발이 처음임을 감안. 자료가 많은 표준 스택만 사용.
- **로그인 없음**: 인증/권한 없음. 누구나 CRUD 가능.
- **이원화 전략은 처음부터**: 루트에 `AGENTS.md`(지침 단일 소스) + `CLAUDE.md`(@import) 뼈대를 둔다.
  실제 에이전트/스킬 내용물은 Phase 2에서 채운다.

## 전체 구조

```
study-2nd-ai-playground/
├── AGENTS.md              # 지침 단일 소스 (Phase 1은 뼈대만)
├── CLAUDE.md              # "@AGENTS.md" 한 줄 + Claude 전용 추가분
├── README.md              # 실행법 (팀원용, 친절하게)
├── docker-compose.yml     # postgres + backend 두 서비스
├── .gitignore
│
├── backend/               # FastAPI + PostgreSQL
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── main.py         # FastAPI 앱 + CORS + 라우터 등록 + startup create_all
│   │   ├── database.py     # 엔진/세션/get_db 의존성
│   │   ├── models.py       # SQLAlchemy Post 모델
│   │   ├── schemas.py      # Pydantic 요청/응답 스키마
│   │   └── routers/posts.py # /api/posts CRUD 엔드포인트
│   └── tests/
│       └── test_posts.py   # CRUD 해피패스 + 404 (SQLite in-memory)
│
└── frontend/              # Vite + React (로컬 npm run dev)
    ├── package.json
    ├── vite.config.js      # /api 프록시 → localhost:8000
    ├── .env.example
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx          # 라우팅(목록/상세/작성/수정)
        ├── api.js           # fetch 래퍼
        ├── pages/
        │   ├── PostList.jsx
        │   ├── PostDetail.jsx
        │   └── PostForm.jsx  # 작성/수정 겸용
        └── styles.css       # 순수 CSS (Tailwind 없이)
```

### 기술 선택 (초보자 친화 = 자료 많은 표준)

- 백엔드: **FastAPI + SQLAlchemy 2.0 + Pydantic v2**.
  마이그레이션 도구(Alembic) 없이 앱 시작 시 `Base.metadata.create_all`로 테이블 자동 생성 → 세팅 단순화.
- 프론트: **React + react-router-dom**. 상태관리 라이브러리 없이 `useState`/`useEffect` + `fetch`만.
- 스타일: 순수 CSS 한 파일.

> SQLModel 대신 표준 SQLAlchemy를 쓴 이유: 구글 검색 자료가 압도적으로 많아
> 초보 팀이 막힐 때 찾기 쉬움.

## 데이터 모델

테이블 `posts`:

| 필드 | 타입 | 설명 |
|------|------|------|
| id | int, PK, auto | 게시글 ID |
| title | str (1~200자) | 제목 |
| content | str (text) | 내용 |
| author | str (1~50자) | 작성자명 (자유 입력, 로그인 없음) |
| created_at | datetime | 생성 시각 (자동) |
| updated_at | datetime | 수정 시각 (자동 갱신) |

## REST API (`/api/posts`)

| 메서드 | 경로 | 동작 | 응답 |
|--------|------|------|------|
| GET | `/api/posts` | 목록 (최신순, created_at desc) | 200, Post 배열 |
| GET | `/api/posts/{id}` | 상세 | 200 Post / 404 |
| POST | `/api/posts` | 작성 | 201 Post |
| PUT | `/api/posts/{id}` | 수정 (title/content/author) | 200 Post / 404 |
| DELETE | `/api/posts/{id}` | 삭제 | 204 / 404 |

- 없는 id → `404` + `{"detail": "Post not found"}`.
- 권한 체크 없음(로그인 없음) — 누구나 수정/삭제 가능.
- 입력 검증은 Pydantic 스키마가 자동 처리(위반 시 422).

## 데이터 흐름 & 에러 처리

```
[React 페이지] --fetch /api--> [Vite dev proxy] --> [FastAPI :8000] --> [SQLAlchemy] --> [PostgreSQL(Docker)]
```

- **CORS**: 백엔드에서 `http://localhost:5173`(Vite dev) 허용.
- **DB 세션**: 요청마다 `get_db` 의존성으로 열고 닫음.
- **프론트 에러 처리**: `api.js`에서 응답 실패 시 에러 throw → 페이지에서 간단 메시지("불러오기 실패" 등) 표시. 로딩 상태 표시.
- **환경변수**: 백엔드 DB 접속정보는 `.env`(예시는 `.env.example`). 프론트 API base는 Vite 프록시로 처리하므로 하드코딩 최소화.

## 실행 방법 (팀원용)

```bash
# 1) DB + 백엔드 (Docker)
docker compose up -d          # postgres + backend(uvicorn --reload)

# 2) 프론트 (로컬)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

- `docker-compose.yml`: `postgres`(named volume으로 데이터 유지) + `backend`(코드 볼륨 마운트 + `--reload`).
- 프론트는 요청대로 로컬 `npm run dev` (Docker 아님).

## 테스트

- 백엔드: `pytest`로 CRUD 해피패스 + 404 케이스. SQLite in-memory로 빠르게 (Postgres 불필요).
- 프론트: Phase 1은 수동 확인 위주(초보 팀 부담 ↓). 자동 테스트는 Phase 2 스터디 소재.

## 범위 밖 (YAGNI)

- 로그인/인증/권한, 댓글, 페이지네이션, 검색, 파일 업로드, Alembic 마이그레이션, 프론트 자동 테스트.
- 프론트 컨테이너화(요청에 따라 로컬 실행).

---

## Phase 2 메모 (다음 스펙에서 정식 브레인스토밍)

스터디 콘텐츠 방향으로 합의된 재료:

- **서브에이전트 예시**: `.claude/agents/`에 `frontend` / `backend` / `db-manager` 역할 에이전트.
  - 원칙 1: "계층 소유자"가 아니라 **"언제 호출"** 기준으로 `description`을 날카롭게 작성(자동 위임 트리거).
  - 원칙 2: **역할 지식은 SKILL.md(개방 표준, Claude/Codex 재사용)로 빼고**, `.claude/agents/*.md`는 그 스킬을 부르는 얇은 Claude 전용 래퍼로 둔다(이원화 전략 부합).
  - 도구 부여(초안): frontend=Read/Edit/Write/Bash(npm,vite)/Grep/Glob, backend=Read/Edit/Write/Bash(uvicorn,pytest)/Grep/Glob, db-manager=Read/Bash(psql,docker compose)/Grep(+Write 신중).
- **팀 스킬 예시**: `.claude/skills/`에 커밋 메시지 작성, PR 준비, 게시판 기능 추가 등 팀 공용 SKILL.md.
- **훅 예시**: `settings.json`에 커밋 전 체크/포맷 강제 등.
- **슬래시 커맨드 예시**: `.claude/commands/`에 자주 쓰는 작업.
- **이원화**: 서브에이전트/훅/설정은 Claude 전용, SKILL.md와 MCP는 개방 표준으로 재사용.
