import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const size = 44;
const slots = Array.from({ length: 8 }, (_, i) => ({
  x: 22 + 56 * (i % 4),
  y: 38 + 56 * Math.floor(i / 4),
  sx: size * (i % 4),
  sy: 192 + size * Math.floor(i / 4),
}));

function remainingInk(ctx: CanvasRenderingContext2D) {
  const pixels = ctx.getImageData(0, 0, size, size).data;
  let alpha = 0;
  for (let i = 3; i < pixels.length; i += 4) alpha += pixels[i];
  return alpha;
}

function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.fillStyle = "white";
  c.fillRect(x - r, y, 2 * r + 1, 1);
  c.fillRect(x, y - r, 1, 2 * r + 1);
  if (r >= 3) c.fillRect(x - 1, y - 1, 3, 3);
}

export function usePokemonDpGame(isActive: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef(isActive);
  useEffect(() => {
    active.current = isActive;
  }, [isActive]);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const badge = slots[Math.floor(Math.random() * slots.length)];
    const layer = document.createElement("canvas");
    layer.width = layer.height = size;
    const dirt = layer.getContext("2d", { willReadFrequently: true });
    if (!dirt) return;
    const sheet = new Image();
    let initial = 0;
    let remaining = 0;
    let frame = 0;
    let lastSound = -Infinity;
    let pointer: number | null = null;
    const point = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) * 256) / rect.width - badge.x,
        y: ((e.clientY - rect.top) * 192) / rect.height - badge.y,
      };
    };
    let previous = { x: 0, y: 0 };
    const draw = (time: number) => {
      c.drawImage(sheet, 0, 0, 256, 192, 0, 0, 256, 192);
      slots.forEach((slot, i) => {
        const { sx, sy, x, y } = slot;
        c.drawImage(sheet, sx, sy, size, size, x, y, size, size);
        if (slot === badge && remaining) {
          c.drawImage(layer, x, y);
          return;
        }
        const pulse = Math.sin(time / 260 + i * 2.4);
        sparkle(c, x + 10, y + 10, Math.round(3 + 2 * pulse));
        sparkle(c, x + 34, y + 30, Math.round(3 - 2 * pulse));
        if (slot === badge) {
          sparkle(c, x + 31, y + 5, 7);
          sparkle(c, x + 6, y + 32, 6);
        }
      });
      frame = gameClock.requestAnimationFrame(draw);
    };
    sheet.onload = () => {
      dirt.drawImage(
        sheet,
        badge.sx,
        badge.sy + 88,
        size,
        size,
        0,
        0,
        size,
        size,
      );
      initial = remaining = remainingInk(dirt);
      dirt.globalCompositeOperation = "destination-out";
      dirt.lineCap = "round";
      dirt.lineWidth = 20;
      draw(gameClock.now());
    };
    sheet.src = "/games/pokemon-dp/images/badges.png";
    const down = (e: PointerEvent) => {
      if (!active.current || !remaining || pointer !== null || e.button !== 0)
        return;
      pointer = e.pointerId;
      previous = point(e);
      canvas.setPointerCapture(pointer);
    };
    const move = (e: PointerEvent) => {
      if (!active.current || pointer !== e.pointerId || !remaining) return;
      const next = point(e);
      if (next.x === previous.x && next.y === previous.y) return;
      dirt.beginPath();
      dirt.moveTo(previous.x, previous.y);
      dirt.lineTo(next.x, next.y);
      dirt.stroke();
      previous = next;
      const ink = remainingInk(dirt);
      if (ink >= remaining) return;
      remaining = ink;
      if (remaining <= initial * 0.25) {
        remaining = 0;
        gameClock.cancelAnimationFrame(frame);
        draw(gameClock.now());
        void bgmLibrary.playSoundEffect("badgeShine").catch(console.error);
        window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
      } else if (e.timeStamp - lastSound > 105) {
        lastSound = e.timeStamp;
        void bgmLibrary.playSoundEffect("badgeRub").catch(console.error);
      }
    };
    const release = (e: PointerEvent) => {
      if (pointer === e.pointerId) pointer = null;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", release);
    return () => {
      sheet.onload = null;
      gameClock.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", release);
    };
  }, []);
  return ref;
}
