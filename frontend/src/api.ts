const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:5000";

export interface Title {
  pt: string;
  en: string;
}

export interface LessonSummary {
  id: string;
  number: number;
  type: string;
  title: Title;
  caricature: string | null;
  lineCount: number;
}

export interface LineWord {
  text: string;
  start: number | null;
  end: number | null;
}

export interface Line {
  id: string;
  speaker: string | null;
  pt: string;
  en: string;
  literal: string | null;
  noteIds: string[];
  audio: string | null;
  words: LineWord[];
}

export interface LessonDetail extends Omit<LessonSummary, "lineCount"> {
  register: string | null;
  language: string | null;
  lines: Line[];
  notes?: { id: string; en: string }[];
  // Fields that depend on the lesson type
  content: Record<string, unknown>;
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { signal });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const fetchLessons = (signal?: AbortSignal) =>
  get<LessonSummary[]>("/lessons", signal);

export const fetchLesson = (id: string, signal?: AbortSignal) =>
  get<LessonDetail>(`/lessons/${encodeURIComponent(id)}`, signal);

export interface WritingFocus {
  wrong: string;
  right: string;
  why: string;
}

export interface WritingCheck {
  corrected: string;
  tips: string[];
  praise: string;
  focus: WritingFocus | null;
}

export async function checkWriting(text: string, question: string, signal?: AbortSignal): Promise<WritingCheck> {
  const response = await fetch(`${API_URL}/writing/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, question }),
    signal,
  });
  if (response.status === 503) throw new Error("The writing check is not set up yet.");
  if (!response.ok) throw new Error("The writing check is not available right now. Please try again.");
  return response.json() as Promise<WritingCheck>;
}
