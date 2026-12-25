import { useEffect, useMemo, useRef, useState } from "react";
import { checkWriting, type WritingCheck } from "../api";
import type { LessonPageProps } from "./types";
import { diffWords, type DiffPart } from "./writing/diff";
import { saveFocus } from "./writing/focus";

interface Phrase {
  pt: string;
  en: string;
}

interface WritingContent {
  question?: Phrase;
  usefulWords?: Phrase[];
  sentenceStarters?: string[];
  writingLines?: number;
  example?: Phrase;
  readAloud?: { times?: number };
  cheer?: Phrase;
}

interface Checked {
  original: string;
  result: WritingCheck;
}

function usePersistentText(key: string): [string, (value: string) => void] {
  const [text, setText] = useState(() => {
    try {
      return window.localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  const update = (value: string) => {
    setText(value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private mode or full storage: the text still works for this visit.
    }
  };
  return [text, update];
}

function Marked({ parts, kind }: { parts: DiffPart[]; kind: "removed" | "added" }) {
  return (
    <p className="writing-text" lang="pt-PT">
      {parts.map((part, i) => (
        <span key={i}>
          {part.changed ? <mark className={`writing-${kind}`}>{part.text}</mark> : part.text}{" "}
        </span>
      ))}
    </p>
  );
}

export default function WritingPage({ lesson }: LessonPageProps) {
  const content = lesson.content as WritingContent;
  const { question, usefulWords, sentenceStarters, example, readAloud, cheer } = content;
  const rows = content.writingLines ?? 10;
  const times = readAloud?.times ?? 3;
  const questionText = question?.pt ?? lesson.title.pt;

  const [text, setText] = usePersistentText(`writing:${lesson.id}`);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExample, setShowExample] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const diff = useMemo(
    () => (checked ? diffWords(checked.original, checked.result.corrected) : null),
    [checked],
  );
  const unchanged = diff !== null && !diff.before.some((p) => p.changed) && !diff.after.some((p) => p.changed);

  async function onCheck() {
    const original = text.trim();
    if (!original) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    try {
      const result = await checkWriting(original, questionText, controller.signal);
      setChecked({ original, result });
      saveFocus(lesson.id, result.focus);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      if (request.current === controller) setBusy(false);
    }
  }

  return (
    <article className="writing">
      <header className="writing-hero">
        <h2>
          {question?.pt ?? lesson.title.pt}
          <small>{question?.en ?? lesson.title.en}</small>
        </h2>
      </header>

      <section className="writing-help" aria-label="Help">
        {usefulWords && (
          <>
            <h3>Useful words</h3>
            <ul className="writing-words">
              {usefulWords.map((word) => (
                <li key={word.pt}>
                  <b lang="pt-PT">{word.pt}</b> <span>{word.en}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {sentenceStarters && (
          <ul className="writing-starters" aria-label="Sentence starters" lang="pt-PT">
            {sentenceStarters.map((starter) => (
              <li key={starter}>{starter}</li>
            ))}
          </ul>
        )}
      </section>

      <label className="writing-label" htmlFor="writing-input">
        Write 3 to 5 sentences in your own words. Mistakes are fine, the check will show them.
      </label>
      <textarea
        id="writing-input"
        className="writing-input"
        lang="pt-PT"
        rows={rows}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1500}
        spellCheck={false}
        placeholder="Escreve aqui…"
      />

      <div className="writing-actions">
        <button type="button" className="writing-check" onClick={onCheck} disabled={busy || !text.trim()}>
          {busy ? "Checking…" : "✨ Check my writing"}
        </button>
        {example && (
          <button
            type="button"
            className="writing-link"
            onClick={() => setShowExample(!showExample)}
            aria-expanded={showExample}
          >
            {showExample ? "Hide the example" : "Show an example"}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="writing-error">
          {error}
        </p>
      )}

      {showExample && example && (
        <section className="writing-model">
          <b>Example</b> <i lang="pt-PT">{example.pt}</i>
          <p>{example.en}</p>
        </section>
      )}

      {checked && diff && (
        <section className="writing-result" aria-label="Your check" aria-live="polite">
          {unchanged ? (
            <p className="writing-perfect">Nothing to fix. This is correct as you wrote it. 🎉</p>
          ) : (
            <div className="writing-compare">
              <div className="writing-side">
                <h3>What you wrote</h3>
                <Marked parts={diff.before} kind="removed" />
              </div>
              <div className="writing-side writing-side-fixed">
                <h3>With corrections</h3>
                <Marked parts={diff.after} kind="added" />
              </div>
            </div>
          )}
          {checked.result.praise && <p className="writing-praise">👏 {checked.result.praise}</p>}
          {checked.result.tips.length > 0 && (
            <ul className="writing-tips">
              {checked.result.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
          <p className="writing-note">
            The corrections come from an AI. It can be wrong, so ask your teacher if something looks odd.
          </p>
        </section>
      )}

      {checked && (
        <section className="writing-aloud" aria-label="Read it out loud">
          <h3>🗣️ Now read it out loud</h3>
          <p>
            Read your corrected text out loud {times} times. Say every word, even if it feels strange.
          </p>
        </section>
      )}

      {cheer && (
        <footer className="writing-closing">
          <span lang="pt-PT">{cheer.pt}</span>
          <span lang="en">{cheer.en}</span>
        </footer>
      )}
    </article>
  );
}
