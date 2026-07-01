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
