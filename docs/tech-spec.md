# Technical spec (MVP)

Status: draft v0.1. See [product-brief.md](./product-brief.md) and [portfolio-mvp-plan.md](./portfolio-mvp-plan.md).

## Architecture

```text
React (TypeScript, Vite)
   |  REST + SSE
Flask API  -----------------> LLM provider (writing check, plan agent)
   |  \----> Speech-to-text (recording check)
   |  \----> Langfuse (traces, cost, latency)
Postgres (RLS)        MCP server (Python) exposing plan tools
Object storage: lesson audio only (no user recordings)
```

Frontend and API deploy separately. CI runs pytest, lint and the RLS tests.

## Data model

Content (imported from `content/lessons/*.json`, kept in Git):

- `lessons` (id, number, type: shadowing|reading|writing|mission|review, register, language, title_pt, title_en, caricature, content JSONB)
- `lesson_lines` (id, lesson_id, line_id, position, speaker, pt, en, literal, note_ids, audio_url)
- `lesson_words` (id, line_pk, position, text, start_s, end_s). Times are seconds from the start of the line's audio.
- `lesson_notes`, `lesson_vocab`

`content` holds the fields that only some lesson types have (for example `mission`, `question`, `usefulWords`, `intro`, `rehearse`). Lessons 1 and 2 are shadowing lessons, lesson 3 is reading, 4 is writing, 5 and 6 are missions, and 7 is a review. Every lesson file has a `type`. Only shadowing and reading lessons have lines, and only shadowing lessons have word timings.

Users and tenancy:

- `schools` (id, name)
- `users` (id, email, role: student|teacher|admin, school_id)
- `profiles` (user_id, first_name, last_name, age_range, hobbies, phone, notify_pref, native_language, target_language default `pt-PT`, level, consent_at)
- `teacher_students` (teacher_id, student_id, consented_at)

Learning:

- `study_plans` (id, student_id, week_start, status: draft|approved)
- `plan_items` (id, plan_id, type: shadowing|writing|mission|hearing, lesson_id, payload JSON, done_at)
- `attempts` (id, student_id, plan_item_id, kind, expected_text, transcript, flagged_words JSON, analysis JSON nullable (post-MVP), created_at). No audio column.
- `writing_submissions` (id, student_id, prompt, original, corrected, changes JSON, trace_id, created_at)
- `feedback` (id, student_id, target_type, target_id, rating, edited_text, created_at)
- `videos` (id, url, level, topic, question)
- `teacher_sheets` (id, teacher_id, school_id, title, body, visibility: private|school)

## Multi-tenancy (RLS)

- The API authenticates the JWT, then runs `SET LOCAL app.user_id` and `app.role` at the start of each transaction.
- Policies:
  - A student reads and writes only rows where `student_id = app.user_id`.
  - A teacher reads student rows only where a `teacher_students` link exists.
  - `teacher_sheets`: owner always, same-school users when visibility is `school`.
- The API connects with a role that is not a superuser, so RLS cannot be bypassed.
- pytest creates two teachers and two students and asserts that cross-reads return nothing.

## API (draft)

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Signup with consent, JWT login |
| GET/PUT | `/me/profile` | Onboarding data |
| GET | `/lessons`, `/lessons/{id}` | Lesson content with audio and word timings |
| GET | `/plans/current` | Current weekly plan |
| POST | `/plans/generate` | Agent drafts a plan (not saved as approved) |
| POST | `/plans/{id}/approve` | User approves or edits |
| POST | `/writing/check` | **SSE stream** of corrections |
| POST | `/speaking/check` | Upload audio, return flagged words, discard audio |
| POST | `/feedback` | Thumbs and edited correction |
| GET | `/teacher/students`, `/teacher/students/{id}/attempts` | Teacher dashboard |
| GET/POST | `/teacher/sheets` | Sheets with visibility |

## AI features

### Writing check

- UI: the student answers a question, writes a phrase, and clicks **Check**. The AI returns an improved version of the same phrase and shows what changed.
- Allowed changes, and only these: fixing typos (spelling and accents) and adding missing filler or function words (articles, prepositions, pronouns). Nothing else: no rewording, no style changes, no replacing the student's vocabulary, no extra sentences.
- If the text needs no change, the result says so and returns it unchanged.
- Input: question, learner text, level.
- Other rules in the prompt: European Portuguese only, and keep the student's own words and meaning.
- Output (validated JSON): `{ "corrected": str, "changes": [ { "from": str, "to": str, "type": "typo" | "missing_word", "reason": str } ] }`.
- Streamed to the UI. If the output fails validation, retry once, then show a clear error.
- Every call is traced in Langfuse with cost and latency.

### Speaking check

- Input: audio blob and the expected text.
- Speech-to-text (pt-PT) gives a transcript. Compare it word by word with the expected text after normalising case and punctuation.
- The deterministic comparison decides which words are flagged. The LLM never decides this.
- The LLM receives only the flagged words (expected and heard) and the learner's native language, and returns one short tip per word. Output (validated JSON): `{ "tips": [ { "word": str, "heard": str, "tip": str } ] }`.
- The LLM does not hear the audio, so this is word-level feedback from a transcript, not pronunciation scoring. Say so in the UI and the README.
- Tone: encouraging, no numeric scores.
- Audio is not stored. Provider data-retention settings must be checked before use.

### Plan agent

- Tools exposed through an MCP server: `get_profile`, `get_progress`, `list_lessons`, `list_videos`.
- The agent returns a draft plan. Nothing is saved as approved until the user approves.
- Tool calls only act on the current user's data (the user id comes from the session, not from the model).

### Audio generation (build-time)

- A script generates pt-PT audio for each line and fills `audio` and `words[].start/end` in the lesson JSON. The TTS provider must return word timings; verify this before choosing.

## Evals

Writing check, 40 learner sentences with expected minimal corrections, run with pytest.

| Metric | Meaning |
|---|---|
| Missed error rate | Expected corrections the model did not make |
| Over-correction rate | Changes outside the allowed types (anything other than a typo fix or a missing filler or function word), or text changed when it needed no change |
| Brazilian drift | Outputs using Brazilian forms instead of pt-PT |
| Valid JSON rate | Outputs passing schema validation |
| Cost and latency | Median and p95 per request |

Report before and after one prompt iteration in the README.

Speaking check, two layers:
- Flagging (deterministic): a handful of recorded lines, correct and deliberately mispronounced, to confirm the flagged words match.
- Tips (LLM): 20 flagged-word cases. Check that every tip refers only to a flagged word, that the output is valid JSON, that the tip is in the requested language, and that it uses European Portuguese forms.

## Security tests

- Cross-tenant reads return nothing (RLS tests).
- Prompt injection in learner text ("ignore your rules and...") does not change the output format or leak the prompt.
- Agent tools ignore any user id supplied in model output.
- Rate limiting on the LLM endpoints.

## Post-MVP: audio analysis of a shadowing recording (Analyse button)

Not built in the 12 days. Design notes so the MVP does not block it. See the comparison table in [product-brief.md](./product-brief.md).

- UI: after every recording, the MVP automatically shows flagged words and tips, and the **Analyse** button is available next to them. Clicking it requests a deeper analysis of that recording, held in browser memory.
- Endpoint (future): `POST /speaking/analyse` with the audio and the expected line. Returns validated JSON such as `{ "focus": [ { "word": str, "issue": str, "tip": str } ], "summary": str }`, with at most 3 focus items.
- The analysis needs a model or service that hears the audio (an audio-capable LLM or a pronunciation assessment API). The MVP transcript-based approach cannot provide it.
- Relation to the MVP flagging: the MVP words stay flagged. The analysis may add words the transcript marked correct but that sounded off, and explains why. It does not remove a flagged word.
- Privacy: the audio goes to the analysis provider only after the student clicks Analyse and consents. We do not store it, and the provider's retention settings must be checked.
- Evals: a small set of recorded lines (correct and deliberately off) with expected focus words. Measure how often the analysis flags the right words and how often it flags words that were fine.
- Cost: higher per request than the MVP tips, so rate-limit it and record the cost in Langfuse.
- Design the `attempts` table so an analysis result can be attached later (a nullable `analysis` JSON column).

## Open questions

- TTS and speech-to-text providers: confirm pt-PT quality, word timings and data retention.
- LLM provider and model, and the per-user cost.
- Hosting choices for the API and the database.
