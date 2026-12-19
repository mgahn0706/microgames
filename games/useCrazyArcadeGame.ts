"use client";

import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { RHYTHM_DURATION_MS } from "@/hooks/useSynchronizedRhythm";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const MIN_CANVAS_HEIGHT = 360;
const MIN_CANVAS_WIDTH = 640;
const MAX_DELTA_SECONDS = 1 / 30;
const ROUND_END_SAFETY_MS = 90;
const GRID_COLUMNS = 17;
const GRID_ROWS = 11;
const PLAYER_RADIUS_IN_CELLS = 0.38;
const PLAYER_SPEED_CELLS_PER_SECOND = 5.6;
const SOURCE_GRID_X = 67;
const SOURCE_GRID_Y = 70;
const SOURCE_CELL_SIZE = 73;
const CRAZY_ARCADE_ASSETS = {
  background: "/games/crazy-arcade/images/background.webp",
  bomb: "/games/crazy-arcade/images/water-bomb.png",
  playerDown: "/games/crazy-arcade/images/player-down.png",
  playerLeft: "/games/crazy-arcade/images/player-left.png",
  playerRight: "/games/crazy-arcade/images/player-right.png",
  playerUp: "/games/crazy-arcade/images/player-up.png",
} as const;

type AssetKey = keyof typeof CRAZY_ARCADE_ASSETS;
type Direction = "down" | "left" | "right" | "up";

type Cell = Readonly<{
  column: number;
  row: number;
}>;

type GridPosition = Readonly<{
  column: number;
  row: number;
}>;

type BackgroundLayout = Readonly<{
  height: number;
  scale: number;
  width: number;
  x: number;
  y: number;
}>;

type GameState = {
  bombCells: Set<string>;
  elapsedMs: number;
  walkDistance: number;
  hasResolved: boolean;
  lastDirection: Direction;
  lastTimestamp: number | null;
  passableBombCells: Set<string>;
  playerPosition: GridPosition;
  pressedDirections: Set<Direction>;
  targetCell: Cell;
};

const KEY_TO_DIRECTION = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
} satisfies Record<string, Direction>;

function isDirectionKey(key: string): key is keyof typeof KEY_TO_DIRECTION {
  return key in KEY_TO_DIRECTION;
}

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function dispatchFailure() {
  window.dispatchEvent(new CustomEvent(MICROGAME_FAILURE_EVENT));
}

function getCellKey(cell: Cell) {
  return `${cell.column}:${cell.row}`;
}

function getRandomCell() {
  return {
    column: Math.floor(Math.random() * GRID_COLUMNS),
    row: Math.floor(Math.random() * GRID_ROWS),
  } satisfies Cell;
}

function getManhattanDistance(first: Cell, second: Cell) {
  return (
    Math.abs(first.column - second.column) + Math.abs(first.row - second.row)
  );
}

function createInitialState() {
  const playerCell = getRandomCell();
  const targetCell = getRandomCell();

  if (getManhattanDistance(playerCell, targetCell) < 5) {
    return createInitialState();
  }

  return {
    bombCells: new Set<string>(),
    elapsedMs: 0,
    walkDistance: 0,
    hasResolved: false,
    lastDirection: "down",
    lastTimestamp: null,
    passableBombCells: new Set<string>(),
    playerPosition: clampPlayerPosition(playerCell),
    pressedDirections: new Set<Direction>(),
    targetCell,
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

async function preloadCrazyArcadeImages() {
  const entries = await Promise.all(
    Object.entries(CRAZY_ARCADE_ASSETS).map(async ([key, src]) => {
      const image = await preloadImage(src);

      return [key, image] as const;
    }),
  );

  return Object.fromEntries(entries) as Record<AssetKey, HTMLImageElement>;
}

function getContainLayout(
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.min(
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

function getGridLayout(layout: BackgroundLayout) {
  return {
    cellSize: SOURCE_CELL_SIZE * layout.scale,
    x: layout.x + SOURCE_GRID_X * layout.scale,
    y: layout.y + SOURCE_GRID_Y * layout.scale,
  };
}

function getCellCenter(cell: Cell, layout: BackgroundLayout) {
  return getGridPositionCenter(cell, layout);
}

function getGridPositionCenter(
  position: GridPosition,
  layout: BackgroundLayout,
) {
  const grid = getGridLayout(layout);

  return {
    x: grid.x + (position.column + 0.5) * grid.cellSize,
    y: grid.y + (position.row + 0.5) * grid.cellSize,
  };
}

function drawFallbackBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const gradient = context.createLinearGradient(0, 0, width, height);

  gradient.addColorStop(0, "#0284c7");
  gradient.addColorStop(1, "#0f766e");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawBackground(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  width: number,
  height: number,
) {
  if (!image) {
    drawFallbackBackground(context, width, height);
    return null;
  }

  context.fillStyle = "#003f92";
  context.fillRect(0, 0, width, height);
  const layout = getContainLayout(image, width, height);

  context.drawImage(image, layout.x, layout.y, layout.width, layout.height);
  return layout;
}

function drawTarget(
  context: CanvasRenderingContext2D,
  cell: Cell,
  layout: BackgroundLayout,
  elapsedMs: number,
) {
  const grid = getGridLayout(layout);
  const center = getCellCenter(cell, layout);
  const pulse = 0.5 + Math.sin(elapsedMs / 150) * 0.5;
  const radius = grid.cellSize * (0.34 + pulse * 0.06);

  context.save();
  context.globalAlpha = 0.92;
  context.fillStyle = "rgba(250, 204, 21, 0.28)";
  context.strokeStyle = "#fde047";
  context.lineWidth = Math.max(3, grid.cellSize * 0.06);
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.strokeStyle = "rgba(255, 255, 255, 0.9)";
  context.lineWidth = Math.max(2, grid.cellSize * 0.028);
  context.beginPath();
  context.moveTo(center.x - radius * 0.58, center.y);
  context.lineTo(center.x + radius * 0.58, center.y);
  context.moveTo(center.x, center.y - radius * 0.58);
  context.lineTo(center.x, center.y + radius * 0.58);
  context.stroke();
  context.restore();
}

function drawBomb(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  cell: Cell,
  layout: BackgroundLayout,
) {
  const grid = getGridLayout(layout);
  const center = getCellCenter(cell, layout);
  const width = grid.cellSize * 0.89;
  const height = width * 1.64;

  context.save();
  context.shadowBlur = 16;
  context.shadowColor = "rgba(34, 211, 238, 0.58)";

  if (image) {
    context.drawImage(
      image,
      center.x - width / 2,
      center.y - height * 0.56,
      width,
      height,
    );
  } else {
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(center.x, center.y, width * 0.42, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawPlayer(
  context: CanvasRenderingContext2D,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
  state: GameState,
  layout: BackgroundLayout,
) {
  const image =
    images[
      state.lastDirection === "up"
        ? "playerUp"
        : state.lastDirection === "left"
          ? "playerLeft"
          : state.lastDirection === "right"
            ? "playerRight"
            : "playerDown"
    ];
  const grid = getGridLayout(layout);
  const center = getGridPositionCenter(state.playerPosition, layout);
  const width = grid.cellSize * 1.03;
  const height = width * 1.18;

  context.save();
  context.fillStyle = "#00426e55";
  context.beginPath();
  context.ellipse(
    center.x,
    center.y + height * 0.32,
    width * 0.43,
    height * 0.13,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  const stride = state.pressedDirections.size
    ? Math.sin(state.walkDistance * Math.PI)
    : 0;
  context.translate(center.x, center.y - height * 0.075 * Math.abs(stride));
  context.rotate(stride * 0.065);
  context.translate(-center.x, -center.y);

  if (image) {
    context.drawImage(
      image,
      center.x - width / 2,
      center.y - height * 0.64,
      width,
      height,
    );
  } else {
    context.fillStyle = "#f8fafc";
    context.beginPath();
    context.arc(center.x, center.y, width * 0.38, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawMission(
  c: CanvasRenderingContext2D,
  state: GameState,
  layout: BackgroundLayout,
  beatDurationMs: number,
  beatCount: number,
) {
  const installed = state.bombCells.has(getCellKey(state.targetCell));
  const ready =
    getCellKey(getNearestCell(state.playerPosition)) ===
    getCellKey(state.targetCell);
  const target = getCellCenter(state.targetCell, layout);
  const size = getGridLayout(layout).cellSize;
  const beat = state.elapsedMs / beatDurationMs;
  const bounce = Math.sin(beat * Math.PI * 2);
  c.save();
  c.translate(target.x, target.y);
  c.scale(size, size);
  c.lineJoin = "round";
  c.strokeStyle = installed ? "#006c53" : "#9a4605";
  c.fillStyle = installed ? "#53ff92" : "#ffe33a";
  c.lineWidth = 0.055;
  c.translate(0, -0.85 + bounce * 0.055);
  c.beginPath();
  if (installed) {
    c.moveTo(-0.3, -0.08);
    c.lineTo(-0.1, 0.12);
    c.lineTo(0.3, -0.28);
    c.lineWidth = 0.19;
    c.stroke();
    c.strokeStyle = "#77ff76";
    c.lineWidth = 0.11;
    c.stroke();
  } else {
    c.moveTo(-0.13, -0.43);
    c.lineTo(0.13, -0.43);
    c.lineTo(0.13, -0.25);
    c.lineTo(0.34, -0.25);
    c.lineTo(0, 0.1);
    c.lineTo(-0.34, -0.25);
    c.lineTo(-0.13, -0.25);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();

  c.save();
  c.translate(layout.x, layout.y);
  c.scale(layout.scale, layout.scale);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#003986";
  c.fillRect(1364, 113, 252, 43);
  c.font = "bold 28px sans-serif";
  c.fillStyle = "white";
  c.fillText("TIME", 1424, 136);
  c.font = "bold 38px monospace";
  c.fillStyle = "#ffe853";
  c.fillText(
    String(Math.max(0, beatCount - Math.floor(beat))).padStart(2, "0"),
    1540,
    136,
  );
  c.fillStyle = "#006acd";
  c.fillRect(1348, 235, 270, 445);
  c.fillStyle = "#002c75";
  c.beginPath();
  c.roundRect(1358, 240, 252, 430, 16);
  c.fill();
  c.font = "bold 25px sans-serif";
  c.fillStyle = "#a0eaff";
  c.fillText("물풍선 미션", 1479, 288);
  c.font = "bold 21px sans-serif";
  c.fillStyle = "white";
  c.fillText("나", 1540, 187);
  c.fillStyle = "#1261af";
  c.fillRect(1375, 321, 208, 2);
  c.font = "900 36px sans-serif";
  c.fillStyle = installed ? "#85ff9c" : "#ffef61";
  c.fillText(
    installed ? "설치 완료!" : ready ? "SPACE!" : "목표로 이동",
    1479,
    380,
  );
  c.font = "bold 27px sans-serif";
  c.fillStyle = "white";
  c.fillText("방향키  이동", 1479, 471);
  c.fillText("Space  설치", 1479, 521);
  c.fillStyle = "#83deff";
  c.fillText(
    `속도  ×${(RHYTHM_DURATION_MS / beatDurationMs).toFixed(1)}`,
    1479,
    619,
  );
  c.restore();
}

function drawScene(
  context: CanvasRenderingContext2D,
  images: Partial<Record<AssetKey, HTMLImageElement>>,
  state: GameState,
  width: number,
  height: number,
  beatDurationMs: number,
  beatCount: number,
) {
  const layout = drawBackground(
    context,
    images.background ?? null,
    width,
    height,
  );

  if (!layout) {
    return;
  }

  drawTarget(context, state.targetCell, layout, state.elapsedMs);
  Array.from(state.bombCells).forEach((cellKey) => {
    const [column, row] = cellKey.split(":").map(Number);

    drawBomb(context, images.bomb, { column, row }, layout);
  });
  drawPlayer(context, images, state, layout);
  drawMission(context, state, layout, beatDurationMs, beatCount);
}

function clampPlayerPosition(position: GridPosition) {
  return {
    column: Math.min(
      Math.max(position.column, PLAYER_RADIUS_IN_CELLS),
      GRID_COLUMNS - 1 - PLAYER_RADIUS_IN_CELLS,
    ),
    row: Math.min(
      Math.max(position.row, PLAYER_RADIUS_IN_CELLS),
      GRID_ROWS - 1 - PLAYER_RADIUS_IN_CELLS,
    ),
  } satisfies GridPosition;
}

function getNearestCell(position: GridPosition) {
  return {
    column: Math.min(
      Math.max(Math.round(position.column), 0),
      GRID_COLUMNS - 1,
    ),
    row: Math.min(Math.max(Math.round(position.row), 0), GRID_ROWS - 1),
  } satisfies Cell;
}

function isCircleOverCell(position: GridPosition, cell: Cell) {
  const cellLeft = cell.column - 0.5;
  const cellRight = cell.column + 0.5;
  const cellTop = cell.row - 0.5;
  const cellBottom = cell.row + 0.5;
  const closestX = Math.min(Math.max(position.column, cellLeft), cellRight);
  const closestY = Math.min(Math.max(position.row, cellTop), cellBottom);
  const distanceX = position.column - closestX;
  const distanceY = position.row - closestY;

  return (
    distanceX * distanceX + distanceY * distanceY <
    PLAYER_RADIUS_IN_CELLS * PLAYER_RADIUS_IN_CELLS
  );
}

function isPositionBlocked(
  position: GridPosition,
  bombCells: ReadonlySet<string>,
  passableBombCells: ReadonlySet<string>,
) {
  return Array.from(bombCells).some((cellKey) => {
    const [column, row] = cellKey.split(":").map(Number);
    const bombCell = { column, row } satisfies Cell;

    if (passableBombCells.has(cellKey)) {
      return false;
    }

    return isCircleOverCell(position, bombCell);
  });
}

function getMovementVector(pressedDirections: ReadonlySet<Direction>) {
  const x =
    (pressedDirections.has("right") ? 1 : 0) -
    (pressedDirections.has("left") ? 1 : 0);
  const y =
    (pressedDirections.has("down") ? 1 : 0) -
    (pressedDirections.has("up") ? 1 : 0);
  const length = Math.hypot(x, y);

  if (length === 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: x / length,
    y: y / length,
  };
}

function getMovedPosition(state: GameState, deltaSeconds: number) {
  const movement = getMovementVector(state.pressedDirections);
  const distance = PLAYER_SPEED_CELLS_PER_SECOND * deltaSeconds;
  const nextColumnPosition = clampPlayerPosition({
    ...state.playerPosition,
    column: state.playerPosition.column + movement.x * distance,
  });
  const columnPosition = isPositionBlocked(
    nextColumnPosition,
    state.bombCells,
    state.passableBombCells,
  )
    ? state.playerPosition
    : nextColumnPosition;
  const nextRowPosition = clampPlayerPosition({
    ...columnPosition,
    row: columnPosition.row + movement.y * distance,
  });

  if (
    isPositionBlocked(nextRowPosition, state.bombCells, state.passableBombCells)
  ) {
    return columnPosition;
  }

  return nextRowPosition;
}

function getNextPassableBombCells(
  playerPosition: GridPosition,
  passableBombCells: ReadonlySet<string>,
) {
  return new Set(
    [...passableBombCells].filter((cellKey) => {
      const [column, row] = cellKey.split(":").map(Number);

      return isCircleOverCell(playerPosition, { column, row });
    }),
  );
}

function playBombInstallSound() {
  bgmLibrary
    .playSoundEffect("crazyArcadeBombInstall")
    .catch((error: unknown) => {
      console.error(error);
    });
}

export function useCrazyArcadeGameCanvas(
  gameBeatCount: number,
  beatDurationMs: number,
  isActive: boolean,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const imagesRef = useRef<Partial<Record<AssetKey, HTMLImageElement>>>({});
  const stateRef = useRef<GameState>(createInitialState());

  useEffect(() => {
    preloadCrazyArcadeImages()
      .then((images) => {
        imagesRef.current = images;
      })
      .catch((error: unknown) => {
        console.error(error);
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

    const speedMultiplier = RHYTHM_DURATION_MS / beatDurationMs;
    const roundDurationMs = gameBeatCount * beatDurationMs;

    const resizeCanvas = () => {
      const width = Math.max(window.innerWidth, MIN_CANVAS_WIDTH);
      const height = Math.max(window.innerHeight, MIN_CANVAS_HEIGHT);
      const pixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const resolveRound = () => {
      if (!isActive || stateRef.current.hasResolved) {
        return;
      }

      const hasTargetBomb = stateRef.current.bombCells.has(
        getCellKey(stateRef.current.targetCell),
      );

      stateRef.current = {
        ...stateRef.current,
        hasResolved: true,
      };

      if (hasTargetBomb) {
        dispatchClear();
        return;
      }

      dispatchFailure();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isActive || stateRef.current.hasResolved) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        event.stopImmediatePropagation();

        const bombCell = getNearestCell(stateRef.current.playerPosition);
        const cellKey = getCellKey(bombCell);

        if (!stateRef.current.bombCells.has(cellKey)) {
          stateRef.current = {
            ...stateRef.current,
            bombCells: new Set([...stateRef.current.bombCells, cellKey]),
            passableBombCells: new Set([
              ...stateRef.current.passableBombCells,
              cellKey,
            ]),
          };
          playBombInstallSound();
        }
        return;
      }

      if (!isDirectionKey(event.key)) {
        return;
      }

      const direction = KEY_TO_DIRECTION[event.key];

      event.preventDefault();
      event.stopImmediatePropagation();

      stateRef.current = {
        ...stateRef.current,
        lastDirection: direction,
        pressedDirections: new Set([
          ...stateRef.current.pressedDirections,
          direction,
        ]),
      };
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!isDirectionKey(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      const direction = KEY_TO_DIRECTION[event.key];

      stateRef.current = {
        ...stateRef.current,
        pressedDirections: new Set(
          [...stateRef.current.pressedDirections].filter(
            (pressedDirection) => pressedDirection !== direction,
          ),
        ),
      };
    };

    const render = (timestamp: number) => {
      const pixelRatio = window.devicePixelRatio || 1;
      const width = canvas.width / pixelRatio;
      const height = canvas.height / pixelRatio;
      const previousTimestamp = stateRef.current.lastTimestamp ?? timestamp;
      const deltaSeconds = !isActive
        ? 0
        : Math.min((timestamp - previousTimestamp) / 1000, MAX_DELTA_SECONDS);
      const elapsedMs = stateRef.current.elapsedMs + deltaSeconds * 1000;
      const playerPosition = getMovedPosition(
        stateRef.current,
        deltaSeconds * speedMultiplier,
      );
      const passableBombCells = getNextPassableBombCells(
        playerPosition,
        stateRef.current.passableBombCells,
      );

      stateRef.current = {
        ...stateRef.current,
        elapsedMs,
        walkDistance:
          stateRef.current.walkDistance +
          Math.hypot(
            playerPosition.column - stateRef.current.playerPosition.column,
            playerPosition.row - stateRef.current.playerPosition.row,
          ),
        lastTimestamp: timestamp,
        passableBombCells,
        playerPosition,
      };

      drawScene(
        context,
        imagesRef.current,
        stateRef.current,
        width,
        height,
        beatDurationMs,
        gameBeatCount,
      );

      if (elapsedMs >= roundDurationMs - ROUND_END_SAFETY_MS) {
        resolveRound();
      }

      frameRef.current = gameClock.requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    window.addEventListener("keyup", handleKeyUp, { capture: true });
    frameRef.current = gameClock.requestAnimationFrame(render);

    return () => {
      if (frameRef.current !== null) {
        gameClock.cancelAnimationFrame(frameRef.current);
      }

      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      window.removeEventListener("keyup", handleKeyUp, { capture: true });
    };
  }, [gameBeatCount, beatDurationMs, isActive]);

  return canvasRef;
}
