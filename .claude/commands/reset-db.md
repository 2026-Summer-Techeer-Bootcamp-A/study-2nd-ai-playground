---
description: DB 볼륨을 완전히 지우고 컨테이너를 다시 띄워 스키마를 초기화 (게시글 전부 삭제됨)
---

DB를 초기 상태로 리셋해주세요. 아래 명령을 순서대로 실행해요.

```bash
docker compose down -v
docker compose up -d --build
```

**경고**: `down -v`는 named volume(`pgdata`)까지 삭제하므로 **현재 저장된 게시글이 전부 사라져요.**
되돌릴 수 없으니, 실행하기 전에 사용자에게 정말 리셋할지 한 번 확인하세요.

이 커맨드는 주로 `backend/app/models.py`의 스키마를 바꾼 뒤(`create_all`이 기존 테이블 컬럼 변경을
반영하지 않으므로) 새 스키마를 반영할 때 써요. 자세한 이유는 `db-guide` 스킬을 참고하세요.
