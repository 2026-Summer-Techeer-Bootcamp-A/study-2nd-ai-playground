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
