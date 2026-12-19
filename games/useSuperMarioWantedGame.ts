import { gameClock } from "@/lib/gameClock";
import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";

const faces = [
  { portrait: 24, width: 42, small: 65, w: 25, voice: "wantedLuigi" },
  { portrait: 72, width: 48, small: 91, w: 28, voice: "wantedMario" },
  { portrait: 131, width: 44, small: 121, w: 23, voice: "wantedYoshi" },
  { portrait: 185, width: 55, small: 146, w: 30, voice: "wantedWario" },
] as const;

function makeCrowd() {
  const target = faces[Math.floor(Math.random() * faces.length)];
  const others = faces.filter((face) => face !== target);
  // Draw the wanted face last so it stays visible in a moving crowd.
  const count = 80;
  const crowd = Array.from({ length: count }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 24 + Math.random() * 40;
    return {
      face:
        i === count - 1
          ? target
          : others[Math.floor(Math.random() * others.length)],
      originX: (Math.random() - 0.5) * 288,
      originY: (Math.random() - 0.5) * 234,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      phase: Math.random() * Math.PI * 2,
      x: 320,
      y: 135,
      missedUntil: 0,
    };
  });
  return { target, crowd };
}

// Reflect continuous motion at the edges, independent of the frame rate.
function bounce(offset: number, limit: number) {
  return limit - Math.abs((Math.abs(offset + limit) % (4 * limit)) - 2 * limit);
}

export function useSuperMarioWantedGame(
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
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    const { target, crowd } = makeCrowd();
    const sheet = new Image();
    let frame = 0;
    let start: number | undefined;
    let ready = false;
    let found = false;
    const draw = (now: number) => {
      if (active.current) start ??= now;
      const beat = (now - (start ?? now)) / beatDurationMs;
      const motion = beat * 0.45;
      const spread = 1 - Math.pow(1 - Math.min(1, beat / 1.8), 3);
      ready = beat >= 0.75;
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 480, 270);
      // Extend the brick wall above and below the supplied poster.
      ctx.drawImage(sheet, 51, 2, 160, 32, 0, 0, 160, 32);
      ctx.drawImage(sheet, 51, 2, 160, 192, 0, 32, 160, 192);
      ctx.drawImage(sheet, 51, 170, 160, 24, 0, 224, 160, 24);
      ctx.drawImage(sheet, 51, 2, 160, 22, 0, 248, 160, 22);
      ctx.drawImage(
        sheet,
        target.portrait,
        229,
        target.width,
        65,
        Math.round(79 - target.width / 2),
        85,
        target.width,
        65,
      );
      for (const person of crowd) {
        const { face, phase, originX, originY, vx, vy } = person;
        if (!found) {
          const dx = bounce(
            originX + vx * motion + 10 * Math.sin(phase + 2 * motion),
            144,
          );
          const dy = bounce(
            originY + vy * motion + 10 * Math.cos(phase + 2 * motion),
            117,
          );
          person.x = Math.round(320 + spread * dx);
          person.y = Math.round(135 + spread * dy);
        }
        if (found && face === target) {
          ctx.fillStyle = "#ffeb36";
          ctx.fillRect(person.x - 16, person.y - 18, 32, 36);
        }
        ctx.globalAlpha =
          (found && face !== target) || now < person.missedUntil ? 0.3 : 1;
        ctx.drawImage(
          sheet,
          face.small,
          299,
          face.w,
          35,
          person.x - Math.floor(face.w / 2),
          person.y - 17,
          face.w,
          35,
        );
      }
      ctx.globalAlpha = 1;
      if (!found) frame = gameClock.requestAnimationFrame(draw);
    };
    sheet.onload = () => draw(gameClock.now());
    sheet.src = "/games/supermario-64-ds/images/sheet.png";
    const select = (e: PointerEvent) => {
      if (!active.current || !ready || found || e.button !== 0) return;
      const box = canvas.getBoundingClientRect();
      const x = ((e.clientX - box.left) * 480) / box.width;
      const y = ((e.clientY - box.top) * 270) / box.height;
      const hit = crowd.findLast(
        (person) =>
          ((person.x - x) / (person.face.w / 2 + 3)) ** 2 +
            ((person.y - y) / 19) ** 2 <=
          1,
      );
      if (!hit) return;
      if (hit.face !== target) {
        hit.missedUntil = gameClock.now() + 220;
        return;
      }
      found = true;
      gameClock.cancelAnimationFrame(frame);
      draw(gameClock.now());
      void bgmLibrary.playSoundEffect(target.voice).catch(console.error);
      window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
    };
    canvas.addEventListener("pointerdown", select);
    return () => {
      sheet.onload = null;
      gameClock.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", select);
    };
  }, [beatDurationMs]);
  return ref;
}
