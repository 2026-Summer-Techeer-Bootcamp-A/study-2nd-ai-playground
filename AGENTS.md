# AGENTS

> 이 파일이 프로젝트 지침의 단일 소스입니다. (Claude Code는 CLAUDE.md의 `@AGENTS.md`로 읽습니다.)

## 프로젝트

로그인 없는 게시판 CRUD. `backend/`(FastAPI+PostgreSQL, Docker) + `frontend/`(Vite+React, 로컬 실행).
이 앱을 기반으로 팀이 서브에이전트·스킬·훅·슬래시커맨드를 익히는 스터디 플레이그라운드.

## 실행

- 백엔드+DB: `docker compose up -d`
- 프론트: `cd frontend && npm run dev` (http://localhost:5173)
- 백엔드 테스트: `cd backend && python -m pytest`

## 규칙

- 코드/주석에 이모지 금지.
- 백엔드는 SQLAlchemy 2.0 스타일(`Mapped`, `mapped_column`) 사용.
- API는 `/api/posts` prefix, 없는 리소스는 404.
