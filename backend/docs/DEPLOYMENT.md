# Production Deployment Guide: AI Virtual HR System

Target Stack: **Render** (Backend) + **Vercel** (Frontend) + **Neon** (Database)

---

## SECTION 1 — ENVIRONMENT VARIABLES CHECKLIST

| Variable | Description | Example | Required |
| :--- | :--- | :--- | :--- |
| `ENVIRONMENT` | Deployment environment | `production` | Yes |
| `SECRET_KEY` | JWT signing key (Min 32 chars) | `your-long-secure-random-string` | Yes |
| `DATABASE_URL` | Neon AsyncPG connection string | `postgresql+asyncpg://user:pass@host/dbname` | Yes |
| `GROQ_API_KEY` | Groq API Key for Resume/Interview | `gsk_...` | Yes |
| `SMTP_HOST` | SMTP server for notifications | `smtp.resend.com` | Yes |
| `SMTP_PORT` | SMTP port | `587` | Yes |
| `SMTP_USER` | SMTP username | `resend` | Yes |
| `SMTP_PASS` | SMTP password / API Key | `re_123...` | Yes |
| `ADMIN_EMAIL` | Default system administrator email | `admin@hr.com` | Yes |
| `ADMIN_PASSWORD` | Default system administrator password | `SecurePass123!` | Yes |
| `FRONTEND_URL` | Vercel deployment URL | `https://ai-hr-system.vercel.app` | Yes |
| `ALLOWED_ORIGINS` | Comma-separated list of origins | `https://*.vercel.app,http://localhost:5173` | Yes |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifespan | `15` | Optional |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token lifespan | `7` | Optional |
| `MFA_ISSUER_NAME` | Name shown in Authenticator app | `AI-HR-Enterprise` | Optional |

---

## SECTION 2 — NEON POSTGRESQL SETUP

1. **Initialize Project**: Create a new project at [neon.tech](https://neon.tech).
2. **Retrieve Connection String**: Select **AsyncPG** from the connection string dropdown.
   - Format: `postgresql+asyncpg://<user>:<password>@<host>/neondb`
3. **Configure Render**: In Render dashboard, add `DATABASE_URL` to Environment Variables.
4. **Database Logic**: The application automatically detects `postgresql` prefix and switches to `asyncpg`.

### Manual Migration & Verification
To apply tables to Neon:
```bash
# Run from Render Shell or local machine with DATABASE_URL set
alembic upgrade head
```
To verify connection:
```bash
curl https://your-backend.onrender.com/health
# Expected: {"status": "Healthy", "db_connected": true...}
```

---

## SECTION 3 — RENDER BACKEND DEPLOYMENT

1. **Connect Repository**: Create a new **Web Service** on Render.
2. **Runtime**: Python 3.11+
3. **Build Command**: `pip install -r requirements.txt && alembic upgrade head`
4. **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. **Environment**: Add all variables from Section 1.
6. **Health Check**: Point to `/health` with a 30s interval.
7. **Post-Deploy**: Create the admin account via Render Shell:
   ```bash
   python scripts/create_admin.py
   ```

---

## SECTION 4 — VERCEL FRONTEND DEPLOYMENT

1. **Connect Repository**: Connect your GitHub repo to Vercel.
2. **Configuration**:
   - **Root Directory**: `frontend/`
   - **Framework**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Environment Variables**:
   - `VITE_API_URL`: `https://your-service.onrender.com`
4. **SPA Support**: `vercel.json` is pre-configured for React Router rewrites.

---

## SECTION 5 — CORS & SECURITY

The `main.py` is configured to read `ALLOWED_ORIGINS`.
- **Warning**: Never use `*` in production.
- **Production Setting**: `https://your-app.vercel.app,https://your-custom-domain.com`

---

## SECTION 6 — PRE-LAUNCH CHECKLIST

- [ ] `ENVIRONMENT` is set to `production`.
- [ ] `SECRET_KEY` is rotated and unique.
- [ ] Render Health Check is Green.
- [ ] Auto-Deploy is enabled for `main` branch.
- [ ] Database backups are enabled in Neon (Settings -> Backups).
- [ ] CORS is restricted to production domains.

---

## SECTION 7 — MONITORING

- **UptimeRobot**: Set up a free monitor for `GET /health`.
- **Alerting**: Configure alerts for 5xx errors and response times > 2.5s.
- **Logging**: Use Render's Log Stream to monitor for `Structured PDF Read Error` or `Login failed` warnings.
