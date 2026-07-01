---
name: db-guide
description: PostgreSQL 스키마 확인, psql 조회, docker compose(db) 운영 규칙 - 스키마 변경·쿼리·DB 인프라 작업 시
---

이 스킬은 이 프로젝트의 PostgreSQL을 다룰 때 따라야 할 실제 절차를 담고 있어요.
Claude Code에서는 `db-manager` 서브에이전트가 이 스킬을 불러 쓰고, Codex에서는 이 SKILL.md를 그대로 재사용해요.

## DB는 어떻게 떠 있나

`docker-compose.yml`의 `db` 서비스가 `postgres:16` 이미지를 띄워요.

- 사용자/비밀번호/DB명: 전부 `board` (`POSTGRES_USER=board`, `POSTGRES_PASSWORD=board`, `POSTGRES_DB=board`)
- 데이터는 named volume `pgdata`에 저장되어 컨테이너를 내려도 유지돼요.
- 포트 `5432`가 호스트에 노출돼요.

## 접속 방법

```bash
docker compose exec db psql -U board -d board
```

컨테이너 안에서 바로 psql로 들어가는 방법이라 별도 클라이언트 설치가 필요 없어요.

## 테이블은 어떻게 생기나 (마이그레이션 도구 없음)

이 프로젝트는 Alembic 같은 마이그레이션 도구를 쓰지 않아요. 대신 `backend/app/main.py`의 lifespan에서
백엔드 기동 시 `Base.metadata.create_all(bind=engine)`을 호출해서 `backend/app/models.py`에 정의된
테이블을 자동 생성해요.

**중요한 함정**: `create_all`은 테이블이 **존재하지 않을 때만** 만들어줘요. 이미 있는 테이블의 컬럼을
추가/변경하는 건 절대 반영하지 않아요. 그래서 `models.py`에 컬럼을 추가한 뒤 백엔드를 재기동해도
기존 테이블에는 새 컬럼이 생기지 않아요 — 개발 중 스키마를 바꿨다면 아래처럼 볼륨을 지우고 새로 만들어야 해요.

## 자주 쓰는 조회 명령

```sql
\dt                      -- 테이블 목록
\d posts                 -- posts 테이블 스키마 확인
SELECT * FROM posts ORDER BY created_at DESC LIMIT 10;
```

## 볼륨 리셋 (경고)

```bash
docker compose down -v
```

`-v`는 named volume(`pgdata`)까지 삭제해요. 즉 **게시글 데이터가 전부 사라져요.** 스키마 변경을 반영하려고
개발 중에 자주 쓰게 되지만, 운영 데이터가 있는 환경에서는 절대 쓰면 안 돼요. 이 스터디 프로젝트는 로컬
개발용이라 편하게 써도 되지만, 습관을 들일 때 이 차이를 꼭 인지하세요.

## 스키마 변경은 어디서 하나

실제 컬럼 추가/변경은 `backend/app/models.py`에서 해요(코드 변경이므로 `backend` 에이전트 담당). 이 스킬/
`db-manager` 에이전트는 변경된 스키마가 실제 DB에 반영됐는지 **확인**하고, 필요하면 볼륨 리셋 같은 인프라
명령을 실행하는 역할까지만 맡아요.
