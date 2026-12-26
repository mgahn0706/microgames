"use client";

import { gameClock } from "@/lib/gameClock";
import { useCallback, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

export type StarBit = Readonly<{
  id: string;
  imageSrc: string;
  rotationDelaySeconds: number;
  x: number;
  y: number;
}>;

export type GalaxyCursorPosition = Readonly<{
  x: number;
  y: number;
}>;

const COLLECT_SOUND_SRC =
  "/games/super-mario-galaxy/sounds/star-bits-dragged.mp3";
const SUCCESS_SOUND_SRC =
  "/games/super-mario-galaxy/sounds/star-bits-dragged-successfully.mp3";
const STAR_BIT_HIT_RADIUS_PX = 52;
const STAR_BIT_IMAGES = [
  "/games/super-mario-galaxy/images/blue-bits.png",
  "/games/super-mario-galaxy/images/green-bits.png",
  "/games/super-mario-galaxy/images/purple-bits.png",
  "/games/super-mario-galaxy/images/red-bits.png",
  "/games/super-mario-galaxy/images/white-bits.png",
  "/games/super-mario-galaxy/images/yellow-bits.png",
] as const;
const STAR_BIT_POSITIONS = [
  { x: 16, y: 24 },
  { x: 29, y: 62 },
  { x: 39, y: 35 },
  { x: 51, y: 70 },
  { x: 62, y: 28 },
  { x: 75, y: 58 },
  { x: 84, y: 31 },
  { x: 20, y: 75 },
  { x: 47, y: 21 },
  { x: 68, y: 78 },
] as const;

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function startOneShotSound(src: string) {
  const audio = gameClock.createAudio(src);

  audio.volume = 0.92;
  audio.play().catch((error: unknown) => {
    console.error(error);
  });
}

function shuffleItems<T>(items: readonly T[]) {
  const nextItems = [...items];

  for (let index = nextItems.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const currentItem = nextItems[index];
    const swapItem = nextItems[swapIndex];

    nextItems[index] = swapItem;
    nextItems[swapIndex] = currentItem;
  }

  return nextItems;
}

function createStarBits() {
  const positions = shuffleItems(STAR_BIT_POSITIONS);

  return STAR_BIT_IMAGES.map((imageSrc, index) => {
    const position = positions[index];

    if (!position) {
      throw new Error("Missing star bit position.");
    }

    return {
      id: imageSrc,
      imageSrc,
      rotationDelaySeconds: -Math.random() * 1.5,
      x: position.x,
      y: position.y,
    } satisfies StarBit;
  });
}

function getDistanceFromPointer(
  bit: StarBit,
  bounds: DOMRect,
  pointerX: number,
  pointerY: number,
) {
  const bitX = bounds.left + (bounds.width * bit.x) / 100;
  const bitY = bounds.top + (bounds.height * bit.y) / 100;

  return Math.hypot(pointerX - bitX, pointerY - bitY);
}

export function useSuperMarioGalaxyGame() {
  const [bits] = useState(createStarBits);
  const collected = useRef<readonly string[]>([]);
  const [collectedBitIds, setCollectedBitIds] = useState<readonly string[]>([]);
  const [pointerPosition, setPointerPosition] =
    useState<GalaxyCursorPosition | null>(null);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      setPointerPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const touchedBit = bits.find(
        (bit) =>
          !collected.current.includes(bit.id) &&
          getDistanceFromPointer(bit, bounds, event.clientX, event.clientY) <=
            STAR_BIT_HIT_RADIUS_PX,
      );
      if (!touchedBit) return;

      const next = [...collected.current, touchedBit.id];
      collected.current = next;
      setCollectedBitIds(next);
      startOneShotSound(COLLECT_SOUND_SRC);
      if (next.length === bits.length) {
        startOneShotSound(SUCCESS_SOUND_SRC);
        dispatchClear();
      }
    },
    [bits],
  );

  return {
    bits,
    collectedBitIds,
    handlePointerEnter: handlePointerMove,
    handlePointerLeave: () => setPointerPosition(null),
    handlePointerMove,
    pointerPosition,
  };
}
