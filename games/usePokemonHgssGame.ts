"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

// The sheet contains four different stone carvings. Only cut along existing seams.
const layouts = [
  [1, 5, 8, 10],
  [0, 6, 9, 13],
  [1, 4, 9, 15],
  [0, 7, 9, 13],
] as const;

export const tileSize = 32;
const sheetUrl = "/games/pokemon-hgss/images/tile-puzzles.png";

export function slotPosition(slot: number) {
  if (slot < 16)
    return {
      x: 64 + (slot % 4) * tileSize,
      y: 32 + Math.floor(slot / 4) * tileSize,
    };
  return { x: slot < 18 ? 32 : 192, y: slot % 2 === 0 ? 48 : 112 };
}

type Piece = Readonly<{ home: number; slot: number; turns: number }>;
type Point = Readonly<{ x: number; y: number }>;
type Drag = Readonly<{
  home: number;
  offset: Point;
  hover: number | undefined;
}>;

function contains(rect: DOMRect, x: number, y: number) {
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
}

export function isPlaced(piece: Piece) {
  return piece.home === piece.slot && piece.turns % 4 === 0;
}

function createPuzzle(): Readonly<{
  design: number;
  pieces: readonly Piece[];
}> {
  const design = Math.floor(Math.random() * layouts.length);
  const homes = layouts[design];
  const order = homes.reduce<number[]>((list, id) => {
    const i = Math.floor(Math.random() * (list.length + 1));
    return [...list.slice(0, i), id, ...list.slice(i)];
  }, []);
  const rotated = Math.floor(Math.random() * 4);
  return {
    design,
    pieces: order.map((home, index) => ({
      home,
      slot: 16 + index,
      turns: index === rotated || index === (rotated + 1) % 4 ? 3 : 0,
    })),
  };
}

// Remove the atlas's two solid packing colors, leaving the stone outlines intact.
function drawCarving(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  design: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(
    image,
    (design % 2) * 128,
    384 + Math.floor(design / 2) * 128,
    128,
    128,
    0,
    0,
    128,
    128,
  );
  const pixels = ctx.getImageData(0, 0, 128, 128);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const color = data[i] * 65536 + data[i + 1] * 256 + data[i + 2];
    if (color === 0xe5ab40 || color === 0x3589ce) data[i + 3] = 0;
  }
  ctx.putImageData(pixels, 0, 0);
}

export function usePokemonHgssGame(isActive: boolean) {
  const board = useRef<HTMLDivElement>(null);
  const [initial] = useState(createPuzzle);
  const { design } = initial;
  const [history, setHistory] = useState<readonly (readonly Piece[])[]>([
    initial.pieces,
  ]);
  const pieces = history[history.length - 1];
  const complete = pieces.every(isPlaced);
  const [drag, setDrag] = useState<Drag | null>(null);

  function undo() {
    if (!isActive || complete || drag || history.length <= 1) return;
    setHistory((previous) => previous.slice(0, -1));
  }

  useLayoutEffect(() => {
    const root = board.current;
    if (!root || !isActive || complete) return;

    // Use viewport pixels for picking, movement and placement. The targets
    // stay fixed while the dragged tile is translated.
    const tiles = pieces.map((piece) => ({
      piece,
      tile: root.querySelector<HTMLElement>(`[data-tile="${piece.home}"]`)!,
      socket: root.querySelector<HTMLElement>(`[data-socket="${piece.home}"]`),
    }));
    let held: {
      pointer: number;
      piece: Piece;
      start: Point;
      origin: DOMRect;
      socket: HTMLElement | null;
      threshold: number;
      moved: boolean;
    } | null = null;

    function begin(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      const selected = tiles.find(
        ({ piece, tile }) =>
          !isPlaced(piece) &&
          contains(tile.getBoundingClientRect(), event.clientX, event.clientY),
      );
      if (!selected) return;
      event.preventDefault();
      setDrag(null);
      held = {
        pointer: event.pointerId,
        piece: selected.piece,
        start: { x: event.clientX, y: event.clientY },
        origin: selected.tile.getBoundingClientRect(),
        socket: selected.socket,
        threshold: event.pointerType === "touch" ? 12 : 8,
        moved: false,
      };
    }

    function sample(event: PointerEvent) {
      if (!held || event.pointerId !== held.pointer) return;
      const x = event.clientX - held.start.x;
      const y = event.clientY - held.start.y;
      held.moved ||= Math.hypot(x, y) >= held.threshold;
      const rect = held.socket?.getBoundingClientRect();
      const over =
        rect &&
        (contains(rect, event.clientX, event.clientY) ||
          (Math.abs(held.origin.left + x - rect.left) <= rect.width * 0.68 &&
            Math.abs(held.origin.top + y - rect.top) <= rect.height * 0.68));
      return {
        home: held.piece.home,
        offset: { x, y },
        hover: over ? held.piece.home : undefined,
      };
    }

    function move(event: PointerEvent) {
      // Chrome can send a final move with no pressed buttons. Only the
      // release or an explicit cancel should end the gesture.
      if (event.pointerType === "mouse" && !event.buttons) return;
      const next = sample(event);
      if (next && held?.moved) setDrag(next);
    }

    function reset() {
      held = null;
      setDrag(null);
    }

    function cancel(event: PointerEvent) {
      if (event.pointerId === held?.pointer) reset();
    }

    function finish(event: PointerEvent) {
      const last = sample(event);
      if (!held || !last) return;
      const moved = held.moved;
      reset();
      if (moved && last.hover === undefined) return;
      const next = pieces.map((piece) => {
        if (piece.home !== last.home) return piece;
        return moved
          ? { ...piece, slot: piece.home }
          : { ...piece, turns: piece.turns + 1 };
      });
      setHistory((previous) => [...previous, next]);
      void bgmLibrary
        .playSoundEffect("rummikubTilePlaced")
        .catch(console.error);
      if (next.every(isPlaced))
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
    }

    root.addEventListener("pointerdown", begin);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", reset);
    return () => {
      root.removeEventListener("pointerdown", begin);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", reset);
    };
  }, [isActive, complete, pieces]);

  useEffect(() => {
    const root = board.current;
    if (!root) return;
    const image = new Image();
    image.onload = () => {
      const carving = document.createElement("canvas");
      carving.width = 128;
      carving.height = 128;
      drawCarving(carving, image, design);

      const ctx = root.querySelector("canvas")?.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, 256, 192, 0, 0, 256, 192);
      root
        .querySelectorAll<HTMLCanvasElement>("button canvas")
        .forEach((canvas) => {
          const home = Number(canvas.dataset.home);
          const x = (home % 4) * tileSize;
          const y = Math.floor(home / 4) * tileSize;
          canvas
            .getContext("2d")
            ?.drawImage(
              carving,
              x,
              y,
              tileSize,
              tileSize,
              0,
              0,
              tileSize,
              tileSize,
            );
        });
      ctx.drawImage(carving, 64, 32);
    };
    image.src = sheetUrl;
    return () => {
      image.onload = null;
    };
  }, [design]);

  return {
    board,
    undo,
    canUndo: isActive && !complete && history.length > 1 && !drag,
    complete,
    pieces,
    drag,
    hover: drag?.hover,
  };
}
