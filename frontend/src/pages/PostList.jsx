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
