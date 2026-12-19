import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

// Coordinates follow the original sheet, including its eight-pixel margin.
const ladders = [[196], [44, 108], [124, 196], [44, 84], [196], [140], []];
const left = [40, 14, 30, 14, 30, 82, 102];
const right = [225, 209, 225, 209, 225, 209, 140];
function floor(level: number, x: number) {
  const slope = Math.floor((x - 8) / 16);
  const half = Math.max(0, Math.floor((x - 120) / 16));
  return [
    256 - half,
    216 + slope,
    196 - slope,
    150 + slope,
    130 - slope,
    92 + Math.max(0, slope - 8),
    64,
  ][level];
}

function createRound() {
  const player = {
    x: 102,
    y: 256,
    level: 0,
    face: 1,
    ladder: -1,
    jump: 0,
    hammer: 0,
  };
  const pickups = [
    { level: 1, x: 180, y: 200 },
    { level: 4, x: 29, y: 107 },
  ];
  const barrels: {
    x: number;
    y: number;
    level: number;
    falling: boolean;
    jumped: boolean;
  }[] = [];
  let beat = 0;
  let nextRoll = 1;
  let lives = 2;
  let protectedUntil = 0;
  let points = 0;

  function step(dt: number, keys: Set<string>) {
    beat += dt;
    const dx = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    const dy = Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    const p = player;
    p.hammer = Math.max(0, p.hammer - dt);
    if (p.ladder < 0 && dy && !p.jump) {
      const lower = p.level - (dy > 0 ? 1 : 0);
      const rail = ladders[lower]?.find((x) => Math.abs(x - p.x) <= 10);
      if (rail !== undefined) {
        p.ladder = lower;
        p.x = rail;
      }
    }
    if (p.ladder >= 0) {
      p.y += dy * 32 * dt;
      const destination = p.ladder + (dy < 0 ? 1 : 0);
      const target = floor(destination, p.x);
      if (dy && (p.y - target) * dy >= 0) {
        p.level = destination;
        p.ladder = -1;
        p.y = target;
        protectedUntil = Math.max(protectedUntil, beat + 0.45);
      }
    } else {
      if (dx) p.face = dx;
      p.x = Math.max(
        left[p.level],
        Math.min(right[p.level], p.x + dx * 41 * dt),
      );
      if (p.jump) {
        p.jump += dt / 1.28;
        if (p.jump >= 1) p.jump = 0;
      }
      p.y = floor(p.level, p.x) - 84 * p.jump * (1 - p.jump);
      const pickup = pickups.findIndex(
        (h) =>
          h.level === p.level &&
          Math.abs(h.x - p.x) < 9 &&
          p.y - 16 <= h.y + 5 &&
          p.y >= h.y,
      );
      if (pickup >= 0) {
        pickups.splice(pickup, 1);
        p.hammer = 5;
        p.jump = 0;
      }
      if (p.level === 6 && p.x <= 114) return MICROGAME_CLEAR_EVENT;
    }
    if (beat >= nextRoll) {
      barrels.push({
        x: 66,
        y: 92,
        level: 5,
        falling: false,
        jumped: false,
      });
      nextRoll += 5;
    }
    for (let i = barrels.length - 1; i >= 0; i--) {
      const b = barrels[i];
      if (b.falling) {
        b.y += 54 * dt;
        const bottom = floor(b.level, b.x);
        if (b.y >= bottom) {
          b.y = bottom;
          b.falling = false;
        }
      } else {
        const dir = b.level % 2 ? 1 : -1;
        b.x += dir * 30 * dt;
        b.y = floor(b.level, b.x);
        if (!b.level && b.x < 36) {
          barrels.splice(i, 1);
          continue;
        }
        if (dir > 0 ? b.x >= 210 : b.x <= 30) {
          b.falling = true;
          b.level--;
        }
      }
      if (p.ladder >= 0) continue;
      const distance = Math.abs(b.x - p.x);
      if (p.hammer && distance < 20 && Math.abs(b.y - p.y) < 16) {
        barrels.splice(i, 1);
        points += 300;
        continue;
      }
      if (p.jump && !b.falling && b.level !== p.level) continue;
      if (!b.jumped && distance < 3 && p.jump && b.y >= p.y + 10) {
        b.jumped = true;
        points += 100;
      }
      if (
        beat >= protectedUntil &&
        distance < 7 &&
        b.y > p.y - 9 &&
        b.y < p.y + 8
      ) {
        lives--;
        if (!lives) return MICROGAME_FAILURE_EVENT;
        barrels.splice(i, 1);
        protectedUntil = beat + 2;
      }
    }
  }
  function jump() {
    if (player.ladder < 0 && !player.jump && !player.hammer) {
      player.jump = 0.001;
      void bgmLibrary.playSoundEffect("donkeyKongJump").catch(console.error);
    }
  }
  function draw(
    c: CanvasRenderingContext2D,
    stage: HTMLImageElement,
    sheet: HTMLImageElement,
  ) {
    const sprite = (
      sx: number,
      sy: number,
      w: number,
      h: number,
      x: number,
      y: number,
      flip = false,
    ) => {
      c.save();
      c.translate(Math.round(x), Math.round(y));
      if (flip) c.scale(-1, 1);
      c.drawImage(sheet, sx, sy, w, h, -w / 2, -h, w, h);
      c.restore();
    };
    c.drawImage(stage, 8, 8);
    c.fillStyle = "black";
    // Remove the actors and counters baked into the preview.
    c.fillRect(8, 8, 224, 32);
    c.fillRect(80, 239, 32, 17);
    c.fillRect(38, 211, 22, 7);
    c.fillRect(43, 110, 19, 14);
    c.fillRect(24, 105, 12, 12);
    c.fillRect(174, 198, 12, 13);
    c.fillRect(183, 55, 37, 9);
    c.fillStyle = "#ff3030";
    c.font = "bold 8px monospace";
    c.fillText("1UP", 49, 18);
    c.fillText("25 M", 103, 18);
    c.fillText("L-01", 190, 18);
    c.fillStyle = "white";
    c.fillText(String(points).padStart(6, "0"), 42, 28);
    c.fillText("LIFE " + lives, 186, 28);
    c.fillStyle = "#00ffff";
    c.fillText(
      String(Math.max(0, 48 - Math.floor(beat)) * 100).padStart(4, "0"),
      194,
      63,
    );
    if (nextRoll - beat < 0.65) {
      c.fillStyle = "black";
      c.fillRect(28, 56, 44, 36);
      sprite(101, 292, 48, 32, 52, 92);
    }
    for (const h of pickups) sprite(1, 55, 16, 16, h.x, h.y + 10);
    const frame = Math.floor(beat * 10);
    for (const b of barrels)
      sprite(
        1 + 18 * (frame % 4),
        230,
        16,
        14,
        b.x,
        b.y + 2,
        b.level % 2 === 0,
      );
    const p = player;
    c.save();
    if (beat < protectedUntil && frame % 2) c.globalAlpha = 0.45;
    if (p.ladder >= 0)
      sprite(1, 37, 16, 16, p.x, p.y, Math.floor(p.y / 4) % 2 === 0);
    else {
      const walk = Math.floor(p.x / 4) % 4;
      const pose = p.jump ? 3 : walk === 3 ? 1 : walk;
      sprite(1 + 18 * pose, 1, 16, 16, p.x, p.y, p.face < 0);
      if (p.hammer)
        sprite(
          1,
          55,
          16,
          16,
          p.x + p.face * (frame % 2 ? 12 : 4),
          p.y - (frame % 2 ? 2 : 14),
        );
    }
    c.restore();
  }
  return { step, jump, draw };
}

export function useDonkeyKongBossGame(
  beatDurationMs: number,
  isActive: boolean,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, -8, -8);
    c.imageSmoothingEnabled = false;
    const game = createRound();
    const stage = new Image(),
      sheet = new Image();
    stage.src = "/games/donkey-kong/images/preview.png";
    sheet.src = "/games/donkey-kong/images/sprites.png";
    const keys = new Set<string>();
    const down = (e: KeyboardEvent) => {
      if (!isActive || (!e.code.startsWith("Arrow") && e.code !== "Space"))
        return;
      e.preventDefault();
      if (e.code === "Space" && !e.repeat) game.jump();
      keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const reset = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    let last = gameClock.now();
    let id = 0;
    function tick(now: number) {
      const elapsed = Math.max(0, (now - last) / beatDurationMs);
      last = now;
      if (isActive) {
        const steps = Math.ceil(elapsed * 100);
        for (let i = 0; i < steps; i++) {
          const result = game.step(elapsed / steps, keys);
          if (result) {
            window.dispatchEvent(new Event(result));
            return;
          }
        }
      }
      if (stage.naturalWidth && sheet.naturalWidth && c)
        game.draw(c, stage, sheet);
      id = gameClock.requestAnimationFrame(tick);
    }
    id = gameClock.requestAnimationFrame(tick);
    return () => {
      gameClock.cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
