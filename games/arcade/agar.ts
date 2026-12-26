import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import { MICROGAMES } from "@/data/microgames";
import {
  disc,
  sound,
  type Context,
  type Point,
  type Round,
  type Win,
} from "./shared";

// Resolve just before the host timeout, which can run before the final frame.
const duration =
  MICROGAMES.find((game) => game.canvas === "agarSurvival")!.beatCount - 0.2;
const initialRadius = 19;
const foodRadius = 4;
const directions = Array.from({ length: 36 }, (_, i) => {
  const angle = (i * Math.PI) / 18;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});
const colors = ["#f04e62", "#9257df", "#ff9238", "#16b584", "#388bf0"];
function swim(from: Point, to: Point, distance: number) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const fraction = Math.min(1, distance / (Math.hypot(dx, dy) || 1));
  return { x: from.x + dx * fraction, y: from.y + dy * fraction };
}

// Radial springs share tension with their neighbors. Removing the mean
// displacement keeps a local ripple from inflating the whole cell.
function membrane() {
  const offsets = new Float64Array(directions.length);
  const speeds = new Float64Array(directions.length);
  return {
    absorb(dx: number, dy: number) {
      const length = Math.hypot(dx, dy) || 1;
      directions.forEach((n, i) => {
        const alignment = (dx * n.x + dy * n.y) / length;
        speeds[i] += 105 * Math.max(0, alignment) ** 14;
      });
    },
    step(dt: number, v: Point, time: number) {
      const count = offsets.length;
      directions.forEach((n, i) => {
        const along = (v.x * n.x + v.y * n.y) / 255;
        const stretch = 4 * along * along - 1.5 * along ** 3;
        const ripple =
          0.65 * Math.sin(time * 3 + (i * Math.PI) / 6) +
          0.38 * Math.sin(time * 5 - (i * Math.PI) / 3);
        const tension =
          offsets[(i + count - 1) % count] +
          offsets[(i + 1) % count] -
          2 * offsets[i];
        speeds[i] +=
          dt *
          (125 * (stretch + ripple - offsets[i]) +
            230 * tension -
            12 * speeds[i]);
      });
      const mean = speeds.reduce((sum, value) => sum + value, 0) / count;
      offsets.forEach((d, i) => {
        offsets[i] = d + dt * (speeds[i] - mean);
      });
    },
    draw(c: Context, p: Point, r: number, color: string) {
      const points = directions.map((n, i) => {
        const length = r + Math.min(r * 0.38, Math.max(-r * 0.3, offsets[i]));
        return { x: p.x + n.x * length, y: p.y + n.y * length };
      });
      const last = points[points.length - 1];
      c.beginPath();
      c.moveTo((last.x + points[0].x) / 2, (last.y + points[0].y) / 2);
      points.forEach((point, i) => {
        const next = points[(i + 1) % points.length];
        c.quadraticCurveTo(
          point.x,
          point.y,
          (point.x + next.x) / 2,
          (point.y + next.y) / 2,
        );
      });
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = "#00000026";
      c.stroke();
    },
  };
}

export function createAgar(win: Win): Round {
  let player = { x: 480, y: 270 },
    target = player,
    velocity = { x: 0, y: 0 },
    radius = initialRadius,
    elapsed = 0,
    finished = false;
  const skin = membrane();
  const mirror = Math.random() < 0.5;
  const hunters = [
    [78, 350, 56],
    [845, 109, 48],
    [590, 502, 63],
  ].map(([x, y, r]) => ({
    pos: { x: mirror ? 960 - x : x, y },
    r,
    skin: membrane(),
  }));
  const food = Array.from({ length: 110 }, (_, i) => ({
    x: Math.random() * 960,
    y: Math.random() * 540,
    color: colors[i % colors.length],
  }));
  const eaten = new Set<number>();
  return {
    hover(p) {
      target = p;
    },
    step(dt) {
      if (finished) return;
      elapsed += dt;
      const mass = initialRadius ** 2 + eaten.size * foodRadius ** 2;
      radius += (Math.sqrt(mass) - radius) * (1 - Math.exp(-dt * 10));
      const dx = target.x - player.x,
        dy = target.y - player.y;
      const speed = 255 * Math.pow(initialRadius / radius, 0.35);
      const gain = speed / Math.max(50, Math.hypot(dx, dy));
      const response = 1 - Math.exp(-dt * 9);
      velocity = {
        x: velocity.x + (dx * gain - velocity.x) * response,
        y: velocity.y + (dy * gain - velocity.y) * response,
      };
      const edge = radius + 3;
      player = {
        x: Math.max(edge, Math.min(960 - edge, player.x + velocity.x * dt)),
        y: Math.max(edge, Math.min(540 - edge, player.y + velocity.y * dt)),
      };
      skin.step(dt, velocity, elapsed);

      for (const hunter of hunters) {
        const previous = hunter.pos;
        hunter.pos = swim(
          hunter.pos,
          player,
          dt * (89 - hunter.r * 0.5 + elapsed * 4),
        );
        // Keep the pursuers from collapsing into a single cell.
        for (const other of hunters) {
          if (other === hunter) continue;
          const distance = Math.hypot(
            other.pos.x - hunter.pos.x,
            other.pos.y - hunter.pos.y,
          );
          const overlap = other.r + hunter.r - distance;
          if (overlap > 0)
            hunter.pos = swim(hunter.pos, other.pos, -overlap * dt * 5);
        }
        hunter.skin.step(
          dt,
          {
            x: (hunter.pos.x - previous.x) / dt,
            y: (hunter.pos.y - previous.y) / dt,
          },
          elapsed + hunter.r,
        );
        if (
          Math.hypot(hunter.pos.x - player.x, hunter.pos.y - player.y) <
          hunter.r - radius * 0.25
        ) {
          finished = true;
          sound("molaMolaDeath");
          window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
          return;
        }
      }
      food.forEach((p, i) => {
        if (
          !eaten.has(i) &&
          Math.hypot(p.x - player.x, p.y - player.y) < radius + foodRadius
        ) {
          skin.absorb(p.x - player.x, p.y - player.y);
          eaten.add(i);
          sound("molaMolaEat");
        }
      });
      if (elapsed >= duration) {
        finished = true;
        win();
      }
    },
    draw(c) {
      c.fillStyle = "#fafbfc";
      c.fillRect(0, 0, 960, 540);
      c.fillStyle = "#e6e9ee";
      for (let x = 0; x < 960; x += 30) c.fillRect(x, 0, 1, 540);
      for (let y = 0; y < 540; y += 30) c.fillRect(0, y, 960, 1);
      food.forEach((p, i) => {
        if (eaten.has(i)) return;
        const gap =
          Math.hypot(p.x - player.x, p.y - player.y) - radius - foodRadius;
        const pull = Math.max(0, 1 - gap / 12);
        const near = swim(p, player, pull * pull * 5);
        disc(c, near.x, near.y, foodRadius, p.color);
      });
      hunters.forEach((h, i) => h.skin.draw(c, h.pos, h.r, colors[i]));
      if (!finished || elapsed >= duration) {
        skin.draw(c, player, radius, "#1386ed");
        c.fillStyle = "white";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "bold 12px system-ui";
        c.fillText("나", player.x, player.y);
      }
    },
  };
}
