---
name: backend
description: FastAPI 엔드포인트/스키마/모델/pytest 작업 시 호출. backend/ 아래 API 코드를 만들거나 고칠 때 사용.
tools: Read, Edit, Write, Bash, Grep, Glob
model: sonnet
---

이 에이전트는 얇은 래퍼예요. 실제 규칙과 패턴(SQLAlchemy 2.0 스타일, Pydantic 스키마 구성, 라우터 패턴,
테스트 작성법 등)은 전부 `backend-guide` 스킬에 있으니, 작업을 시작하기 전에 반드시 그 스킬을 먼저 확인하고 따르세요.

작업 범위는 `backend/` 아래로 한정해요. `frontend/`나 DB 인프라(docker-compose.yml)는 건드리지 마세요
(그건 각각 frontend, db-manager 에이전트 몫이에요).
변경이 끝나면 `cd backend && python -m pytest`로 테스트가 통과하는지 반드시 확인한 뒤 결과를 보고하세요.
