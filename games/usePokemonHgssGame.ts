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

  useLayoutEffect(() => {
    if (isActive && complete)
      window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
  }, [isActive, complete]);

  const currentPieces = useEffectEvent(() => pieces);

  useLayoutEffect(() => {
    const root = board.current;
    if (!root || !isActive || complete) return;

    let held: {
      pointer: number;
      piece: Piece;
      start: Point;
      grab: Point;
      threshold: number;
      moved: boolean;
      lastOnTarget: number;
    } | null = null;

    function begin(event: PointerEvent) {
      if (!root || !event.isPrimary || event.button !== 0) return;
      reset();
      const tile =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-tile]")
          : null;
      if (!tile) return;
      const rect = tile.getBoundingClientRect();
      const piece = currentPieces().find(
        (candidate) => candidate.home === Number(tile.dataset.tile),
      );
      if (!piece) return;
      event.preventDefault();
      if (event.isTrusted) root.setPointerCapture(event.pointerId);
      held = {
        pointer: event.pointerId,
        piece,
        start: { x: event.clientX, y: event.clientY },
        grab: {
          x: (event.clientX - rect.left) / rect.width,
          y: (event.clientY - rect.top) / rect.height,
        },
        threshold: event.pointerType === "touch" ? 12 : 8,
        moved: false,
        lastOnTarget: -Infinity,
      };
    }

    function sample(event: PointerEvent) {
      if (!root || !held || event.pointerId !== held.pointer) return;
      const { start, grab, piece } = held;
      held.moved ||=
        Math.hypot(event.clientX - start.x, event.clientY - start.y) >=
        held.threshold;
      // Work in tile units so the preview and release agree even during board scaling.
      const rect = root.getBoundingClientRect();
      const pointerX = ((event.clientX - rect.left) * 8) / rect.width;
      const pointerY = ((event.clientY - rect.top) * 6) / rect.height;
      const left = pointerX - grab.x;
      const top = pointerY - grab.y;
      const origin = slotPosition(piece.slot);
      const candidates = layouts[design].map((slot) => {
        const pos = slotPosition(slot);
        const x = pos.x / tileSize;
        const y = pos.y / tileSize;
        const center = Math.max(Math.abs(left - x), Math.abs(top - y));
        const pointer = Math.max(
          Math.abs(pointerX - x - 0.5),
          Math.abs(pointerY - y - 0.5),
        );
        return { slot, center, pointer };
      });
      const home = candidates.find((c) => c.slot === piece.home)!;
      const distance = Math.min(home.center, home.pointer);
      if (distance <= 0.65) held.lastOnTarget = event.timeStamp;
      // A quick release can land just beyond the last displayed preview.
      const justPassed =
        event.timeStamp - held.lastOnTarget <= 110 && distance <= 1;
      const snapHome =
        piece.slot !== piece.home && (distance <= 0.75 || justPassed);
      const direct = candidates.find((c) => c.pointer <= 0.5);
      const nearest = candidates
        .filter((c) => c.center <= 0.7)
        .sort((a, b) => a.center - b.center)[0];
      const hover =
        (snapHome ? piece.home : undefined) ?? direct?.slot ?? nearest?.slot;
      return {
        home: piece.home,
        offset: { x: left - origin.x / tileSize, y: top - origin.y / tileSize },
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
      // Multiple releases can arrive before React commits the previous move.
      setHistory((previous) => {
        const latest = previous[previous.length - 1];
        const from = latest.find((piece) => piece.home === source.home)!.slot;
        if (isComplete(latest) || (moved && destination === from))
          return previous;
        const next = latest.map((piece) => {
          if (piece.home === source.home) {
            return moved && destination !== undefined
              ? { ...piece, slot: destination }
              : { ...piece, turns: piece.turns + 1 };
          }
          return moved && piece.slot === destination
            ? { ...piece, slot: from }
            : piece;
        });
        return [...previous, next];
      });
      void bgmLibrary
        .playSoundEffect("rummikubTilePlaced")
        .catch(console.error);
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
