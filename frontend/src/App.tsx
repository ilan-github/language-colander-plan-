import { useEffect, useState } from "react";
import {
  fetchLesson,
  fetchLessons,
  type LessonSummary,
} from "./api";
import { getLessonPage } from "./pages";

type State<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

function useApi<T>(load: (signal: AbortSignal) => Promise<T>, key: string): State<T> {
  const [state, setState] = useState<State<T>>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    load(controller.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Unknown error";
        setState({ status: "error", message });
      });
    return () => controller.abort();
  }, [key]);

  return state;
}

function useHashRoute(): string | null {
  const read = () => {
    const match = /^#\/lessons\/(.+)$/.exec(window.location.hash);
    return match ? match[1] : null;
  };
  const [lessonId, setLessonId] = useState(read);

  useEffect(() => {
    const onChange = () => setLessonId(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return lessonId;
}

function Status({ state }: { state: State<unknown> }) {
  if (state.status === "loading") return <p role="status">Loading…</p>;
  if (state.status === "error") {
    return <p role="alert">Could not load data: {state.message}</p>;
  }
  return null;
}

function LessonList() {
  const state = useApi(fetchLessons, "lessons");
  if (state.status !== "ready") return <Status state={state} />;

  return (
    <ul className="lesson-list">
      {state.data.map((lesson: LessonSummary) => (
        <li key={lesson.id}>
          <a href={`#/lessons/${encodeURIComponent(lesson.id)}`}>
            <span className="number">Lesson {lesson.number}</span>
            <span className="title-pt">{lesson.title.pt}</span>
            <span className="title-en">{lesson.title.en}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function LessonPage({ id }: { id: string }) {
  const state = useApi((signal) => fetchLesson(id, signal), id);
  if (state.status !== "ready") {
    return (
      <>
        <a href="#/" className="back">← All lessons</a>
        <Status state={state} />
      </>
    );
  }

  const lesson = state.data;
  const Page = getLessonPage(lesson.type);
  return (
    <>
      <a href="#/" className="back">← All lessons</a>
      <Page lesson={lesson} />
    </>
  );
}

export default function App() {
  const lessonId = useHashRoute();

  return (
    <main>
      <h1>
        <a href="#/">Speak Every Day</a>
      </h1>
      {lessonId ? <LessonPage id={decodeURIComponent(lessonId)} /> : <LessonList />}
    </main>
  );
}
