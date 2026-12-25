import { useMemo, useState } from "react";
import type { Line } from "../api";
import Recorder from "./shadowing/Recorder";
import { glossWords } from "./shadowing/text";
import { LISTENS_TO_UNLOCK, usePlayer, wordsOf } from "./shadowing/usePlayer";
import type { LessonPageProps } from "./types";

interface WordProps {
  text: string;
  gloss?: string;
  status: "idle" | "done" | "active" | "upcoming";
}

function Word({ text, gloss, status }: WordProps) {
  return (
    <span className={`word ${status}`}>
      <span className="word-pt">{text}</span>
      {gloss !== undefined && <span className="word-gloss">{gloss}</span>}
    </span>
  );
}

interface RowProps {
  line: Line;
  lang: string;
  translate: boolean;
  activeWord: number | null;
  past: boolean;
  started: boolean;
  selected: boolean;
  onPlay: () => void;
}

function LineRow({ line, lang, translate, activeWord, past, started, selected, onPlay }: RowProps) {
  const words = wordsOf(line);
  const glosses = useMemo(() => (translate ? glossWords(line, words.length) : null), [line, words.length, translate]);
  const statusOf = (i: number): WordProps["status"] => {
    if (activeWord !== null) return i < activeWord ? "done" : i === activeWord ? "active" : "upcoming";
    if (!started) return "idle";
    return past ? "done" : "upcoming";
  };

  return (
    <li className={`shadow-line${activeWord !== null ? " current" : ""}${selected ? " selected" : ""}`}>
      <button type="button" className="shadow-play" onClick={onPlay} aria-label={`Play from: ${line.pt}`}>
        ▶
      </button>
      <div className="shadow-text">
        {line.speaker && <span className="shadow-speaker">{line.speaker}</span>}
        <p lang={lang}>
          {words.map((text, i) => (
            <Word key={i} text={text} gloss={glosses?.[i]} status={statusOf(i)} />
          ))}
        </p>
        {translate && <p className="shadow-en">{line.en}</p>}
      </div>
    </li>
  );
}

export default function ShadowingPage({ lesson }: LessonPageProps) {
  const lang = lesson.language ?? "pt-PT";
  const video = typeof lesson.content.video === "string" ? lesson.content.video : null;
  const player = usePlayer(lesson.id, lesson.lines, lang);
  const [translate, setTranslate] = useState(false);
  const [target, setTarget] = useState(0);
  const { state, listens } = player;
  const unlocked = listens >= LISTENS_TO_UNLOCK;
  const remaining = LISTENS_TO_UNLOCK - listens;
  const progress = state.line < 0 ? 0 : (state.line + state.fraction) / lesson.lines.length;

  return (
    <article className="shadowing">
      <h2>
        {lesson.title.pt}
        <small>{lesson.title.en}</small>
      </h2>

      <section className="shadow-media" aria-label="Audio">
        {video && <video className="shadow-video" src={video} controls playsInline />}
        <div className="shadow-controls">
          <button
            type="button"
            className="shadow-main"
            onClick={player.toggle}
            disabled={!player.supported}
            aria-label={state.playing ? "Pause" : "Play"}
          >
            {state.playing ? "❚❚" : "▶"}
          </button>
          <div className="shadow-bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <span style={{ width: `${progress * 100}%` }} />
          </div>
          <label className="shadow-speed">
            Speed
            <select value={player.rate} onChange={(e) => player.setRate(Number(e.target.value))}>
              <option value={0.7}>0.7×</option>
              <option value={0.9}>0.9×</option>
              <option value={1}>1×</option>
            </select>
          </label>
          <label className="shadow-switch">
            <input type="checkbox" checked={translate} onChange={(e) => setTranslate(e.target.checked)} />
            Translation
          </label>
        </div>
        <p className="shadow-listens" aria-live="polite">
          <span aria-hidden="true">
            {Array.from({ length: LISTENS_TO_UNLOCK }, (_, i) => (i < listens ? "●" : "○")).join(" ")}
          </span>{" "}
          {unlocked
            ? `Heard ${listens} times. Ready to record.`
            : `Listen ${remaining} more ${remaining === 1 ? "time" : "times"} to unlock recording.`}
        </p>
        {!player.supported && <p role="alert">This browser has no audio or speech support for this lesson.</p>}
      </section>

      <section className="shadow-card" aria-label="Transcript">
        <ol className="shadow-lines">
          {lesson.lines.map((line, index) => (
            <LineRow
              key={line.id}
              line={line}
              lang={lang}
              translate={translate}
              activeWord={state.line === index ? state.word : null}
              past={state.line > index}
              started={state.line >= 0}
              selected={unlocked && target === index}
              onPlay={() => {
                setTarget(index);
                void player.playFrom(index);
              }}
            />
          ))}
        </ol>
      </section>

      <section className="shadow-record" aria-label="Record yourself">
        <h3>Your turn</h3>
        {unlocked ? (
          <Recorder lines={lesson.lines} target={target} onTargetChange={setTarget} lang={lang} />
        ) : (
          <p className="shadow-locked">
            Hear the whole dialogue {LISTENS_TO_UNLOCK} times, then record yourself and get feedback.
          </p>
        )}
      </section>
    </article>
  );
}
