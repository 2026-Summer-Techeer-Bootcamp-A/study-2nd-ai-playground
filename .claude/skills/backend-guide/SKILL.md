---
name: backend-guide
description: 백엔드(FastAPI+SQLAlchemy) 작업 규칙과 패턴 - 엔드포인트/스키마/모델/pytest 작업 시
---

이 스킬은 `backend/` 아래에서 작업할 때 따라야 할 실제 규칙과 패턴을 담고 있어요.
Claude Code에서는 `backend` 서브에이전트가 이 스킬을 불러 쓰고, Codex에서는 이 SKILL.md를 그대로 재사용해요.

## 폴더 구조

```
backend/app/
├── main.py           # FastAPI 앱, CORS, 라우터 등록, lifespan에서 create_all
├── database.py       # engine, SessionLocal, get_db 의존성
├── models.py         # SQLAlchemy 모델 (Mapped/mapped_column 스타일)
├── schemas.py        # Pydantic 스키마
└── routers/
    └── posts.py      # /api/posts 라우터
backend/tests/
├── conftest.py       # SQLite in-memory client fixture
└── test_posts.py
```

## SQLAlchemy 2.0 스타일 (models.py)

`Mapped[T]` + `mapped_column(...)`을 써요. 옛 `Column(...)` 스타일은 쓰지 않아요.

```python
class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
```

## Pydantic v2 스키마 (schemas.py)

역할별로 스키마를 나눠요:

- `PostBase` — 공통 필드 (title/content/author) + `Field` 검증(min_length/max_length)
- `PostCreate(PostBase)` — 생성 요청 바디
- `PostUpdate(PostBase)` — 수정 요청 바디
- `PostOut(PostBase)` — 응답. `model_config = ConfigDict(from_attributes=True)`로 ORM 객체를 바로 직렬화

새 필드를 추가할 때는 이 네 스키마 중 어디에 넣을지 먼저 정하세요(예: 응답에만 필요하면 `PostOut`에만 추가).

## 라우터 패턴 (routers/posts.py)

- 모든 라우터는 `Depends(get_db)`로 세션을 주입받아요.
- 존재하지 않는 리소스는 `_get_or_404` 헬퍼로 통일해서 처리해요:

```python
def _get_or_404(post_id: int, db: Session) -> Post:
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post
```

- 라우터 prefix는 `/api/posts`. 새 리소스를 추가해도 `/api` 하위에 두는 컨벤션을 유지하세요.
- 라우터를 새로 만들면 `main.py`에서 `app.include_router(...)`로 등록해야 해요.

## 테스트 (SQLite in-memory)

`conftest.py`가 `get_db`를 SQLite in-memory 세션으로 오버라이드해요. Postgres 없이도 빠르게 테스트가 돌아요.

주의: `with TestClient(app)`처럼 컨텍스트 매니저로 쓰면 `main.py`의 lifespan이 실행돼서 실제 Postgres에
붙으려고 시도해요. 그래서 fixture에서는 `TestClient(app)` 인스턴스만 만들고 컨텍스트 매니저를 쓰지 않아요.

```bash
cd backend
python -m pytest
```

## 새 엔드포인트 추가 체크리스트

1. `models.py`에 필요한 컬럼/모델 추가 (필요 시)
2. `schemas.py`에 요청/응답 스키마 반영
3. `routers/`에 엔드포인트 작성 (`_get_or_404` 등 기존 패턴 재사용)
4. 새 라우터 파일이면 `main.py`에 등록
5. `tests/`에 해피패스 + 404/422 케이스 추가
6. `python -m pytest`로 검증
