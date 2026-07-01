---
description: 백엔드+DB(Docker)와 프론트(로컬 npm)를 함께 기동하고 접속 URL을 안내
---

다음 순서로 개발 환경을 띄워주세요.

1. 저장소 루트에서 백엔드+DB를 기동해요.

```bash
docker compose up -d --build
```

2. 프론트를 로컬에서 기동해요 (별도 터미널/백그라운드로).

```bash
cd frontend && npm run dev
```

3. 두 서비스가 정상적으로 뜬 것을 확인한 뒤, 아래 URL을 사용자에게 안내해주세요.

- 백엔드 API 문서(Swagger): http://localhost:8000/docs
- 프론트 앱: http://localhost:5173

만약 포트 충돌이나 컨테이너 실패가 보이면 로그(`docker compose logs backend`, `docker compose logs db`)를
확인해서 원인을 같이 알려주세요.
