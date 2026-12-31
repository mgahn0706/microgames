import { useEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";

const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
function sprite(name: string) {
  const image = new Image();
  image.src = "/games/legend-of-zelda/images/" + name + ".png";
  return image;
}

function drawCrab(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
) {
  c.save();
  for (const side of [1, -1]) {
    c.setTransform(side, 0, 0, 1, x, y);
    c.fillStyle = "#491625";
    c.fillRect(0, -5, 6, 11);
    c.fillRect(5, -7 + frame, 3, 6);
    c.fillRect(4, 4, 3, 3 + frame);
    c.fillStyle = "#b53121";
    c.fillRect(0, -4, 5, 9);
    c.fillRect(5, -6 + frame, 2, 4);
    c.fillStyle = "#ff9140";
    c.fillRect(0, -4, 4, 2);
    c.fillStyle = "white";
    c.fillRect(1, -2, 3, 3);
    c.fillStyle = "#29132b";
    c.fillRect(1, -1, 2, 2);
    c.fillRect(0, 3, 2, 1);
  }
  c.restore();
}

function createRound() {
  const room = sprite("room"),
    link = sprite("link"),
    heart = sprite("heart");
  const keys = new Set<string>();
  let x = 20,
    y = 72,
    time = 0,
    facing = "ArrowRight",
    walking = false;
  const enemies = () => [
    [76, 72 + 28 * Math.sin(time * 1.5)],
    [128 + 16 * Math.sin(time * 1.8), 72],
    [182, 72 + 28 * Math.cos(time * 1.35)],
  ];
  function step(dt: number) {
    time += dt;
    const dx = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    const dy = Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    walking = !!(dx || dy);
    if (dx) facing = dx > 0 ? "ArrowRight" : "ArrowLeft";
    else if (dy) facing = dy > 0 ? "ArrowDown" : "ArrowUp";
    const distance = (dt * 36) / (dx && dy ? Math.SQRT2 : 1);
    x = Math.max(8, Math.min(248, x + dx * distance));
    y = Math.max(40, Math.min(104, y + dy * distance));
    if (enemies().some(([a, b]) => Math.hypot(x - a, y - b) < 13))
      return MICROGAME_FAILURE_EVENT;
    if (Math.hypot(x - 234, y - 72) < 14) return MICROGAME_CLEAR_EVENT;
  }
  function draw(c: CanvasRenderingContext2D) {
    if (!room.naturalWidth || !link.naturalWidth || !heart.naturalWidth) return;
    c.drawImage(room, 0, 0);
    const frame = Math.floor(time * 5) % 2;
    const bounce = Math.round(2 * Math.sin(time * 4));
    c.fillStyle = "#fff";
    c.fillRect(220, 71 + bounce, frame ? 3 : 1, 1);
    c.fillRect(244, 64 + bounce, 1, frame ? 1 : 3);
    c.drawImage(heart, 226, 64 + bounce);
    for (const [a, b] of enemies())
      drawCrab(c, Math.round(a), Math.round(b), frame);
    const row = facing === "ArrowDown" ? 0 : facing === "ArrowUp" ? 4 : 2;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (facing === "ArrowLeft") c.scale(-1, 1);
    c.drawImage(
      link,
      17 * (row + (walking ? frame : 0)),
      0,
      16,
      16,
      -8,
      -8,
      16,
      16,
    );
    c.restore();
  }
  return { keys, step, draw };
}

export function useZeldaOverworldGame(
  beatDurationMs: number,
  isActive: boolean,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const game = createRound();
    const down = (e: KeyboardEvent) => {
      if (!isActive || !arrows.includes(e.code)) return;
      e.preventDefault();
      game.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => game.keys.delete(e.code);
    const reset = () => game.keys.clear();
    let last = gameClock.now();
    let id = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, (now - last) / beatDurationMs);
      last = now;
      if (isActive) {
        const steps = Math.ceil(elapsed * 60);
        for (let i = 0; i < steps; i++) {
          const result = game.step(elapsed / steps);
          if (result) {
            game.draw(c);
            void bgmLibrary
              .playSoundEffect(
                result === MICROGAME_CLEAR_EVENT ? "zeldaPickup" : "zeldaHurt",
              )
              .catch(console.error);
            window.dispatchEvent(new Event(result));
            return;
          }
        }
      }
      game.draw(c);
      id = gameClock.requestAnimationFrame(tick);
    };
    id = gameClock.requestAnimationFrame(tick);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      gameClock.cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
