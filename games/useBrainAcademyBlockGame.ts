"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

const MAX_DELTA_MS = 50;
const FEEDBACK_DURATION_MS = 360;
const BACKGROUND_IMAGE_SRC = "/games/brain-academy/images/background.webp";

type AnswerWord =
  | "eight"
  | "five"
  | "four"
  | "nine"
  | "one"
  | "seven"
  | "six"
  | "three"
  | "two";

type Puzzle = Readonly<{
  answer: number;
  src: string;
}>;

type GameState = {
  selected: number | null;
  feedbackMs: number;
  hasCleared: boolean;
  hasFailed: boolean;
  lastTimestamp: number | null;
  puzzle: Puzzle;
};

type ImageKey = "background" | "puzzle";
type LoadedImages = Partial<Record<ImageKey, HTMLImageElement>>;

const ANSWER_WORD_VALUES = {
  eight: 8,
  five: 5,
  four: 4,
  nine: 9,
  one: 1,
  seven: 7,
  six: 6,
  three: 3,
  two: 2,
} satisfies Record<AnswerWord, number>;

const PUZZLE_IMAGE_PATHS = [
  "/games/brain-academy/images/eight_A.png",
  "/games/brain-academy/images/eight_B.png",
  "/games/brain-academy/images/five_A.png",
  "/games/brain-academy/images/five_B.png",
  "/games/brain-academy/images/four_A.png",
  "/games/brain-academy/images/four_B.png",
  "/games/brain-academy/images/nine_A.png",
  "/games/brain-academy/images/nine_B.png",
  "/games/brain-academy/images/one_A.png",
  "/games/brain-academy/images/seven_A.png",
  "/games/brain-academy/images/seven_B.png",
  "/games/brain-academy/images/six_A.png",
  "/games/brain-academy/images/six_B.png",
  "/games/brain-academy/images/three_A.png",
  "/games/brain-academy/images/three_B.png",
  "/games/brain-academy/images/two_A.png",
  "/games/brain-academy/images/two_B.png",
] as const;

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function getAnswerFromImagePath(src: string) {
  const fileName = src.split("/").at(-1) ?? "";
  const answerWord = fileName.split("_")[0] as AnswerWord;

  return ANSWER_WORD_VALUES[answerWord];
}

function getRandomPuzzle() {
  const src =
    PUZZLE_IMAGE_PATHS[Math.floor(Math.random() * PUZZLE_IMAGE_PATHS.length)];
  const answer = getAnswerFromImagePath(src);

  if (!answer) {
    throw new Error(`Invalid Brain Academy puzzle filename: ${src}`);
  }

  return { answer, src } satisfies Puzzle;
}

function createInitialState() {
  return {
    selected: null,
    feedbackMs: 0,
    hasCleared: false,
    hasFailed: false,
    lastTimestamp: null,
    puzzle: getRandomPuzzle(),
  } satisfies GameState;
}

function isImageReady(
  image: HTMLImageElement | undefined,
): image is HTMLImageElement {
  return Boolean(image?.complete && image.naturalWidth > 0);
}

function drawScene(
  context: CanvasRenderingContext2D,
  state: GameState,
  images: LoadedImages,
  width: number,
  height: number,
) {
  if (!isImageReady(images.background)) return;
  context.drawImage(images.background, 0, 0, width, height);
  // The transparent puzzle sheets share a center. Keep their lower edge above the keys.
  const size = height * 0.94;
  const shake = state.hasFailed
    ? Math.sin(state.feedbackMs * 0.12) * width * 0.009
    : 0;
  if (isImageReady(images.puzzle)) {
    context.drawImage(
      images.puzzle,
      (width - size) / 2 + shake,
      height * 0.415 - size / 2,
      size,
      size,
    );
  }
  if (state.selected !== null) {
    const pulse = Math.sin((Math.PI * state.feedbackMs) / FEEDBACK_DURATION_MS);
    const center = width * (0.219 + (state.selected - 1) * 0.0765);
    const w = width * (0.068 + pulse * 0.005);
    const h = height * 0.135;
    context.strokeStyle = state.hasCleared ? "#38ae78" : "#e34b42";
    context.lineWidth = height * 0.009;
    context.beginPath();
    context.roundRect(
      center - w / 2,
      height * 0.834 - h / 2,
      w,
      h,
      height * 0.033,
    );
    context.stroke();
  }
}

export function useBrainAcademyBlockGameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<LoadedImages>({});
  const stateRef = useRef<GameState>(createInitialState());

  useEffect(() => {
    const background = new Image();
    const puzzle = new Image();

    background.src = BACKGROUND_IMAGE_SRC;
    puzzle.src = stateRef.current.puzzle.src;
    imagesRef.current = { background, puzzle };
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
    let canvasHeight = 0;
    let canvasWidth = 0;
    const pixelRatio = window.devicePixelRatio || 1;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvasWidth = bounds.width;
      canvasHeight = bounds.height;
      canvas.width = Math.floor(canvasWidth * pixelRatio);
      canvas.height = Math.floor(canvasHeight * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!/^[1-9]$/.test(event.key)) {
        return;
      }

      const state = stateRef.current;

      if (state.hasCleared || state.hasFailed) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      state.selected = Number(event.key);
      state.feedbackMs = FEEDBACK_DURATION_MS;

      if (Number(event.key) === state.puzzle.answer) {
        state.hasCleared = true;
        dispatchClear();
        return;
      }

      state.hasFailed = true;
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);

      state.lastTimestamp = timestamp;
      state.feedbackMs = Math.max(state.feedbackMs - deltaMs, 0);
      drawScene(context, state, imagesRef.current, canvasWidth, canvasHeight);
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
    };
  }, []);

  return canvasRef;
}
