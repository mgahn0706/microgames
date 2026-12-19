"use client";

import { gameClock } from "@/lib/gameClock";
import { paintFactory } from "./poppyFactory";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const POPPY_PLAYTIME_IMAGES = {
  background: "/games/poppy-playtime/images/background.webp",
  hand: "/games/poppy-playtime/images/hand.png",
  scanner: "/games/poppy-playtime/images/hand-scanner.webp",
} as const;

const CANVAS_HEIGHT = 941;
const CANVAS_WIDTH = 1672;
const DEFAULT_BEAT_DURATION_MS = 500;
const HAND_EXTEND_MS = 210;
const MAX_DELTA_MS = 48;
const MIN_CANVAS_HEIGHT = 360;
const MIN_CANVAS_WIDTH = 640;
const SCAN_DURATION_MS = 1180;
const SCAN_SOUND_INTERVAL_MS = 250;
type PoppyPlaytimeImages = Record<
  keyof typeof POPPY_PLAYTIME_IMAGES,
  HTMLImageElement
>;
type DrawLayout = Readonly<{
  offsetX: number;
  offsetY: number;
  scale: number;
}>;
type GameState = {
  elapsedMs: number;
  hasCleared: boolean;
  isHolding: boolean;
  lastScanSoundMs: number;
  lastTimestamp: number | null;
  pointerId: number | null;
  scanMs: number;
  snapMs: number;
};

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function createImage(src: string) {
  const image = new Image();

  image.src = src;

  return image;
}

function createInitialState() {
  return {
    elapsedMs: 0,
    hasCleared: false,
    isHolding: false,
    lastScanSoundMs: -SCAN_SOUND_INTERVAL_MS,
    lastTimestamp: null,
    pointerId: null,
    scanMs: 0,
    snapMs: 0,
  } satisfies GameState;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getBeatDurationMs(canvas: HTMLCanvasElement) {
  const rawDuration = window
    .getComputedStyle(canvas)
    .getPropertyValue("--game-rhythm-duration")
    .trim();
  const parsedDuration = Number.parseFloat(rawDuration);

  return Number.isFinite(parsedDuration) && parsedDuration > 0
    ? parsedDuration
    : DEFAULT_BEAT_DURATION_MS;
}

function getDrawLayout(width: number, height: number) {
  const scale = Math.min(width / CANVAS_WIDTH, height / CANVAS_HEIGHT);

  return {
    offsetX: (width - CANVAS_WIDTH * scale) / 2,
    offsetY: (height - CANVAS_HEIGHT * scale) / 2,
    scale,
  } satisfies DrawLayout;
}

function getScanProgress(state: GameState) {
  return clamp(state.scanMs / SCAN_DURATION_MS, 0, 1);
}

function easeOutBack(value: number) {
  const c1 = 1.7;
  const c3 = c1 + 1;

  return 1 + c3 * (value - 1) ** 3 + c1 * (value - 1) ** 2;
}

function getHandExtendProgress(state: GameState) {
  if (state.hasCleared) {
    return 1;
  }

  if (!state.isHolding) {
    return 0;
  }

  return easeOutBack(clamp(state.snapMs / HAND_EXTEND_MS, 0, 1));
}

function interpolate(start: number, end: number, progress: number) {
  return start + (end - start) * progress;
}

function playScanSound() {
  bgmLibrary
    .playSoundEffect("poppyPlaytimeScanning")
    .catch((error: unknown) => {
      console.error(error);
    });
}

function playHandExtendedSound() {
  bgmLibrary
    .playSoundEffect("poppyPlaytimeHandExtended")
    .catch((error: unknown) => {
      console.error(error);
    });
}

function drawGlove(
  c: CanvasRenderingContext2D,
  hand: HTMLImageElement,
  state: GameState,
) {
  if (!hand.naturalWidth) return;
  const t = getHandExtendProgress(state);
  const idle = 1 - Math.min(t, 1);
  const x = interpolate(252, 735, t);
  const y =
    interpolate(614, 430, t) + idle * Math.sin(state.elapsedMs / 300) * 6;
  const w = interpolate(324, 188, t);
  const h = w * 1.27;
  c.save();
  // Dim the printed palm as the glove reaches the glass.
  c.globalAlpha = clamp(t, 0, 1);
  const glass = c.createRadialGradient(836, 551, 16, 836, 551, 176);
  glass.addColorStop(0, "#1652a0");
  glass.addColorStop(1, "#090f23");
  c.fillStyle = glass;
  c.beginPath();
  c.roundRect(706, 418, 260, 262, 13);
  c.fill();
  c.globalAlpha = 1;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(180, 1010);
  c.quadraticCurveTo(396, 998 - t * 240, x + w * 0.26, y + h * 0.87);
  for (const [width, color] of [
    [32, "#070b11"],
    [23, "#303a46"],
    [8, "#516071"],
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  c.translate(x + w / 2, y + h / 2);
  c.rotate(idle * 0.21);
  c.shadowColor = "#000a";
  c.shadowBlur = 16;
  c.shadowOffsetY = 10;
  c.drawImage(hand, -w / 2, -h / 2, w, h);
  c.restore();
}

function drawScan(c: CanvasRenderingContext2D, state: GameState) {
  const progress = getScanProgress(state);
  const color = state.hasCleared ? "#73ffad" : "#72eaff";
  c.save();
  c.fillStyle = "#071329";
  c.fillRect(713, 311, 246, 46);
  for (let i = 0; i < 6; i++) {
    const x = 718 + i * 40;
    c.fillStyle = "#193254";
    c.fillRect(x, 316, 36, 36);
    c.shadowColor = color;
    c.shadowBlur = 14;
    c.fillStyle = color;
    c.fillRect(x, 316, 36 * clamp(progress * 6 - i, 0, 1), 36);
    c.shadowBlur = 0;
  }
  if (state.isHolding || state.hasCleared) {
    const y = 418 + progress * 261;
    c.globalCompositeOperation = "lighter";
    const glow = c.createLinearGradient(0, y - 85, 0, y);
    glow.addColorStop(0, color + "00");
    glow.addColorStop(1, color + "66");
    c.fillStyle = state.hasCleared ? "#38ec7b45" : glow;
    c.fillRect(707, 418, 258, y - 418);
    c.shadowBlur = 18;
    c.shadowColor = color;
    c.fillStyle = color;
    c.fillRect(707, y, 258, 4);
  }
  c.restore();
}

function drawRoundTimer(
  context: CanvasRenderingContext2D,
  remainingRatio: number,
) {
  context.save();
  context.fillStyle = "rgba(255, 255, 255, 0.24)";
  context.fillRect(510, 893, 652, 7);
  context.fillStyle = "rgba(255, 255, 255, 0.82)";
  context.fillRect(510, 893, 652 * remainingRatio, 7);
  context.restore();
}

function drawScene(
  context: CanvasRenderingContext2D,
  images: PoppyPlaytimeImages,
  factory: HTMLCanvasElement,
  state: GameState,
  width: number,
  height: number,
  remainingRatio: number,
) {
  context.fillStyle = "#111827";
  context.fillRect(0, 0, width, height);

  const layout = getDrawLayout(width, height);

  context.save();
  context.translate(layout.offsetX, layout.offsetY);
  context.scale(layout.scale, layout.scale);

  if (factory.width) context.drawImage(factory, 0, 0);
  drawGlove(context, images.hand, state);
  drawScan(context, state);
  drawRoundTimer(context, remainingRatio);

  context.restore();
}

export function usePoppyPlaytimeGameCanvas(gameBeatCount: number) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialState());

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
    let beatDurationMs = getBeatDurationMs(canvas);
    let canvasHeight = MIN_CANVAS_HEIGHT;
    let canvasWidth = MIN_CANVAS_WIDTH;
    const pixelRatio = window.devicePixelRatio || 1;
    const images = {
      background: createImage(POPPY_PLAYTIME_IMAGES.background),
      hand: createImage(POPPY_PLAYTIME_IMAGES.hand),
      scanner: createImage(POPPY_PLAYTIME_IMAGES.scanner),
    } satisfies PoppyPlaytimeImages;

    const factory = document.createElement("canvas");
    factory.width = 0;
    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvasWidth = Math.max(bounds.width, MIN_CANVAS_WIDTH);
      canvasHeight = Math.max(bounds.height, MIN_CANVAS_HEIGHT);
      canvas.width = Math.floor(canvasWidth * pixelRatio);
      canvas.height = Math.floor(canvasHeight * pixelRatio);
      beatDurationMs = getBeatDurationMs(canvas);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const stopScan = (event: PointerEvent) => {
      const state = stateRef.current;

      if (state.pointerId !== event.pointerId || state.hasCleared) {
        return;
      }

      state.isHolding = false;
      state.pointerId = null;
      state.scanMs = 0;
      state.snapMs = 0;
      state.lastScanSoundMs = -SCAN_SOUND_INTERVAL_MS;
    };

    const handlePointerDown = (event: PointerEvent) => {
      const state = stateRef.current;

      if (state.hasCleared) {
        return;
      }

      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      state.isHolding = true;
      state.pointerId = event.pointerId;
      state.scanMs = 0;
      state.snapMs = 0;
      state.lastScanSoundMs = -SCAN_SOUND_INTERVAL_MS;
      playHandExtendedSound();
      playScanSound();
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const phaseDurationMs = gameBeatCount * beatDurationMs;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);

      state.lastTimestamp = timestamp;
      state.elapsedMs += deltaMs;

      if (state.isHolding && !state.hasCleared) {
        state.snapMs += deltaMs;
        state.scanMs += deltaMs;

        if (state.scanMs - state.lastScanSoundMs >= SCAN_SOUND_INTERVAL_MS) {
          state.lastScanSoundMs = state.scanMs;
          playScanSound();
        }

        if (state.scanMs >= SCAN_DURATION_MS) {
          state.hasCleared = true;
          state.isHolding = false;
          state.pointerId = null;
          dispatchClear();
        }
      }

      if (
        !factory.width &&
        images.background.complete &&
        images.scanner.complete &&
        images.background.naturalWidth &&
        images.scanner.naturalWidth
      ) {
        factory.width = CANVAS_WIDTH;
        factory.height = CANVAS_HEIGHT;
        const layer = factory.getContext("2d");
        if (layer) paintFactory(layer, images.background, images.scanner);
      }
      drawScene(
        context,
        images,
        factory,
        state,
        canvasWidth,
        canvasHeight,
        clamp((phaseDurationMs - state.elapsedMs) / phaseDurationMs, 0, 1),
      );
      animationFrame = gameClock.requestAnimationFrame(render);
    };

    stateRef.current = createInitialState();
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointerup", stopScan);
    canvas.addEventListener("pointercancel", stopScan);
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointerup", stopScan);
      canvas.removeEventListener("pointercancel", stopScan);
    };
  }, [gameBeatCount]);

  return canvasRef;
}
