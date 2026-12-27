"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

const DEFAULT_BEAT_DURATION_MS = 500;
const MIN_CANVAS_HEIGHT = 360;
const MIN_CANVAS_WIDTH = 640;
const MAX_DELTA_SECONDS = 0.04;
const MAP_WIDTH = 1626;
const MAP_HEIGHT = 967;
const ROAD_LUMINANCE_THRESHOLD = 205;
const ACCELERATION_SMOOTHING = 9;
const ANGLE_SMOOTHING = 13;
const FRICTION = 1500;
const MAX_MOVE_SPEED = 720;
const CHECKPOINT_RADIUS = 82;
const CAR_COLLISION_RADIUS = 13;
const COLLISION_EFFECT_SECONDS = 0.22;
const LAP_TWO_BANNER_SECONDS = 1.15;
const FINAL_LAP_BANNER_SECONDS = 1.35;
const TOTAL_LAPS = 3;
const WRONG_WAY_DELAY = 0.15;
const KARTRIDER_ASSETS = {
  kart: "/games/kartrider/images/kart.webp",
  track: "/games/kartrider/images/track.webp",
} as const;
const KARTRIDER_SOUNDS = {
  finalLap: "/games/kartrider/sounds/final-lap.mp3",
  lapTwo: "/games/kartrider/sounds/lap-2.mp3",
} as const;
const START_POINT = { x: 0.54, y: 0.205 } as const;
const CHECKPOINTS = [
  { x: 0.68, y: 0.205 },
  { x: 0.75, y: 0.28 },
  { x: 0.775, y: 0.42 },
  { x: 0.775, y: 0.61 },
  { x: 0.745, y: 0.74 },
  { x: 0.61, y: 0.755 },
  { x: 0.475, y: 0.755 },
  { x: 0.39, y: 0.785 },
  { x: 0.245, y: 0.775 },
  { x: 0.23, y: 0.64 },
  { x: 0.23, y: 0.39 },
  { x: 0.255, y: 0.225 },
  { x: 0.35, y: 0.205 },
  { x: 0.54, y: 0.205 },
] as const;

type LoadedImages = Partial<
  Record<keyof typeof KARTRIDER_ASSETS, HTMLImageElement>
>;

type TrackMask = Readonly<{
  data: Uint8ClampedArray;
  height: number;
  width: number;
}>;

type Point = Readonly<{
  x: number;
  y: number;
}>;

type TrackLayout = Readonly<{
  height: number;
  scale: number;
  width: number;
  x: number;
  y: number;
}>;

type GameState = {
  angle: number;
  collisionEffectSeconds: number;
  collisionEffectX: number;
  collisionEffectY: number;
  elapsedMs: number;
  finalLapBannerSeconds: number;
  hasCleared: boolean;
  lapCount: number;
  lapTwoBannerSeconds: number;
  lastTimestamp: number | null;
  nextCheckpointIndex: number;
  wrongWaySeconds: number;
  velocityX: number;
  velocityY: number;
  x: number;
  y: number;
};

type LapCue = "finalLap" | "lapTwo";

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function createAudio(src: string) {
  const audio = gameClock.createAudio(src);

  audio.preload = "auto";

  return audio;
}

function playAudio(audio: HTMLAudioElement | null) {
  if (!audio) {
    return;
  }

  audio.currentTime = 0;
  void audio.play().catch(() => {});
}

function toMapPoint(point: Point) {
  return {
    x: point.x * MAP_WIDTH,
    y: point.y * MAP_HEIGHT,
  };
}

// Use the nearest stretch of road even when a racer has missed a checkpoint.
const courseSegments = CHECKPOINTS.map((point, index) => {
  const start = toMapPoint(index === 0 ? START_POINT : CHECKPOINTS[index - 1]);
  const end = toMapPoint(point);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  return {
    start,
    length,
    x: (end.x - start.x) / length,
    y: (end.y - start.y) / length,
  };
});

function isDrivingBackwards(position: Point, dx: number, dy: number) {
  let nearest = Infinity;
  let forward = 0;
  for (const { start, length, x, y } of courseSegments) {
    const px = position.x - start.x;
    const py = position.y - start.y;
    const along = Math.max(0, Math.min(length, px * x + py * y));
    const distance = (px - along * x) ** 2 + (py - along * y) ** 2;
    if (distance < nearest) {
      nearest = distance;
      forward = dx * x + dy * y;
    }
  }
  return forward < -0.5 * Math.hypot(dx, dy);
}

function createInitialState() {
  const start = toMapPoint(START_POINT);

  return {
    angle: 0,
    collisionEffectSeconds: 0,
    collisionEffectX: start.x,
    collisionEffectY: start.y,
    elapsedMs: 0,
    finalLapBannerSeconds: 0,
    hasCleared: false,
    lapCount: 0,
    lapTwoBannerSeconds: 0,
    lastTimestamp: null,
    nextCheckpointIndex: 0,
    wrongWaySeconds: 0,
    velocityX: 0,
    velocityY: 0,
    x: start.x,
    y: start.y,
  } satisfies GameState;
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

function createTrackMask(image: HTMLImageElement): TrackMask | null {
  const maskCanvas = document.createElement("canvas");
  const context = maskCanvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return null;
  }

  maskCanvas.width = image.naturalWidth;
  maskCanvas.height = image.naturalHeight;
  context.drawImage(image, 0, 0);

  const imageData = context.getImageData(
    0,
    0,
    image.naturalWidth,
    image.naturalHeight,
  );

  return {
    data: imageData.data,
    height: imageData.height,
    width: imageData.width,
  };
}

function isRoadPixel(mask: TrackMask | null, x: number, y: number) {
  if (!mask) {
    return true;
  }

  const pixelX = Math.round(x);
  const pixelY = Math.round(y);

  if (
    pixelX < 0 ||
    pixelX >= mask.width ||
    pixelY < 0 ||
    pixelY >= mask.height
  ) {
    return false;
  }

  const index = (pixelY * mask.width + pixelX) * 4;
  const red = mask.data[index] ?? 0;
  const green = mask.data[index + 1] ?? 0;
  const blue = mask.data[index + 2] ?? 0;
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;

  return luminance >= ROAD_LUMINANCE_THRESHOLD;
}

function canPlaceKart(mask: TrackMask | null, x: number, y: number) {
  const samplePoints = [
    { x, y },
    { x: x + CAR_COLLISION_RADIUS, y },
    { x: x - CAR_COLLISION_RADIUS, y },
    { x, y: y + CAR_COLLISION_RADIUS },
    { x, y: y - CAR_COLLISION_RADIUS },
  ];

  return samplePoints.every((point) => isRoadPixel(mask, point.x, point.y));
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function getSmoothingRatio(rate: number, deltaSeconds: number) {
  return 1 - Math.exp(-rate * deltaSeconds);
}

function getVectorLength(x: number, y: number) {
  return Math.hypot(x, y);
}

function clampVectorLength(x: number, y: number, maxLength: number) {
  const length = getVectorLength(x, y);

  if (length <= maxLength || length === 0) {
    return { x, y };
  }

  const scale = maxLength / length;

  return {
    x: x * scale,
    y: y * scale,
  };
}

function applyFrictionToVelocity(
  velocityX: number,
  velocityY: number,
  deltaSeconds: number,
) {
  const speed = getVectorLength(velocityX, velocityY);

  if (speed === 0) {
    return { x: 0, y: 0 };
  }

  const nextSpeed = Math.max(speed - FRICTION * deltaSeconds, 0);
  const scale = nextSpeed / speed;

  return {
    x: velocityX * scale,
    y: velocityY * scale,
  };
}

function getDistance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function getShortestAngleDelta(fromAngle: number, toAngle: number) {
  return Math.atan2(
    Math.sin(toAngle - fromAngle),
    Math.cos(toAngle - fromAngle),
  );
}

function updateCheckpoints(
  state: GameState,
  playLapCue: (cue: LapCue) => void,
) {
  const checkpoint = CHECKPOINTS[state.nextCheckpointIndex];

  if (!checkpoint) {
    return;
  }

  const checkpointPoint = toMapPoint(checkpoint);
  const distance = getDistance(
    { x: state.x, y: state.y },
    { x: checkpointPoint.x, y: checkpointPoint.y },
  );

  if (distance > CHECKPOINT_RADIUS) {
    return;
  }

  state.nextCheckpointIndex += 1;

  if (state.nextCheckpointIndex >= CHECKPOINTS.length) {
    const nextLapCount = state.lapCount + 1;

    state.lapCount = nextLapCount;

    if (nextLapCount < TOTAL_LAPS) {
      if (nextLapCount === 1) {
        state.lapTwoBannerSeconds = LAP_TWO_BANNER_SECONDS;
        playLapCue("lapTwo");
      } else if (nextLapCount === TOTAL_LAPS - 1) {
        state.finalLapBannerSeconds = FINAL_LAP_BANNER_SECONDS;
        playLapCue("finalLap");
      }

      state.nextCheckpointIndex = 0;
      return;
    }

    state.hasCleared = true;
    state.velocityX = 0;
    state.velocityY = 0;
    dispatchClear();
  }
}

function getInputDirection(pressedKeys: ReadonlySet<string>) {
  const x =
    (pressedKeys.has("ArrowLeft") ? -1 : 0) +
    (pressedKeys.has("ArrowRight") ? 1 : 0);
  const y =
    (pressedKeys.has("ArrowUp") ? -1 : 0) +
    (pressedKeys.has("ArrowDown") ? 1 : 0);
  const length = getVectorLength(x, y);

  if (length === 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: x / length,
    y: y / length,
  };
}

function updateDrivingState(
  state: GameState,
  pressedKeys: ReadonlySet<string>,
  mask: TrackMask | null,
  deltaSeconds: number,
  speedScale: number,
  playLapCue: (cue: LapCue) => void,
) {
  if (state.hasCleared) {
    return;
  }

  const inputDirection = getInputDirection(pressedKeys);

  if (inputDirection.x !== 0 || inputDirection.y !== 0) {
    const smoothingRatio = getSmoothingRatio(
      ACCELERATION_SMOOTHING,
      deltaSeconds,
    );
    const maxMoveSpeed = MAX_MOVE_SPEED * speedScale;
    const targetVelocityX = inputDirection.x * maxMoveSpeed;
    const targetVelocityY = inputDirection.y * maxMoveSpeed;

    state.velocityX += (targetVelocityX - state.velocityX) * smoothingRatio;
    state.velocityY += (targetVelocityY - state.velocityY) * smoothingRatio;
  } else {
    const nextVelocity = applyFrictionToVelocity(
      state.velocityX,
      state.velocityY,
      deltaSeconds * speedScale,
    );

    state.velocityX = nextVelocity.x;
    state.velocityY = nextVelocity.y;
  }

  const clampedVelocity = clampVectorLength(
    state.velocityX,
    state.velocityY,
    MAX_MOVE_SPEED * speedScale,
  );

  state.velocityX = clampedVelocity.x;
  state.velocityY = clampedVelocity.y;

  if (getVectorLength(state.velocityX, state.velocityY) > 8) {
    const targetAngle = Math.atan2(state.velocityY, state.velocityX);
    const smoothingRatio = getSmoothingRatio(ANGLE_SMOOTHING, deltaSeconds);

    state.angle +=
      getShortestAngleDelta(state.angle, targetAngle) * smoothingRatio;
  }

  const previousX = state.x;
  const previousY = state.y;
  const nextX = state.x + state.velocityX * deltaSeconds;
  const nextY = state.y + state.velocityY * deltaSeconds;

  if (canPlaceKart(mask, nextX, nextY)) {
    state.x = nextX;
    state.y = nextY;
    updateCheckpoints(state, playLapCue);
    return;
  }

  const canMoveX = canPlaceKart(mask, nextX, previousY);
  const canMoveY = canPlaceKart(mask, previousX, nextY);
  const didCollide = !canMoveX || !canMoveY;

  if (didCollide) {
    state.collisionEffectSeconds = COLLISION_EFFECT_SECONDS;
    state.collisionEffectX = nextX;
    state.collisionEffectY = nextY;
  }

  if (canMoveX) {
    state.x = nextX;
  } else {
    state.x = previousX;
    state.velocityX *= 0.16;
  }

  if (canMoveY) {
    state.y = nextY;
  } else {
    state.y = previousY;
    state.velocityY *= 0.16;
  }

  if (canMoveX || canMoveY) {
    updateCheckpoints(state, playLapCue);
    return;
  }

  state.collisionEffectSeconds = COLLISION_EFFECT_SECONDS;
}

function getTrackLayout(width: number, height: number): TrackLayout {
  const scale = Math.min(
    Math.max(width / MAP_WIDTH, height / MAP_HEIGHT),
    width / (MAP_WIDTH * 0.64),
    height / (MAP_HEIGHT * 0.8),
  );
  const trackWidth = MAP_WIDTH * scale;
  const trackHeight = MAP_HEIGHT * scale;

  return {
    height: trackHeight,
    scale,
    width: trackWidth,
    x: (width - trackWidth) / 2,
    y: (height - trackHeight) / 2,
  };
}

function mapToCanvas(point: Point, layout: TrackLayout) {
  return {
    x: layout.x + point.x * layout.scale,
    y: layout.y + point.y * layout.scale,
  };
}

function drawFallbackTrack(
  context: CanvasRenderingContext2D,
  layout: TrackLayout,
) {
  context.save();
  context.translate(layout.x, layout.y);
  context.scale(layout.scale, layout.scale);
  context.fillStyle = "#020617";
  context.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  context.strokeStyle = "#f8fafc";
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 130;
  context.beginPath();
  context.moveTo(START_POINT.x * MAP_WIDTH, START_POINT.y * MAP_HEIGHT);
  CHECKPOINTS.forEach((checkpoint) => {
    context.lineTo(checkpoint.x * MAP_WIDTH, checkpoint.y * MAP_HEIGHT);
  });
  context.stroke();
  context.restore();
}

function drawKart(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  state: GameState,
  layout: TrackLayout,
) {
  const kartCenter = mapToCanvas({ x: state.x, y: state.y }, layout);
  const kartWidth = clamp(layout.width * 0.026, 22, 36);
  const kartHeight = kartWidth * 0.72;

  context.save();
  context.translate(kartCenter.x, kartCenter.y);
  context.rotate(state.angle + Math.PI);
  context.shadowColor = "rgba(14, 165, 233, 0.55)";
  context.shadowBlur = 16;

  if (image?.complete && image.naturalWidth > 0) {
    context.drawImage(
      image,
      -kartWidth / 2,
      -kartHeight / 2,
      kartWidth,
      kartHeight,
    );
  } else {
    context.fillStyle = "#38bdf8";
    context.fillRect(-kartWidth / 2, -kartHeight / 2, kartWidth, kartHeight);
    context.fillStyle = "#f8fafc";
    context.fillRect(
      -kartWidth / 2,
      -kartHeight / 4,
      kartWidth * 0.32,
      kartHeight / 2,
    );
  }

  context.restore();
}

function drawCollisionEffect(
  context: CanvasRenderingContext2D,
  state: GameState,
  layout: TrackLayout,
) {
  if (state.collisionEffectSeconds <= 0) return;
  const ratio = state.collisionEffectSeconds / COLLISION_EFFECT_SECONDS;
  const point = mapToCanvas(
    { x: state.collisionEffectX, y: state.collisionEffectY },
    layout,
  );
  context.save();
  context.translate(point.x, point.y);
  context.scale(layout.scale, layout.scale);
  context.globalAlpha = ratio;
  for (let i = 0; i < 9; i++) {
    context.rotate((Math.PI * 2) / 9);
    context.fillStyle = i % 2 ? "#fffbe2" : "#ff9233";
    context.fillRect(17 + (1 - ratio) * (i % 2 ? 30 : 48), -2, 16 * ratio, 4);
  }
  context.restore();
}

function drawRaceHud(
  context: CanvasRenderingContext2D,
  state: GameState,
  layout: TrackLayout,
) {
  const lap = Math.min(state.lapCount + 1, TOTAL_LAPS);
  const centiseconds = Math.floor(state.elapsedMs / 10);
  const pad = (value: number) => String(value).padStart(2, "0");
  const time = `${pad(Math.floor(centiseconds / 6000))}:${pad(Math.floor(centiseconds / 100) % 60)}.${pad(centiseconds % 100)}`;
  const banner = state.hasCleared
    ? "FINISH"
    : state.finalLapBannerSeconds > 0
      ? "FINAL LAP"
      : state.lapTwoBannerSeconds > 0
        ? "LAP 2"
        : "";
  context.save();
  context.translate(
    layout.x + layout.width * 0.5,
    layout.y + layout.height * 0.46,
  );
  context.scale(layout.scale, layout.scale);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  const label = (
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
  ) => {
    context.font = `italic 1000 ${size}px Arial, sans-serif`;
    context.strokeStyle = "#10213a";
    context.lineWidth = size * 0.16;
    context.strokeText(value, x, y + 3);
    context.strokeText(value, x, y);
    context.fillStyle = color;
    context.fillText(value, x, y);
  };
  if (banner) {
    label(banner, 0, -28, 76, "#ffdb51");
  } else {
    label("LAP", -85, -22, 46, "#85eeff");
    label(String(lap), 20, -36, 92, "#ffdd50");
    label(`/ ${TOTAL_LAPS}`, 101, -21, 46, "#ffffff");
  }
  context.save();
  context.transform(1, 0, -0.2, 1, 0, 0);
  context.fillStyle = "#10213aec";
  context.fillRect(-141, 30, 300, 56);
  context.fillStyle = "#48dcff";
  context.fillRect(-141, 30, 8, 56);
  context.fillRect(-156, 30, 8, 56);
  context.restore();
  context.fillStyle = "#a3efff";
  context.font = "italic bold 24px Arial, sans-serif";
  context.fillText("TIME", -91, 58);
  context.fillStyle = "white";
  context.font = "bold 37px monospace";
  context.fillText(time, 38, 59);
  if (!state.hasCleared && state.wrongWaySeconds >= WRONG_WAY_DELAY) {
    context.beginPath();
    context.arc(-88, 153, 39, 0, Math.PI * 2);
    context.fillStyle = "#f52338";
    context.fill();
    context.strokeStyle = "#10213a";
    context.lineWidth = 11;
    context.stroke();
    context.strokeStyle = "#fff";
    context.lineWidth = 5;
    context.stroke();
    context.fillStyle = "#fff";
    context.fillRect(-113, 146, 50, 14);
    label("역주행", 42, 154, 48, "#fff");
  }
  context.restore();
}

function drawScene(
  context: CanvasRenderingContext2D,
  state: GameState,
  images: LoadedImages,
  width: number,
  height: number,
) {
  const layout = getTrackLayout(width, height);

  context.save();
  context.fillStyle = "#10213a";
  context.fillRect(0, 0, width, height);

  if (images.track?.complete && images.track.naturalWidth > 0) {
    context.drawImage(
      images.track,
      layout.x,
      layout.y,
      layout.width,
      layout.height,
    );
  } else {
    drawFallbackTrack(context, layout);
  }

  context.restore();
  drawRaceHud(context, state, layout);
  drawKart(context, images.kart, state, layout);
  drawCollisionEffect(context, state, layout);
}

export function useKartriderBossGameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<LoadedImages>({});
  const finalLapAudioRef = useRef<HTMLAudioElement | null>(null);
  const lapTwoAudioRef = useRef<HTMLAudioElement | null>(null);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const stateRef = useRef<GameState>(createInitialState());
  const trackMaskRef = useRef<TrackMask | null>(null);

  useEffect(() => {
    imagesRef.current = (
      Object.keys(KARTRIDER_ASSETS) as Array<keyof typeof KARTRIDER_ASSETS>
    ).reduce<LoadedImages>((nextImages, assetKey) => {
      const image = new Image();

      if (assetKey === "track") {
        image.onload = () => {
          trackMaskRef.current ??= createTrackMask(image);
        };
      }

      image.src = KARTRIDER_ASSETS[assetKey];

      if (assetKey === "track" && image.complete && image.naturalWidth > 0) {
        trackMaskRef.current ??= createTrackMask(image);
      }

      return {
        ...nextImages,
        [assetKey]: image,
      };
    }, {});
  }, []);

  useEffect(() => {
    finalLapAudioRef.current = createAudio(KARTRIDER_SOUNDS.finalLap);
    lapTwoAudioRef.current = createAudio(KARTRIDER_SOUNDS.lapTwo);

    return () => {
      finalLapAudioRef.current = null;
      lapTwoAudioRef.current = null;
    };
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
    let beatDurationMs = getBeatDurationMs(canvas);
    let canvasHeight = MIN_CANVAS_HEIGHT;
    let canvasWidth = MIN_CANVAS_WIDTH;
    const pixelRatio = window.devicePixelRatio || 1;
    const pressedKeys = pressedKeysRef.current;
    const playLapCue = (cue: LapCue) => {
      playAudio(
        cue === "finalLap" ? finalLapAudioRef.current : lapTwoAudioRef.current,
      );
    };

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();

      canvasWidth = Math.max(bounds.width, MIN_CANVAS_WIDTH);
      canvasHeight = Math.max(bounds.height, MIN_CANVAS_HEIGHT);
      canvas.width = Math.floor(canvasWidth * pixelRatio);
      canvas.height = Math.floor(canvasHeight * pixelRatio);
      beatDurationMs = getBeatDurationMs(canvas);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(event.key)
      ) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      pressedKeys.add(event.key);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (
        !["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(event.key)
      ) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      pressedKeys.delete(event.key);
    };

    const render = (timestamp: number) => {
      const state = stateRef.current;
      const deltaSeconds =
        state.lastTimestamp === null
          ? 0
          : Math.min(
              (timestamp - state.lastTimestamp) / 1000,
              MAX_DELTA_SECONDS,
            );
      const speedScale = DEFAULT_BEAT_DURATION_MS / beatDurationMs;

      state.lastTimestamp = timestamp;

      if (!state.hasCleared) {
        state.elapsedMs += deltaSeconds * 1000;
        const { x, y } = state;
        updateDrivingState(
          state,
          pressedKeys,
          trackMaskRef.current,
          deltaSeconds,
          speedScale,
          playLapCue,
        );
        // Measure actual travel after collision handling, not steering input.
        if (deltaSeconds > 0) {
          state.wrongWaySeconds = isDrivingBackwards(
            state,
            state.x - x,
            state.y - y,
          )
            ? state.wrongWaySeconds + deltaSeconds
            : 0;
        }
      }

      state.collisionEffectSeconds = Math.max(
        state.collisionEffectSeconds - deltaSeconds,
        0,
      );
      state.lapTwoBannerSeconds = Math.max(
        state.lapTwoBannerSeconds - deltaSeconds,
        0,
      );
      state.finalLapBannerSeconds = Math.max(
        state.finalLapBannerSeconds - deltaSeconds,
        0,
      );

      drawScene(context, state, imagesRef.current, canvasWidth, canvasHeight);
      animationFrame = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    animationFrame = gameClock.requestAnimationFrame(render);

    return () => {
      gameClock.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("keyup", handleKeyUp, { capture: true });
      pressedKeys.clear();
    };
  }, []);

  return canvasRef;
}
