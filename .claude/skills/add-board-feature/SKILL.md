---
name: add-board-feature
description: 게시판에 새 필드/기능을 db→백엔드→프론트 관통해 추가하는 워크플로
---

이 스킬은 게시판 기능을 **DB → 백엔드 → 프론트** 세 계층에 걸쳐 추가할 때 따르는 순서를 정리한 거예요.
`frontend-guide`/`backend-guide`/`db-guide`가 각 계층의 "규칙"이라면, 이 스킬은 계층을 가로지르는 "절차"예요.

## 예시로 배우기: 게시글에 조회수(view_count) 추가

목표: 게시글 상세를 볼 때마다 조회수가 올라가고, 목록/상세 페이지에 조회수를 보여준다.

### 1. `models.py`에 컬럼 추가 — 담당: backend 에이전트

```python
view_count: Mapped[int] = mapped_column(default=0, server_default="0")
```

### 2. `schemas.py`의 `PostOut`에 필드 추가 — 담당: backend 에이전트

조회수는 응답에만 필요하고 사용자가 직접 입력하는 값이 아니므로 `PostBase`가 아니라 `PostOut`에만 추가해요.

```python
class PostOut(PostBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    view_count: int
    created_at: datetime
    updated_at: datetime
```

### 3. 라우터 로직 반영 (필요 시) — 담당: backend 에이전트

상세 조회(`get_post`) 시 조회수를 올려야 하므로 `routers/posts.py`의 `get_post`에 증가 로직을 추가해요.

```python
@router.get("/{post_id}", response_model=PostOut)
def get_post(post_id: int, db: Session = Depends(get_db)):
    post = _get_or_404(post_id, db)
    post.view_count += 1
    db.commit()
    db.refresh(post)
    return post
```

### 4. 테스트 추가/갱신 후 pytest — 담당: backend 에이전트

`test_posts.py`에 "상세 조회 시 조회수가 올라간다" 케이스를 추가하고, 다른 CRUD 테스트가 `view_count` 필드
존재 때문에 깨지지 않는지 확인해요.

```bash
cd backend && python -m pytest
```

### 5. 프론트: api.js는 그대로, 페이지에서 표시 — 담당: frontend 에이전트

`api.js`는 이미 `PostOut` 전체를 그대로 반환하므로 수정할 필요 없어요. `PostDetail.jsx`(그리고 원하면
`PostList.jsx`)에서 `post.view_count`를 화면에 추가하기만 하면 돼요.

```jsx
<p className="meta">
  {post.author} · 조회 {post.view_count}
</p>
```

### 6. 개발 중 스키마 반영 주의 (자주 놓치는 함정) — 담당: db-manager 에이전트

`docker-compose.yml`의 backend는 `main.py`의 `Base.metadata.create_all`로 테이블을 만드는데, 이는
**테이블이 없을 때만** 만들어요. `posts` 테이블이 이미 존재하는 상태에서 `models.py`에 `view_count` 컬럼을
추가해도, 백엔드를 재기동하는 것만으로는 기존 테이블에 컬럼이 생기지 않아요.

개발 중에는 아래처럼 볼륨을 지우고 다시 만들어야 새 스키마가 반영돼요 (당연히 기존 게시글 데이터는 사라져요):

```bash
docker compose down -v
docker compose up -d --build
```

운영 환경이었다면 Alembic 같은 마이그레이션 도구로 컬럼을 추가하는 게 맞지만, 이 스터디 프로젝트는
Alembic을 쓰지 않기로 했으므로(`db-guide` 참고) 이 방식이 팀 컨벤션이에요.

## 요약: 계층별 담당 에이전트

| 단계 | 계층 | 담당 에이전트 |
|------|------|---------------|
| 1~4 | 모델/스키마/라우터/테스트 | `backend` |
| 5 | 화면 표시 | `frontend` |
| 6 | 스키마 반영 확인/볼륨 리셋 | `db-manager` |

새 필드 하나를 추가하는 데도 세 계층이 얽힌다는 걸 보여주는 게 이 스킬의 핵심 교훈이에요. 순서를 지키면
"프론트는 필드가 오는데 백엔드가 안 준다"거나 "코드는 고쳤는데 DB에 반영이 안 됐다" 같은 흔한 실수를 피할 수 있어요.
