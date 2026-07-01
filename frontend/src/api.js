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
