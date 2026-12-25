# Language Colander: European Portuguese practice

A web app for adults learning European Portuguese: weekly plans, shadowing with word-by-word audio, an AI writing check, and a teacher view that only shows a teacher their own students.

Status: early development. The first slice is a 12-day MVP, see [docs/portfolio-mvp-plan.md](docs/portfolio-mvp-plan.md).

## Repository layout

| Folder | Contents |
|---|---|
| `backend/` | Flask API, SQLAlchemy models, Alembic migrations, tests |
| `frontend/` | React and TypeScript app (Vite) |
| `content/lessons/` | Lesson content (JSON, Markdown, HTML), imported into the database |
| `docs/` | Product brief, technical spec, decision log, lean canvas |
| `scripts/` | Helper scripts, for example `build_docs.py` (Markdown to HTML) |

## Documents

- [Product brief](docs/product-brief.md)
- [Technical spec](docs/tech-spec.md)
- [Decision log](docs/decisions.md)
- [Lean canvas](docs/lean-canvas.md)

## Getting started

Requires Docker Desktop.

```powershell
Copy-Item .env.example .env     # then replace every change-me with a random value
docker compose up -d --build    # Postgres and the Flask API
curl http://127.0.0.1:5000/health
docker compose exec api pytest  # tests
docker compose exec api ruff check .
docker compose exec api alembic upgrade head
docker compose exec api flask --app app import-lessons   # loads content/lessons, safe to repeat
```

- Postgres runs as two roles. `colander_owner` owns the tables and runs migrations. `colander_app` is what the API uses; it is not a superuser, so Row-Level Security applies to it.
- The role setup runs only when the `pgdata` volume is first created. After changing it, run `docker compose down -v` to reset the local database.
- The React service is added to Compose when the frontend is built.
