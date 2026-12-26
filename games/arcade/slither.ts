import { MICROGAMES } from "@/data/microgames";
import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import {
  disc,
  sound,
  type Context,
  type Point,
  type Round,
  type Win,
} from "./shared";

const beats = MICROGAMES.find((g) => g.canvas === "slitherSurvival")!.beatCount;
const center = { x: 480, y: 270 };
const speed = 126;
const spacing = 8;
const palette = ["#ff5182", "#ad79ff", "#ffb241", "#4abaff"];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function drawSnake(
  c: Context,
  body: readonly Point[],
  color: string,
  player = false,
) {
  const r = player ? 15 : 17;
  for (let i = body.length - 1; i >= 0; i--) {
    const { x, y } = body[i];
    const size = r * Math.min(1, Math.sqrt((body.length - i) / 5));
    const band = Math.floor(i / 3) % 3 === 1;
    const g = c.createRadialGradient(x - 3, y - 5, 0, x, y, size);
    g.addColorStop(0, band ? "#fffdd8" : "#ffffff");
    g.addColorStop(0.45, band && player ? "#bbff55" : color);
    g.addColorStop(1, "#16142e");
    disc(c, x, y, size, g);
    if (band && !player) disc(c, x, y, size, "#270c534a");
  }
  const [head, , neck] = body;
  c.save();
  c.translate(head.x, head.y);
  c.rotate(Math.atan2(head.y - neck.y, head.x - neck.x));
  disc(c, 0, 0, r, color);
  for (const y of [-6, 6]) {
    disc(c, 4, y, 5.5, "#fff");
    disc(c, 6, y, 3.5, "#121530");
  }
  c.restore();
}

function grid() {
  const path = new Path2D();
  for (let row = -2; row < 16; row++)
    for (let col = -2; col < 21; col++) {
      const x = col * 52 + (row % 2) * 26,
        y = row * 45;
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * Math.PI) / 3;
        const px = x + 28.5 * Math.cos(a),
          py = y + 28.5 * Math.sin(a);
        if (i === 0) path.moveTo(px, py);
        else path.lineTo(px, py);
      }
      path.closePath();
    }
  return path;
}

export function createSlither(win: Win): Round {
  const tiles = grid();
  const mirror = Math.random() < 0.5 ? 1 : -1;
  const food = Array.from({ length: 1050 }, (_, i) => ({
    x: Math.random() * 3100 - 1550,
    y: Math.random() * 2700 - 1350,
    color: palette[i % 4],
    size: 2 + Math.random() * 3,
  }));
  const eaten = new Set<number>();
  let elapsed = 0,
    angle = 0,
    aim = 0,
    done = false;
  let head = { x: 0, y: 0 };
  const tail = Array.from({ length: 26 }, (_, i) => ({
    x: -(i + 1) * spacing,
    y: 0,
  }));
  // Sample the same winding route behind each head for drawing and collision.
  const routes = Array.from({ length: 12 }, (_, i) => {
    const vertical = i < 6;
    const lane = (i % 6) - 3;
    const direction = lane % 2 === 0 ? 1 : -1;
    return (time: number) => {
      const along = direction * (time * 92 - 65) + lane * 42;
      const across =
        (lane + 0.5) * (vertical ? 470 : 550) +
        52 * Math.sin(along / 95 + lane);
      return vertical
        ? { x: across, y: along * mirror }
        : { x: along, y: across * mirror };
    };
  });
  const rivals = () =>
    routes.map((route) =>
      Array.from({ length: 43 }, (_, i) => route(elapsed - (i * spacing) / 92)),
    );
  return {
    hover(p) {
      if (distance(p, center) > 6)
        aim = Math.atan2(p.y - center.y, p.x - center.x);
    },
    step(dt) {
      if (done) return;
      elapsed += dt;
      const delta = Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle));
      angle += Math.max(-dt * 3.8, Math.min(dt * 3.8, delta));
      head = {
        x: head.x + Math.cos(angle) * speed * dt,
        y: head.y + Math.sin(angle) * speed * dt,
      };
      if (distance(head, tail[0]) >= spacing) {
        tail.unshift(head);
        if (tail.length > 26 + eaten.size) tail.pop();
      }
      if (rivals().some((body) => body.some((p) => distance(head, p) < 28))) {
        done = true;
        sound("molaMolaDeath");
        window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
        return;
      }
      food.forEach((p, i) => {
        if (Math.abs(p.x - head.x) >= 20 || eaten.has(i)) return;
        if (distance(head, p) < 19) {
          eaten.add(i);
          sound("molaMolaEat");
        }
      });
      // Leave a frame for the host to process the clear before its timeout.
      if (elapsed >= beats - 0.2) {
        done = true;
        win();
      }
    },
    draw(c) {
      const x = center.x - head.x,
        y = center.y - head.y;
      c.fillStyle = "#080a16";
      c.fillRect(0, 0, 960, 540);
      c.save();
      c.translate(x % 52, y % 90);
      c.fillStyle = "#13172a";
      c.fill(tiles);
      c.restore();
      c.save();
      c.translate(x, y);
      c.globalCompositeOperation = "lighter";
      food.forEach((p, i) => {
        if (
          eaten.has(i) ||
          Math.abs(p.x - head.x) > 505 ||
          Math.abs(p.y - head.y) > 295
        )
          return;
        const r = p.size * (1 + 0.17 * Math.sin(i + elapsed * 4));
        const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
        glow.addColorStop(0, p.color);
        glow.addColorStop(1, p.color + "00");
        disc(c, p.x, p.y, r * 4, glow);
        disc(c, p.x, p.y, r, p.color);
      });
      c.globalCompositeOperation = "source-over";
      rivals().forEach((body, i) => {
        if (
          body.some(
            (p) => Math.abs(p.x - head.x) < 505 && Math.abs(p.y - head.y) < 295,
          )
        )
          drawSnake(c, body, palette[i % 4]);
      });
      drawSnake(c, [head, ...tail], "#31efb8", true);
      c.restore();
      c.translate(center.x, center.y);
      c.rotate(aim);
      c.beginPath();
      c.moveTo(44, 0);
      c.lineTo(32, -7);
      c.lineTo(32, 7);
      c.fillStyle = "#caff79";
      c.fill();
    },
  };
}
