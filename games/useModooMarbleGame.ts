"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const MIN_CANVAS_HEIGHT = 1;
const MIN_CANVAS_WIDTH = 1;
const MAX_DELTA_MS = 50;
const DEFAULT_BEAT_DURATION_MS = 500;
const GAUGE_CYCLE_MS = 1180;
const RESULT_POPUP_DELAY_MS = 620;
const SEGMENT_RESULTS = [2, 7, 9, 12] as const;
const MODOO_MARBLE_ASSETS = {
  background: "/games/modoo-marble/images/background.webp",
  buttonIdle: "/games/modoo-marble/images/roll-button-idle.webp",
  buttonPressed: "/games/modoo-marble/images/roll-button-pressed.webp",
} as const;

type AssetKey = keyof typeof MODOO_MARBLE_ASSETS;

type BackgroundLayout = Readonly<{
  height: number;
  scale: number;
  width: number;
  x: number;
  y: number;
}>;

type Rect = Readonly<{
  height: number;
  width: number;
  x: number;
  y: number;
}>;

type Point = Readonly<{
  x: number;
  y: number;
}>;

type GameState = {
  gaugeElapsedMs: number;
  hasResolved: boolean;
  isHolding: boolean;
  lastTimestamp: number | null;
  result: (typeof SEGMENT_RESULTS)[number] | null;
  resultAtMs: number;
};

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function dispatchFailure() {
  window.dispatchEvent(new CustomEvent(MICROGAME_FAILURE_EVENT));
}

function getCoverLayout(
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;

  return {
    height: drawHeight,
    scale,
    width: drawWidth,
    x: (width - drawWidth) / 2,
    y: (height - drawHeight) / 2,
  } satisfies BackgroundLayout;
}

function getPointerPoint(canvas: HTMLCanvasElement, event: PointerEvent) {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  } satisfies Point;
}

function isPointInRect(point: Point, rect: Rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function getButtonRect(width: number, height: number) {
  const scale = Math.min(width / 370, height / 540, 2);
  return {
    x: width / 2 - 82 * scale,
    y: height * 0.59 - 72 * scale,
    width: 164 * scale,
    height: 141 * scale,
  } satisfies Rect;
}

function getGaugeProgress(elapsedMs: number) {
  const phase = (elapsedMs % GAUGE_CYCLE_MS) / GAUGE_CYCLE_MS;

  return phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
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

function getSpeedScale(beatDurationMs: number) {
  return DEFAULT_BEAT_DURATION_MS / beatDurationMs;
}

function getSegmentIndex(progress: number) {
  return Math.min(
    Math.floor(progress * SEGMENT_RESULTS.length),
    SEGMENT_RESULTS.length - 1,
  );
}

function createInitialState() {
  return {
    gaugeElapsedMs: 0,
    hasResolved: false,
    isHolding: false,
    lastTimestamp: null,
    result: null,
    resultAtMs: 0,
  } satisfies GameState;
}

function loadImages() {
  return (Object.keys(MODOO_MARBLE_ASSETS) as AssetKey[]).reduce<
    Partial<Record<AssetKey, HTMLImageElement>>
  >((images, assetKey) => {
    const image = new Image();

    image.src = MODOO_MARBLE_ASSETS[assetKey];

    return {
      ...images,
      [assetKey]: image,
    };
  }, {});
}

function isImageReady(
  image: HTMLImageElement | undefined,
): image is HTMLImageElement {
  return Boolean(image?.complete && image.naturalWidth > 0);
}

function drawBackground(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  width: number,
  height: number,
) {
  if (isImageReady(image)) {
    const layout = getCoverLayout(image, width, height);

    context.drawImage(image, layout.x, layout.y, layout.width, layout.height);
    return;
  }

  const gradient = context.createLinearGradient(0, 0, width, height);

  gradient.addColorStop(0, "#261343");
  gradient.addColorStop(0.52, "#4f246c");
  gradient.addColorStop(1, "#160c2a");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawGauge(c: CanvasRenderingContext2D, state: GameState) {
  const progress = getGaugeProgress(state.gaugeElapsedMs);
  const targetStart = 1 - 1 / SEGMENT_RESULTS.length;
  const ready = progress >= targetStart;
  const angle = (value: number) => Math.PI * (1 + value);
  const arc = (
    thickness: number,
    color: string | CanvasGradient,
    from = 0,
    to = 1,
    radius = 131,
  ) => {
    c.beginPath();
    c.arc(0, 0, radius, angle(from), angle(to));
    c.strokeStyle = color;
    c.lineWidth = thickness;
    c.stroke();
  };

  c.save();
  c.shadowColor = "#160a31aa";
  c.shadowBlur = 12;
  c.shadowOffsetY = 5;
  arc(37, "#30152f");
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  arc(33, "#ffe3a0");
  arc(28, "#241433");
  arc(22, "#4b3371");
  arc(22, "#98561b", targetStart);
  if (progress > 0) {
    const fill = c.createLinearGradient(-131, 0, 131, 0);
    fill.addColorStop(0, "#43ebff");
    fill.addColorStop(0.48, "#9572ff");
    fill.addColorStop(0.85, "#ff62c7");
    fill.addColorStop(1, "#ffb52b");
    c.shadowColor = ready ? "#ffae00" : "#ad5fff";
    c.shadowBlur = ready ? 16 : 6;
    arc(22, fill, 0, progress);
    if (ready) arc(22, "#ffda38", targetStart, progress);
    c.shadowBlur = 0;
  }
  arc(3, "#ffffff54", 0, 1, 139);
  arc(22, "#ffefab", targetStart - 0.004, targetStart);
  if (state.isHolding) {
    c.rotate(angle(progress));
    c.shadowColor = "#fff";
    c.shadowBlur = 8;
    c.fillStyle = "#fff";
    c.fillRect(119, -2, 24, 4);
  }
  c.restore();
}

function drawButton(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  state: GameState,
) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.shadowColor = "#48114e99";
  c.shadowBlur = 12;
  if (isImageReady(image)) {
    // Crop the transparent margins so the visible button matches its hit area.
    c.drawImage(
      image,
      image.naturalWidth * 0.24,
      image.naturalHeight * 0.17,
      image.naturalWidth * 0.52,
      image.naturalHeight * 0.67,
      -82,
      -72,
      164,
      141,
    );
  } else {
    c.fillStyle = "#e139be";
    c.beginPath();
    c.ellipse(0, 0, 80, 65, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "white";
    c.font = "900 30px system-ui";
    c.fillText("ROLL", 0, 0);
  }
  c.shadowBlur = 0;
  const ready =
    state.isHolding &&
    SEGMENT_RESULTS[getSegmentIndex(getGaugeProgress(state.gaugeElapsedMs))] ===
      12;
  c.fillStyle = ready ? "#ffdc54" : "#241538ed";
  c.beginPath();
  c.roundRect(-96, 73, 192, 36, 18);
  c.fill();
  c.font = "bold 17px system-ui";
  c.fillStyle = ready ? "#412023" : "white";
  c.fillText(
    ready
      ? "지금 떼세요!"
      : state.isHolding
        ? "금색에서 떼세요"
        : "꾹 누르세요",
    0,
    91,
  );
  c.restore();
}

const PIPS = [
  [[0, 0]],
  [
    [-1, -1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
] as const;

function drawDiceResult(
  c: CanvasRenderingContext2D,
  result: number,
  elapsed: number,
) {
  const t = Math.min(1, elapsed / 190);
  const bounce = Math.sin(t * Math.PI);
  const success = result === 12;
  c.save();
  c.translate(0, -bounce * 24);
  const left = Math.floor(result / 2);
  [left, result - left].forEach((value, i) => {
    c.save();
    const side = i === 0 ? -1 : 1;
    c.translate(side * 41, -4);
    c.rotate(side * (0.13 + (1 - t) * Math.PI));
    c.fillStyle = success ? "#bb620c" : "#513981";
    c.beginPath();
    c.roundRect(-35, -28, 70, 70, 14);
    c.fill();
    c.fillStyle = success ? "#ffdf61" : "#fff";
    c.beginPath();
    c.roundRect(-35, -35, 70, 70, 14);
    c.fill();
    c.fillStyle = success ? "#8c3404" : "#392058";
    for (const [x, y] of PIPS[value - 1]) {
      c.beginPath();
      c.arc(x * 19, y * 19, 6, 0, 2 * Math.PI);
      c.fill();
    }
    c.restore();
  });
  c.font = "900 52px system-ui";
  c.textAlign = "center";
  c.lineWidth = 9;
  c.lineJoin = "round";
  c.strokeStyle = "#321749";
  c.strokeText(String(result), 0, 97);
  c.fillStyle = success ? "#ffdf61" : "#fff";
  c.fillText(String(result), 0, 97);
  c.restore();
}

function drawScene(
  context: CanvasRenderingContext2D,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
  state: GameState,
  width: number,
  height: number,
) {
  drawBackground(context, images.background, width, height);
  const rect = getButtonRect(width, height);
  const scale = rect.width / 164;
  context.save();
  context.translate(width / 2, rect.y + 72 * scale);
  context.scale(scale, scale);
  if (state.result === null) {
    drawGauge(context, state);
    drawButton(
      context,
      state.isHolding ? images.buttonPressed : images.buttonIdle,
      state,
    );
  } else {
    drawDiceResult(context, state.result, gameClock.now() - state.resultAtMs);
  }
  context.restore();
}

function playDiceRollSound() {
  bgmLibrary.playSoundEffect("modooDiceRoll").catch((error: unknown) => {
    console.error(error);
  });
}

export function useModooMarbleGameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const imagesRef = useRef<Partial<Record<AssetKey, HTMLImageElement>>>({});
  const stateRef = useRef<GameState>(createInitialState());

  useEffect(() => {
    imagesRef.current = loadImages();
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

    let canvasWidth = MIN_CANVAS_WIDTH;
    let canvasHeight = MIN_CANVAS_HEIGHT;
    let beatDurationMs = getBeatDurationMs(canvas);

    const resizeCanvas = () => {
      const width = Math.max(window.innerWidth, MIN_CANVAS_WIDTH);
      const height = Math.max(window.innerHeight, MIN_CANVAS_HEIGHT);
      const pixelRatio = window.devicePixelRatio || 1;

      canvasWidth = width;
      canvasHeight = height;
      beatDurationMs = getBeatDurationMs(canvas);
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const resolveResult = (result: (typeof SEGMENT_RESULTS)[number]) => {
      if (stateRef.current.hasResolved) {
        return;
      }

      stateRef.current = {
        ...stateRef.current,
        hasResolved: true,
      };

      if (result === 12) {
        dispatchClear();
        return;
      }

      dispatchFailure();
    };

    const releaseGauge = () => {
      const state = stateRef.current;

      if (!state.isHolding || state.hasResolved || state.result !== null) {
        return;
      }

      const progress = getGaugeProgress(state.gaugeElapsedMs);
      const segmentIndex = getSegmentIndex(progress);
      const result = SEGMENT_RESULTS[segmentIndex];

      stateRef.current = {
        ...state,
        isHolding: false,
        result,
        resultAtMs: gameClock.now(),
      };
      playDiceRollSound();
      timeoutRef.current = gameClock.setTimeout(() => {
        resolveResult(result);
      }, RESULT_POPUP_DELAY_MS);
    };

    const handlePointerDown = (event: PointerEvent) => {
      const state = stateRef.current;

      if (state.hasResolved || state.result !== null) {
        return;
      }

      const point = getPointerPoint(canvas, event);

      if (!isPointInRect(point, getButtonRect(canvasWidth, canvasHeight))) {
        return;
      }

      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      stateRef.current = {
        ...state,
        gaugeElapsedMs: 0,
        isHolding: true,
      };
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);
      const gaugeDeltaMs = deltaMs * getSpeedScale(beatDurationMs);

      stateRef.current = {
        ...state,
        gaugeElapsedMs: state.isHolding
          ? state.gaugeElapsedMs + gaugeDeltaMs
          : state.gaugeElapsedMs,
        lastTimestamp: timestamp,
      };
      drawScene(
        context,
        imagesRef.current,
        stateRef.current,
        canvasWidth,
        canvasHeight,
      );
      frameRef.current = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });
    canvas.addEventListener("pointerup", releaseGauge);
    canvas.addEventListener("pointercancel", releaseGauge);
    frameRef.current = gameClock.requestAnimationFrame(render);

    return () => {
      if (frameRef.current !== null) {
        gameClock.cancelAnimationFrame(frameRef.current);
      }

      if (timeoutRef.current !== null) {
        gameClock.clearTimeout(timeoutRef.current);
      }

      window.removeEventListener("resize", resizeCanvas);
      canvas.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      canvas.removeEventListener("pointerup", releaseGauge);
      canvas.removeEventListener("pointercancel", releaseGauge);
    };
  }, []);

  return canvasRef;
}
