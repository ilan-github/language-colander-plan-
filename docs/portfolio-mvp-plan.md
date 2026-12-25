# Portfolio MVP plan (12 days)

Goal: a small, deployed, end-to-end slice of the Portuguese learning app that shows AI engineering skills (streaming LLM UI, evals, tracing, multi-tenancy, security) on a Flask and React stack.

## Stack

- Backend: Flask, SQLAlchemy, Alembic, Postgres (Docker locally, Neon or Supabase hosted)
- Frontend: React, TypeScript, Vite
- LLM: SDK called directly, streamed over SSE
- Tracing: Langfuse. Tests and evals: pytest
- Agent tools: Python MCP SDK
- CI/CD: GitHub Actions, Docker
- Deploy: API on Render or Fly.io, frontend on Vercel

Multi-tenancy uses Postgres Row-Level Security. The API sets the current user on each request (`SET LOCAL app.user_id`).

## Day by day

| Day | Focus | Done when |
|---|---|---|
| 1 | Repo, Docker Compose (Flask, Postgres, React), models and migrations, lesson importer from `content/lessons/*.json`, CI (pytest and lint), first deploy. **Also: send Lesson 1 audio to the adult "yes" interviewees (concierge test) and start the decision log** | Live URL shows Lesson 1 from the DB; concierge test sent |
| 2 | JWT auth, student and teacher roles, onboarding form, RLS policies (new for you coming from MySQL: spend time on Postgres RLS and `SET LOCAL`) | Two teachers see only their own students, proven by a pytest that runs in CI |
| 3 | TTS script for lessons 1-3, filling `audio` and `words[].start/end` | Audio and word timings are in the data |
| 4 | Shadowing player: glowing words, slow and normal speed, repeat a line | Works on the live site |
| 5 | Writing checker: Flask SSE endpoint, structured LLM output, streaming diff UI with a reason per change, error handling | Streams, and handles malformed output |
| 6 | Evals: 40 test sentences in pytest, metrics for over-correction, missed errors and Brazilian drift. One prompt iteration | Before and after results table in the repo |
| 7 | Tracing and feedback: Langfuse traces from UI to API to model, cost and latency per request, thumbs and edited-correction capture | One user action traceable end to end |
| 8 | Plan agent: weekly plan with tool calls, exposed as a Python MCP server, user approval before saving | Approved plan shows in the weekly view |
| 9 | Record in browser, speech-to-text, compare to expected text, flag words, LLM tip per flagged word (traced and evaluated), audio processed in memory | Flagged words with tips appear on a mispronounced line |
| 10 | Teacher dashboard and sheet upload (private or school visibility) | Cross-tenant tests pass in CI |
| 11 | Curated YouTube hearing item with a question. Prompt-injection and tool-access tests. **Also: let 3-5 people try the live app and note where they get stuck** | Tests in CI and documented; user notes saved |
| 12 | README, architecture diagram, trade-offs, cost per user, eval results, seeded demo accounts, 2-minute demo video. **Also: one-page case study (problem, users, experiments, results, decisions) and the final CV with project links** | A stranger understands and tries it in five minutes |

## Day 1 tasks

Order matters: each task builds on the one before. Times are estimates for about 8 hours.

| # | Task | Time | Done when |
|---|---|---|---|
| 1 | **Repo and tooling.** Folders `backend/`, `frontend/`, `content/`, `docs/`. `.gitignore`, `.env.example`, README stub. Check Node, Docker and Python versions (local Python is 3.9, so run the backend on a newer version inside Docker) | 30 min | Repo structure committed |
| 2 | **Docker Compose.** Services for Postgres, Flask API and the React dev server | 45 min | `docker compose up` starts all three |
| 3 | **Flask skeleton.** App factory, config from environment variables, `/health` endpoint, pytest setup | 45 min | `/health` returns 200, and a test passes |
| 4 | **Database layer.** SQLAlchemy, Alembic, and an app database role that is not a superuser (needed for RLS on Day 2) | 30 min | Alembic runs against the Compose database as the app role |
| 5 | **Lesson models and first migration.** Tables `lessons`, `lesson_lines`, `lesson_words`, `lesson_notes`, `lesson_vocab`. Users and tenancy tables wait until Day 2 | 60 min | `alembic upgrade head` creates the tables |
| 6 | **Lesson importer.** Reads `content/lessons/**/*.json`, safe to run twice (upsert), with a test using Lesson 1 | 75 min | Importing all 7 lessons works and re-running creates no duplicates |
| 7 | **Lesson API.** `GET /lessons` and `GET /lessons/<id>` with tests | 30 min | Tests return Lesson 1 with lines and words |
| 8 | **React page.** React, TypeScript and Vite. A lesson list and a lesson page showing Portuguese and English lines | 60 min | Lesson 1 is visible in the browser, locally |
| 9 | **CI.** GitHub Actions with ruff, pytest against a Postgres service, and the frontend typecheck and build | 45 min | A pull request or push runs green |
| 10 | **First deploy.** Neon database, API on Render or Fly.io, frontend on Vercel. Run migrations and the importer against production | 90 min | A live URL shows Lesson 1 from the database |
| 11 | **Concierge test.** Record Lesson 1 audio yourself or with a native speaker, and send it to the adult interviewees who said yes, asking them to record themselves and send it back | 30 min | Messages sent |
| 12 | **Decision log and commit.** Note anything that changed (for example the hosting choices), and commit with a clear message | 15 min | Log updated and work pushed |

Total: about 9 hours. If Day 1 slips, move task 10 (deploy) to the first half of Day 2 before dropping anything else. Never drop tasks 9 and 11. CI protects the later RLS tests, and the concierge test needs time to produce results.

## Cut list (document as future work)

- Phone and notification sending (store the preference only)
- Payments and school admin flows
- TV and reading recommendations
- Lessons 4-7 polish
- Real native-speaker audio
- Shadowing **Analyse** button with deeper AI feedback on the recording (see the post-MVP section in [tech-spec.md](./tech-spec.md))

## Rules

- If a day slips by more than half a day, drop its lowest-value item.
- Protect days 6, 7 and 11 (evals, tracing, security) over UI polish.
- Commit daily with clear messages.
- Keep a short decision log as you go (what was cut and why, what users said).
- Concierge test and user tests use adults only, and recordings are deleted after feedback.
- Apply for jobs while building, not after. Primary targets: forward-deployed, AI full-stack and applied AI engineer roles. Product manager roles are secondary and should be technical (developer tools, test automation, AI evals).
- Do not put client details, code or screenshots from the confidential client project in the portfolio.
