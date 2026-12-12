---
name: verify-radar
description: Use when you need to start 30X Signal (content-radar) with test data, or test a screen or endpoint of it as a user.
---

# verify-radar

30X Signal is an editorial radar: a FastAPI backend ranks AI content opportunities from public sources, and a Vue dashboard (Radar, Explorar, Crear) shows them to an editorial team.

## Surface

web

## Drive

- Screens: Playwright MCP on `http://localhost:5173/`. Nav links are the header buttons «Radar» (`/`), «Explorar» and «Crear». The search box has the placeholder «Buscar tema o pieza».
- Endpoints: `curl -s http://localhost:8000/<path>` (the API) or through the Vite proxy, `http://localhost:5173/api/v1/<path>`.
- Database state: `docker exec content-radar-db psql -U radar -d radar_verify -tAc "<select>"` (read only).

## Evidence

- Per screen criterion: one PNG, `evidence/c<N>.png`, plus the visible text of the page in `evidence/c<N>.txt`.
- Per endpoint or database criterion: the command and its raw output in `evidence/c<N>.txt`.
- `evidence/` lives in the clone root. Nothing in `## Start` or `- Stop:` deletes it.

## Start

The database is the Docker Postgres of `docker-compose.yml` (host port 5433), always under the project name `content-radar`: the container is named `content-radar-db`, so a clone in another folder reuses it instead of clashing. Verify uses its own database, `radar_verify`, never `radar` or `radar_test`. The paid API keys stay empty, so no command reaches YouTube, treg, X, Jev or the LLM.

```sh
docker compose -p content-radar up -d --wait
docker exec content-radar-db psql -U radar -d radar -tAc "select 1 from pg_database where datname='radar_verify'" | grep -q 1 || docker exec content-radar-db psql -U radar -d radar -qc "CREATE DATABASE radar_verify"
docker exec content-radar-db psql -U radar -d radar_verify -qc "CREATE EXTENSION IF NOT EXISTS vector"
cd backend && export DATABASE_URL=postgresql+asyncpg://radar:radar@localhost:5433/radar_verify APP_ENV=local YOUTUBE_API_KEY= TREG_TOKEN= TWITTERAPI_API_KEY= TYPESAFE_API_KEY= LLM_API_KEY= && uv run --no-sync alembic upgrade head && uv run --no-sync python -m app.jobs.seed_sources && (nohup uv run --no-sync uvicorn app.main:app --port 8000 > ../verify-api.log 2>&1 &) && cd ..
cd frontend && (nohup pnpm exec vite --port 5173 --strictPort > ../verify-web.log 2>&1 &) && cd ..
```

- Backend: `http://localhost:8000`. Health check: `http://localhost:8000/health` answers `{"status":"ok","db":"ok","env":"local"}`.
- Frontend: `http://localhost:5173`.
- Install: `cd backend && uv sync --locked --no-group ml && cd ../frontend && pnpm install --frozen-lockfile`
- Install time: 20 s, in a fresh clone (uv and pnpm caches warm).
- Measured time: 38 s on the first start after the install (4 s migrations and seed, 34 s until both servers answer); 4 s on a second start. Both with the dependencies installed.
- PENDING: proved from a clean clone on the host, with Docker running. Not checked inside the verify sandbox: that it can reach the Docker daemon and port 5433.
- Origins: http://localhost:5173;http://localhost:8000
- Stop: `pkill -f "uvicorn app.main:app --port 8000"; pkill -f "vite --port 5173"`

The seed (`seed_sources`) loads `data/sources.yaml` without YouTube: 7 HN, 47 RSS, 4 TikTok, 5 Reddit, 3 Instagram and 14 X sources, all with 0 items. There is no `analyze` run, so the Radar shows its empty state.

## Map

| Function | Route | What shows | What the user can do | Scenario |
|---|---|---|---|---|
| Radar, no analysis yet | `/` | Card «Radar» with «Todavía no hay análisis: el job analyze no ha corrido.»; header «Todavía no hay recolecciones» | Switch to «Explorar» or «Crear»; open the search box | seed |
| API health | `GET /health` | `{"status":"ok","db":"ok","env":"local"}` | — | seed |
| Source status | `GET /api/v1/sources/status` | A JSON list with one entry per seeded source (`platform`, `name`, `segment`, `active`, `items: 0`, `last_observed_at: null`) | — | seed |
| Opportunities list | `GET /api/v1/opportunities` | `null` with the seed (no `analyze` run) | — | seed |
| Radar with opportunities | `/` | Radar bubbles and ranking | Pick an opportunity, open its evidence | PENDING: no seed or scenario writes an `analyze` run; `VITE_USE_FIXTURES=true` shows MOCK data from `data/fixtures/opportunities.json` without the API, not checked here |

## E2E

There is no browser E2E suite. The test suites of the repo:

```sh
cd backend && uv run pytest tests/<file>.py   # one area; uses radar_test on the same server
cd frontend && pnpm exec vitest run src/<path>
```

- Full suite on `main` (45b652f): backend 535 tests, 22 s; frontend 428 tests in 38 files, 5 s. All pass.
