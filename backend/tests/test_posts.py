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
