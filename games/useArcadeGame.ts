import { useEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { createILoveCoffee } from "./arcade/iLoveCoffee";
import { createLadybug } from "./arcade/ladybug";
import { createPacMan } from "./arcade/pacMan";
import { createRunHex } from "./arcade/runHex";
import { createSlither } from "./arcade/slither";
import { createStack } from "./arcade/stack";
import { createAgar } from "./arcade/agar";
import { createHelix } from "./arcade/helix";
import { createCookingMama } from "./arcade/cookingMama";
import { createRope } from "./arcade/rope";
import type { Round, Point } from "./arcade/shared";

const factories = {
  agarSurvival: createAgar,
  iLoveCoffee: createILoveCoffee,
  ladybug: createLadybug,
  pacMan: createPacMan,
  runHex: createRunHex,
  slitherSurvival: createSlither,
  stack: createStack,
  helixJump: createHelix,
  cutTheRope: createRope,
  cookingMama: createCookingMama,
};
export type ArcadeProps = Readonly<{
  game: keyof typeof factories;
  isActive: boolean;
  beatDurationMs: number;
}>;
export function useArcadeGame(
  game: ArcadeProps["game"],
  isActive: boolean,
  beatDurationMs: number,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef(isActive);
  useEffect(() => {
    active.current = isActive;
  }, [isActive]);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    let won = false;
    const round: Round = factories[game](() => {
      if (won) return;
      won = true;
      window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
    }, beatDurationMs);
    const held = new Set<string>();
    function down(e: KeyboardEvent) {
      if (!active.current || won) return;
      if (round.turn && e.code.startsWith("Arrow")) {
        e.preventDefault();
        if (!e.repeat) round.turn(e.code);
        return;
      }
      if (
        !(round.place
          ? e.code === "Space"
          : game === "helixJump" &&
            ["ArrowLeft", "ArrowRight"].includes(e.code))
      )
        return;
      e.preventDefault();
      held.add(e.code);
      if (!e.repeat) round.place?.();
    }
    const up = (e: KeyboardEvent) => held.delete(e.code);
    const clear = () => held.clear();
    let drag: { id: number; point: Point } | null = null;
    const point = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - box.left) * 960) / box.width,
        y: ((e.clientY - box.top) * 540) / box.height,
      };
    };
    const start = (e: PointerEvent) => {
      if (!round.stroke || !active.current || won || drag || e.button !== 0)
        return;
      const origin = point(e);
      if (round.grab && !round.grab(origin)) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, point: origin };
    };
    const move = (e: PointerEvent) => {
      if (round.hover && active.current && !won) round.hover(point(e));
      if (!drag || e.pointerId !== drag.id || won) return;
      const next = point(e);
      round.stroke?.(drag.point, next);
      drag.point = next;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== drag?.id) return;
      if (e.type === "pointerup") move(e);
      round.drop?.(e.type === "pointerup" ? point(e) : null);
      drag = null;
    };
    let last = gameClock.now(),
      frame = 0;
    const render = (now: number) => {
      const dt = Math.max(0, (now - last) / beatDurationMs);
      last = now;
      if (active.current) {
        const direction =
          Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
        const steps = Math.ceil(dt * 100);
        for (let i = 0; i < steps; i++) round.step(dt / steps, direction);
      }
      ctx.save();
      round.draw(ctx);
      ctx.restore();
      frame = gameClock.requestAnimationFrame(render);
    };
    frame = gameClock.requestAnimationFrame(render);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    return () => {
      gameClock.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
    };
  }, [game, beatDurationMs]);
  return ref;
}
