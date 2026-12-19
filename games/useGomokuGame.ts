"use client";

import { gameClock } from "@/lib/gameClock";
import type { RefObject } from "react";
import { useCallback, useMemo, useRef, useState } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

export type GomokuStoneColor = "black" | "white";

export type GomokuPoint = Readonly<{
  column: number;
  row: number;
}>;

export type GomokuStone = Readonly<
  GomokuPoint & {
    color: GomokuStoneColor;
  }
>;

const STONE_PLACED_SOUND_SRC = "/games/gomoku/sounds/stone-placed.mp3";
// Board coordinates skip I. Black opens and blocks one of White's threats last.
const OPENINGS = [
  "K10 L10 L9 M8 K9 K8 J9 H9 M9 N9 J8 J10 L8 L7 O10 L11 K6 G8 K11 K12 F7 M10 O8",
  "K10 K11 J11 L9 J10 L10 L8 J12 M9 K9 H13 K7 J8 J9 H9 K8 K6 J7 H6 M10 N11 L11 K12 H10 G11 L7 M6 H7 G7",
  "K10 L10 L11 J9 L9 K8 M8 J11 N7 O6 K11 J10 J8 J12 J13 K9 K12 H14 M10 N9 K13 K14 M9 M7 H10 L8 N6",
  "K10 L11 K9 L10 K11 K12 K8 K7 L9 L12 M9 L13 L14 N9 J9 H9 M10 J7 N11 O12 M14 L7 M7 M8 K6 H7 G7 J12 O10 H12 M12",
  "K10 J10 K11 K9 L8 J11 J9 H8 H11 H10 K12 K13 L12 J12 J13 M13 H14 L11 G15 F16 L13 L14 K14 M12 K15 M15 N16 M14 M11",
  "K10 L11 M10 L10 L9 J11 N11 K8 O12 P13 K11 J10 K12 K13 J9 J12 J13 K9 L14 L8 M7 H11 G12 J8 M11 G10 F9 M8 N8",
  "K10 K9 J11 L9 M9 L10 J9 L11 L8 L12 L13 J10 K7 J6 N10 O11 K12 H10 M14 N15 M13 M15 O15 K11 H9 J8 H7 M11 N12",
] as const;

function createPosition(): readonly GomokuStone[] {
  const moves = OPENINGS[Math.floor(Math.random() * OPENINGS.length)];
  const swapAxes = Math.random() < 0.5;
  const flipX = Math.random() < 0.5;
  const flipY = Math.random() < 0.5;
  return moves.split(" ").map((move, index) => {
    const x = "ABCDEFGHJKLMNOPQRST".indexOf(move[0]);
    const y = 19 - Number(move.slice(1));
    const [column, row] = swapAxes ? [y, x] : [x, y];
    return {
      column: flipX ? 18 - column : column,
      row: flipY ? 18 - row : row,
      color: index % 2 === 0 ? "black" : "white",
    };
  });
}

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function isSamePoint(first: GomokuPoint, second: GomokuPoint) {
  return first.column === second.column && first.row === second.row;
}

function isOccupied(point: GomokuPoint, stones: readonly GomokuStone[]) {
  return stones.some((stone) => isSamePoint(stone, point));
}

function hasStoneAt(
  point: GomokuPoint,
  stones: readonly GomokuStone[],
  color: GomokuStoneColor,
) {
  return stones.some(
    (stone) => stone.color === color && isSamePoint(stone, point),
  );
}

function countContiguousStones(
  origin: GomokuPoint,
  stones: readonly GomokuStone[],
  color: GomokuStoneColor,
  deltaColumn: number,
  deltaRow: number,
) {
  let count = 0;
  let point = {
    column: origin.column + deltaColumn,
    row: origin.row + deltaRow,
  } satisfies GomokuPoint;

  while (hasStoneAt(point, stones, color)) {
    count += 1;
    point = {
      column: point.column + deltaColumn,
      row: point.row + deltaRow,
    };
  }

  return count;
}

function createsFiveInARow(
  point: GomokuPoint,
  stones: readonly GomokuStone[],
  color: GomokuStoneColor,
) {
  const directions = [
    { column: 1, row: 0 },
    { column: 0, row: 1 },
    { column: 1, row: 1 },
    { column: 1, row: -1 },
  ] satisfies GomokuPoint[];

  return directions.some(({ column, row }) => {
    const lineLength =
      1 +
      countContiguousStones(point, stones, color, column, row) +
      countContiguousStones(point, stones, color, -column, -row);

    return lineLength >= 5;
  });
}

function playStoneSound(audioRef: RefObject<HTMLAudioElement | null>) {
  if (!audioRef.current) {
    audioRef.current = gameClock.createAudio(STONE_PLACED_SOUND_SRC);
  }

  audioRef.current.currentTime = 0;
  audioRef.current.play().catch(() => {
    // Browsers can reject audio until a trusted gesture fully unlocks playback.
  });
}

export function useGomokuGame() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasResolvedRef = useRef(false);
  const [position] = useState(createPosition);
  const [placedStone, setPlacedStone] = useState<GomokuStone | null>(null);

  const stones = useMemo(
    () => (placedStone ? [...position, placedStone] : position),
    [position, placedStone],
  );

  const playAtPoint = useCallback(
    (point: GomokuPoint) => {
      if (hasResolvedRef.current || isOccupied(point, position)) {
        return;
      }

      const nextStone = {
        color: "white",
        ...point,
      } satisfies GomokuStone;

      hasResolvedRef.current = true;
      setPlacedStone(nextStone);
      playStoneSound(audioRef);

      if (createsFiveInARow(point, [...position, nextStone], "white")) {
        dispatchClear();
      }
    },
    [position],
  );

  return {
    playAtPoint,
    stones,
  };
}
