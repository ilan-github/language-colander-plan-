# Deploy runbook

Neon (database), Render (API), Vercel (frontend). Everything in the repo is ready; the steps below need your own accounts. Do them in this order, because each step needs a value from the one before.

Placeholders: `<OWNER_URL>` is the Neon connection string with the owner role, rewritten as `postgresql+psycopg://...?sslmode=require` (change the `postgresql://` prefix).

## 1. Neon: database

1. Create a project at neon.tech (region close to Render's, for example Frankfurt).
2. Copy the **direct** (not pooled) connection string. Note the host, the owner role (usually `neondb_owner`), its password and the database name.

## 2. Create the app role, run migrations, import lessons

The API connects as a non-superuser role so Row-Level Security applies later. Migrations and the importer use the owner. Run from the repo root in PowerShell, with the real values:

```powershell
# App role (reuses the same script as local Docker)
docker run --rm -v "${PWD}/backend/docker/initdb:/s:ro" `
  -e PGHOST=<neon-host> -e PGPASSWORD=<owner-password> -e PGSSLMODE=require `
  -e POSTGRES_USER=<owner-role> -e POSTGRES_DB=<database> `
  -e APP_DB_USER=colander_app -e APP_DB_PASSWORD=<new-app-password> `
  postgres:16-alpine sh /s/01-app-role.sh

# Migrations and importer, as the owner
docker compose run --rm --no-deps -e MIGRATION_DATABASE_URL="<OWNER_URL>" api alembic upgrade head
docker compose run --rm --no-deps -e MIGRATION_DATABASE_URL="<OWNER_URL>" api flask --app app import-lessons
```

Run the role script once only. Run the importer again any time lesson content changes; it is safe to repeat.

The API's `DATABASE_URL` is then `postgresql+psycopg://colander_app:<new-app-password>@<neon-host>/<database>?sslmode=require`.

## 3. Render: API

1. In Render, choose New, then Blueprint, and select this GitHub repo. It reads [render.yaml](../render.yaml).
2. Fill in the prompted variables:
   - `DATABASE_URL`: the app-role URL from step 2.
   - `CORS_ORIGINS`: a placeholder for now (set the real value in step 5).
   - `ANTHROPIC_API_KEY`: optional; without it the writing check answers "not set up".
3. After the deploy, check `https://<service>.onrender.com/health/db` returns `{"status":"ok"}` and `/lessons` lists 7 lessons.

The free plan sleeps after inactivity, so the first request can take about a minute.

## 4. Vercel: frontend

1. Import the repo, and set **Root Directory** to `frontend`. Vite is detected automatically (build `npm run build`, output `dist`).
2. Add the environment variable `VITE_API_URL` = `https://<service>.onrender.com` (no trailing slash). It is read at build time, so redeploy after changing it.

The app uses hash routes, so no rewrite rules are needed.

## 5. Allow the frontend in CORS

In Render, set `CORS_ORIGINS` to the Vercel URL, for example `https://<project>.vercel.app` (no trailing slash, no path). Comma-separate several origins. Render redeploys on save.

## Done when

`https://<project>.vercel.app/#/lessons/lesson-01` shows the five lines of Lesson 1, loaded from the Neon database.

## If it does not work

- Page shows an error and the browser console mentions CORS: `CORS_ORIGINS` does not exactly match the Vercel URL.
- Request goes to `127.0.0.1:5000`: `VITE_API_URL` was not set at build time; set it and redeploy.
- `/health/db` fails: check the `DATABASE_URL` password and that it ends with `?sslmode=require`.
- `/lessons` is empty or errors: migrations or the importer were not run against Neon.
