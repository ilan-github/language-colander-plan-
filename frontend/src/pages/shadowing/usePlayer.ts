import { useCallback, useEffect, useRef, useState } from "react";
import type { Line } from "../../api";

export const LISTENS_TO_UNLOCK = 3;

export function wordsOf(line: Line): string[] {
  return line.words.length ? line.words.map((w) => w.text) : line.pt.split(/\s+/);
}

interface Playback {
  promise: Promise<void>;
  cancel: () => void;
}

type OnWord = (index: number, fraction: number) => void;

// Index of the word being spoken when `fraction` of the line's characters have been voiced.
function wordAtFraction(words: string[], fraction: number): number {
  const total = words.reduce((sum, w) => sum + w.length + 1, 0);
  let seen = 0;
  for (let i = 0; i < words.length; i++) {
    seen += words[i].length + 1;
    if (fraction * total < seen) return i;
  }
  return words.length - 1;
}

function playRecording(line: Line, words: string[], rate: number, onWord: OnWord): Playback {
  const audio = new Audio(line.audio ?? undefined);
  audio.playbackRate = rate;
  const timed = line.words.length > 0 && line.words.every((w) => w.start !== null && w.end !== null);
  let frame = 0;
  let finish = () => {};
  const promise = new Promise<void>((resolve) => {
    finish = () => {
      cancelAnimationFrame(frame);
      audio.pause();
      resolve();
    };
    audio.onended = finish;
    audio.onerror = finish;
    const tick = () => {
      const t = audio.currentTime;
      if (timed) {
        const index = line.words.findIndex((w) => t >= (w.start as number) && t < (w.end as number));
        const last = line.words.filter((w) => t >= (w.start as number)).length - 1;
        onWord(index >= 0 ? index : Math.max(last, 0), audio.duration ? t / audio.duration : 0);
      } else if (audio.duration) {
        const fraction = t / audio.duration;
        onWord(wordAtFraction(words, fraction), fraction);
      }
      frame = requestAnimationFrame(tick);
    };
    audio.play().then(tick, finish);
  });
  return { promise, cancel: finish };
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(lang.slice(0, 2)));
}

// Browser text-to-speech, used while a line has no recorded audio. `boundary` events give
// exact word positions where the voice supports them; otherwise progress is estimated.
function playSpeech(words: string[], lang: string, rate: number, onWord: OnWord): Playback {
  const text = words.join(" ");
  const offsets = words.map((_, i) => words.slice(0, i).join(" ").length + (i ? 1 : 0));
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  const voice = pickVoice(lang);
  if (voice) utterance.voice = voice;

  const estimatedMs = (text.length * 80) / rate + 300;
  let frame = 0;
  let started = 0;
  let exact = false;
  let finish = () => {};
  const promise = new Promise<void>((resolve) => {
    finish = () => {
      cancelAnimationFrame(frame);
      utterance.onend = utterance.onerror = utterance.onboundary = null;
      window.speechSynthesis.cancel();
      resolve();
    };
    utterance.onstart = () => {
      started = performance.now();
      const tick = () => {
        if (!exact) {
          const fraction = Math.min((performance.now() - started) / estimatedMs, 0.99);
          onWord(wordAtFraction(words, fraction), fraction);
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
    };
    utterance.onboundary = (event) => {
      if (event.name && event.name !== "word") return;
      exact = true;
      let index = 0;
      while (index + 1 < offsets.length && offsets[index + 1] <= event.charIndex) index++;
      onWord(index, event.charIndex / text.length);
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  });
  return { promise, cancel: finish };
}

export interface PlayerState {
  playing: boolean;
  line: number;
  word: number;
  fraction: number;
}

const IDLE: PlayerState = { playing: false, line: -1, word: -1, fraction: 0 };

export function usePlayer(lessonId: string, lines: Line[], lang: string) {
  const storageKey = `shadowing-listens:${lessonId}`;
  const [state, setState] = useState<PlayerState>(IDLE);
  const [listens, setListens] = useState(() => Number(localStorage.getItem(storageKey)) || 0);
  const [rate, setRate] = useState(0.9);
  const run = useRef(0);
  const cancel = useRef<() => void>(() => {});
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const hasAudio = lines.some((l) => l.audio);
  const supported = speechSupported || hasAudio;

  const stop = useCallback(() => {
    run.current++;
    cancel.current();
    setState((s) => ({ ...s, playing: false }));
  }, []);

  const playFrom = useCallback(
    async (start: number) => {
      const token = ++run.current;
      cancel.current();
      for (let i = start; i < lines.length; i++) {
        const line = lines[i];
        const words = wordsOf(line);
        setState({ playing: true, line: i, word: 0, fraction: 0 });
        const onWord: OnWord = (word, fraction) => {
          if (token === run.current) setState({ playing: true, line: i, word, fraction });
        };
        const playback = line.audio
          ? playRecording(line, words, rateRef.current, onWord)
          : playSpeech(words, lang, rateRef.current, onWord);
        cancel.current = playback.cancel;
        await playback.promise;
        if (token !== run.current) return;
      }
      setState(IDLE);
      setListens((n) => {
        localStorage.setItem(storageKey, String(n + 1));
        return n + 1;
      });
    },
    [lines, lang, storageKey],
  );

  const toggle = useCallback(() => {
    if (state.playing) stop();
    else void playFrom(state.line >= 0 ? state.line : 0);
  }, [state.playing, state.line, stop, playFrom]);

  useEffect(
    () => () => {
      run.current++;
      cancel.current();
    },
    [],
  );

  return { state, listens, rate, setRate, supported, playFrom, toggle, stop };
}
