import { Fragment, useState } from "react";
import type { ReactNode } from "react";
import type { LessonPageProps } from "./types";

// Notes use a little markdown: **bold** and *italic*.
function inlineMarkdown(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function ReadingPage({ lesson }: LessonPageProps) {
  const lang = lesson.language ?? "pt-PT";
  const mission = typeof lesson.content.mission === "string" ? lesson.content.mission : null;
  const [translate, setTranslate] = useState(false);
  const notes = lesson.notes ?? [];

  return (
    <article className="reading">
      <h2>
        {lesson.title.pt}
        <small>{lesson.title.en}</small>
      </h2>

      <section className="reading-prompt" aria-label="Your task">
        <p className="reading-prompt-title">🗣️ Read it out loud</p>
        <p>
          Don't just read with your eyes. Say every word out loud, even if it feels strange. Your mouth needs
          the practice as much as your brain.
        </p>
        {mission && <p className="reading-mission">{mission}</p>}
      </section>

      <label className="shadow-switch reading-switch">
        <input type="checkbox" checked={translate} onChange={(e) => setTranslate(e.target.checked)} />
        Show translation
      </label>

      <section className="reading-card" aria-label="Story">
        <ol className="reading-lines">
          {lesson.lines.map((line) => (
            <li key={line.id}>
              {line.speaker && <span className="reading-speaker">{line.speaker}</span>}
              <p className="reading-pt" lang={lang}>
                {line.pt}
              </p>
              {translate && <p className="reading-en">{line.en}</p>}
            </li>
          ))}
        </ol>
      </section>

      {notes.length > 0 && (
        <section className="reading-notes" aria-label="Pronunciation tips">
          <h3>Pronunciation tips</h3>
          <ul>
            {notes.map((note) => (
              <li key={note.id}>{inlineMarkdown(note.en)}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="reading-encourage">Now read it again, out loud, without stopping. Mistakes are welcome.</p>
    </article>
  );
}
