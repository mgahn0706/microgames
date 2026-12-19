import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const ground = 224;
const jumpBeats = 1.32;
const arc = (progress: number) =>
  Math.round(4 * 82 * progress * (1 - progress));

function createRound() {
  let x = 92;
  let enemy = 354;
  let facing = 1;
  let progress = 0;
  let dodged = false;
  let dodging = false;
  let queued = 0;
  let result = "";
  const keys = new Set<string>();

  function step(dt: number) {
    const direction =
      Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    if (direction) facing = direction;
    if (queued > 0 && !progress) {
      dodging = !dodged;
      dodged = true;
      queued = 0;
      progress = Number.EPSILON;
      void bgmLibrary.playSoundEffect("catMarioJump").catch(console.error);
    }
    queued = Math.max(0, queued - dt);
    const previous = arc(progress);
    x = Math.max(14, Math.min(498, x + direction * 104 * dt));
    if (progress) progress = Math.min(1, progress + dt / jumpBeats);
    if (!dodging) {
      enemy = Math.max(
        16,
        Math.min(496, enemy + Math.sign(x - enemy) * 28 * dt),
      );
    }
    const gap = dodging ? 0 : arc(progress);
    if (Math.abs(enemy - x) < 23 && gap <= 26) {
      result =
        previous >= 26 && !dodging && progress > 0.5
          ? MICROGAME_CLEAR_EVENT
          : MICROGAME_FAILURE_EVENT;
    }
    if (progress === 1) {
      progress = 0;
      dodging = false;
    }
    return result;
  }
  function press(code: string) {
    keys.add(code);
    if (code === "Space") queued = 0.16;
  }
  function draw(c: CanvasRenderingContext2D, s: HTMLImageElement) {
    const tile = (
      sx: number,
      sy: number,
      w: number,
      h: number,
      px: number,
      py: number,
      height = h,
    ) =>
      c.drawImage(s, sx, sy, w, h, Math.round(px), Math.round(py), w, height);
    c.fillStyle = "#6699ff";
    c.fillRect(0, 0, 512, 288);
    tile(352, 407, 70, 40, 81, 47);
    tile(352, 448, 51, 29, 289, 24);
    tile(352, 407, 70, 40, 415, 64);
    tile(0, 407, 159, 64, -12, ground - 64);
    tile(0, 407, 159, 64, 374, ground - 64);
    tile(160, 439, 32, 64, 137, ground - 64);
    tile(192, 439, 32, 64, 396, ground - 64);
    for (let i = 0; i < 512; i += 32) {
      tile(0, 504, 32, 32, i, ground);
      tile(0, 504, 32, 32, i, ground + 32);
    }
    const height = result === MICROGAME_CLEAR_EVENT ? 8 : 28;
    tile(
      0,
      76,
      31,
      28,
      enemy - 15,
      ground - height - (dodging ? arc(progress) : 0),
      height,
    );
    const walking = keys.has("ArrowLeft") !== keys.has("ArrowRight");
    const pose = progress
      ? 3
      : walking
        ? [0, 1, 0, 2][Math.floor(x / 9) % 4]
        : 0;
    c.save();
    c.translate(Math.round(x), ground - arc(progress));
    c.scale(facing, 1);
    tile(pose * 31, 1, 30, 35, -15, -35);
    c.restore();
  }
  return {
    step,
    press,
    draw,
    release: (code: string) => keys.delete(code),
    reset: () => {
      keys.clear();
      queued = 0;
    },
  };
}

export function useCatMarioGame(beatDurationMs: number, isActive: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const game = createRound();
    const sheet = new Image();
    sheet.src =
      "/games/cat-mario/images/PC _ Computer - Shobon _ Syobon Action - Miscellaneous - General Sprites.png";
    const down = (e: KeyboardEvent) => {
      if (!isActive || !["ArrowLeft", "ArrowRight", "Space"].includes(e.code))
        return;
      e.preventDefault();
      if (!e.repeat) game.press(e.code);
    };
    const up = (e: KeyboardEvent) => game.release(e.code);
    let last = gameClock.now();
    let id = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, (now - last) / beatDurationMs);
      last = now;
      if (isActive) {
        const steps = Math.ceil(elapsed * 100);
        for (let i = 0; i < steps; i++) {
          const result = game.step(elapsed / steps);
          if (result) {
            if (sheet.naturalWidth) game.draw(c, sheet);
            window.dispatchEvent(new Event(result));
            return;
          }
        }
      }
      if (sheet.naturalWidth) game.draw(c, sheet);
      id = gameClock.requestAnimationFrame(tick);
    };
    id = gameClock.requestAnimationFrame(tick);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", game.reset);
    return () => {
      gameClock.cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", game.reset);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
