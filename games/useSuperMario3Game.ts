import { useEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
  MICROGAME_TIMEOUT_EVENT,
} from "@/hooks/useMicrogameInput";

// Coordinates in 8-unit tiles, half the resolution of the supplied map.
// Platforms are [left, right, top]. Overlapping scenery is one-way.
const blocks = [
  [88, 176],
  [96, 176],
  [112, 152],
  [120, 152],
  [208, 160],
  [328, 192],
  [352, 176],
  [720, 64],
  [736, 184],
];
const platforms = [
  ...blocks.map(([x, y]) => [x, x + 8, y]),
  [0, 312, 208],
  [312, 544, 200],
  [576, 752, 208],
  [768, 808, 208],
  [832, 1120, 208],
  [1128, 1408, 208],
  [120, 144, 176],
  [136, 160, 168],
  [200, 240, 184],
  [232, 264, 168],
  [256, 288, 152],
  [256, 304, 192],
  [632, 688, 192],
  [648, 704, 176],
  [664, 720, 160],
  [752, 768, 168],
  [784, 808, 200],
  [792, 808, 192],
  [800, 808, 184],
  [832, 840, 184],
  [832, 848, 192],
  [832, 856, 200],
  [976, 1032, 200],
  [984, 1024, 192],
  [992, 1024, 184],
  [1048, 1064, 192],
  [1072, 1096, 184],
  [1088, 1112, 136],
  [656, 688, 72],
  [704, 736, 96],
  [744, 848, 88],
];
// Solid from top to bottom, leaving the opening between the final two pipes.
const pipes = [
  [176, 192, 184],
  [896, 912, 192],
  [928, 944, 184],
  [1128, 1144, 56, 160],
  [1128, 1144, 184],
  [1160, 1176, 192],
];
const coins = [
  [540, 164],
  [556, 148],
  [572, 132],
  [588, 116],
  [604, 100],
  [668, 44],
  [676, 44],
  [684, 44],
  [740, 60],
  [748, 60],
  [772, 68],
  [780, 68],
  [788, 68],
  [796, 68],
  [812, 60],
  [820, 60],
  [828, 60],
  [836, 60],
  [852, 76],
  [868, 60],
  [884, 68],
  [908, 52],
  [924, 68],
];
const patrols = [
  [52, 100, 208],
  [356, 420, 200],
  [458, 508, 200],
  [618, 632, 208],
  [678, 710, 160],
  [858, 888, 208],
  [948, 968, 208],
  [1190, 1240, 208],
];
function loadImage(name: string) {
  const image = new Image();
  image.src = "/games/supermario-bros-3/" + name + ".png";
  return image;
}
function sound(name: "smbJump" | "smbDeath" | "smbCoin" | "smbItem") {
  void bgmLibrary.playSoundEffect(name).catch(console.error);
}
function createRound() {
  const map = loadImage("NES - Super Mario Bros. 3 - Grass Land - World 1-1");
  const idle = loadImage("idle"),
    death = loadImage("death"),
    run = loadImage("run"),
    jump = loadImage("jump"),
    enemy = loadImage("enemy"),
    walk = loadImage("walk");
  const keys = new Set<string>(),
    defeated = new Set<number>(),
    collected = new Set<number>();
  const hits = new Map<number, number>();
  let x = 20,
    y = 208,
    vy = 0,
    time = 0,
    facing = 1,
    grace = 0.16,
    queue = 0;
  const direction = () =>
    Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
  const patrolX = (left: number, right: number) =>
    left + ((right - left) * (1 + Math.cos(time * 0.85))) / 2;
  function step(dt: number) {
    time += dt;
    const dx = direction();
    if (dx) facing = dx;
    if (queue > 0 && grace > 0) {
      vy = -94;
      queue = 0;
      grace = 0;
      sound("smbJump");
    }
    queue -= dt;
    grace -= dt;
    x = Math.max(4, x + dx * 36 * dt);
    for (const [left, right, top, bottom = 216] of pipes) {
      if (y > top && y - 8 < bottom && x + 3 > left && x - 3 < right)
        x = dx > 0 ? left - 3 : right + 3;
    }
    for (const [bx, by] of blocks) {
      if (y > by && y < by + 16 && x + 3 > bx && x - 3 < bx + 8)
        x = dx > 0 ? bx - 3 : bx + 11;
    }
    const prev = y;
    vy += 94 * dt;
    y += vy * dt;
    if (vy < 0) {
      for (const [left, right, , bottom] of pipes) {
        if (
          bottom !== undefined &&
          x + 3 > left &&
          x - 3 < right &&
          prev - 8 >= bottom &&
          y - 8 <= bottom
        ) {
          y = bottom + 8;
          vy = 0;
        }
      }
      const index = blocks.findIndex(
        ([bx, by]) =>
          prev >= by + 16 && y <= by + 16 && x >= bx - 2 && x < bx + 10,
      );
      if (index >= 0) {
        y = blocks[index][1] + 16;
        vy = 0;
        if (!hits.has(index)) {
          hits.set(index, time);
          sound("smbCoin");
        }
      }
    }
    for (const [left, right, top] of surfaces) {
      if (x + 3 > left && x - 3 < right && prev <= top && y >= top) {
        y = top;
        vy = 0;
        grace = 0.16;
      }
    }
    for (const [i, [left, right, bottom]] of patrols.entries()) {
      if (
        defeated.has(i) ||
        Math.abs(x - patrolX(left, right)) >= 6 ||
        y <= bottom - 8 ||
        y - 7 >= bottom
      )
        continue;
      if (vy > 0 && prev <= bottom - 6) {
        defeated.add(i);
        vy = -60;
        grace = 0;
        sound("smbItem");
      } else return MICROGAME_FAILURE_EVENT;
    }
    coins.forEach(([cx, cy], i) => {
      if (
        !collected.has(i) &&
        Math.abs(x - cx) < 6 &&
        Math.abs(y - 4 - cy) < 8
      ) {
        collected.add(i);
        sound("smbCoin");
      }
    });
    if (y > 226) return MICROGAME_FAILURE_EVENT;
    if (x >= 1342) {
      return MICROGAME_CLEAR_EVENT;
    }
  }
  const surfaces = [...platforms, ...pipes];
  function draw(c: CanvasRenderingContext2D, result?: string, seconds = 0) {
    if (!map.naturalWidth) return;
    const left = Math.round(Math.max(0, Math.min(1088, x - 100)) * 2);
    const top = Math.round(Math.max(0, Math.min(36, y - 124)) * 2);
    c.drawImage(map, left, top, 640, 360, 0, 0, 640, 360);
    c.save();
    c.translate(-left, -top);
    c.fillStyle = "#aff9f0";
    collected.forEach((i) => {
      const [cx, cy] = coins[i];
      c.fillRect(cx * 2 - 8, cy * 2 - 8, 16, 16);
    });
    hits.forEach((at, index) => {
      const [bx, by] = blocks[index];
      const px = bx * 2,
        py = by * 2;
      const age = time - at;
      const bump = Math.round(6 * Math.sin(Math.PI * Math.min(1, age / 0.35)));
      c.fillStyle = "#aff9f0";
      c.fillRect(px, py, 16, 16);
      c.fillStyle = "#19120b";
      c.fillRect(px, py - bump, 16, 16);
      c.fillStyle = "#b96936";
      c.fillRect(px + 1, py + 1 - bump, 14, 14);
      c.fillStyle = "#46260f";
      for (const ox of [2, 12])
        for (const oy of [2, 12]) c.fillRect(px + ox, py + oy - bump, 2, 2);
      if (age < 0.85)
        c.drawImage(
          map,
          1072,
          320,
          16,
          16,
          px,
          py - 16 - Math.round(38 * Math.sin((Math.PI * age) / 0.85)),
          16,
          16,
        );
    });
    const frame = Math.floor(time * 5) % 2;
    patrols.forEach(([a, b, bottom], i) => {
      if (!defeated.has(i))
        c.drawImage(
          frame ? enemy : walk,
          Math.round(patrolX(a, b) * 2) - 8,
          bottom * 2 - 16,
        );
    });
    c.fillStyle = "#ffd442";
    c.font = "bold 16px monospace";
    c.fillText("★", 2687, 350);
    if (result === MICROGAME_FAILURE_EVENT) {
      const t = Math.max(0, seconds - 0.32);
      const feet = Math.min(210, y) * 2 - 300 * t + 320 * t * t;
      c.drawImage(death, Math.round(x * 2) - 8, Math.round(feet) - 16);
      c.restore();
      return;
    }
    if (result === MICROGAME_CLEAR_EVENT) {
      c.fillStyle = "white";
      c.font = "bold 24px monospace";
      c.fillText("COURSE CLEAR!", 2512, 244);
    }
    c.translate(Math.round(x * 2), Math.round(y * 2));
    c.scale(-facing, 1);
    c.drawImage(vy ? jump : direction() && frame ? run : idle, -8, -16);
    c.restore();
  }
  return {
    step,
    draw,
    press(code: string) {
      keys.add(code);
      if (code === "Space") queue = 0.22;
    },
    release: (code: string) => keys.delete(code),
    reset() {
      keys.clear();
      queue = 0;
    },
  };
}
export function useSuperMario3Game(beatDurationMs: number, isActive: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    const game = createRound();
    let ending: { result: string; start: number } | undefined;
    let playback: { stop: () => void } | undefined;
    let disposed = false;
    let audioDone = false;
    function finish(result: string) {
      if (ending) return;
      ending = { result, start: gameClock.now() };
      game.reset();
      bgmLibrary.stop();
      void bgmLibrary
        .playSoundEffect(
          result === MICROGAME_CLEAR_EVENT ? "smbCourseClear" : "smbDeath",
          {
            delayBeats: 0,
            syncToTempo: false,
            onEnded: () => {
              audioDone = true;
            },
          },
        )
        .then((handle) => {
          if (disposed) handle.stop();
          else playback = handle;
        })
        .catch((error) => {
          console.error(error);
          audioDone = true;
        });
    }
    const timeout = (event: Event) => {
      event.preventDefault();
      finish(MICROGAME_FAILURE_EVENT);
    };
    if (isActive) window.addEventListener(MICROGAME_TIMEOUT_EVENT, timeout);
    const down = (e: KeyboardEvent) => {
      if (
        ending ||
        !isActive ||
        !["ArrowLeft", "ArrowRight", "Space"].includes(e.code)
      )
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
      if (isActive && !ending) {
        const steps = Math.ceil(elapsed * 100);
        for (let i = 0; i < steps; i++) {
          const result = game.step(elapsed / steps);
          if (result) {
            finish(result);
            break;
          }
        }
      }
      const seconds = ending ? Math.max(0, (now - ending.start) / 1000) : 0;
      game.draw(c, ending?.result, seconds);
      // Keep the animation visible even if audio fails, and bound stalled playback.
      if (ending && ((audioDone && seconds >= 1.8) || seconds >= 6)) {
        window.dispatchEvent(new Event(ending.result));
        return;
      }
      id = gameClock.requestAnimationFrame(tick);
    };
    id = gameClock.requestAnimationFrame(tick);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", game.reset);
    return () => {
      disposed = true;
      playback?.stop();
      window.removeEventListener(MICROGAME_TIMEOUT_EVENT, timeout);
      gameClock.cancelAnimationFrame(id);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", game.reset);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
