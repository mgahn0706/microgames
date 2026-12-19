"use client";

import { useEffect, useRef } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { gameClock } from "@/lib/gameClock";

const DISTANCE_TO_CLEAR = 210;
const HEART_DURATION = 760;
// Eye centers and petting bounds in the park image's native coordinates.
const dogs = [
  {
    x: 183,
    y: 535,
    rx: 182,
    ry: 228,
    eyes: [
      [118, 420],
      [254, 421],
    ],
    size: 24,
    fur: "#784011",
  },
  {
    x: 636,
    y: 644,
    rx: 147,
    ry: 168,
    eyes: [
      [580, 591],
      [691, 593],
    ],
    size: 17,
    fur: "#bd7448",
  },
  {
    x: 1077,
    y: 543,
    rx: 177,
    ry: 236,
    eyes: [
      [1006, 465],
      [1157, 465],
    ],
    size: 24,
    fur: "#231f1b",
  },
] as const;
type Point = { x: number; y: number };
type Heart = Point & { born: number; dx: number; dy: number; size: number };
type Dog = (typeof dogs)[number];

function dogAt(point: Point) {
  return dogs.find(
    (d) => ((point.x - d.x) / d.rx) ** 2 + ((point.y - d.y) / d.ry) ** 2 <= 1,
  );
}

function heart(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.fillStyle = fill;
  c.strokeStyle = "#fff";
  c.lineWidth = 0.075;
  c.beginPath();
  c.moveTo(0, 0.48);
  c.bezierCurveTo(-0.96, -0.16, -0.33, -0.75, 0, -0.32);
  c.bezierCurveTo(0.33, -0.75, 0.96, -0.16, 0, 0.48);
  c.fill();
  c.stroke();
  c.restore();
}

function drawMeter(c: CanvasRenderingContext2D, ratio: number, time: number) {
  c.save();
  c.shadowColor = "#173a5655";
  c.shadowBlur = 12;
  c.shadowOffsetY = 5;
  c.fillStyle = "#fffdf4";
  c.beginPath();
  c.roundRect(470, 36, 340, 78, 39);
  c.fill();
  c.shadowColor = "transparent";
  c.lineWidth = 3;
  c.strokeStyle = "#f4cfa4";
  c.beginPath();
  c.roundRect(475, 41, 330, 68, 34);
  c.stroke();
  for (let i = 0; i < 5; i++) {
    const x = 524 + 58 * i;
    const amount = Math.max(0, Math.min(1, ratio * 5 - i));
    const pulse = ratio === 1 ? Math.sin(time / 115 - i * 0.85) * 3 : 0;
    heart(c, x, 75, 46, "#e4d7ca");
    if (amount > 0) {
      c.save();
      if (amount < 1) {
        c.beginPath();
        c.rect(x - 26, 49, 52 * amount, 52);
        c.clip();
      }
      heart(c, x, 75 - pulse, 46 + pulse, "#ff5279");
      c.restore();
    }
  }
  c.restore();
}

function expression(
  c: CanvasRenderingContext2D,
  dog: Dog,
  blink: number,
  joy: number,
) {
  if (blink <= 0 && joy <= 0) return;
  for (const [x, y] of dog.eyes) {
    const r = dog.size;
    c.save();
    c.translate(x, y);
    if (joy > 0) {
      const blush = c.createRadialGradient(0, r * 1.5, 0, 0, r * 1.5, r * 1.6);
      blush.addColorStop(0, "#ff768b");
      blush.addColorStop(1, "#ff768b00");
      c.globalAlpha = joy * 0.68;
      c.fillStyle = blush;
      c.scale(1, 0.65);
      c.fillRect(-2 * r, 0, 4 * r, 3.2 * r);
      c.scale(1, 1 / 0.65);
    }
    if (blink > 0) {
      c.globalAlpha = 1;
      const fur = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.55);
      fur.addColorStop(0, dog.fur);
      fur.addColorStop(1, dog.fur + "00");
      c.fillStyle = fur;
      c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * (0.5 + 2.7 * blink));
      c.lineCap = "round";
      c.strokeStyle = "#21170f";
      c.lineWidth = r * 0.23;
      c.globalAlpha = blink;
      c.beginPath();
      c.moveTo(-r * 0.85, r * 0.18);
      c.quadraticCurveTo(0, -r * 0.56, r * 0.85, r * 0.18);
      c.stroke();
    }
    c.restore();
  }
}

function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r * 0.72, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * 0.72, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = "#fffbc0";
  c.fill();
}

export function useNintendogsGameCanvas(isActive: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef(isActive);
  useEffect(() => {
    active.current = isActive;
  }, [isActive]);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const background = new Image(),
      hand = new Image();
    background.src = "/games/nintendogs/images/background-and-dogs.webp";
    hand.src = "/games/nintendogs/images/cursor.png";
    const hearts: Heart[] = [];
    let pointer: Point | null = null;
    let dragging: number | null = null;
    let distance = 0;
    let tilt = 0;
    let happy: Dog | undefined;
    let lastRub = -Infinity;
    let lastHeart = -Infinity;
    let completed: number | undefined;
    let frame = 0;
    let sound: { stop: () => void } | null = null;
    let request = 0;
    let pending = false;
    const stopRub = () => {
      request++;
      pending = false;
      sound?.stop();
      sound = null;
    };
    const startRub = () => {
      if (sound || pending) return;
      pending = true;
      const id = ++request;
      bgmLibrary
        .playSoundEffect("nintendogsRub")
        .then((audio) => {
          if (id !== request) {
            audio.stop();
            return;
          }
          pending = false;
          sound = audio;
        })
        .catch((error) => {
          if (id === request) pending = false;
          console.error(error);
        });
    };
    const getPoint = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) * canvas.width) / rect.width,
        y: ((e.clientY - rect.top) * canvas.height) / rect.height,
      };
    };
    const down = (e: PointerEvent) => {
      if (
        !active.current ||
        completed !== undefined ||
        dragging !== null ||
        e.button !== 0
      )
        return;
      canvas.setPointerCapture(e.pointerId);
      dragging = e.pointerId;
      pointer = getPoint(e);
    };
    const move = (e: PointerEvent) => {
      if (dragging !== null && dragging !== e.pointerId) return;
      const previous = pointer;
      pointer = getPoint(e);
      if (
        !active.current ||
        completed !== undefined ||
        dragging === null ||
        !previous
      )
        return;
      const dog = dogAt(pointer);
      if (!dog || dogAt(previous) !== dog) {
        stopRub();
        return;
      }
      const dx = pointer.x - previous.x,
        dy = pointer.y - previous.y;
      const travel = Math.hypot(dx, dy);
      if (!travel) return;
      const now = gameClock.now();
      lastRub = now;
      happy = dog;
      tilt = Math.max(-0.32, Math.min(0.32, dx * 0.045));
      distance = Math.min(DISTANCE_TO_CLEAR, distance + travel);
      if (now - lastHeart > 95) {
        lastHeart = now;
        hearts.push({
          ...pointer,
          born: now,
          dx: Math.random() * 80 - 40,
          dy: 115,
          size: 34,
        });
      }
      if (distance < DISTANCE_TO_CLEAR) {
        startRub();
        return;
      }
      completed = now;
      stopRub();
      for (let i = -3; i <= 3; i++) {
        hearts.push({
          x: dog.x,
          y: dog.eyes[0][1] - 80,
          born: now,
          dx: i * 51,
          dy: 195 - 13 * i * i,
          size: i === 0 ? 74 : 40,
        });
      }
      void bgmLibrary.playSoundEffect("nintendogsBark").catch(console.error);
      window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
    };
    const end = (e: PointerEvent) => {
      if (dragging !== e.pointerId) return;
      dragging = null;
      tilt = 0;
      if (e.pointerType !== "mouse") pointer = null;
      stopRub();
    };
    const leave = () => {
      if (dragging === null) pointer = null;
    };
    const draw = () => {
      frame = gameClock.requestAnimationFrame(draw);
      if (!background.naturalWidth) return;
      const now = gameClock.now();
      const since = now - lastRub;
      if (since > 160 && (sound || pending)) stopRub();
      c.drawImage(background, 0, 0, 1280, 720);
      dogs.forEach((dog, i) => {
        const joy =
          happy === dog
            ? completed !== undefined
              ? 1
              : Math.max(0, 1 - since / 520)
            : 0;
        const blink = Math.max(
          0,
          1 - Math.abs(((now + i * 1210) % (3100 + i * 140)) - 100) / 100,
        );
        expression(c, dog, Math.max(blink, Math.min(1, joy * 1.6)), joy);
        if (joy) {
          const y = dog.eyes[0][1] - 125;
          for (let j = 0; j < 3; j++)
            sparkle(
              c,
              dog.x + (j - 1) * 109,
              y - Math.sin(now / 150 + j) * 10,
              joy * (13 + 5 * Math.sin(now / 110 + j)),
            );
        }
      });
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i],
          t = Math.max(0, (now - h.born) / HEART_DURATION);
        if (t >= 1) {
          hearts.splice(i, 1);
          continue;
        }
        const rise = 1 - (1 - t) ** 2;
        c.globalAlpha = Math.min(1, (1 - t) * 2);
        heart(
          c,
          h.x + h.dx * rise,
          h.y - h.dy * rise,
          h.size * (0.65 + 0.5 * Math.sin(t * Math.PI)),
          i % 2 ? "#ff547b" : "#ff94af",
        );
      }
      c.globalAlpha = 1;
      drawMeter(c, distance / DISTANCE_TO_CLEAR, now);
      if (pointer && hand.naturalWidth && completed === undefined) {
        c.save();
        c.translate(pointer.x, pointer.y);
        c.rotate(tilt * Math.max(0, 1 - since / 160));
        const scale = dragging === null ? 1 : 0.87 + 0.05 * Math.cos(now / 55);
        c.scale(scale, scale);
        c.drawImage(hand, -34, -24, 101, 96);
        c.restore();
      }
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("pointerleave", leave);
    draw();
    return () => {
      stopRub();
      gameClock.cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);
  return ref;
}
