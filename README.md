# Fullstack Ad Agency Platform

Monorepo: **Vite + React** frontend, **FastAPI** campaign API with **JWT**, **SlowAPI**, **Alembic** + **PostgreSQL**, **FastAPI** AI microservice (OpenAI + SSE), and **native WebSockets** for alerts.

## Project layout

- `frontend/` — React 18, Tailwind, Recharts, React Hook Form, Axios (`npm run dev` on port **5173**)
- `backend/` — Campaign API (`uvicorn` on **8000**)
- `ai_service/` — AI generation API (**8001**)
- `docker-compose.yml` — Postgres, backend, AI, optional frontend
- `docs/` — `RUNBOOK.md`, `openapi.yaml`, `schema.sql`, `postman_collection.json`, SQL samples

## Quick start (Docker)

1. Copy `.env.example` to `.env` at the repo root (set `SECRET_KEY`; optional `OPENAI_API_KEY`).
2. Run:

```bash
docker compose up --build
```

3. Open http://localhost:5173 (frontend), http://localhost:8000/docs (API docs), http://localhost:8001/docs (AI service).

Seeded login (after first backend start): **demo@example.com** / **demo12345**

Detailed steps, JWT, WebSocket URL, and local (non-Docker) workflow: **[docs/RUNBOOK.md](docs/RUNBOOK.md)**.

## Environment variables

| Area | File | Variables |
|------|------|-----------|
| Compose | `.env` | `POSTGRES_*`, `SECRET_KEY`, `OPENAI_API_KEY`, `CORS_ORIGINS`, `VITE_*` build args for frontend image |
| Backend | `backend/.env` | `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `AI_SERVICE_URL` |
| AI | `ai_service/.env` | `OPENAI_API_KEY`, `OPENAI_MODEL`, `CORS_ORIGINS` |
| Frontend | `frontend/.env` | `VITE_API_URL`, `VITE_AI_URL`, `VITE_WS_URL`, optional `VITE_USE_API=true` for live API + notifications |

Never commit real `.env` files.

## Migrations

```bash
cd backend
alembic upgrade head
```

Schema reference: `docs/schema.sql` (Alembic remains the source of truth).

## API artifacts

- OpenAPI: `docs/openapi.yaml` (regenerate with `python backend/scripts/export_openapi.py` from `backend/` with deps installed)
- Postman: `docs/postman_collection.json`

## Ports

| Service | Port |
|---------|------|
| Frontend (Compose / nginx) | 5173 → 80 |
| Campaign API | 8000 |
| AI service | 8001 |
| PostgreSQL | 5432 (internal to Compose network) |

## License

MIT
