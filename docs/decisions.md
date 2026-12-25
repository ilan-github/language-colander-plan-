# Decision log

One entry per decision. Add user feedback and what changed because of it.

| Date | Decision | Why | Alternatives |
|---|---|---|---|
| 2026-12-24 | Postgres, not MySQL | Row-Level Security for teacher and student isolation, and the target jobs ask for it | MySQL (known, but no RLS) |
| 2026-12-24 | Lesson content stays in Git as JSON and is imported to the DB | Already exists, reviewable, easy to regenerate audio | Editing lessons in the DB |
| 2026-12-24 | Flask and React backend and frontend | Existing strength, so the time goes to the AI parts | Next.js, FastAPI |
| 2026-12-24 | Speaking feedback is a transcript comparison, no stored audio | Cheap, explainable and evaluable, and avoids storing voice data | Dedicated pronunciation scoring service |
| 2026-12-24 | Speaking tips come from an LLM that only sees the deterministically flagged words | Grounded and evaluable, so it explains mistakes instead of inventing them | LLM judging the whole transcript |
| 2026-12-24 | Shadowing Analyse button (AI that hears the audio) is post-MVP | The MVP feedback works from a transcript. Hearing the audio needs an audio-capable model checked on pt-PT, and costs more per request. The MVP flow is designed so it can be added | Build it in the 12 days |
| 2026-12-24 | Adults only for the MVP | Avoids parental-consent requirements for under-13s | Minors with school consent |
| 2026-12-25 | Lesson tables for the shared parts (lines, words, notes, vocabulary) and a JSONB `content` column for type-specific fields | Lessons 3 to 7 differ in shape and are mostly free text, so separate tables would add little | One table per lesson type, or all lessons as one JSON document |
| 2026-12-25 | Word timings stored in seconds (`start_s`, `end_s`) | Matches the `start`/`end` fields in the lesson JSON and the browser audio `currentTime`, so no unit conversion | Milliseconds |
| 2026-12-24 | Curated YouTube list, not live search | Controlled quality and pt-PT, no quota or terms-of-service issues | YouTube search API |
| 2026-12-24 | Cut notifications, payments, recommendations | Not needed to show the core skills in 12 days | Build them |

## User feedback

(Add entries after the concierge test and the user tests: who, what they did, where they got stuck, what you changed.)
