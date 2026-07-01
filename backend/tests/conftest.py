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
