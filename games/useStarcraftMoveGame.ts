"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

type Point = Readonly<{
  x: number;
  y: number;
}>;

type Rect = Readonly<{
  height: number;
  width: number;
  x: number;
  y: number;
}>;

const BACKGROUND_HEIGHT = 1242;
const BACKGROUND_WIDTH = 2264;
const MIN_CANVAS_HEIGHT = 360;
const MIN_CANVAS_WIDTH = 640;
const MAX_DELTA_MS = 50;
const DRAGOON_WORLD_UNITS_PER_BEAT = 920;
const DRAGOON_FRAME_HEIGHT = 190;
const DRAGOON_HIT_RADIUS = 106;
const ARRIVAL_RADIUS = 44;
const MOVE_FRAME_MS = 118;
const DRAGOON_START = { x: 415, y: 785 } satisfies Point;
const MINERAL_TARGET = { x: 1875, y: 735 } satisfies Point;
const MINERAL_HOTSPOT = {
  height: 360,
  width: 520,
  x: 1658,
  y: 498,
} satisfies Rect;
const STARCRAFT_ASSETS = {
  background: "/games/starcraft/images/background.webp",
  idle: "/games/starcraft/images/idle.png",
  moving1: "/games/starcraft/images/moving-1.png",
  moving2: "/games/starcraft/images/moving-2.png",
  moving3: "/games/starcraft/images/moving-3.png",
} as const;
const MOVING_ASSET_KEYS = ["moving1", "moving2", "moving3"] as const;

type AssetKey = keyof typeof STARCRAFT_ASSETS;

type BackgroundLayout = Readonly<{
  height: number;
  scale: number;
  width: number;
  x: number;
  y: number;
}>;

type GameState = {
  dragoon: Point;
  frameElapsedMs: number;
  hasCleared: boolean;
  isSelected: boolean;
  lastTimestamp: number | null;
  moveTarget: Point | null;
};

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function createInitialState() {
  return {
    dragoon: DRAGOON_START,
    frameElapsedMs: 0,
    hasCleared: false,
    isSelected: false,
    lastTimestamp: null,
    moveTarget: null,
  } satisfies GameState;
}

function loadImages() {
  return (Object.keys(STARCRAFT_ASSETS) as AssetKey[]).reduce<
    Partial<Record<AssetKey, HTMLImageElement>>
  >((images, assetKey) => {
    const image = new Image();

    image.src = STARCRAFT_ASSETS[assetKey];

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

function getContainLayout(width: number, height: number) {
  const scale = Math.min(width / BACKGROUND_WIDTH, height / BACKGROUND_HEIGHT);
  const drawWidth = BACKGROUND_WIDTH * scale;
  const drawHeight = BACKGROUND_HEIGHT * scale;

  return {
    height: drawHeight,
    scale,
    width: drawWidth,
    x: (width - drawWidth) / 2,
    y: (height - drawHeight) / 2,
  } satisfies BackgroundLayout;
}

function getPointerPoint(
  canvas: HTMLCanvasElement,
  event: PointerEvent,
  width: number,
  height: number,
) {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: ((event.clientX - bounds.left) * width) / bounds.width,
    y: ((event.clientY - bounds.top) * height) / bounds.height,
  } satisfies Point;
}

function getWorldPoint(point: Point, layout: BackgroundLayout) {
  return {
    x: (point.x - layout.x) / layout.scale,
    y: (point.y - layout.y) / layout.scale,
  } satisfies Point;
}

function getCanvasPoint(point: Point, layout: BackgroundLayout) {
  return {
    x: layout.x + point.x * layout.scale,
    y: layout.y + point.y * layout.scale,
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

function getDistance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function playMoveVoice() {
  bgmLibrary.playSoundEffect("starcraftMove").catch((error: unknown) => {
    console.error(error);
  });
}

function drawFallbackBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const gradient = context.createLinearGradient(0, 0, width, height);

  gradient.addColorStop(0, "#17210f");
  gradient.addColorStop(0.58, "#2f421d");
  gradient.addColorStop(1, "#1b120c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawSelectionCircle(
  context: CanvasRenderingContext2D,
  dragoon: Point,
  layout: BackgroundLayout,
) {
  const center = getCanvasPoint({ x: dragoon.x, y: dragoon.y - 16 }, layout);

  context.save();
  context.lineWidth = Math.max(2, 4 * layout.scale);
  context.strokeStyle = "#58ff56";
  context.shadowBlur = 12 * layout.scale;
  context.shadowColor = "rgba(88, 255, 86, 0.75)";
  context.beginPath();
  context.ellipse(
    center.x,
    center.y,
    78 * layout.scale,
    32 * layout.scale,
    0,
    0,
    Math.PI * 2,
  );
  context.stroke();
  context.restore();
}

function drawBeacon(c: CanvasRenderingContext2D, state: GameState) {
  const target = state.isSelected ? MINERAL_TARGET : state.dragoon;
  const pulse = Math.sin(state.frameElapsedMs / 120);
  c.save();
  c.translate(target.x, target.y - (state.isSelected ? 288 : 235) + pulse * 9);
  c.lineJoin = "round";
  c.textAlign = "center";
  c.font = "bold 36px sans-serif";
  c.lineWidth = 8;
  c.strokeStyle = "#071205";
  c.fillStyle = "#b4ff69";
  const label = state.isSelected ? "미네랄 이동" : "드라군 선택";
  c.strokeText(label, 0, -56);
  c.fillText(label, 0, -56);
  for (const y of [-35, -9]) {
    c.beginPath();
    c.moveTo(-30, y);
    c.lineTo(0, y + 14);
    c.lineTo(30, y);
    c.lineTo(0, y + 34);
    c.closePath();
    c.stroke();
    c.fill();
  }
  c.restore();
}

function drawConsole(
  c: CanvasRenderingContext2D,
  state: GameState,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
) {
  const metal = c.createLinearGradient(0, 948, 0, 1242);
  for (const [offset, color] of [
    [0, "#fff4ae"],
    [0.035, "#b08a47"],
    [0.08, "#584423"],
    [0.2, "#b88c45"],
    [0.65, "#67502a"],
    [0.89, "#382613"],
    [1, "#ab864c"],
  ] as const)
    metal.addColorStop(offset, color);
  function frame(
    x: number,
    y: number,
    w: number,
    h: number,
    cut: number,
    fill: string | CanvasGradient,
    edge: string,
  ) {
    c.beginPath();
    c.moveTo(x + cut, y);
    c.lineTo(x + w - cut, y);
    c.lineTo(x + w, y + cut);
    c.lineTo(x + w, y + h - cut);
    c.lineTo(x + w - cut, y + h);
    c.lineTo(x + cut, y + h);
    c.lineTo(x, y + h - cut);
    c.lineTo(x, y + cut);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = edge;
    c.lineWidth = 4;
    c.stroke();
  }
  frame(-20, 966, 2304, 310, 50, metal, "#211707");
  for (const [x, w] of [
    [14, 530],
    [552, 1020],
    [1580, 670],
  ]) {
    frame(x, 948, w, 299, 48, metal, "#201709");
    frame(x + 22, 972, w - 44, 250, 34, "#231b0d", "#efcb7d");
    frame(x + 32, 982, w - 64, 230, 28, "#06131a", "#735e39");
  }

  // Use the same world coordinates for the terrain and both radar blips.
  c.save();
  c.beginPath();
  c.rect(64, 996, 430, 202);
  c.clip();
  if (isImageReady(images.background)) {
    c.drawImage(
      images.background,
      0,
      0,
      BACKGROUND_WIDTH,
      966,
      64,
      996,
      430,
      202,
    );
  }
  c.fillStyle = "#00384455";
  c.fillRect(64, 996, 430, 202);
  c.strokeStyle = "#acfdf9";
  c.lineWidth = 2;
  c.strokeRect(68, 1000, 422, 194);
  for (const p of [MINERAL_TARGET, state.dragoon]) {
    c.fillStyle = p === MINERAL_TARGET ? "#4adaff" : "#69ff42";
    c.fillRect(
      64 + (p.x * 430) / BACKGROUND_WIDTH - 8,
      996 + (p.y * 202) / 966 - 8,
      16,
      16,
    );
  }
  c.restore();

  const selected = state.isSelected;
  c.save();
  c.translate(730, 1097);
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = selected ? "#2a959b" : "#204351";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 110 - i * 16, 94 - i * 14, 0, 0, 2 * Math.PI);
    c.stroke();
  }
  if (isImageReady(images.idle)) {
    c.globalAlpha = selected ? 1 : 0.52;
    c.drawImage(images.idle, -73, -98, 146, 196);
  }
  c.restore();
  c.fillStyle = "#243f46";
  for (let y = 992; y < 1208; y += 8) c.fillRect(620, y, 220, 2);
  c.font = "bold 40px sans-serif";
  c.fillStyle = selected ? "#f6edc3" : "#a0b9bc";
  c.fillText("프로토스 드라군", 875, 1042);
  c.font = "bold 30px monospace";
  for (const [y, color, value] of [
    [1092, "#56baff", 80],
    [1151, "#68fb78", 100],
  ] as const) {
    c.fillStyle = selected ? color : "#385057";
    for (let i = 0; i < 20; i++) c.fillRect(878 + i * 22, y - 19, 18, 23);
    c.fillText(selected ? `${value}/${value}` : "— / —", 1350, y + 2);
  }
  const moving = !!state.moveTarget;
  const status = state.hasCleared
    ? "이동 완료"
    : moving
      ? "이동 중"
      : selected
        ? "미네랄 클릭"
        : "유닛 선택";
  c.font = "bold 30px sans-serif";
  c.fillStyle = "#72bec8";
  c.fillText("명령", 1800, 1060);
  c.font = "bold 45px sans-serif";
  c.fillStyle = "#aeff76";
  c.fillText(status, 1800, 1130);
  frame(1652, 1035, 116, 116, 18, "#0e3028", "#74985b");
  c.beginPath();
  c.moveTo(1674, 1056);
  c.lineTo(1749, 1089);
  c.lineTo(1716, 1099);
  c.lineTo(1709, 1132);
  c.closePath();
  c.fillStyle = "#a7ff77";
  c.fill();
  for (let i = 0; i < 5; i++) {
    c.fillStyle =
      moving && Math.floor(state.frameElapsedMs / 85) % 5 === i
        ? "#baff80"
        : "#286064";
    c.fillRect(2110 + i * 13, 1042, 7, 94);
  }
}

function drawMoveMarker(
  context: CanvasRenderingContext2D,
  frameElapsedMs: number,
  layout: BackgroundLayout,
) {
  const center = getCanvasPoint(MINERAL_TARGET, layout);
  const pulse = 0.6 + 0.4 * Math.sin(frameElapsedMs / 90);

  context.save();
  context.strokeStyle = `rgba(88, 255, 86, ${0.55 + pulse * 0.25})`;
  context.lineWidth = Math.max(2, 4 * layout.scale);
  context.shadowBlur = 12 * layout.scale;
  context.shadowColor = "rgba(88, 255, 86, 0.55)";
  context.beginPath();
  context.moveTo(center.x - 30 * layout.scale, center.y);
  context.lineTo(center.x - 8 * layout.scale, center.y);
  context.moveTo(center.x + 8 * layout.scale, center.y);
  context.lineTo(center.x + 30 * layout.scale, center.y);
  context.moveTo(center.x, center.y - 30 * layout.scale);
  context.lineTo(center.x, center.y - 8 * layout.scale);
  context.moveTo(center.x, center.y + 8 * layout.scale);
  context.lineTo(center.x, center.y + 30 * layout.scale);
  context.stroke();
  context.restore();
}

function drawDragoonFallback(
  context: CanvasRenderingContext2D,
  dragoon: Point,
  layout: BackgroundLayout,
) {
  const center = getCanvasPoint(dragoon, layout);
  const width = 118 * layout.scale;
  const height = 148 * layout.scale;

  context.save();
  context.translate(center.x, center.y - height * 0.55);
  context.fillStyle = "#d6b95c";
  context.strokeStyle = "#323642";
  context.lineWidth = Math.max(2, 4 * layout.scale);
  context.beginPath();
  context.ellipse(0, 0, width * 0.36, height * 0.34, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = "#e9d47f";
  context.fillRect(-width * 0.13, -height * 0.36, width * 0.26, height * 0.5);
  context.fillStyle = "#151923";
  context.fillRect(-width * 0.07, -height * 0.26, width * 0.14, height * 0.32);
  context.restore();
}

function drawDragoon(
  context: CanvasRenderingContext2D,
  state: GameState,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
  layout: BackgroundLayout,
) {
  const isMoving = state.moveTarget !== null;
  const assetKey = isMoving
    ? MOVING_ASSET_KEYS[
        Math.floor(state.frameElapsedMs / MOVE_FRAME_MS) %
          MOVING_ASSET_KEYS.length
      ]
    : "idle";
  const image = images[assetKey];

  if (!isImageReady(image)) {
    drawDragoonFallback(context, state.dragoon, layout);
    return;
  }

  const bottomCenter = getCanvasPoint(state.dragoon, layout);
  const drawHeight = DRAGOON_FRAME_HEIGHT * layout.scale;
  const drawWidth = drawHeight * (image.naturalWidth / image.naturalHeight);

  context.drawImage(
    image,
    bottomCenter.x - drawWidth / 2,
    bottomCenter.y - drawHeight,
    drawWidth,
    drawHeight,
  );
}

function drawScene(
  context: CanvasRenderingContext2D,
  state: GameState,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
  layout: BackgroundLayout,
  width: number,
  height: number,
) {
  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);

  if (isImageReady(images.background)) {
    context.drawImage(
      images.background,
      layout.x,
      layout.y,
      layout.width,
      layout.height,
    );
  } else {
    drawFallbackBackground(context, width, height);
  }

  if (state.isSelected) {
    drawSelectionCircle(context, state.dragoon, layout);
  }

  if (state.moveTarget !== null) {
    drawMoveMarker(context, state.frameElapsedMs, layout);
  }

  drawDragoon(context, state, images, layout);
  context.save();
  context.translate(layout.x, layout.y);
  context.scale(layout.scale, layout.scale);
  if (!state.moveTarget && !state.hasCleared) drawBeacon(context, state);
  if (state.isSelected) {
    context.fillStyle = "#071014";
    context.fillRect(state.dragoon.x - 71, state.dragoon.y + 26, 142, 24);
    for (let i = 0; i < 14; i++) {
      const x = state.dragoon.x - 69 + i * 10;
      context.fillStyle = "#52acff";
      context.fillRect(x, state.dragoon.y + 28, 8, 9);
      context.fillStyle = "#60ff48";
      context.fillRect(x, state.dragoon.y + 39, 8, 9);
    }
  }
  drawConsole(context, state, images);
  context.restore();
}

function updateMovement(
  state: GameState,
  beatDurationMs: number,
  deltaMs: number,
) {
  if (state.hasCleared || state.moveTarget === null) {
    return;
  }

  const distance = getDistance(state.dragoon, state.moveTarget);

  if (distance <= ARRIVAL_RADIUS) {
    state.dragoon = state.moveTarget;
    state.moveTarget = null;
    state.hasCleared = true;
    dispatchClear();
    return;
  }

  const speed = DRAGOON_WORLD_UNITS_PER_BEAT / beatDurationMs;
  const step = Math.min(distance, speed * deltaMs);
  const progress = step / distance;

  state.dragoon = {
    x: state.dragoon.x + (state.moveTarget.x - state.dragoon.x) * progress,
    y: state.dragoon.y + (state.moveTarget.y - state.dragoon.y) * progress,
  };
}

export function useStarcraftMoveGameCanvas({
  beatDurationMs,
}: Readonly<{ beatDurationMs: number }>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<AssetKey, HTMLImageElement>>>({});
  const layoutRef = useRef<BackgroundLayout>(
    getContainLayout(MIN_CANVAS_WIDTH, MIN_CANVAS_HEIGHT),
  );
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

    let animationFrame = 0;
    let canvasHeight = MIN_CANVAS_HEIGHT;
    let canvasWidth = MIN_CANVAS_WIDTH;
    const pixelRatio = window.devicePixelRatio || 1;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvasWidth = Math.max(bounds.width, MIN_CANVAS_WIDTH);
      canvasHeight = Math.max(bounds.height, MIN_CANVAS_HEIGHT);
      canvas.width = Math.floor(canvasWidth * pixelRatio);
      canvas.height = Math.floor(canvasHeight * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      layoutRef.current = getContainLayout(canvasWidth, canvasHeight);
    };

    const handlePointerDown = (event: PointerEvent) => {
      const state = stateRef.current;

      if (state.hasCleared) {
        return;
      }

      const layout = layoutRef.current;
      const worldPoint = getWorldPoint(
        getPointerPoint(canvas, event, canvasWidth, canvasHeight),
        layout,
      );

      if (
        (getDistance(worldPoint, state.dragoon) <= DRAGOON_HIT_RADIUS ||
          isPointInRect(worldPoint, {
            x: state.dragoon.x - 72,
            y: state.dragoon.y - DRAGOON_FRAME_HEIGHT,
            width: 144,
            height: DRAGOON_FRAME_HEIGHT,
          })) &&
        state.moveTarget === null
      ) {
        event.preventDefault();
        state.isSelected = true;
        return;
      }

      if (!state.isSelected || !isPointInRect(worldPoint, MINERAL_HOTSPOT)) {
        return;
      }

      event.preventDefault();
      state.moveTarget = MINERAL_TARGET;
      playMoveVoice();
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);

      state.lastTimestamp = timestamp;
      state.frameElapsedMs += deltaMs;
      updateMovement(state, beatDurationMs, deltaMs);
      drawScene(
        context,
        state,
        imagesRef.current,
        layoutRef.current,
        canvasWidth,
        canvasHeight,
      );
      animationFrame = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("pointerdown", handlePointerDown);
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      canvas.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [beatDurationMs]);

  return canvasRef;
}
