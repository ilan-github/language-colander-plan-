# Frontend

React, TypeScript and Vite. Added in Day 1 task 8 of the [plan](../docs/portfolio-mvp-plan.md).

- `src/api.ts` talks to the Flask API (`VITE_API_URL`, default `http://127.0.0.1:5000`).
- `src/App.tsx` has the lesson list and the lesson route, using hash routes (`#/`, `#/lessons/<id>`).
- `src/pages/` has one page component per lesson type (`ShadowingPage`, `ReadingPage`, `WritingPage`, `MissionPage`, `ReviewPage`). `getLessonPage(type)` in `src/pages/index.ts` picks the page from the lesson's `type`. All of them currently render `UnderDevelopedPage`, which is also the fallback for an unknown type.
- Run `npm run build` to typecheck and build.
