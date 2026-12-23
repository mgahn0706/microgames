"use client";

import { useEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { drawPixelText } from "@/lib/pixelText";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

export const BOMB_EXPLOSION_MS = 250;
const GOAL = 20;
const CAP = { x: 165, y: 37 };
const SHEET = "/games/warioware-touched/images/touch-game-sprites.png";

function loadSprites(image: HTMLImageElement, ui = false) {
  const atlas = document.createElement("canvas");
  atlas.width = image.naturalWidth;
  atlas.height = image.naturalHeight;
  const ctx = atlas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const x = ui ? 0 : 580;
  const region = ctx.getImageData(x, 0, ui ? atlas.width : 210, ui ? 102 : 103);
  const pixels = region.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    if (ui ? rgb === 0x99d9ea || rgb === 0x00a2e8 : rgb === 0x8d9cb4)
      pixels[i + 3] = 0;
  }
  ctx.putImageData(region, x, 0);
  return atlas;
}

function drawBomb(
  ctx: CanvasRenderingContext2D,
  ui: HTMLCanvasElement,
  elapsed: number,
  total: number,
  won: boolean,
) {
  const remaining = total - elapsed;
  if (!won && remaining <= 0) {
    ctx.drawImage(ui, 70, 52, 56, 48, 8, 133, 56, 48);
    return;
  }
  ctx.drawImage(ui, 52, 6, 40, 32, 9, 149, 40, 32);
  const length = Math.max(0, Math.round((180 * remaining) / total));
  if (length) ctx.drawImage(ui, 96, 30, 16, 8, 49, 173, length, 8);
  if (won) return;
  if (Math.floor(elapsed * 4) % 2 === 0) {
    ctx.drawImage(ui, 116, 22, 16, 16, 45 + length, 165, 16, 16);
  } else {
    ctx.drawImage(ui, 134, 30, 8, 8, 46 + length, 173, 8, 8);
  }
  if (remaining <= 3) {
    const digit = Math.ceil(remaining);
    const frame = Math.min(7, Math.floor((digit - remaining) * 16));
    ctx.drawImage(
      ui,
      150 + 18 * frame,
      2 + 18 * (3 - digit),
      16,
      16,
      13,
      113,
      32,
      32,
    );
  }
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLCanvasElement,
  count: number,
  age: number,
  beat: number,
) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 256, 192);
  ctx.drawImage(atlas, 587, 103, 250, 186, 3, 3, 250, 186);
  const won = count === GOAL;
  const pressed = age < 90;
  const bounce = Math.round(Math.sin(Math.PI * beat) * 3);
  for (let n = 0; n < count; n++) {
    ctx.fillStyle = "#e4e4ec";
    ctx.fillRect(89 - n, 112 + n, 2, 2);
  }
  const frame = pressed ? 705 : beat < 0.5 ? 595 : 649;
  const frameWidth = pressed ? 60 : 52;
  ctx.drawImage(
    atlas,
    frame,
    23,
    frameWidth,
    58,
    89,
    20,
    Math.round(frameWidth * 1.6),
    93,
  );
  if (!won) {
    ctx.drawImage(atlas, 659, 4, 16, 10, 187 + bounce, 29, 24, 15);
    ctx.drawImage(atlas, 738, 84, 40, 18, 190 + bounce, 49, 40, 18);
  }
  if (age < 185 || won) {
    const radius = won ? 23 + bounce : 14 + age * 0.09;
    ctx.fillStyle = "#fff580";
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const x = CAP.x + Math.round(Math.cos(angle) * radius);
      const y = CAP.y + Math.round(Math.sin(angle) * radius);
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }
  }
  const score = String(count).padStart(2, "0") + " / " + GOAL;
  drawPixelText(ctx, score, 16, 21, 2, won ? "#ffdb3e" : "#fff");
}

export function useWariowareTouchedGame(
  isActive: boolean,
  beatDurationMs: number,
  beatCount: number,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const image = new Image();
    const timerImage = new Image();
    let ui: HTMLCanvasElement | undefined;
    let atlas: HTMLCanvasElement | undefined;
    let frame = 0;
    let count = 0;
    let lastHit = -Infinity;
    const start = gameClock.now();
    const render = () => {
      const now = gameClock.now();
      const elapsed = isActive ? (now - start) / beatDurationMs : 0;
      if (atlas) {
        drawScene(ctx, atlas, count, now - lastHit, elapsed % 1);
        if (ui)
          drawBomb(
            ctx,
            ui,
            count === GOAL ? (lastHit - start) / beatDurationMs : elapsed,
            beatCount,
            count === GOAL,
          );
      }
      frame = gameClock.requestAnimationFrame(render);
    };
    image.onload = () => {
      atlas = loadSprites(image);
      render();
    };
    timerImage.onload = () => {
      ui = loadSprites(timerImage, true);
    };
    timerImage.src = "/games/warioware-touched/images/ui.png";
    image.src = SHEET;
    const onPointer = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) * 256) / bounds.width;
      const y = ((event.clientY - bounds.top) * 192) / bounds.height;
      const hit =
        Math.hypot(x - CAP.x, y - CAP.y) <=
        Math.max(16, (22 * 256) / bounds.width);
      canvas.style.cursor = hit && count < GOAL ? "pointer" : "default";
      if (
        !isActive ||
        gameClock.now() - start >= beatDurationMs * beatCount ||
        !atlas ||
        event.type !== "pointerdown" ||
        event.button !== 0 ||
        !event.isPrimary ||
        count >= GOAL ||
        !hit
      )
        return;
      event.preventDefault();
      count++;
      lastHit = gameClock.now();
      if (count === GOAL) {
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
      } else {
        void bgmLibrary
          .playSoundEffect("minesweeperClick")
          .catch(console.error);
      }
    };
    canvas.addEventListener("pointerdown", onPointer);
    canvas.addEventListener("pointermove", onPointer);
    return () => {
      image.onload = null;
      timerImage.onload = null;
      gameClock.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", onPointer);
      canvas.removeEventListener("pointermove", onPointer);
    };
  }, [isActive, beatDurationMs, beatCount]);
  return ref;
}
