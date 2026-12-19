import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { frames } from "@/public/games/pikachu-volleyball/images/sprite_sheet.json";

const SPIKE_BEAT = 3;
const FLIGHT_BEATS = 3.5;
const FLOOR = 240;
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));

function createPainter(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement) {
  ctx.imageSmoothingEnabled = false;
  function draw(name: string, x: number, y: number, flip = false) {
    const {
      x: sx,
      y: sy,
      w,
      h,
    } = frames[(name + ".png") as keyof typeof frames].frame;
    if (flip) {
      ctx.save();
      ctx.translate(Math.round(x) + w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      sheet,
      sx,
      sy,
      w,
      h,
      flip ? 0 : Math.round(x),
      Math.round(y),
      w,
      h,
    );
    if (flip) ctx.restore();
  }
  return draw;
}

function paintCourt(draw: ReturnType<typeof createPainter>, beat: number) {
  for (let x = 0; x < 432; x += 16) {
    for (let y = 0; y < 112; y += 16) draw("objects/sky_blue", x, y);
    draw("objects/wave", x, 162 + Math.sin(x / 24 + beat) * 2);
    draw("objects/ground_red", x, 192);
    draw("objects/ground_yellow", x, 208);
    draw("objects/ground_yellow", x, 224);
    draw("objects/ground_line", x, FLOOR);
    draw("objects/ground_red", x, 256);
  }
  draw("objects/mountain", 0, 104);
  draw("objects/cloud", 30 + beat * 3, 38);
  draw("objects/cloud", 192 + beat * 2, 12);
  for (let y = 184; y < FLOOR; y += 8) draw("objects/net_pillar", 212, y);
  draw("objects/net_pillar_top", 212, 176);
}

// Keep the marker below the player, clear of the incoming ball.
function paintPlayerLabel(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const center = Math.round(x);
  const top = Math.round(y) + 39;
  ctx.save();
  ctx.fillStyle = "#14213d";
  ctx.beginPath();
  ctx.moveTo(center, top - 6);
  ctx.lineTo(center - 6, top + 1);
  ctx.lineTo(center + 6, top + 1);
  ctx.fill();
  ctx.fillRect(center - 14, top, 28, 21);
  ctx.fillStyle = "#ffeb52";
  ctx.font = "900 15px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("나", center, top + 11);
  ctx.restore();
}

export function usePikachuVolleyball(
  beatDurationMs: number,
  isActive: boolean,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !isActive) return;
    const ctx = context;
    const sheet = new Image();
    const draw = createPainter(ctx, sheet);
    const target = Math.random() < 0.5 ? 256 : 400;
    const held = new Set<string>();
    let playerX = 324;
    let jumpStart = -2;
    let previous = 0;
    let request = 0;
    let started = 0;
    let spiked = false;
    let savedAt: number | null = null;
    let contactX = 0;
    let contactY = 0;

    function onKey(e: KeyboardEvent) {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      if (e.type === "keyup") {
        held.delete(e.key);
        return;
      }
      if (e.key === "ArrowUp" && !e.repeat && previous - jumpStart >= 2)
        jumpStart = previous;
      held.add(e.key);
    }
    const release = () => held.clear();
    function tick(now: number) {
      const beat = Math.max(0, (now - started) / beatDurationMs);
      const dt = beat - previous;
      previous = beat;
      const direction =
        Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
      if (savedAt === null)
        playerX = clamp(playerX + direction * dt * 64, 252, 400);
      const jump = clamp((beat - jumpStart) / 2, 0, 1);
      const playerY = FLOOR - 32 - 320 * jump * (1 - jump);
      const toss = clamp(beat / SPIKE_BEAT, 0, 1);
      const flight = clamp((beat - SPIKE_BEAT) / FLIGHT_BEATS, 0, 1);
      const opponentJump = Math.max(0, 1 - ((beat - SPIKE_BEAT) / 1.4) ** 2);
      const opponentY = FLOOR - 32 - 102 * opponentJump;
      let x = 108 + (target - 108) * flight;
      let y =
        beat < SPIKE_BEAT
          ? 164 - 100 * toss - 320 * toss * (1 - toss)
          : 64 + 156 * flight * flight;
      if (!spiked && beat >= SPIKE_BEAT) {
        spiked = true;
        void bgmLibrary.playSoundEffect("volleyballSpike").catch(console.error);
      }
      if (
        savedAt === null &&
        x > 220 &&
        Math.hypot(x - playerX, y - playerY) <= 40
      ) {
        savedAt = beat;
        contactX = x;
        contactY = y;
        void bgmLibrary.playSoundEffect("volleyballSave").catch(console.error);
        window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
      }
      if (savedAt !== null) {
        const elapsed = beat - savedAt;
        x = contactX - elapsed * 106;
        y = contactY - 180 * elapsed + 64 * elapsed * elapsed;
      }
      const missed = flight === 1 && savedAt === null;
      paintCourt(draw, beat);
      draw("objects/shadow", playerX - 16, FLOOR - 4);
      draw("objects/shadow", 92, FLOOR - 4);
      const step = Math.floor(beat * 4) % 5;
      const pose = missed
        ? "6_3"
        : savedAt !== null
          ? "5_2"
          : jump < 1
            ? "1_" + Math.floor(jump * 5)
            : "0_" + step;
      draw("pikachu/pikachu_" + pose, playerX - 32, playerY - 32, true);
      paintPlayerLabel(ctx, playerX, playerY);
      const attack = beat >= SPIKE_BEAT - 0.35 && beat < SPIKE_BEAT + 0.65;
      const rival = attack
        ? "2_" + Math.floor((beat - SPIKE_BEAT + 0.35) * 5)
        : opponentJump > 0
          ? "1_2"
          : "0_" + step;
      draw("pikachu/pikachu_" + rival, 76, opponentY - 32);
      if (spiked && savedAt === null) draw("ball/ball_trail", x - 34, y - 30, true);
      draw("ball/ball_" + step, x - 20, y - 20);
      if (beat >= SPIKE_BEAT && beat < SPIKE_BEAT + 0.24)
        draw("ball/ball_punch", 88, 44);
      if (missed) {
        window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
        return;
      }
      request = gameClock.requestAnimationFrame(tick);
    }
    sheet.onload = () => {
      started = gameClock.now();
      request = gameClock.requestAnimationFrame(tick);
    };
    sheet.src = "/games/pikachu-volleyball/images/sprite_sheet.png";
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", release);
    return () => {
      sheet.onload = null;
      gameClock.cancelAnimationFrame(request);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", release);
    };
  }, [beatDurationMs, isActive]);
  return canvasRef;
}
