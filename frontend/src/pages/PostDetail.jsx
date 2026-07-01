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
