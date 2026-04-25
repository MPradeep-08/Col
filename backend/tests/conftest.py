import pytest

pytest_plugins = ('pytest_asyncio',)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db
from app.core.security import create_access_token, get_password_hash
from app.models import User, Job, Candidate, Interview

# Test Database setup — isolated SQLite for tests
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session")
def db_engine():
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db_session(db_engine):
    connection = db_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()

import asyncio

@pytest.fixture
def admin_user(db_session):
    """Create admin user in test DB so token-based auth can resolve get_current_user."""
    admin = db_session.query(User).filter(User.email == "admin@hr.com").first()
    if not admin:
        # get_password_hash is async, we run it in a loop for the sync fixture
        h = asyncio.run(get_password_hash("admin-secret"))
        admin = User(
            email="admin@hr.com",
            full_name="Admin",
            hashed_password=h,
            role="admin",
        )
        db_session.add(admin)
        db_session.commit()
        db_session.refresh(admin)
    return admin

@pytest.fixture
def candidate_user(db_session):
    """Create candidate user for candidate-scoped tests."""
    u = db_session.query(User).filter(User.email == "candidate@test.com").first()
    if not u:
        h = asyncio.run(get_password_hash("candidate-secret"))
        u = User(
            email="candidate@test.com",
            full_name="Candidate",
            hashed_password=h,
            role="candidate",
        )
        db_session.add(u)
        db_session.commit()
        db_session.refresh(u)
    return u

@pytest.fixture
def job(db_session):
    """Create a job for apply/upload tests."""
    j = db_session.query(Job).filter(Job.id == 1).first()
    if not j:
        j = Job(
            id=1, 
            title="Test Job", 
            description="Desc", 
            requirements="Python, 1y experience",
            department="Engineering",
            location="Remote"
        )
        db_session.add(j)
        db_session.commit()
        db_session.refresh(j)
    return j

@pytest.fixture
def interview_with_id_1(db_session, candidate_user, job):
    """Create candidate and interview for interview service tests."""
    cand = db_session.query(Candidate).filter(Candidate.user_id == candidate_user.id).first()
    if not cand:
        cand = Candidate(user_id=candidate_user.id, full_name="Candidate", status="pending")
        db_session.add(cand)
        db_session.commit()
        db_session.refresh(cand)
    inv = db_session.query(Interview).filter(Interview.candidate_id == cand.id).first()
    if not inv:
        inv = Interview(
            candidate_id=cand.id, 
            job_id=job.id,
            questions_json='[{"question":"Q1"}]', 
            status="scheduled"
        )
        db_session.add(inv)
        db_session.commit()
        db_session.refresh(inv)
    return inv

@pytest.fixture
def client(db_session, admin_user, candidate_user, job, interview_with_id_1):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    del app.dependency_overrides[get_db]

@pytest.fixture
def admin_token():
    return create_access_token(data={"sub": "admin@hr.com", "role": "admin"})

@pytest.fixture
def hr_token():
    return create_access_token(data={"sub": "hr@hr.com", "role": "hr"})

@pytest.fixture
def candidate_token():
    return create_access_token(data={"sub": "candidate@test.com", "role": "candidate"})
