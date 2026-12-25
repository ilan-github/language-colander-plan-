import { loadLatestFocus } from "./writing/focus";
import type { LessonPageProps } from "./types";

interface ReviewContent {
  intro?: string[];
  lookBack?: string[];
  pickOne?: string[];
  imagineAgain?: string[];
  closing?: { pt: string; en: string };
}

function Paragraphs({ items }: { items?: string[] }) {
  return (
    <>
      {items?.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </>
  );
}

function FocusCard() {
  const focus = loadLatestFocus();

  return (
    <section className="mission-section review-focus">
      <h3>Your one thing</h3>
      {focus ? (
        <>
          <p>If you remember only one thing from this week, make it this one:</p>
          <p className="review-fix" lang="pt-PT">
            <del>{focus.wrong}</del>
            <span aria-hidden="true"> → </span>
            <strong>{focus.right}</strong>
          </p>
          <p>{focus.why}</p>
          <p className="review-small">
            One mistake is enough. Say the right version out loud three times, then forget the rest.
          </p>
        </>
      ) : (
        <p>
          Write a few sentences in the writing lesson and check them. The one mistake worth fixing first will
          wait for you here.
        </p>
      )}
    </section>
  );
}

export default function ReviewPage({ lesson }: LessonPageProps) {
  const { intro, lookBack, pickOne, imagineAgain, closing } = lesson.content as ReviewContent;
  const [pickLead, ...options] = pickOne ?? [];

  return (
    <article className="mission">
      <header className="mission-hero">
        <h2>
          {lesson.title.pt}
          <small>{lesson.title.en}</small>
        </h2>
        <div className="mission-intro">
          <Paragraphs items={intro} />
        </div>
      </header>

      {lookBack && (
        <section className="mission-section mission-reassurance">
          <h3>Look back</h3>
          <Paragraphs items={lookBack} />
        </section>
      )}

      <FocusCard />

      {pickLead && (
        <section className="mission-section">
          <h3>Pick one</h3>
          <p>{pickLead}</p>
          {options.length > 0 && (
            <ul className="review-options">
              {options.map((option) => (
                <li key={option}>{option}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {imagineAgain && (
        <section className="mission-section mission-imagine">
          <h3>Imagine again</h3>
          <Paragraphs items={imagineAgain} />
        </section>
      )}

      {closing && (
        <footer className="mission-closing">
          <span lang="pt-PT">{closing.pt}</span>
          <span lang="en">{closing.en}</span>
        </footer>
      )}
    </article>
  );
}
