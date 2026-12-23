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
  return Math.min(Math.floor(progress * SEGMENT_RESULTS.length), 3);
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
  const active = state.isHolding || state.result !== null;
  const index = getSegmentIndex(progress);
  const angle = (value: number) => Math.PI * (1 + value);
  const arc = (
    radius: number,
    thickness: number,
    color: string,
    from = 0,
    to = 1,
  ) => {
    c.beginPath();
    c.arc(0, 0, radius, angle(from), angle(to));
    c.strokeStyle = color;
    c.lineWidth = thickness;
    c.stroke();
  };

  c.save();
  c.shadowColor = "#160a31aa";
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  arc(134, 48, "#39203e");
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  arc(134, 43, "#ffe3a0");
  arc(134, 38, "#211838");
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "900 23px system-ui";
  SEGMENT_RESULTS.forEach((value, i) => {
    const target = value === 12;
    const selected = active && index === i;
    const mid = angle((i + 0.5) / SEGMENT_RESULTS.length);
    const start = i / SEGMENT_RESULTS.length + 0.004;
    const end = (i + 1) / SEGMENT_RESULTS.length - 0.004;
    if (target) {
      c.shadowColor = "#ffb700";
      c.shadowBlur = selected ? 26 : 10;
    }
    arc(
      134,
      32,
      target
        ? selected
          ? "#fff991"
          : "#ffb52b"
        : selected
          ? "#bb64fe"
          : "#483579",
      start,
      end,
    );
    c.shadowBlur = 0;
    arc(148, 3, target ? "#fffac1" : "#9982cf", start, end);
    c.fillStyle = target ? "#582500" : "#fff";
    c.fillText(String(value), 134 * Math.cos(mid), 134 * Math.sin(mid) + 1);
  });
  arc(103, 9, "#2a153e");
  if (progress > 0) arc(103, 5, "#58faff", 0, progress);
  c.rotate(angle(progress));
  c.fillStyle = "#fff";
  c.strokeStyle = "#30194c";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(121, 0);
  c.lineTo(95, -11);
  c.lineTo(95, 11);
  c.closePath();
  c.stroke();
  c.fill();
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
    getSegmentIndex(getGaugeProgress(state.gaugeElapsedMs)) === 3;
  c.fillStyle = ready ? "#ffdc54" : "#241538ed";
  c.beginPath();
  c.roundRect(-96, 73, 192, 36, 18);
  c.fill();
  c.font = "bold 17px system-ui";
  c.fillStyle = ready ? "#412023" : "white";
  c.fillText(
    ready ? "지금 떼세요!" : state.isHolding ? "12에서 떼세요" : "꾹 누르세요",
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
  drawGauge(context, state);
  if (state.result === null) {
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
