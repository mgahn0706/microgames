"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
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
  pointer: number;
  home: number;
  start: Point;
  threshold: number;
  offset: Point;
  moved: boolean;
}>;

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

function updateDrag(drag: Drag, event: PointerEvent<HTMLButtonElement>) {
  const dx = event.clientX - drag.start.x;
  const dy = event.clientY - drag.start.y;
  const scale =
    256 / event.currentTarget.parentElement!.getBoundingClientRect().width;
  return {
    ...drag,
    offset: { x: dx * scale, y: dy * scale },
    moved: drag.moved || Math.hypot(dx, dy) >= drag.threshold,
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
  const [initial] = useState(createPuzzle);
  const { design } = initial;
  const [history, setHistory] = useState<readonly (readonly Piece[])[]>([
    initial.pieces,
  ]);
  const pieces = history[history.length - 1];
  const complete = pieces.every(isPlaced);
  const [drag, setDrag] = useState<Drag | null>(null);
  const active = useRef<Drag | null>(null);
  function target(d: Drag) {
    const piece = pieces.find((p) => p.home === d.home);
    if (!piece || piece.slot === piece.home) return;
    const origin = slotPosition(piece.slot);
    const home = slotPosition(piece.home);
    // Only accept the matching socket. Allow a little overhang on every edge.
    if (
      Math.abs(origin.x + d.offset.x - home.x) <= tileSize * 0.68 &&
      Math.abs(origin.y + d.offset.y - home.y) <= tileSize * 0.68
    )
      return piece.home;
  }

  function undo() {
    if (!isActive || complete || active.current || history.length <= 1) return;
    setHistory((previous) => previous.slice(0, -1));
  }

  function begin(event: PointerEvent<HTMLButtonElement>, piece: Piece) {
    if (!isActive || active.current || isPlaced(piece) || event.button !== 0)
      return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = {
      pointer: event.pointerId,
      home: piece.home,
      start: { x: event.clientX, y: event.clientY },
      threshold: event.pointerType === "touch" ? 12 : 8,
      offset: { x: 0, y: 0 },
      moved: false,
    };
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (active.current?.pointer !== event.pointerId) return;
    active.current = updateDrag(active.current, event);
    if (active.current.moved) setDrag(active.current);
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    if (active.current?.pointer !== event.pointerId) return;
    const last = updateDrag(active.current, event);
    active.current = null;
    setDrag(null);
    if (!isActive || event.type !== "pointerup") return;
    if (last.moved && target(last) === undefined) return;
    const next = pieces.map((piece) => {
      if (piece.home !== last.home) return piece;
      return last.moved
        ? { ...piece, slot: piece.home }
        : { ...piece, turns: piece.turns + 1 };
    });
    setHistory((previous) => [...previous, next]);
    void bgmLibrary.playSoundEffect("rummikubTilePlaced").catch(console.error);
    if (next.every(isPlaced))
      window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
  }
  const board = useRef<HTMLDivElement>(null);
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
    hover: drag ? target(drag) : undefined,
    begin,
    move,
    finish,
  };
}
