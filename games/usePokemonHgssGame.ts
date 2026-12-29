"use client";

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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

function isComplete(pieces: readonly Piece[]) {
  return pieces.every(
    ({ home, slot, turns }) => home === slot && turns % 4 === 0,
  );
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
  const complete = isComplete(pieces);
  const [drag, setDrag] = useState<Drag | null>(null);

  function undo() {
    if (!isActive || complete || drag || history.length <= 1) return;
    setHistory((previous) => previous.slice(0, -1));
  }

  const currentPieces = useEffectEvent(() => pieces);

  useLayoutEffect(() => {
    const root = board.current;
    if (!root || !isActive || complete) return;

    let held: {
      pointer: number;
      piece: Piece;
      start: Point;
      boardOrigin: Point;
      width: number;
      height: number;
      threshold: number;
      moved: boolean;
      hover?: number;
    } | null = null;

    function begin(event: PointerEvent) {
      if (!root || !event.isPrimary || event.button !== 0) return;
      reset();
      const rect = root.getBoundingClientRect();
      const width = rect.width / 8;
      const height = rect.height / 6;
      const x = (event.clientX - rect.left) / width;
      const y = (event.clientY - rect.top) / height;
      // Ignore any visual translation left over from an interrupted drag.
      const piece = currentPieces().find((candidate) => {
        const slot = slotPosition(candidate.slot);
        return (
          Math.abs(x - slot.x / tileSize - 0.5) <= 0.5 &&
          Math.abs(y - slot.y / tileSize - 0.5) <= 0.5
        );
      });
      if (!piece) return;
      event.preventDefault();
      if (event.isTrusted) root.setPointerCapture(event.pointerId);
      held = {
        pointer: event.pointerId,
        piece,
        start: { x: event.clientX, y: event.clientY },
        boardOrigin: { x: rect.left, y: rect.top },
        width,
        height,
        threshold: event.pointerType === "touch" ? 12 : 8,
        moved: false,
      };
    }

    function sample(event: PointerEvent) {
      if (!held || event.pointerId !== held.pointer) return;
      const x = event.clientX - held.start.x;
      const y = event.clientY - held.start.y;
      held.moved ||= Math.hypot(x, y) >= held.threshold;
      const { piece, width, height, boardOrigin } = held;
      const origin = slotPosition(piece.slot);
      const centerX = origin.x / tileSize + 0.5 + x / width;
      const centerY = origin.y / tileSize + 0.5 + y / height;
      const pointerX = (event.clientX - boardOrigin.x) / width;
      const pointerY = (event.clientY - boardOrigin.y) / height;
      // Sockets are fixed for the whole round. Only geometry matters here.
      const candidates = layouts[design].map((slot) => {
        const position = slotPosition(slot);
        const cx = position.x / tileSize + 0.5;
        const cy = position.y / tileSize + 0.5;
        return {
          slot,
          center: Math.max(Math.abs(centerX - cx), Math.abs(centerY - cy)),
          pointer: Math.max(Math.abs(pointerX - cx), Math.abs(pointerY - cy)),
        };
      });
      const margin = Math.min(0.2, 16 / Math.min(width, height));
      const previous = candidates.find(({ slot }) => slot === held?.hover);
      // Allow diagonal approaches on the first sample, including pointerup.
      const radius = 0.5 + Math.max(0.05, margin);
      const direct = candidates.find(({ pointer }) => pointer <= 0.5);
      const nearest = candidates
        .filter(({ center }) => center <= radius)
        .sort((a, b) => a.center - b.center)[0];
      const nearby = candidates
        .filter(({ pointer }) => pointer <= radius)
        .sort((a, b) => a.pointer - b.pointer)[0];
      const hover =
        previous && previous.pointer <= radius
          ? previous.slot
          : (direct?.slot ?? nearest?.slot ?? nearby?.slot);
      held.hover = hover;
      return {
        home: held.piece.home,
        offset: { x, y },
        hover,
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
      const { moved, piece: source } = held;
      reset();
      const destination = last.hover;
      if (moved && (destination === undefined || destination === source.slot))
        return;
      const next = currentPieces().map((piece) => {
        if (piece.home === source.home) {
          return moved && destination !== undefined
            ? { ...piece, slot: destination }
            : { ...piece, turns: piece.turns + 1 };
        }
        return moved && piece.slot === destination
          ? { ...piece, slot: source.slot }
          : piece;
      });
      setHistory((previous) => [...previous, next]);
      void bgmLibrary
        .playSoundEffect("rummikubTilePlaced")
        .catch(console.error);
      if (isComplete(next))
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
    }

    root.addEventListener("pointerdown", begin);
    root.addEventListener("lostpointercapture", cancel);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", reset);
    return () => {
      root.removeEventListener("pointerdown", begin);
      root.removeEventListener("lostpointercapture", cancel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", reset);
    };
  }, [isActive, complete, design]);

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
