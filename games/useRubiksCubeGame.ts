"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { applyTurn, scramble, solved, type Turn } from "./rubiksCube";

type Drag = Readonly<{
  id: number;
  x: number;
  y: number;
  angle: number;
}>;

export function useRubiksCubeGame(isActive: boolean, beatDurationMs: number) {
  const [{ cube, solution }, setPuzzle] = useState(scramble);
  const [turn, setTurn] = useState<Turn | null>(null);
  const drag = useRef<Drag | null>(null);
  const frame = useRef<number | null>(null);
  const cleared = useRef(false);

  useEffect(
    () => () => {
      if (frame.current !== null) gameClock.cancelAnimationFrame(frame.current);
    },
    [],
  );

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (
      !isActive ||
      drag.current ||
      frame.current !== null ||
      cleared.current ||
      event.button !== 0
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      angle: 0,
    };
  }

  function angleAt(event: PointerEvent<HTMLDivElement>, start: Drag) {
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = solution.axis === 1 ? dx : solution.axis === 0 ? -dy : dy;
    return Math.max(
      -90,
      Math.min(90, (distance * 90) / event.currentTarget.clientWidth),
    );
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const angle = angleAt(event, start);
    drag.current = { ...start, angle };
    setTurn({ ...solution, angle });
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    const angle =
      event.type === "pointerup" ? angleAt(event, start) : start.angle;
    const correct =
      event.type === "pointerup" && angle * Math.sign(solution.angle) >= 18;
    const target = correct ? solution.angle : 0;
    if (!angle && !start.angle) return;
    const next = correct ? applyTurn(cube, solution) : cube;
    const started = gameClock.now();
    const duration = Math.min(135, beatDurationMs * 0.32);
    if (target) {
      void bgmLibrary
        .playSoundEffect("rummikubTilePlaced")
        .catch(console.error);
      if (solved(next)) {
        cleared.current = true;
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
      }
    }
    const settle = () => {
      const t = Math.min(1, (gameClock.now() - started) / duration);
      if (t < 1) {
        setTurn({
          ...solution,
          angle: target + (angle - target) * (1 - t) ** 3,
        });
        frame.current = gameClock.requestAnimationFrame(settle);
        return;
      }
      if (target) setPuzzle({ cube: next, solution });
      setTurn(null);
      frame.current = null;
    };
    settle();
  }
  return { cube, solution, turn, begin, move, end };
}
