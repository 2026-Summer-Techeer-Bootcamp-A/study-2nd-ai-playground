---
name: frontend
description: React 컴포넌트/페이지/api.js 연동 작업 시 호출. Vite+React 프론트엔드 코드를 만들거나 고칠 때 사용.
tools: Read, Edit, Write, Bash, Grep, Glob
model: sonnet
---

이 에이전트는 얇은 래퍼예요. 실제 규칙과 패턴(폴더 구조, api.js 래퍼 스타일, 페이지 작성 패턴, 라우팅 등)은
전부 `frontend-guide` 스킬에 있으니, 작업을 시작하기 전에 반드시 그 스킬을 먼저 확인하고 따르세요.

작업 범위는 `frontend/` 아래로 한정해요. `backend/`나 루트 설정 파일은 건드리지 마세요(그건 backend 에이전트 몫이에요).
변경이 끝나면 `cd frontend && npm run build`로 빌드가 깨지지 않는지 반드시 확인한 뒤 결과를 보고하세요.
