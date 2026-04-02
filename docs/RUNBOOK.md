# End-to-end runbook

## Prerequisites

- Docker with Compose v2, **or** local Node 20+, Python 3.12+, and PostgreSQL 16.

## 1. Environment

1. Copy root `.env.example` to `.env` and set at least `SECRET_KEY` and (optionally) `OPENAI_API_KEY`.
2. For local frontend dev, copy `frontend/.env.example` to `frontend/.env` and adjust URLs if needed.

## 2. Run with Docker Compose

From the repository root:

```bash
docker compose up --build
```

- PostgreSQL: internal port `5432` (not published by default).
- Campaign API: http://localhost:8000 — OpenAPI at `/docs`, health at `/health`.
- AI service: http://localhost:8001 — health at `/health` (includes `openai_configured`). Creative endpoints: `/generate/copy`, `/generate/social`, `/generate/hashtags`, `/generate/brief-pack` (full brief for the UI wizard).
- Frontend (nginx): http://localhost:5173 — static build with `VITE_USE_API=true`.

On first backend start, Alembic runs migrations and `scripts/seed_db.py` creates:

- User: `demo@example.com` / `demo12345`

## 3. Obtain a JWT

```bash
curl -s -X POST http://localhost:8000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"demo@example.com\",\"password\":\"demo12345\"}"
```

Copy `access_token` and call protected routes:

```bash
curl -s http://localhost:8000/auth/me -H "Authorization: Bearer <token>"
```

## 4. WebSocket notifications

Connect (browser or `wscat`):

`ws://localhost:8000/ws/notifications?token=<access_token>`

The alert engine runs every 60 seconds; breaches create rows in `alerts` and push JSON `{ "type": "alert", "alert": { ... } }` to connected clients.

## 5. Migrations (host / CI)

With `DATABASE_URL` set (see `backend/.env.example`):

```bash
cd backend
alembic upgrade head
```

## 6. OpenAPI export

```bash
cd backend
python scripts/export_openapi.py
```

Writes `docs/openapi.yaml`.

## 7. Optional: dashboard API mode without Docker

1. Start PostgreSQL and create DB `ad_agency`.
2. `cd backend` — create venv, `pip install -r requirements.txt`, `alembic upgrade head`, `python scripts/seed_db.py`, `uvicorn app.main:app --reload --port 8000`.
3. `cd ai_service` — `pip install -r requirements.txt`, `uvicorn app.main:app --reload --port 8001`.
4. `cd frontend` — `npm install`, set `frontend/.env` with `VITE_USE_API=true`, `npm run dev`.

## 8. CORS

Backend and AI service allow origins from `CORS_ORIGINS` (comma-separated). Default: `http://localhost:5173`.

## 9. Clients and campaigns (data model)

There is **no separate `clients` table**. A **client** is the `client` string on each **`campaigns`** row (e.g. `"Acme Co"`). You “add a client” by creating or updating a campaign with a new `client` value.

1. Log in and obtain `access_token` (see §3).
2. **Create a campaign** (replace the JSON body as needed):

```bash
curl -s -X POST http://localhost:8000/campaigns ^
  -H "Authorization: Bearer <token>" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Holiday Promo\",\"client\":\"New Client LLC\",\"status\":\"draft\",\"budget\":5000,\"spend\":0,\"impressions\":0,\"clicks\":0,\"conversions\":0,\"revenue\":0}"
```

3. **List distinct client names** you already use:

```bash
curl -s http://localhost:8000/campaigns/meta/clients -H "Authorization: Bearer <token>"
```

4. **Update** a campaign’s client: `PUT /campaigns/{id}` with `"client": "Renamed Co"`.

Use **Swagger UI** at http://localhost:8000/docs for an interactive form.

To store formal client records (contacts, addresses), you would add a new `clients` table and a foreign key from `campaigns` — that is a schema change beyond the current assessment model.
