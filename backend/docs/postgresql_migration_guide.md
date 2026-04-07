# PostgreSQL Migration Guide

To transition from SQLite to PostgreSQL for production readiness and concurrent performance, follow these steps:

## Step 1: Install Dependencies
Update `requirements.txt`:
```text
psycopg2-binary>=2.9.0
asyncpg>=0.28.0
```

## Step 2: Update Environment Variables
Set `DATABASE_URL` in your `.env`:
```text
DATABASE_URL=postgresql+psycopg2://hr_user:hr_pass@localhost:5432/hr_db
```

## Step 3: Run Database with Docker
Use the provided `docker-compose.yml` to spin up a local instance.

## Step 4: Run Alembic Migrations
```bash
alembic upgrade head
```

## Step 5: (Optional) Async Transition
Update `database.py` to use `create_async_engine` from SQLAlchemy with `postgresql+asyncpg` for non-blocking I/O.
