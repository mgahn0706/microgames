"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const BUBBLE_ASSETS = {
  blue: "/games/bubble-shooter/images/blue.webp",
  green: "/games/bubble-shooter/images/green.webp",
  purple: "/games/bubble-shooter/images/purple.webp",
  red: "/games/bubble-shooter/images/red.png",
  yellow: "/games/bubble-shooter/images/yellow.png",
} as const;
const AIM_MAX_RADIANS = 0.69;
const AIM_SWEEP_SECONDS = 4.8;
const BUBBLE_RADIUS = 24;
const BUBBLE_SPEED = 820;
const DEFAULT_BEAT_DURATION_MS = 500;
const HEIGHT = 540;
const WIDTH = 960;
const POP_CLUSTER_SIZE = 3;
const POPS_TO_CLEAR = 2;
const GAP = BUBBLE_RADIUS * 1.9;
const PLAYFIELD_HORIZONTAL_INSET = (WIDTH - 8 * GAP) / 2 - BUBBLE_RADIUS;

type BubbleColor = keyof typeof BUBBLE_ASSETS;
type Point = Readonly<{
  x: number;
  y: number;
}>;
type Bubble = Point &
  Readonly<{
    color: BubbleColor;
    id: number;
    poppingUntilMs: number;
  }>;
type Shot = Point &
  Readonly<{
    color: BubbleColor;
    path: readonly Point[];
  }>;
type LoadedImages = Record<BubbleColor, HTMLImageElement>;
const PAIR_COLORS = ["yellow", "purple", "green", "red"] as const;
type PlayfieldBounds = Readonly<{
  left: number;
  right: number;
  top: number;
}>;
type GameState = {
  aimElapsedSeconds: number;
  bubbles: Bubble[];
  popping: Bubble[];
  remainingColors: readonly BubbleColor[];
  elapsedMs: number;
  hasCleared: boolean;
  lastTimestamp: number | null;
  nextBubbleColor: BubbleColor;
  nextBubbleId: number;
  popCount: number;
  playfieldBounds: PlayfieldBounds;
  shot: Shot | null;
};

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function getRandomBubbleColor(colors: readonly BubbleColor[]) {
  return colors[Math.floor(Math.random() * colors.length)];
}

function createInitialBubbles() {
  const startY = 64;
  const intervals = 8;
  const gapX = GAP;
  const gapY = BUBBLE_RADIUS * 1.64;
  const rows: readonly (readonly BubbleColor[])[] = [
    ["blue", "green", "red", "red", "red", "yellow", "purple"],
    ["purple", "blue", "green", "red", "yellow", "green"],
    ["green", "yellow", "purple", "blue", "green", "purple", "blue"],
    PAIR_COLORS.flatMap((color) => [color, color]),
  ];
  return rows.flatMap((row, rowIndex) => {
    const stagger = rowIndex % 2;
    const columns = intervals + 1 - stagger;
    const firstX =
      PLAYFIELD_HORIZONTAL_INSET + BUBBLE_RADIUS + (stagger * gapX) / 2;

    return Array.from(
      { length: columns },
      (_, column) =>
        ({
          color: row[column % row.length],
          id: rowIndex * (intervals + 1) + column + 1,
          poppingUntilMs: 0,
          x: firstX + column * gapX,
          y: startY + rowIndex * gapY,
        }) satisfies Bubble,
    );
  });
}

function getInitialBubbleBounds(bubbles: readonly Bubble[]) {
  const yPositions = bubbles.map(({ y }) => y);

  return {
    left: PLAYFIELD_HORIZONTAL_INSET,
    right: WIDTH - PLAYFIELD_HORIZONTAL_INSET,
    top: Math.min(...yPositions) - BUBBLE_RADIUS,
  } satisfies PlayfieldBounds;
}

function createInitialState() {
  const bubbles = createInitialBubbles();
  const playfieldBounds = getInitialBubbleBounds(bubbles);

  return {
    aimElapsedSeconds: 0,
    bubbles,
    elapsedMs: 0,
    hasCleared: false,
    lastTimestamp: null,
    popping: [],
    remainingColors: PAIR_COLORS,
    nextBubbleColor: getRandomBubbleColor(PAIR_COLORS),
    nextBubbleId: Math.max(...bubbles.map(({ id }) => id)) + 1,
    popCount: 0,
    playfieldBounds,
    shot: null,
  } satisfies GameState;
}

function preloadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to preload ${src}`));
    image.src = src;
  });
}

async function preloadImages() {
  const entries = await Promise.all(
    Object.entries(BUBBLE_ASSETS).map(async ([color, src]) => {
      const image = await preloadImage(src);

      return [color, image] as const;
    }),
  );

  return Object.fromEntries(entries) as LoadedImages;
}

function getShooterPoint(width: number, height: number) {
  return {
    x: width / 2,
    y: height - 68,
  } satisfies Point;
}

function getAimAngle(aimElapsedSeconds: number) {
  const cycle = Math.sin((aimElapsedSeconds / AIM_SWEEP_SECONDS) * Math.PI * 2);

  return -Math.PI / 2 + cycle * AIM_MAX_RADIANS;
}

function getDistance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function getShotCenterBounds(playfieldBounds: PlayfieldBounds) {
  return {
    left: playfieldBounds.left + BUBBLE_RADIUS,
    right: playfieldBounds.right - BUBBLE_RADIUS,
  };
}

function getAimGuidePoints(
  shooter: Point,
  aimAngle: number,
  playfieldBounds: PlayfieldBounds,
  bubbles: readonly Bubble[],
) {
  const shotBounds = getShotCenterBounds(playfieldBounds);
  const ceilingY = playfieldBounds.top + BUBBLE_RADIUS;
  const points: Point[] = [shooter];
  let currentPoint = shooter;
  let directionX = Math.cos(aimAngle);
  const directionY = Math.sin(aimAngle);

  while (currentPoint.y > ceilingY) {
    const wallX = directionX < 0 ? shotBounds.left : shotBounds.right;
    const distanceToWall = (wallX - currentPoint.x) / directionX;
    const distanceToCeiling = (ceilingY - currentPoint.y) / directionY;

    // Stop the guide where the moving bubble first touches the cluster.
    let firstHit = Infinity;
    for (const bubble of bubbles) {
      const dx = bubble.x - currentPoint.x,
        dy = bubble.y - currentPoint.y;
      const along = dx * directionX + dy * directionY;
      const across = dx * directionY - dy * directionX;
      if (along < 0 || Math.abs(across) > 2 * BUBBLE_RADIUS) continue;
      firstHit = Math.min(
        firstHit,
        Math.max(0, along - Math.sqrt(4 * BUBBLE_RADIUS ** 2 - across ** 2)),
      );
    }
    if (firstHit <= Math.min(distanceToWall, distanceToCeiling)) {
      points.push({
        x: currentPoint.x + directionX * firstHit,
        y: currentPoint.y + directionY * firstHit,
      });
      break;
    }
    if (distanceToCeiling <= distanceToWall) {
      points.push({
        x: currentPoint.x + directionX * distanceToCeiling,
        y: ceilingY,
      });
      break;
    }

    currentPoint = {
      x: wallX,
      y: currentPoint.y + directionY * distanceToWall,
    };
    points.push(currentPoint);
    directionX *= -1;
  }

  return points;
}

function getConnectedCluster(bubbles: readonly Bubble[], startBubble: Bubble) {
  const cluster: Bubble[] = [];
  const visitedBubbleIds = new Set<number>();
  const queue = [startBubble];

  while (queue.length > 0) {
    const bubble = queue.shift();

    if (!bubble || visitedBubbleIds.has(bubble.id)) {
      continue;
    }

    visitedBubbleIds.add(bubble.id);
    cluster.push(bubble);

    bubbles.forEach((candidate) => {
      if (
        candidate.color === startBubble.color &&
        !visitedBubbleIds.has(candidate.id) &&
        getDistance(candidate, bubble) <= BUBBLE_RADIUS * 2.18
      ) {
        queue.push(candidate);
      }
    });
  }

  return cluster;
}

function playSoundEffect(track: "bubbleShooterPop" | "bubbleShooterShoot") {
  bgmLibrary.playSoundEffect(track).catch((error: unknown) => {
    console.error(error);
  });
}

function attachShot(state: GameState, shot: Shot) {
  const attachedBubble = {
    color: shot.color,
    id: state.nextBubbleId,
    poppingUntilMs: 0,
    x: shot.x,
    y: shot.y,
  } satisfies Bubble;
  const nextBubbles = [...state.bubbles, attachedBubble];
  const cluster = getConnectedCluster(nextBubbles, attachedBubble);

  state.nextBubbleId += 1;
  state.shot = null;

  if (cluster.length >= POP_CLUSTER_SIZE) {
    const poppingBubbleIds = new Set(cluster.map(({ id }) => id));
    const nextPopCount = state.popCount + 1;

    state.popCount = nextPopCount;
    // A fading cluster is visual only. The next shot can pass through it.
    state.bubbles = nextBubbles.filter(
      (bubble) => !poppingBubbleIds.has(bubble.id),
    );
    state.popping.push(
      ...cluster.map((bubble) => ({
        ...bubble,
        poppingUntilMs: state.elapsedMs + 360,
      })),
    );
    playSoundEffect("bubbleShooterPop");

    if (nextPopCount >= POPS_TO_CLEAR) {
      state.hasCleared = true;
      dispatchClear();
      return;
    }

    state.remainingColors = state.remainingColors.filter(
      (color) => color !== shot.color,
    );
    state.nextBubbleColor = getRandomBubbleColor(state.remainingColors);
    return;
  }

  state.bubbles = nextBubbles;
  // Keep the same color so a missed shot can still build a group.
}

// Use the displayed path for flight too, including bank shots at fast tempos.
function updateShot(
  state: GameState,
  deltaSeconds: number,
  speedMultiplier: number,
) {
  let travel = BUBBLE_SPEED * speedMultiplier * deltaSeconds;
  while (state.shot && travel > 0) {
    const shot: Shot = state.shot;
    const end = shot.path[0];
    const distance = getDistance(shot, end);
    if (distance > travel) {
      state.shot = {
        ...shot,
        x: shot.x + ((end.x - shot.x) * travel) / distance,
        y: shot.y + ((end.y - shot.y) * travel) / distance,
      };
      return;
    }
    travel -= distance;
    const arrived = { ...shot, ...end, path: shot.path.slice(1) };
    if (!arrived.path.length) {
      attachShot(state, arrived);
      return;
    }
    state.shot = arrived;
  }
}

function drawBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const gradient = context.createLinearGradient(0, 0, 0, height);

  gradient.addColorStop(0, "#07112f");
  gradient.addColorStop(0.58, "#12336f");
  gradient.addColorStop(1, "#071028");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 255, 255, 0.08)";
  for (let index = 0; index < 44; index += 1) {
    const x = (index * 137) % width;
    const y = (index * 83) % height;

    context.beginPath();
    context.arc(x, y, 1.8 + (index % 4), 0, Math.PI * 2);
    context.fill();
  }
}

function drawPlayfieldRails(
  context: CanvasRenderingContext2D,
  playfieldBounds: PlayfieldBounds,
  height: number,
) {
  context.strokeStyle = "rgba(238, 244, 255, 0.78)";
  context.lineWidth = 6;
  context.lineCap = "round";
  context.shadowBlur = 10;
  context.shadowColor = "rgba(125, 211, 252, 0.32)";
  context.beginPath();
  context.moveTo(playfieldBounds.left, playfieldBounds.top);
  context.lineTo(playfieldBounds.right, playfieldBounds.top);
  context.moveTo(playfieldBounds.left, playfieldBounds.top);
  context.lineTo(playfieldBounds.left, height);
  context.moveTo(playfieldBounds.right, playfieldBounds.top);
  context.lineTo(playfieldBounds.right, height);
  context.stroke();
  context.shadowBlur = 0;
}

function drawPopProgress(
  context: CanvasRenderingContext2D,
  state: GameState,
  width: number,
) {
  const markerRadius = 11;
  const markerGap = 11;
  const totalWidth =
    POPS_TO_CLEAR * markerRadius * 2 + markerGap * (POPS_TO_CLEAR - 1);
  const startX = (width - totalWidth) / 2;
  const y = 19;

  context.save();

  for (let index = 0; index < POPS_TO_CLEAR; index += 1) {
    const x = startX + index * (markerRadius * 2 + markerGap) + markerRadius;
    const isFilled = index < state.popCount;

    context.fillStyle = isFilled
      ? "rgba(74, 222, 128, 0.92)"
      : "rgba(15, 23, 42, 0.76)";
    context.strokeStyle = isFilled
      ? "rgba(220, 252, 231, 0.95)"
      : "rgba(226, 232, 240, 0.72)";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x, y, markerRadius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

  context.restore();
}

function drawBubble(
  context: CanvasRenderingContext2D,
  images: LoadedImages | null,
  bubble: Bubble,
  nowMs: number,
) {
  const popProgress =
    bubble.poppingUntilMs > 0
      ? Math.max(0, 1 - (bubble.poppingUntilMs - nowMs) / 360)
      : 0;
  const radius = BUBBLE_RADIUS * (1 + popProgress * 0.32);
  const alpha = bubble.poppingUntilMs > 0 ? 1 - popProgress : 1;
  const image = images?.[bubble.color];

  context.save();
  context.globalAlpha = alpha;

  if (image) {
    context.drawImage(
      image,
      bubble.x - radius,
      bubble.y - radius,
      radius * 2,
      radius * 2,
    );
  } else {
    context.fillStyle = bubble.color;
    context.beginPath();
    context.arc(bubble.x, bubble.y, radius, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawShooter(
  context: CanvasRenderingContext2D,
  images: LoadedImages | null,
  state: GameState,
  width: number,
  height: number,
) {
  const shooter = getShooterPoint(width, height);
  const aimAngle = getAimAngle(state.aimElapsedSeconds);
  const aimGuidePoints = getAimGuidePoints(
    { ...shooter, y: shooter.y - BUBBLE_RADIUS * 0.4 },
    aimAngle,
    state.playfieldBounds,
    state.bubbles,
  );
  const nextBubble = {
    color: state.nextBubbleColor,
    id: 0,
    poppingUntilMs: 0,
    x: shooter.x,
    y: shooter.y,
  } satisfies Bubble;

  context.save();
  context.strokeStyle = "rgba(255,255,255,0.78)";
  context.lineWidth = 6;
  context.lineCap = "round";
  context.setLineDash([12, 13]);
  context.beginPath();
  aimGuidePoints.forEach((point, index) => {
    if (index === 0) {
      context.moveTo(point.x, point.y);
      return;
    }

    context.lineTo(point.x, point.y);
  });
  context.stroke();
  context.setLineDash([]);
  const end = aimGuidePoints.at(-1)!;
  const group = getConnectedCluster(state.bubbles, { ...nextBubble, ...end });
  const matches = group.length >= POP_CLUSTER_SIZE;
  context.lineWidth = 3;
  context.strokeStyle = matches ? "#fff799" : "#ffffff99";
  context.fillStyle = matches ? "#fff79955" : "#ffffff18";
  context.beginPath();
  context.arc(end.x, end.y, BUBBLE_RADIUS - 2, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  if (matches)
    for (const bubble of group.slice(1)) {
      context.beginPath();
      context.arc(bubble.x, bubble.y, BUBBLE_RADIUS, 0, Math.PI * 2);
      context.stroke();
    }

  context.fillStyle = "rgba(4,10,30,0.88)";
  context.strokeStyle = "rgba(255,255,255,0.72)";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(shooter.x, shooter.y + 28, 48, Math.PI, Math.PI * 2);
  context.fill();
  context.stroke();
  context.restore();

  drawBubble(context, images, nextBubble, state.elapsedMs);
}

function drawScene(
  context: CanvasRenderingContext2D,
  images: LoadedImages | null,
  state: GameState,
  width: number,
  height: number,
) {
  drawBackground(context, width, height);
  drawPlayfieldRails(context, state.playfieldBounds, height);
  drawPopProgress(context, state, width);
  for (const bubble of state.bubbles)
    drawBubble(context, images, bubble, state.elapsedMs);
  for (const bubble of state.popping)
    drawBubble(context, images, bubble, state.elapsedMs);

  if (state.shot) {
    drawBubble(
      context,
      images,
      { ...state.shot, id: -1, poppingUntilMs: 0 },
      state.elapsedMs,
    );
  }

  if (!state.hasCleared && !state.shot)
    drawShooter(context, images, state, width, height);
}

export function useBubbleShooterBossGameCanvas(
  isActive: boolean,
  beatDurationMs: number,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<LoadedImages | null>(null);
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
    const speedMultiplier = DEFAULT_BEAT_DURATION_MS / beatDurationMs;
    const canvasWidth = WIDTH;
    const canvasHeight = HEIGHT;
    let isDisposed = false;
    const pixelRatio = window.devicePixelRatio || 1;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvas.width = Math.round(bounds.width * pixelRatio);
      canvas.height = Math.round(bounds.height * pixelRatio);
      const scale = Math.min(canvas.width / 440, canvas.height / HEIGHT);
      context.setTransform(
        scale,
        0,
        0,
        scale,
        (canvas.width - WIDTH * scale) / 2,
        (canvas.height - HEIGHT * scale) / 2,
      );
    };

    const shootBubble = () => {
      const state = stateRef.current;

      if (state.shot || state.hasCleared) {
        return;
      }

      const shooter = getShooterPoint(canvasWidth, canvasHeight);
      const angle = getAimAngle(state.aimElapsedSeconds);

      const origin = { ...shooter, y: shooter.y - BUBBLE_RADIUS * 0.4 };
      state.shot = {
        ...origin,
        color: state.nextBubbleColor,
        path: getAimGuidePoints(
          origin,
          angle,
          state.playfieldBounds,
          state.bubbles,
        ).slice(1),
      };
      playSoundEffect("bubbleShooterShoot");
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isActive || event.repeat || event.code !== "Space") {
        return;
      }

      event.preventDefault();
      shootBubble();
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaSeconds =
        !isActive || state.lastTimestamp === null
          ? 0
          : Math.max(0, (timestamp - state.lastTimestamp) / 1000);

      state.lastTimestamp = timestamp;
      state.elapsedMs += deltaSeconds * 1000 * speedMultiplier;
      if (!state.shot) {
        state.aimElapsedSeconds += deltaSeconds * speedMultiplier;
      }
      if (state.popping.length)
        state.popping = state.popping.filter(
          (bubble) => bubble.poppingUntilMs > state.elapsedMs,
        );
      updateShot(state, deltaSeconds, speedMultiplier);
      drawScene(context, imagesRef.current, state, canvasWidth, canvasHeight);

      animationFrame = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();

    preloadImages()
      .then((images) => {
        if (isDisposed) {
          return;
        }

        imagesRef.current = images;
      })
      .catch((error: unknown) => {
        console.error(error);
      });

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("resize", resizeCanvas);
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      isDisposed = true;
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [isActive, beatDurationMs]);

  return canvasRef;
}
