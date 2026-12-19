"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

const WIDTH = 1160;
const HEIGHT = 652;
const MAX_DELTA_MS = 50;
const FEEDBACK_DURATION_MS = 360;
const BACKGROUND_IMAGE_SRC = "/games/piano/images/background.png";
const NOTE_VOLUME = 0.92;

type Note = Readonly<{
  key: string;
  label: string;
  soundSrc: string;
}>;

type Melody = readonly number[];
type NoteResult = "correct" | "pending" | "wrong";

type GameState = {
  feedback: "idle" | "reset" | "success";
  feedbackMs: number;
  hasCleared: boolean;
  pressedKey: number;
  pressedMs: number;
  lastTimestamp: number | null;
  melody: Melody;
  noteResults: NoteResult[];
  progress: number;
};

const NOTES = [
  { key: "1", label: "도", soundSrc: "/games/piano/sounds/C4.mp3" },
  { key: "2", label: "레", soundSrc: "/games/piano/sounds/D4.mp3" },
  { key: "3", label: "미", soundSrc: "/games/piano/sounds/E4.mp3" },
  { key: "4", label: "파", soundSrc: "/games/piano/sounds/F4.mp3" },
  { key: "5", label: "솔", soundSrc: "/games/piano/sounds/G4.mp3" },
  { key: "6", label: "라", soundSrc: "/games/piano/sounds/A4.mp3" },
  { key: "7", label: "시", soundSrc: "/games/piano/sounds/B4.mp3" },
  { key: "8", label: "도", soundSrc: "/games/piano/sounds/C5.mp3" },
  { key: "9", label: "레", soundSrc: "/games/piano/sounds/D5.mp3" },
] satisfies Note[];

const MELODY_POOL = [
  [3, 2, 1, 2, 3, 3, 3],
  [5, 5, 6, 6, 5, 5, 3],
  [1, 1, 5, 5, 6, 6, 5],
  [3, 4, 5, 3, 4, 5, 5],
  [5, 6, 5, 4, 3, 2, 1],
  [1, 2, 3, 5, 3, 2, 1],
] as const satisfies readonly Melody[];

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function getRandomMelody() {
  return MELODY_POOL[Math.floor(Math.random() * MELODY_POOL.length)];
}

function createInitialState() {
  const melody = getRandomMelody();

  return {
    feedback: "idle",
    feedbackMs: 0,
    hasCleared: false,
    pressedKey: 0,
    pressedMs: 0,
    lastTimestamp: null,
    melody,
    noteResults: createPendingNoteResults(melody),
    progress: 0,
  } satisfies GameState;
}

function isImageReady(
  image: HTMLImageElement | null,
): image is HTMLImageElement {
  return Boolean(image?.complete && image.naturalWidth > 0);
}

function createPendingNoteResults(melody: Melody) {
  return Array.from({ length: melody.length }, () => "pending" as const);
}

function playNoteAudio(
  noteAudios: readonly HTMLAudioElement[],
  noteIndex: number,
) {
  const audio = noteAudios[noteIndex];

  if (!audio) {
    return;
  }

  audio.volume = NOTE_VOLUME;
  audio.currentTime = 0;
  audio.play().catch((error: unknown) => {
    console.error(error);
  });
}

function drawScene(
  c: CanvasRenderingContext2D,
  state: GameState,
  background: HTMLImageElement | null,
) {
  if (isImageReady(background)) c.drawImage(background, 0, 0, WIDTH, HEIGHT);
  else {
    c.fillStyle = "#f5f5f7";
    c.fillRect(0, 0, WIDTH, HEIGHT);
  }
  const active = state.feedback === "reset" ? -1 : state.progress;
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function text(
    label: string,
    x: number,
    y: number,
    size: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.font = `900 ${size}px system-ui,sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, x, y);
  }
  const blue = "#4255d4",
    mint = "#137960",
    red = "#c63e50";
  // Keep the cue strip aligned with the printed keyboard at all aspect ratios.
  for (let i = 0; i < 5; i++) box(180, 116 + i * 26, 800, 2, 1, "#dce0ec");
  state.melody.forEach((number, i) => {
    const x = WIDTH / 2 + (i - 3) * 108;
    const result = state.noteResults[i];
    const current = i === active;
    const y = current ? 79 : 92;
    const ink =
      result === "correct"
        ? mint
        : result === "wrong"
          ? red
          : current
            ? "#ffffff"
            : "#24324a";
    const face =
      result === "correct"
        ? "#dcf5ea"
        : result === "wrong"
          ? "#ffe2e6"
          : current
            ? blue
            : "#ffffff";
    box(x - 46, y + 6, 92, 146, 22, current ? "#273481" : "#d2d8e2");
    box(x - 46, y, 92, 146, 22, face);
    text(NOTES[number - 1].label, x, y + 49, 48, ink);
    box(
      x - 21,
      y + 87,
      42,
      42,
      15,
      current ? "#ffffff" : result === "pending" ? "#edf0f6" : ink,
    );
    text(
      String(number),
      x,
      y + 108,
      28,
      current ? blue : result === "pending" ? "#4a5771" : "white",
    );
    if (current) {
      c.fillStyle = blue;
      c.beginPath();
      c.moveTo(x - 13, y - 27);
      c.lineTo(x + 13, y - 27);
      c.lineTo(x, y - 11);
      c.fill();
    }
  });
  for (let i = 0; i < state.melody.length; i++) {
    box(
      208 + i * 108,
      276,
      96,
      9,
      5,
      state.noteResults[i] === "correct"
        ? mint
        : i === active
          ? blue
          : "#d7dbe6",
    );
  }
  const next = state.melody[active];
  NOTES.forEach((note, i) => {
    const x = 162 + (i + 0.5) * 93;
    const pressed = state.pressedMs > 0 && state.pressedKey === i + 1;
    const current = next === i + 1;
    if (!current && !pressed) return;
    const color = pressed ? (state.feedback === "reset" ? red : mint) : blue;
    box(x - 44, 507, 88, 72, 9, color + "24");
    box(x - 36, 572, 72, 7, 3, color);
    box(x - 19, 534, 38, 35, 10, color);
    text(note.key, x, 552, 25, "#fff");
  });
}

export function usePianoMelodyGameCanvas() {
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const noteAudiosRef = useRef<HTMLAudioElement[]>([]);
  const stateRef = useRef<GameState>(createInitialState());

  useEffect(() => {
    const image = new Image();

    image.src = BACKGROUND_IMAGE_SRC;
    backgroundImageRef.current = image;
    noteAudiosRef.current = NOTES.map((note) => {
      const audio = gameClock.createAudio(note.soundSrc);

      audio.preload = "auto";
      audio.volume = NOTE_VOLUME;

      return audio;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    let animationFrame = 0;

    const pixelRatio = window.devicePixelRatio || 1;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvas.width = Math.round(bounds.width * pixelRatio);
      canvas.height = Math.round(bounds.height * pixelRatio);
      const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
      context.setTransform(
        scale,
        0,
        0,
        scale,
        (canvas.width - WIDTH * scale) / 2,
        (canvas.height - HEIGHT * scale) / 2,
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const noteIndex = NOTES.findIndex((note) => note.key === event.key);

      if (event.repeat || noteIndex < 0 || stateRef.current.hasCleared) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      const state = stateRef.current;

      if (state.feedback === "reset") {
        state.feedback = "idle";
        state.feedbackMs = 0;
        state.noteResults = createPendingNoteResults(state.melody);
      }

      const noteNumber = noteIndex + 1;
      const expectedNoteNumber = state.melody[state.progress];
      const attemptedProgress = state.progress;

      state.pressedKey = noteNumber;
      state.pressedMs = 145;
      playNoteAudio(noteAudiosRef.current, noteIndex);

      if (noteNumber !== expectedNoteNumber) {
        state.feedback = "reset";
        state.feedbackMs = FEEDBACK_DURATION_MS;
        state.noteResults = state.melody.map((_, index) =>
          index < attemptedProgress ? "correct" : "pending",
        );
        state.noteResults[
          Math.min(attemptedProgress, state.melody.length - 1)
        ] = "wrong";
        state.progress = 0;
        return;
      }

      state.noteResults[state.progress] = "correct";
      state.progress += 1;
      state.feedback = "idle";
      state.feedbackMs = 0;

      if (state.progress >= state.melody.length) {
        state.hasCleared = true;
        state.feedback = "success";
        dispatchClear();
      }
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);

      state.lastTimestamp = timestamp;
      state.pressedMs = Math.max(0, state.pressedMs - deltaMs);
      state.feedbackMs = Math.max(state.feedbackMs - deltaMs, 0);

      if (state.feedback === "reset" && state.feedbackMs === 0) {
        state.feedback = "idle";
        state.noteResults = createPendingNoteResults(state.melody);
      }

      drawScene(context, state, backgroundImageRef.current);
      animationFrame = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      noteAudiosRef.current.forEach((audio) => {
        audio.pause();
      });
      noteAudiosRef.current = [];
    };
  }, []);

  return canvasRef;
}
