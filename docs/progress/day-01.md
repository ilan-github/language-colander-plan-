# Day 1 progress

Plan: [portfolio-mvp-plan.md](../portfolio-mvp-plan.md). Last updated: 2026-12-25.

Status key: ✅ done · 🔄 in progress · ⬜ not started · ⚠️ blocked

Work up to task 7 is committed as `71050ed`.

## Summary

| # | Task | Status | Estimate |
|---|---|---|---|
| 1 | Repo and tooling | ✅ Done | 30 min |
| 2 | Docker Compose | ✅ Done (React service added in task 8) | 45 min |
| 3 | Flask skeleton | ✅ Done | 45 min |
| 4 | Database layer | ✅ Done | 30 min |
| 5 | Lesson models and first migration | ✅ Done | 60 min |
| 6 | Lesson importer | ✅ Done | 75 min |
| 7 | Lesson API | ✅ Done | 30 min |
| 8 | React page | ✅ Done | 60 min |
| 9 | CI | ✅ Done | 45 min |
| 10 | First deploy | 🔄 Repo ready (Render blueprint, runbook); account steps pending | 90 min |
| 11 | Concierge test | ⬜ Not started | 30 min |
| 12 | Decision log and commit | 🔄 Partly done: decisions logged as we go, final entry pending | 15 min |

9 of 12 tasks done.

## Task details

### 1. Repo and tooling ✅

- Folders `backend/`, `frontend/`, `content/`, `docs/`, `scripts/`.
- [.gitignore](../../.gitignore), [.gitattributes](../../.gitattributes), [.env.example](../../.env.example) and [README.md](../../README.md).
- Docker Desktop installed with WSL 2. The local Python is 3.9, so the backend runs on Python 3.12 inside Docker.
- Check: `git check-ignore .env` prints `.env`.

### 2. Docker Compose ✅

- [docker-compose.yml](../../docker-compose.yml) runs Postgres 16 and the Flask API. Ports are bound to `127.0.0.1` only.
- The React service is not in Compose yet. It is added in task 8, when `frontend/` has code.
- Check: `docker compose ps` shows `db` (healthy) and `api` as Up.

### 3. Flask skeleton ✅

- App factory in [app/\_\_init\_\_.py](../../backend/app/__init__.py), config from environment variables, `GET /health` and `GET /health/db`, pytest setup.
- Check: `curl.exe http://127.0.0.1:5000/health` returns `{"status":"ok"}`.

### 4. Database layer ✅

- SQLAlchemy and Alembic. The API connects as `colander_app` (not a superuser, no RLS bypass). Migrations and the importer run as the owner, `colander_owner`.
- Role setup is in [01-app-role.sh](../../backend/docker/initdb/01-app-role.sh). It runs only when the database volume is first created.
- Check: query `pg_roles`; `colander_app` shows `rolsuper` and `rolbypassrls` as `f`. A test covers this.

### 5. Lesson models and first migration ✅

- Five tables: `lessons`, `lesson_lines`, `lesson_words`, `lesson_notes`, `lesson_vocab`. See [models.py](../../backend/app/models.py) and [0001_lesson_content_tables.py](../../backend/migrations/versions/0001_lesson_content_tables.py).
- Lessons 3 to 7 have different shapes, so type-specific fields live in a JSONB `content` column.
- Word timings are stored in seconds.
- Check: `docker compose exec api alembic current` prints `0001 (head)`.

### 6. Lesson importer ✅

- [importer.py](../../backend/app/importer.py) and `flask --app app import-lessons`. Safe to run twice.
- Result: 7 lessons, 22 lines, 60 words, 9 notes, 8 vocabulary items.
- Check: run the command twice, then count the rows; the numbers stay the same.

### 7. Lesson API ✅

- `GET /lessons` and `GET /lessons/<id>` in [lessons.py](../../backend/app/lessons.py). Unknown id gives 404, database errors give a generic 503.
- Check: `curl.exe http://127.0.0.1:5000/lessons`.

### 8. React page ✅

- React 19, TypeScript and Vite in [frontend/](../../frontend). A lesson list (`#/`) and a lesson page (`#/lessons/<id>`) showing the Portuguese and English lines, with loading and error states.
- The `web` service is in [docker-compose.yml](../../docker-compose.yml), on `127.0.0.1:5173`. Open it as `localhost`, because the API's CORS setting allows only `http://localhost:5173`.
- Check: open `http://localhost:5173/#/lessons/lesson-01` and see the five lines of Lesson 1.

### 9. CI ✅

- [ci.yml](../../.github/workflows/ci.yml) runs on every push and pull request. Backend job: Postgres 16 service, app role created with the same [01-app-role.sh](../../backend/docker/initdb/01-app-role.sh), `alembic upgrade head`, `ruff check .`, then pytest. Frontend job: `npm ci` and `npm run build` (typecheck and build).
- The database tests skip themselves when no database is configured, so the backend job fails if any test is skipped.
- Checked locally: the same backend steps against an empty Postgres gave 45 passed, 0 skipped.
- Done when: a push runs green. Met: runs on `20a6b7f` and `7d9dc74` both passed (about 40 seconds each).

### 10. First deploy 🔄

- Repo side is ready: gunicorn added to [requirements.txt](../../backend/requirements.txt), [render.yaml](../../render.yaml) for the API, and the step-by-step [deploy runbook](../deploy.md). The production command was checked locally against the Docker database (`/health/db`, `/lessons` and the CORS header all correct).
- Still to do by hand, because they need your accounts: Neon database, Render blueprint, Vercel project, then set `CORS_ORIGINS`.
- Done when: a live URL shows Lesson 1 from the database.

### 11. Concierge test ⬜

- Record Lesson 1 audio and send it to the adult interviewees who said yes, asking them to record themselves and send it back.
- Done when: messages are sent.

### 12. Decision log and commit 🔄

- Decisions so far are in [decisions.md](../decisions.md). Add any change from tasks 8 to 11, and commit.

## Tests and checks

| Check | Result |
|---|---|
| `docker compose exec api pytest` | 30 passed |
| `docker compose exec api ruff check .` | All checks passed |
| `docker compose exec web npm run build` | Typecheck and build passed |

## Changes from the original plan

- The React service moved from task 2 to task 8.
- The frontend uses hash routes instead of a router library, to keep dependencies small.
- The backend runs on Python 3.12 inside Docker, because the local Python is 3.9.
- Lesson storage uses a JSONB `content` column, because lessons 3 to 7 are not dialogues.
- The browsable API docs page (Swagger) was suggested but not added.

## Open items

- Push the commit to GitHub when you are ready.
- Day 1 is estimated at about 9 hours. If it slips, move task 10 (deploy) to the morning of Day 2. Do not drop tasks 9 and 11.
