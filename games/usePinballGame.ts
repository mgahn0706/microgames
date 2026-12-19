"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const PINBALL_IMAGES = {
  background: "/games/pinball/images/background.webp",
  bumpLeft: "/games/pinball/images/bump-activated-left.png",
  bumpRight: "/games/pinball/images/bump-activated-right.png",
  flipperLeft: "/games/pinball/images/hand-left.png",
  flipperRight: "/games/pinball/images/hand-right.png",
} as const;

const BALL_RADIUS = 11;
const BUMPER_FLASH_MS = 150;
const CANVAS_HEIGHT = 540;
const CANVAS_WIDTH = 962;
const DEFAULT_BEAT_DURATION_MS = 500;
const FLIPPER_CLEAR_DELAY_MS = 550;
const FLIPPER_HEIGHT = 42;
const FLIPPER_LENGTH = 118;
const FLIPPER_RADIUS = 13;
const MIN_STROKE_MS = 135;
const GRAVITY = 300;
const MAX_BALL_SPEED = 920;
const MAX_DELTA_MS = 44;
const MAX_PHYSICS_STEP_MS = 7;
const PLAYFIELD_BOTTOM_Y = 448;
const PLAYFIELD_TOP_Y = 54;
const WALL_LEFT = 66;
const WALL_RIGHT = 896;

const LEFT_FLIPPER = {
  activeAngle: -23,
  pivotX: 333,
  pivotY: 374,
  restAngle: 15,
} as const;
const RIGHT_FLIPPER = {
  activeAngle: 203,
  pivotX: 629,
  pivotY: 374,
  restAngle: 165,
} as const;
const BUMPERS = [
  { side: "left", start: { x: 278, y: 48 }, end: { x: 330, y: 204 } },
  { side: "right", start: { x: 687, y: 48 }, end: { x: 637, y: 204 } },
] as const;
const RAIL_SEGMENTS = [
  { end: { x: 345, y: 294 }, start: { x: 151, y: 149 } },
  { end: { x: 617, y: 294 }, start: { x: 760, y: 187 } },
  { end: { x: 333, y: 374 }, start: { x: 131, y: 226 } },
  { end: { x: 629, y: 374 }, start: { x: 775, y: 279 } },
] as const;

type Point = Readonly<{
  x: number;
  y: number;
}>;
type LineSegment = Readonly<{
  end: Point;
  start: Point;
}>;
type Segment = LineSegment &
  Readonly<{
    side: "left" | "right";
  }>;
type GameState = {
  ballVX: number;
  ballVY: number;
  ballX: number;
  ballY: number;
  elapsedMs: number;
  flipperLift: number;
  flipperPressed: boolean;
  strokeUntilMs: number;
  hasCleared: boolean;
  hasFailed: boolean;
  lastTimestamp: number | null;
  leftBumperFlashUntil: number;
  pendingClearAtMs: number | null;
  rightBumperFlashUntil: number;
};
type PinballImages = Record<keyof typeof PINBALL_IMAGES, HTMLImageElement>;

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function dispatchFailure() {
  window.dispatchEvent(new CustomEvent(MICROGAME_FAILURE_EVENT));
}

function createImage(src: string) {
  const image = new Image();

  image.src = src;

  return image;
}

function createInitialState() {
  return {
    ballVX: -45,
    ballVY: 0,
    ballX: 465,
    ballY: 72,
    elapsedMs: 0,
    flipperLift: 0,
    flipperPressed: false,
    strokeUntilMs: 0,
    hasCleared: false,
    hasFailed: false,
    lastTimestamp: null,
    leftBumperFlashUntil: 0,
    pendingClearAtMs: null,
    rightBumperFlashUntil: 0,
  } satisfies GameState;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function degreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

function playSoundEffect(
  track:
    | "pinballBounce"
    | "pinballFlipper"
    | "pinballGameOver"
    | "pinballStart",
) {
  bgmLibrary.playSoundEffect(track).catch((error: unknown) => {
    console.error(error);
  });
}

function getSpeedScale(beatDurationMs: number) {
  return DEFAULT_BEAT_DURATION_MS / beatDurationMs;
}

function getFlipperSegment(side: "left" | "right", lift: number): Segment {
  const flipper = side === "left" ? LEFT_FLIPPER : RIGHT_FLIPPER;
  const angle =
    flipper.restAngle + (flipper.activeAngle - flipper.restAngle) * lift;
  const radians = degreesToRadians(angle);
  const end = {
    x: flipper.pivotX + Math.cos(radians) * FLIPPER_LENGTH,
    y: flipper.pivotY + Math.sin(radians) * FLIPPER_LENGTH,
  };

  return {
    end,
    side,
    start: {
      x: flipper.pivotX,
      y: flipper.pivotY,
    },
  };
}

function getClosestPointOnSegment(point: Point, segment: LineSegment) {
  const dx = segment.end.x - segment.start.x;
  const dy = segment.end.y - segment.start.y;
  const lengthSquared = dx * dx + dy * dy;
  const rawT =
    ((point.x - segment.start.x) * dx + (point.y - segment.start.y) * dy) /
    lengthSquared;
  const t = clamp(rawT, 0, 1);

  return {
    t,
    x: segment.start.x + dx * t,
    y: segment.start.y + dy * t,
  };
}

function handleFlipperCollision(
  state: GameState,
  segment: Segment,
  active: boolean,
) {
  const point = getClosestPointOnSegment(
    { x: state.ballX, y: state.ballY },
    segment,
  );
  const dx = state.ballX - point.x;
  const dy = state.ballY - point.y;
  const distance = Math.hypot(dx, dy);
  const radius = BALL_RADIUS + FLIPPER_RADIUS;
  if (distance > radius || distance === 0 || dy > 0) return;

  const nx = dx / distance;
  const ny = dy / distance;
  state.ballX = point.x + nx * radius;
  state.ballY = point.y + ny * radius;
  const into = state.ballVX * nx + state.ballVY * ny;
  if (active && state.pendingClearAtMs === null && state.ballVY >= -120) {
    const direction = segment.side === "left" ? 1 : -1;
    state.ballVX = direction * (105 + point.t * 90);
    state.ballVY = -620 - 100 * point.t;
    state.pendingClearAtMs = state.elapsedMs + FLIPPER_CLEAR_DELAY_MS;
    playSoundEffect("pinballBounce");
  } else if (into < 0) {
    // A resting paddle takes the normal impact and lets the ball roll toward its tip.
    state.ballVX -= into * nx;
    state.ballVY -= into * ny;
  }
}

function handleRailCollision(
  state: GameState,
  segment: LineSegment & { side?: "left" | "right" },
) {
  const closestPoint = getClosestPointOnSegment(
    { x: state.ballX, y: state.ballY },
    segment,
  );
  const dx = state.ballX - closestPoint.x;
  const dy = state.ballY - closestPoint.y;
  const distance = Math.hypot(dx, dy);
  const collisionDistance = BALL_RADIUS + 5;

  if (distance <= 0 || distance > collisionDistance) {
    return;
  }

  const normalX = dx / distance;
  const normalY = dy / distance;
  const velocityIntoRail = state.ballVX * normalX + state.ballVY * normalY;

  if (velocityIntoRail >= 0) {
    return;
  }

  state.ballX = closestPoint.x + normalX * collisionDistance;
  state.ballY = closestPoint.y + normalY * collisionDistance;
  const restitution = segment.side ? 1.06 : 0.72;
  state.ballVX -= (1 + restitution) * velocityIntoRail * normalX;
  state.ballVY -= (1 + restitution) * velocityIntoRail * normalY;
  if (segment.side === "left")
    state.leftBumperFlashUntil = state.elapsedMs + BUMPER_FLASH_MS;
  if (segment.side === "right")
    state.rightBumperFlashUntil = state.elapsedMs + BUMPER_FLASH_MS;
  playSoundEffect("pinballBounce");
}

function bounceOffWalls(state: GameState) {
  if (state.ballX - BALL_RADIUS <= WALL_LEFT) {
    state.ballX = WALL_LEFT + BALL_RADIUS;
    state.ballVX = Math.abs(state.ballVX) * 1.02 + 42;
    playSoundEffect("pinballBounce");
  }

  if (state.ballX + BALL_RADIUS >= WALL_RIGHT) {
    state.ballX = WALL_RIGHT - BALL_RADIUS;
    state.ballVX = -Math.abs(state.ballVX) * 1.02 - 42;
    playSoundEffect("pinballBounce");
  }

  if (state.ballY - BALL_RADIUS <= PLAYFIELD_TOP_Y) {
    state.ballY = PLAYFIELD_TOP_Y + BALL_RADIUS;
    state.ballVY = Math.abs(state.ballVY) * 0.98 + 48;
    playSoundEffect("pinballBounce");
  }
}

function checkDrainFailure(state: GameState) {
  if (state.hasCleared || state.pendingClearAtMs !== null) {
    return;
  }

  if (state.ballY - BALL_RADIUS >= PLAYFIELD_BOTTOM_Y) {
    state.hasFailed = true;
    playSoundEffect("pinballGameOver");
    dispatchFailure();
  }
}

function checkPendingClear(state: GameState) {
  if (
    state.pendingClearAtMs === null ||
    state.elapsedMs < state.pendingClearAtMs
  ) {
    return;
  }

  state.hasCleared = true;
  dispatchClear();
}

function stepPhysics(state: GameState, deltaMs: number, speedScale: number) {
  const deltaSeconds = (deltaMs / 1000) * speedScale;
  const active = state.flipperPressed || state.elapsedMs < state.strokeUntilMs;
  const targetLift = active ? 1 : 0;
  const liftStep = deltaSeconds * (active ? 12 : 8);

  state.elapsedMs += deltaMs * speedScale;
  state.flipperLift =
    state.flipperLift < targetLift
      ? Math.min(state.flipperLift + liftStep, targetLift)
      : Math.max(state.flipperLift - liftStep, targetLift);
  state.ballVY += GRAVITY * deltaSeconds;
  state.ballX += state.ballVX * deltaSeconds;
  state.ballY += state.ballVY * deltaSeconds;

  BUMPERS.forEach((bumper) => {
    handleRailCollision(state, bumper);
  });
  RAIL_SEGMENTS.forEach((rail) => {
    handleRailCollision(state, rail);
  });
  handleFlipperCollision(
    state,
    getFlipperSegment("left", state.flipperLift),
    active,
  );
  handleFlipperCollision(
    state,
    getFlipperSegment("right", state.flipperLift),
    active,
  );
  bounceOffWalls(state);
  checkPendingClear(state);

  const speed = Math.hypot(state.ballVX, state.ballVY);

  if (speed > MAX_BALL_SPEED) {
    const ratio = MAX_BALL_SPEED / speed;

    state.ballVX *= ratio;
    state.ballVY *= ratio;
  }

  checkDrainFailure(state);
}

function stepState(state: GameState, deltaMs: number, beatDurationMs: number) {
  const speedScale = getSpeedScale(beatDurationMs);
  const stepCount = Math.max(
    1,
    Math.ceil((deltaMs * speedScale) / MAX_PHYSICS_STEP_MS),
  );
  const stepDeltaMs = deltaMs / stepCount;

  for (let index = 0; index < stepCount; index += 1) {
    stepPhysics(state, stepDeltaMs, speedScale);

    if (state.hasCleared || state.hasFailed) {
      return;
    }
  }
}

function drawBackground(
  context: CanvasRenderingContext2D,
  background: HTMLImageElement,
) {
  if (background.complete && background.naturalWidth > 0) {
    context.drawImage(background, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return;
  }

  context.fillStyle = "#05070f";
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawBumperFlash(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
) {
  if (image.complete && image.naturalWidth > 0) {
    context.drawImage(image, x, y, 84, 176);
  }
}

function drawFlipper(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  segment: Segment,
) {
  const angle = Math.atan2(
    segment.end.y - segment.start.y,
    segment.end.x - segment.start.x,
  );

  context.save();
  context.translate(segment.start.x, segment.start.y);
  context.rotate(angle);

  if (image.complete && image.naturalWidth > 0) {
    // The source art already slopes down from the hinge to the tip.
    if (segment.side === "right") context.scale(1, -1);
    context.rotate(-Math.atan2(FLIPPER_HEIGHT * 0.21, FLIPPER_LENGTH));
    context.translate(-16, -FLIPPER_HEIGHT / 2);
    const spriteWidth = FLIPPER_LENGTH + 27;
    if (segment.side === "right") {
      context.translate(spriteWidth, 0);
      context.scale(-1, 1);
    }

    context.drawImage(image, 0, 0, spriteWidth, FLIPPER_HEIGHT);
  } else {
    context.fillStyle = "#d7d5ce";
    context.fillRect(0, -FLIPPER_HEIGHT / 2, FLIPPER_LENGTH, FLIPPER_HEIGHT);
  }

  context.restore();
}

function drawBall(context: CanvasRenderingContext2D, state: GameState) {
  const highlightX = state.ballX - BALL_RADIUS * 0.35;
  const highlightY = state.ballY - BALL_RADIUS * 0.4;
  const gradient = context.createRadialGradient(
    highlightX,
    highlightY,
    1,
    state.ballX,
    state.ballY,
    BALL_RADIUS,
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.35, "#d7dde6");
  gradient.addColorStop(0.72, "#718096");
  gradient.addColorStop(1, "#1d2430");

  context.save();
  context.shadowBlur = 10;
  context.shadowColor = "rgba(174, 230, 255, 0.55)";
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(state.ballX, state.ballY, BALL_RADIUS, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawScene(
  context: CanvasRenderingContext2D,
  images: PinballImages,
  state: GameState,
  width: number,
  height: number,
  remainingRatio: number,
) {
  context.fillStyle = "#05070f";
  context.fillRect(0, 0, width, height);

  const scale = Math.min(width / CANVAS_WIDTH, height / CANVAS_HEIGHT);
  const offsetX = (width - CANVAS_WIDTH * scale) / 2;
  const offsetY = (height - CANVAS_HEIGHT * scale) / 2;

  context.save();
  context.translate(offsetX, offsetY);
  context.scale(scale, scale);

  drawBackground(context, images.background);

  if (state.leftBumperFlashUntil > state.elapsedMs) {
    drawBumperFlash(context, images.bumpLeft, 249, 52);
  }

  if (state.rightBumperFlashUntil > state.elapsedMs) {
    drawBumperFlash(context, images.bumpRight, 629, 52);
  }

  drawFlipper(
    context,
    images.flipperLeft,
    getFlipperSegment("left", state.flipperLift),
  );
  drawFlipper(
    context,
    images.flipperRight,
    getFlipperSegment("right", state.flipperLift),
  );
  drawBall(context, state);

  context.fillStyle = "rgba(225, 241, 255, 0.78)";
  context.fillRect(78, 523, 806 * remainingRatio, 5);

  if (state.hasFailed) {
    context.font = "700 42px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#f4f7ff";
    context.strokeStyle = "rgba(16, 18, 32, 0.86)";
    context.lineWidth = 8;
    context.strokeText("DRAIN", CANVAS_WIDTH / 2, 260);
    context.fillText("DRAIN", CANVAS_WIDTH / 2, 260);
  }

  context.restore();
}

export function usePinballGameCanvas(
  gameBeatCount: number,
  beatDurationMs: number,
  isActive: boolean,
) {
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
    let canvasHeight = CANVAS_HEIGHT;
    let canvasWidth = CANVAS_WIDTH;
    const pixelRatio = window.devicePixelRatio || 1;
    const images = {
      background: createImage(PINBALL_IMAGES.background),
      bumpLeft: createImage(PINBALL_IMAGES.bumpLeft),
      bumpRight: createImage(PINBALL_IMAGES.bumpRight),
      flipperLeft: createImage(PINBALL_IMAGES.flipperLeft),
      flipperRight: createImage(PINBALL_IMAGES.flipperRight),
    } satisfies PinballImages;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvasWidth = Math.max(bounds.width, CANVAS_WIDTH);
      canvasHeight = Math.max(bounds.height, CANVAS_HEIGHT);
      canvas.width = Math.floor(canvasWidth * pixelRatio);
      canvas.height = Math.floor(canvasHeight * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      if (!stateRef.current.flipperPressed) {
        playSoundEffect("pinballFlipper");
      }

      stateRef.current.flipperPressed = true;
      stateRef.current.strokeUntilMs =
        stateRef.current.elapsedMs + MIN_STROKE_MS;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      stateRef.current.flipperPressed = false;
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const phaseDurationMs = gameBeatCount * DEFAULT_BEAT_DURATION_MS;
      const deltaMs =
        state.lastTimestamp === null
          ? 0
          : Math.min(timestamp - state.lastTimestamp, MAX_DELTA_MS);

      state.lastTimestamp = timestamp;

      if (isActive && !state.hasCleared && !state.hasFailed) {
        stepState(state, deltaMs, beatDurationMs);

        if (
          !state.hasFailed &&
          !state.hasCleared &&
          state.elapsedMs >= phaseDurationMs
        ) {
          state.hasCleared = true;
          dispatchClear();
        }
      }

      drawScene(
        context,
        images,
        state,
        canvasWidth,
        canvasHeight,
        clamp((phaseDurationMs - state.elapsedMs) / phaseDurationMs, 0, 1),
      );
      animationFrame = gameClock.requestAnimationFrame(render);
    };

    stateRef.current = createInitialState();
    if (isActive) playSoundEffect("pinballStart");
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    if (isActive)
      window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("keyup", handleKeyUp, { capture: true });
    };
  }, [gameBeatCount, beatDurationMs, isActive]);

  return canvasRef;
}
