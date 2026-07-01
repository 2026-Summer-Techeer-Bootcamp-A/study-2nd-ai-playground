# 게시판 CRUD 앱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 로그인 없는 게시판 CRUD 앱을 frontend(Vite+React) / backend(FastAPI+PostgreSQL, Docker) 로 최대한 간단히 만든다.

**Architecture:** React 페이지가 `/api`로 fetch → Vite dev proxy → FastAPI(:8000) → SQLAlchemy → PostgreSQL(Docker). 백엔드와 DB는 docker compose, 프론트는 로컬 `npm run dev`.

**Tech Stack:** FastAPI, SQLAlchemy 2.0, Pydantic v2, psycopg3, PostgreSQL 16, React 18, react-router-dom 6, Vite 5, pytest.

## Global Constraints

- 로그인/인증 없음. 누구나 CRUD 가능.
- 백엔드 DB 드라이버: `postgresql+psycopg://` (psycopg v3). 테스트는 SQLite in-memory.
- API prefix: `/api/posts`. 없는 리소스는 `404 {"detail": "Post not found"}`.
- 프론트 스타일: 순수 CSS 1개 파일 (Tailwind 등 금지).
- 커밋 메시지 끝에: `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`
- 코드/주석에 이모지 금지 (UI 텍스트 문자열은 허용).

---

## File Structure

- `backend/app/database.py` — 엔진/세션/Base/get_db
- `backend/app/models.py` — Post ORM 모델
- `backend/app/schemas.py` — Pydantic 스키마
- `backend/app/routers/posts.py` — CRUD 라우터
- `backend/app/main.py` — FastAPI 앱 조립
- `backend/tests/test_posts.py` — API 테스트
- `backend/requirements.txt`, `backend/Dockerfile`, `backend/.env.example`
- `docker-compose.yml` — db + backend
- `frontend/` — Vite React 앱
- 루트: `AGENTS.md`, `CLAUDE.md`, `README.md`, `.gitignore`

---

## Task 1: 백엔드 API (모델·스키마·라우터·앱 + 테스트)

**Files:**
- Create: `backend/app/__init__.py`, `backend/app/database.py`, `backend/app/models.py`, `backend/app/schemas.py`, `backend/app/routers/__init__.py`, `backend/app/routers/posts.py`, `backend/app/main.py`
- Create: `backend/tests/__init__.py`, `backend/tests/test_posts.py`, `backend/tests/conftest.py`
- Create: `backend/requirements.txt`

**Interfaces:**
- Produces: `app.main:app` (FastAPI), `app.database:get_db` (의존성), `app.database:Base`, `app.models:Post`. API: `GET/POST /api/posts`, `GET/PUT/DELETE /api/posts/{id}`.

- [ ] **Step 1: requirements.txt 작성**

`backend/requirements.txt`:
```
fastapi
uvicorn[standard]
sqlalchemy>=2.0
pydantic>=2
psycopg[binary]>=3
pytest
httpx
```

- [ ] **Step 2: database.py 작성**

`backend/app/database.py`:
```python
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://board:board@localhost:5432/board",
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

`backend/app/__init__.py`, `backend/app/routers/__init__.py`, `backend/tests/__init__.py`: 빈 파일로 생성.

- [ ] **Step 3: models.py 작성**

`backend/app/models.py`:
```python
from datetime import datetime

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    content: Mapped[str] = mapped_column(Text)
    author: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
```

- [ ] **Step 4: schemas.py 작성**

`backend/app/schemas.py`:
```python
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PostBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1)
    author: str = Field(min_length=1, max_length=50)


class PostCreate(PostBase):
    pass


class PostUpdate(PostBase):
    pass


class PostOut(PostBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime
```

- [ ] **Step 5: routers/posts.py 작성**

`backend/app/routers/posts.py`:
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Post
from ..schemas import PostCreate, PostOut, PostUpdate

router = APIRouter(prefix="/api/posts", tags=["posts"])


def _get_or_404(post_id: int, db: Session) -> Post:
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@router.get("", response_model=list[PostOut])
def list_posts(db: Session = Depends(get_db)):
    return db.scalars(select(Post).order_by(Post.created_at.desc())).all()


@router.get("/{post_id}", response_model=PostOut)
def get_post(post_id: int, db: Session = Depends(get_db)):
    return _get_or_404(post_id, db)


@router.post("", response_model=PostOut, status_code=201)
def create_post(payload: PostCreate, db: Session = Depends(get_db)):
    post = Post(**payload.model_dump())
    db.add(post)
    db.commit()
    db.refresh(post)
    return post


@router.put("/{post_id}", response_model=PostOut)
def update_post(post_id: int, payload: PostUpdate, db: Session = Depends(get_db)):
    post = _get_or_404(post_id, db)
    for key, value in payload.model_dump().items():
        setattr(post, key, value)
    db.commit()
    db.refresh(post)
    return post


@router.delete("/{post_id}", status_code=204)
def delete_post(post_id: int, db: Session = Depends(get_db)):
    post = _get_or_404(post_id, db)
    db.delete(post)
    db.commit()
```

- [ ] **Step 6: main.py 작성**

`backend/app/main.py`:
```python
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import posts


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Board API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(posts.router)


@app.get("/health")
def health():
    return {"status": "ok"}
```

- [ ] **Step 7: 테스트 fixture 작성 (SQLite in-memory, lifespan 우회)**

`backend/tests/conftest.py`:
```python
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    # NOTE: `with TestClient(app)` 는 lifespan 을 실행해 postgres 에 붙으려 하므로
    # 컨텍스트 매니저를 쓰지 않고 인스턴스만 만들어 lifespan 을 우회한다.
    yield TestClient(app)
    app.dependency_overrides.clear()
```

- [ ] **Step 8: 테스트 작성**

`backend/tests/test_posts.py`:
```python
def _make(client, **over):
    payload = {"title": "제목", "content": "본문", "author": "글쓴이"}
    payload.update(over)
    return client.post("/api/posts", json=payload)


def test_create_and_list(client):
    res = _make(client, title="첫 글")
    assert res.status_code == 201
    body = res.json()
    assert body["title"] == "첫 글"
    assert body["id"] > 0

    listed = client.get("/api/posts")
    assert listed.status_code == 200
    assert len(listed.json()) == 1


def test_get_missing_returns_404(client):
    res = client.get("/api/posts/999")
    assert res.status_code == 404
    assert res.json()["detail"] == "Post not found"


def test_update(client):
    post_id = _make(client).json()["id"]
    res = client.put(
        f"/api/posts/{post_id}",
        json={"title": "수정본", "content": "c", "author": "a"},
    )
    assert res.status_code == 200
    assert res.json()["title"] == "수정본"


def test_delete(client):
    post_id = _make(client).json()["id"]
    assert client.delete(f"/api/posts/{post_id}").status_code == 204
    assert client.get(f"/api/posts/{post_id}").status_code == 404


def test_validation_error(client):
    res = _make(client, title="")
    assert res.status_code == 422
```

- [ ] **Step 9: 의존성 설치**

Run: `cd backend && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt`
Expected: 설치 성공.

- [ ] **Step 10: 테스트 통과 확인**

Run: `cd backend && . .venv/bin/activate && python -m pytest -v`
Expected: 5 passed. (import 오류 시 파일 경로/`__init__.py` 누락 점검.)

- [ ] **Step 11: 커밋**

```bash
git add backend/
git commit -m "feat(backend): posts CRUD API + tests

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Docker (backend + postgres)

**Files:**
- Create: `backend/Dockerfile`, `backend/.env.example`, `docker-compose.yml`, `backend/.dockerignore`

**Interfaces:**
- Consumes: `app.main:app`, `DATABASE_URL` env.
- Produces: `db`(:5432), `backend`(:8000) 서비스. `GET /health` → `{"status":"ok"}`.

- [ ] **Step 1: backend/.env.example 작성**

`backend/.env.example`:
```
DATABASE_URL=postgresql+psycopg://board:board@localhost:5432/board
```

- [ ] **Step 2: backend/.dockerignore 작성**

`backend/.dockerignore`:
```
.venv
__pycache__
*.pyc
.pytest_cache
.env
```

- [ ] **Step 3: backend/Dockerfile 작성**

`backend/Dockerfile`:
```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

- [ ] **Step 4: docker-compose.yml 작성**

`docker-compose.yml`:
```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: board
      POSTGRES_PASSWORD: board
      POSTGRES_DB: board
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U board"]
      interval: 5s
      timeout: 3s
      retries: 5

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql+psycopg://board:board@db:5432/board
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:
```

- [ ] **Step 5: 기동 및 확인**

Run:
```bash
docker compose up -d --build
sleep 8
curl -s localhost:8000/health
curl -s -X POST localhost:8000/api/posts -H 'Content-Type: application/json' -d '{"title":"도커테스트","content":"c","author":"a"}'
curl -s localhost:8000/api/posts
```
Expected: `{"status":"ok"}`, 생성된 post JSON, 배열에 1건.
확인 후 `docker compose down` (볼륨 유지).

- [ ] **Step 6: 커밋**

```bash
git add docker-compose.yml backend/Dockerfile backend/.env.example backend/.dockerignore
git commit -m "feat(docker): compose로 backend + postgres 기동

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: 프론트 스캐폴딩 (Vite + React + api.js)

**Files:**
- Create: `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/.gitignore`, `frontend/.env.example`
- Create: `frontend/src/main.jsx`, `frontend/src/api.js`, `frontend/src/styles.css`, `frontend/src/App.jsx` (임시 스텁)

**Interfaces:**
- Produces: `api.js` → `listPosts`, `getPost`, `createPost`, `updatePost`, `deletePost`. Vite proxy `/api` → `localhost:8000`.

- [ ] **Step 1: package.json 작성**

`frontend/package.json`:
```json
{
  "name": "board-frontend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.0"
  }
}
```

- [ ] **Step 2: vite.config.js 작성**

`frontend/vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
```

- [ ] **Step 3: index.html 작성**

`frontend/index.html`:
```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>게시판</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: frontend/.gitignore, frontend/.env.example**

`frontend/.gitignore`:
```
node_modules
dist
```
`frontend/.env.example`:
```
# 프론트는 Vite proxy(/api)로 백엔드에 붙으므로 별도 설정 불필요.
# 다른 백엔드 주소를 쓰려면 vite.config.js 의 proxy 대상을 바꾼다.
```

- [ ] **Step 5: api.js 작성**

`frontend/src/api.js`:
```js
const BASE = '/api/posts'

async function handle(res) {
  if (!res.ok) {
    throw new Error(`요청 실패 (${res.status})`)
  }
  if (res.status === 204) return null
  return res.json()
}

const jsonHeaders = { 'Content-Type': 'application/json' }

export const listPosts = () => fetch(BASE).then(handle)
export const getPost = (id) => fetch(`${BASE}/${id}`).then(handle)
export const createPost = (data) =>
  fetch(BASE, { method: 'POST', headers: jsonHeaders, body: JSON.stringify(data) }).then(handle)
export const updatePost = (id, data) =>
  fetch(`${BASE}/${id}`, { method: 'PUT', headers: jsonHeaders, body: JSON.stringify(data) }).then(handle)
export const deletePost = (id) =>
  fetch(`${BASE}/${id}`, { method: 'DELETE' }).then(handle)
```

- [ ] **Step 6: main.jsx + 임시 App.jsx + styles.css**

`frontend/src/main.jsx`:
```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
```

`frontend/src/App.jsx` (임시 스텁, Task 4에서 교체):
```jsx
export default function App() {
  return <div className="container">게시판 준비 중</div>
}
```

`frontend/src/styles.css`:
```css
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #f7f7f8; color: #1a1a1a; }
.container { max-width: 720px; margin: 0 auto; padding: 24px 16px; }
header { margin-bottom: 24px; }
.logo { font-size: 20px; font-weight: 700; text-decoration: none; color: inherit; }
.toolbar { display: flex; align-items: center; justify-content: space-between; }
.post-list { list-style: none; padding: 0; }
.post-list li { display: flex; justify-content: space-between; padding: 12px 8px; border-bottom: 1px solid #e5e5e5; }
.post-list a { text-decoration: none; color: #1a1a1a; }
.meta { color: #888; font-size: 13px; }
.post-detail .content { white-space: pre-wrap; margin: 16px 0; line-height: 1.6; }
.post-form { display: flex; flex-direction: column; gap: 12px; }
.post-form label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
.post-form input, .post-form textarea { padding: 8px; border: 1px solid #ccc; border-radius: 6px; font: inherit; }
.actions { display: flex; gap: 8px; margin-top: 12px; }
.btn { display: inline-block; padding: 8px 14px; border: 1px solid #1a1a1a; border-radius: 6px; background: #1a1a1a; color: #fff; text-decoration: none; cursor: pointer; font: inherit; }
.btn-plain { background: #fff; color: #1a1a1a; }
.btn-danger { background: #c0392b; border-color: #c0392b; }
.error { color: #c0392b; }
```

- [ ] **Step 7: 설치 및 기동 확인**

Run: `cd frontend && npm install && npm run build`
Expected: 설치 및 빌드 성공(문법 오류 없음). (dev 서버는 Task 4 후 수동 확인.)

- [ ] **Step 8: 커밋**

```bash
git add frontend/
git commit -m "feat(frontend): Vite+React 스캐폴딩 + api 클라이언트

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: 프론트 페이지 & 라우팅

**Files:**
- Modify: `frontend/src/App.jsx` (스텁 → 라우팅)
- Create: `frontend/src/pages/PostList.jsx`, `frontend/src/pages/PostDetail.jsx`, `frontend/src/pages/PostForm.jsx`

**Interfaces:**
- Consumes: `api.js` 함수들. 라우트: `/`(목록), `/posts/new`(작성), `/posts/:id`(상세), `/posts/:id/edit`(수정).

- [ ] **Step 1: App.jsx 라우팅으로 교체**

`frontend/src/App.jsx`:
```jsx
import { Routes, Route, Link } from 'react-router-dom'
import PostList from './pages/PostList.jsx'
import PostDetail from './pages/PostDetail.jsx'
import PostForm from './pages/PostForm.jsx'

export default function App() {
  return (
    <div className="container">
      <header>
        <Link to="/" className="logo">게시판</Link>
      </header>
      <Routes>
        <Route path="/" element={<PostList />} />
        <Route path="/posts/new" element={<PostForm />} />
        <Route path="/posts/:id" element={<PostDetail />} />
        <Route path="/posts/:id/edit" element={<PostForm />} />
      </Routes>
    </div>
  )
}
```

- [ ] **Step 2: PostList.jsx 작성**

`frontend/src/pages/PostList.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPosts } from '../api.js'

export default function PostList() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    listPosts()
      .then(setPosts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p>불러오는 중...</p>
  if (error) return <p className="error">{error}</p>

  return (
    <div>
      <div className="toolbar">
        <h1>게시글</h1>
        <Link to="/posts/new" className="btn">글쓰기</Link>
      </div>
      {posts.length === 0 ? (
        <p>아직 게시글이 없어요.</p>
      ) : (
        <ul className="post-list">
          {posts.map((p) => (
            <li key={p.id}>
              <Link to={`/posts/${p.id}`}>{p.title}</Link>
              <span className="meta">{p.author}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
```

- [ ] **Step 3: PostDetail.jsx 작성**

`frontend/src/pages/PostDetail.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getPost, deletePost } from '../api.js'

export default function PostDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [post, setPost] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getPost(id).then(setPost).catch((e) => setError(e.message))
  }, [id])

  const onDelete = async () => {
    if (!window.confirm('정말 삭제할까요?')) return
    try {
      await deletePost(id)
      navigate('/')
    } catch (e) {
      setError(e.message)
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!post) return <p>불러오는 중...</p>

  return (
    <article className="post-detail">
      <h1>{post.title}</h1>
      <p className="meta">
        {post.author} · {new Date(post.created_at).toLocaleString()}
      </p>
      <div className="content">{post.content}</div>
      <div className="actions">
        <Link to={`/posts/${id}/edit`} className="btn">수정</Link>
        <button onClick={onDelete} className="btn btn-danger">삭제</button>
        <Link to="/" className="btn btn-plain">목록</Link>
      </div>
    </article>
  )
}
```

- [ ] **Step 4: PostForm.jsx 작성**

`frontend/src/pages/PostForm.jsx`:
```jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getPost, createPost, updatePost } from '../api.js'

const EMPTY = { title: '', content: '', author: '' }

export default function PostForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (editing) {
      getPost(id)
        .then((p) => setForm({ title: p.title, content: p.content, author: p.author }))
        .catch((e) => setError(e.message))
    }
  }, [id, editing])

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      const saved = editing ? await updatePost(id, form) : await createPost(form)
      navigate(`/posts/${saved.id}`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="post-form" onSubmit={onSubmit}>
      <h1>{editing ? '글 수정' : '글쓰기'}</h1>
      {error && <p className="error">{error}</p>}
      <label>
        제목
        <input name="title" value={form.title} onChange={onChange} required maxLength={200} />
      </label>
      <label>
        작성자
        <input name="author" value={form.author} onChange={onChange} required maxLength={50} />
      </label>
      <label>
        내용
        <textarea name="content" value={form.content} onChange={onChange} required rows={10} />
      </label>
      <div className="actions">
        <button type="submit" className="btn">저장</button>
        <button type="button" className="btn btn-plain" onClick={() => navigate(-1)}>취소</button>
      </div>
    </form>
  )
}
```

- [ ] **Step 5: 빌드 확인**

Run: `cd frontend && npm run build`
Expected: 빌드 성공(문법/import 오류 없음).

- [ ] **Step 6: 수동 E2E 확인**

Run: 백엔드(`docker compose up -d`) + 프론트(`cd frontend && npm run dev`) 동시 기동 후 브라우저에서:
1. 글쓰기 → 저장 → 상세로 이동
2. 목록에 새 글 표시
3. 수정 → 반영
4. 삭제 → 목록으로 복귀, 사라짐
Expected: 4개 플로우 모두 정상.

- [ ] **Step 7: 커밋**

```bash
git add frontend/src/
git commit -m "feat(frontend): 목록/상세/작성/수정 페이지 + 라우팅

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: 루트 문서 & .gitignore

**Files:**
- Create: `AGENTS.md`, `CLAUDE.md`, `README.md`, `.gitignore`

**Interfaces:**
- Produces: 이원화 전략 뼈대(AGENTS.md 단일 소스 + CLAUDE.md @import), 팀 실행 가이드.

- [ ] **Step 1: AGENTS.md 작성 (지침 단일 소스, Phase 1은 뼈대)**

`AGENTS.md`:
```markdown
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
```

- [ ] **Step 2: CLAUDE.md 작성 (@import + Claude 전용)**

`CLAUDE.md`:
```markdown
@AGENTS.md

## Claude Code 전용 메모

- 상세 설계/계획: `docs/superpowers/specs/`, `docs/superpowers/plans/`
- Phase 2에서 `.claude/agents`, `.claude/skills`, `.claude/commands`, 훅을 추가 예정.
```

- [ ] **Step 3: README.md 작성 (팀원용 실행 가이드)**

`README.md`:
```markdown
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
```

- [ ] **Step 4: .gitignore 작성 (점검 포함)**

`.gitignore` (루트):
```
# Python
__pycache__/
*.py[cod]
.venv/
.pytest_cache/

# Node
node_modules/
dist/

# Env / secrets
.env
*.local

# OS / editor
.DS_Store
.idea/
.vscode/
```

- [ ] **Step 5: .gitignore 동작 점검**

Run:
```bash
git status --porcelain
git check-ignore -v backend/.venv frontend/node_modules backend/.env backend/app/__pycache__ 2>/dev/null || true
```
Expected: `git status` 에 `.venv`, `node_modules`, `.env`, `__pycache__` 가 나타나지 않음. `git check-ignore` 가 각 경로를 `.gitignore` 규칙으로 매칭 표시.

- [ ] **Step 6: 커밋**

```bash
git add AGENTS.md CLAUDE.md README.md .gitignore
git commit -m "docs: AGENTS/CLAUDE/README + .gitignore (이원화 뼈대)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>"
```

---

## Self-Review (작성자 체크 완료)

- **Spec coverage:** posts 모델/5개 API/Docker(db+backend)/프론트 로컬/pytest/AGENTS·CLAUDE 뼈대/.gitignore — 모두 Task 1~5에 매핑됨.
- **Placeholder scan:** TBD/TODO 없음. 모든 코드 스텝에 실제 코드 포함.
- **Type consistency:** `get_db`, `Base`, `Post`, api.js 함수명(`listPosts/getPost/createPost/updatePost/deletePost`)이 Task 전반에서 일치. `_get_or_404` 헬퍼 일관.
- **주의:** Task 1 은 파일을 채운 뒤 green 을 확인하는 방식(순수 red-first TDD 아님) — 초보 팀 학습 편의를 위한 선택.
