---
name: frontend-guide
description: 프론트엔드(Vite+React) 작업 규칙과 패턴 - 컴포넌트/페이지/api 연동 시
---

이 스킬은 `frontend/` 아래에서 작업할 때 따라야 할 실제 규칙과 패턴을 담고 있어요.
Claude Code에서는 `frontend` 서브에이전트가 이 스킬을 불러 쓰고, Codex에서는 이 SKILL.md를 그대로 재사용해요.

## 폴더 구조

```
frontend/src/
├── main.jsx        # 엔트리포인트
├── App.jsx         # react-router-dom 라우팅 정의
├── api.js          # 백엔드 fetch 래퍼 (여기만 거쳐서 API 호출)
├── pages/          # 페이지 단위 컴포넌트
│   ├── PostList.jsx
│   ├── PostDetail.jsx
│   └── PostForm.jsx   # 작성/수정 겸용
└── styles.css      # 순수 CSS 한 파일 (Tailwind 등 없음)
```

## api.js 패턴

모든 백엔드 호출은 `api.js`의 함수를 거쳐요. 컴포넌트에서 직접 `fetch`를 호출하지 마세요.

```javascript
const BASE = '/api/posts'

async function handle(res) {
  if (!res.ok) {
    throw new Error(`요청 실패 (${res.status})`)
  }
  if (res.status === 204) return null
  return res.json()
}

export const listPosts = () => fetch(BASE).then(handle)
```

- 새 API가 필요하면 `api.js`에 함수를 추가하고, 페이지에서는 그 함수만 import해서 써요.
- 에러는 `handle`에서 throw되고, 페이지의 `.catch()`에서 잡아 `error` 상태로 보여줘요.
- `BASE`는 `/api/posts`처럼 상대경로예요. Vite dev 서버가 `/api`를 백엔드(`localhost:8000`)로 프록시해요.

## 페이지 작성 패턴 (로딩/에러 상태)

`PostList.jsx`, `PostDetail.jsx`가 표준 패턴이에요:

```javascript
const [data, setData] = useState(...)
const [loading, setLoading] = useState(true)
const [error, setError] = useState(null)

useEffect(() => {
  fetchFn()
    .then(setData)
    .catch((e) => setError(e.message))
    .finally(() => setLoading(false))
}, [])

if (loading) return <p>불러오는 중...</p>
if (error) return <p className="error">{error}</p>
```

- 상태관리 라이브러리는 쓰지 않아요. `useState`/`useEffect`로 충분해요.
- 폼(`PostForm.jsx`)은 작성/수정을 하나의 컴포넌트에서 `useParams()`의 `id` 유무로 분기해요.

## 라우팅 (App.jsx)

`react-router-dom`의 `Routes`/`Route`로 `App.jsx`에서 한 번에 정의해요. 새 페이지를 추가하면 여기에 라우트를 등록해요.

```javascript
<Route path="/posts/:id" element={<PostDetail />} />
```

## 스타일

Tailwind나 CSS-in-JS 없이 `src/styles.css` 한 파일에 클래스 기반으로 작성해요. `btn`, `btn-danger`, `btn-plain`,
`error`, `meta`, `toolbar` 같은 기존 클래스명 컨벤션을 재사용하세요.

## 실행/검증

```bash
cd frontend
npm run dev     # http://localhost:5173, 개발 중 확인
npm run build   # 빌드 에러 여부로 최종 검증
```

## 새 페이지 추가 체크리스트

1. `src/pages/`에 컴포넌트 파일 생성 (로딩/에러 상태 패턴 따르기)
2. 필요한 API 호출이 `api.js`에 없다면 함수 추가
3. `App.jsx`에 `<Route>` 추가
4. 다른 페이지에서 이동할 `<Link>`가 필요하면 추가
5. `npm run dev`로 브라우저 확인 → `npm run build`로 최종 검증
