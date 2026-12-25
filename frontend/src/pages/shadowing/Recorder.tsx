import { useEffect, useRef, useState } from "react";
import type { Line } from "../../api";
import { giveFeedback, type Feedback } from "./text";
import { wordsOf } from "./usePlayer";

interface RecognitionResult {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResult) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

type Phase = "idle" | "recording" | "analysing" | "done";

function joinWords(words: string[]): string {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function sayWord(word: string, lang: string) {
  if (!("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = lang;
  utterance.rate = 0.7;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function markColor(score: number): "green" | "orange" | "black" {
  if (score > 80) return "green";
  return score >= 60 ? "orange" : "black";
}

// Feedback is deliberately all encouragement: celebrate what worked, then offer one thing to play with.
function FeedbackCard({ feedback, lang }: { feedback: Feedback; lang: string }) {
  const { tier, words, praise, focus } = feedback;
  const headline = {
    silent: "We couldn't hear you this time. Try again a little closer to the microphone. You've got this!",
    start: "You spoke up, and that is the hardest part. Well done!",
    good: "That sounded confident. Lovely work!",
    great: "Every word came through. That sounded wonderful!",
  }[tier];

  return (
    <div className="shadow-feedback" role="status">
      {tier !== "silent" && (
        <p className={`shadow-mark ${markColor(feedback.score)}`}>
          <strong>{feedback.score}%</strong>
        </p>
      )}
      <p className="shadow-headline">{headline}</p>
      {words.length > 0 && (
        <p lang={lang} className="shadow-result">
          {words.map((w, i) => (
            <span key={i} className={w.heard ? "heard" : "missed"}>
              {w.text}{" "}
            </span>
          ))}
        </p>
      )}
      {praise.length > 0 && (
        <p className="shadow-praise">
          <span aria-hidden="true">✨ </span>
          <span lang={lang}>{joinWords(praise)}</span> came through really clearly.
        </p>
      )}
      {focus && (
        <div className="shadow-focus">
          <p>One thing to play with next time:</p>
          <p className="shadow-focus-word">
            <span lang={lang}>{focus}</span>
            <button type="button" onClick={() => sayWord(focus, lang)}>
              🔊 Hear it
            </button>
          </p>
          <p>Say it slowly a couple of times, then try the whole line again.</p>
        </div>
      )}
    </div>
  );
}

interface Props {
  lines: Line[];
  target: number;
  onTargetChange: (index: number) => void;
  lang: string;
}

export default function Recorder({ lines, target, onTargetChange, lang }: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [clip, setClip] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const stopping = useRef(false);
  const recognitionEnded = useRef(false);
  const finishRecognition = useRef<() => void>(() => {});
  const line = lines[target];
  const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  const canScore = !!recognitionConstructor();

  const reset = () => {
    setClip((url) => {
      if (url) URL.revokeObjectURL(url);
      return null;
    });
    setFeedback(null);
    setError(null);
    setPhase("idle");
  };

  useEffect(reset, [target]);

  useEffect(
    () => () => {
      recognition.current?.abort();
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const start = async () => {
    reset();
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow it in the browser and try again.");
      return;
    }
    const chunks: Blob[] = [];
    let transcript = "";
    stopping.current = false;
    recognitionEnded.current = false;
    let pending = 1 + (canScore ? 1 : 0);
    const done = () => {
      if (--pending > 0) return;
      setFeedback(canScore ? giveFeedback(wordsOf(line), transcript) : null);
      setPhase("done");
    };

    const media = new MediaRecorder(stream.current);
    finishRecognition.current = done;
    media.ondataavailable = (e) => chunks.push(e.data);
    media.onstop = () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      setClip(URL.createObjectURL(new Blob(chunks, { type: media.mimeType })));
      done();
    };
    recorder.current = media;

    const Recognition = recognitionConstructor();
    if (Recognition) {
      const rec = new Recognition();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (event) => {
        transcript = Array.from(event.results, (r) => r[0].transcript).join(" ");
      };
      rec.onerror = () => {};
      // Recognition can end by itself on silence; only count it once the user has stopped.
      rec.onend = () => {
        recognitionEnded.current = true;
        if (stopping.current) done();
      };
      recognition.current = rec;
      rec.start();
    }
    media.start();
    setPhase("recording");
  };

  const finish = () => {
    setPhase("analysing");
    stopping.current = true;
    if (recognitionEnded.current) finishRecognition.current();
    else recognition.current?.stop();
    recorder.current?.stop();
  };

  return (
    <div className="shadow-record-body">
      <div className="shadow-target">
        <button type="button" onClick={() => onTargetChange(target - 1)} disabled={target <= 0 || phase === "recording"} aria-label="Previous line">
          ‹
        </button>
        <p lang={lang}>{line.pt}</p>
        <button type="button" onClick={() => onTargetChange(target + 1)} disabled={target >= lines.length - 1 || phase === "recording"} aria-label="Next line">
          ›
        </button>
      </div>

      {!canRecord ? (
        <p role="alert">This browser cannot record audio.</p>
      ) : phase === "recording" ? (
        <button type="button" className="shadow-rec recording" onClick={finish}>
          ■ Stop
        </button>
      ) : (
        <button type="button" className="shadow-rec" onClick={start} disabled={phase === "analysing"}>
          ● {phase === "done" ? "Record again" : "Record this line"}
        </button>
      )}
      {phase === "analysing" && <p role="status">Checking…</p>}
      {error && <p role="alert">{error}</p>}
      {clip && (
        <label className="shadow-clip">
          Your recording
          <audio controls src={clip} />
        </label>
      )}

      {phase === "done" && feedback && (
        <FeedbackCard feedback={feedback} lang={lang} />
      )}
      {phase === "done" && !canScore && (
        <p className="shadow-heard">
          Automatic feedback needs Chrome or Edge. Play your recording back and compare it with the model.
        </p>
      )}
    </div>
  );
}
