import type { LessonPageProps } from "./types";

interface Phrase {
  pt: string;
  en: string;
}

interface MissionContent {
  location?: string;
  intro?: string[];
  imagine?: { prompt?: string[] };
  rehearse?: { steps?: string[]; whatIfText?: string; rescue?: Phrase };
  go?: string;
  reassurance?: string[];
  closing?: Phrase;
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

export default function MissionPage({ lesson }: LessonPageProps) {
  const mission = lesson.content as MissionContent;
  const { intro, imagine, rehearse, go, reassurance, closing } = mission;

  return (
    <article className="mission">
      <header className="mission-hero">
        {mission.location && <p className="mission-place">{mission.location}</p>}
        <h2>
          {lesson.title.pt}
          <small>{lesson.title.en}</small>
        </h2>
        <div className="mission-intro">
          <Paragraphs items={intro} />
        </div>
      </header>

      {imagine?.prompt && (
        <section className="mission-section mission-imagine">
          <h3>Imagine</h3>
          <Paragraphs items={imagine.prompt} />
        </section>
      )}

      {rehearse && (
        <section className="mission-section">
          <h3>Say it in your head</h3>
          {rehearse.steps && (
            <ol className="mission-steps">
              {rehearse.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          {rehearse.whatIfText && <p>{rehearse.whatIfText}</p>}
          {rehearse.rescue && (
            <blockquote className="mission-rescue">
              <span lang="pt-PT">{rehearse.rescue.pt}</span>
              <cite lang="en">{rehearse.rescue.en}</cite>
            </blockquote>
          )}
        </section>
      )}

      {go && (
        <section className="mission-go">
          <h3>Go</h3>
          <p>{go}</p>
        </section>
      )}

      {reassurance && (
        <section className="mission-section mission-reassurance">
          <h3>It won't go as you imagined</h3>
          <Paragraphs items={reassurance} />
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
