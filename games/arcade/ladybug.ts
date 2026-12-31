import { MICROGAMES } from "@/data/microgames";
import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import { disc, type Round, type Win } from "./shared";

const beats = MICROGAMES.find((game) => game.canvas === "ladybug")!.beatCount;
const clamp = (x: number, max: number) => Math.min(max - 24, Math.max(24, x));

function meadow() {
  const tile = document.createElement("canvas");
  tile.width = 960;
  tile.height = 540;
  const c = tile.getContext("2d")!;
  c.fillStyle = "#74bd65";
  c.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 420; i++) {
    const x = (i * 619) % 960,
      y = (i * i * 73 + i * 17) % 540;
    disc(c, x, y, 6 + (i % 24), i % 2 ? "#b4dc662c" : "#327e3930");
  }
  for (const [x, y, r] of [
    [164, 150, 69],
    [754, 400, 92],
  ]) {
    for (const [offset, color] of [
      [12, "#498c49"],
      [5, "#97d660"],
      [0, "#69aac9"],
      [-8, "#89cbea"],
    ] as const) {
      disc(c, x, y, r + offset, color);
      disc(c, x + r * 0.86, y - 18, r * 0.71 + offset, color);
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = (317 * i + 30) % 960,
      y = (123 * i + 20) % 540;
    disc(c, x, y + 4, 23, "#397a37");
    for (let j = 0; j < 5; j++) {
      disc(
        c,
        x + 14 * Math.cos(j * 1.257),
        y + 14 * Math.sin(j * 1.257),
        13,
        j % 2 ? "#439447" : "#599f3e",
      );
    }
    disc(c, x, y, 12, "#82be42");
    if (i % 3 === 0)
      for (let j = 0; j < 5; j++)
        disc(
          c,
          x + 7 * Math.cos(j * 1.257),
          y + 7 * Math.sin(j * 1.257),
          5,
          "#fff7cf",
        );
    disc(c, x, y, 5, i % 3 ? "#98d554" : "#ffc342");
  }
  return tile;
}

export function createLadybug(win: Win): Round {
  const field = meadow();
  const player = new Image(),
    enemy = new Image();
  player.src = "/games/ladybug/player.png";
  enemy.src = "/games/ladybug/enemy.png";
  const bug = { x: 480, y: 340 };
  const velocity = { x: 0, y: 0 };
  let heading = 0;
  let target = { ...bug },
    elapsed = 0,
    done = false,
    nextWave = 1;
  const enemies = Array.from({ length: 5 }, (_, i) => ({
    x: 80 + i * 200,
    y: 100 - (i % 3) * 52,
    vx: 0,
    vy: 125,
  }));
  return {
    hover(point) {
      target = { x: clamp(point.x, 960), y: clamp(point.y, 540) };
    },
    step(dt) {
      if (done) return;
      elapsed += dt;
      const dx = target.x - bug.x,
        dy = target.y - bug.y;
      // Ease toward a capped speed, braking as the pointer gets closer.
      const speed = Math.min(4, 520 / Math.max(1, Math.hypot(dx, dy)));
      const response = 1 - Math.exp(-7 * dt);
      velocity.x += (dx * speed - velocity.x) * response;
      velocity.y += (dy * speed - velocity.y) * response;
      // Keep the last heading while inertia settles near the pointer.
      if (Math.hypot(dx, dy) > 10 && dx * velocity.x + dy * velocity.y > 0) {
        heading = Math.atan2(velocity.x, -velocity.y);
      }
      bug.x = clamp(bug.x + velocity.x * dt, 960);
      bug.y = clamp(bug.y + velocity.y * dt, 540);
      if (elapsed >= nextWave) {
        // Aim once at spawn, leaving time to sidestep the incoming group.
        const fromLeft = bug.x > 720 || (bug.x >= 240 && nextWave % 4 === 1);
        const x = fromLeft ? -25 : 985;
        const y = 40 + Math.random() * 460;
        const angle = Math.atan2(bug.y - y, bug.x - x);
        for (const spread of [0, fromLeft ? 0.6 : -0.6]) {
          enemies.push({
            x,
            y,
            vx: 180 * Math.cos(angle + spread),
            vy: 180 * Math.sin(angle + spread),
          });
        }
        nextWave += 2;
      }
      for (const e of enemies) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (Math.hypot(e.x - bug.x, e.y - bug.y) < 32) {
          done = true;
          window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
          return;
        }
      }
      if (elapsed >= beats - 0.2) {
        done = true;
        win();
      }
    },
    draw(c) {
      c.filter = "blur(3px)";
      const offset = (elapsed * 34) % 540;
      for (const y of [offset - 540, offset])
        c.drawImage(field, -6, y - 5, 972, 550);
      c.filter = "none";
      c.shadowColor = "#1a452b66";
      c.shadowOffsetY = 6;
      c.shadowBlur = 4;
      if (enemy.naturalWidth)
        for (const e of enemies) {
          if (e.x < -25 || e.x > 985 || e.y < -25 || e.y > 565) continue;
          c.save();
          c.translate(e.x, e.y);
          c.rotate(-Math.atan2(e.vx, e.vy));
          c.drawImage(enemy, -23, -23, 46, 46);
          c.restore();
        }
      if (player.naturalWidth) {
        c.translate(bug.x, bug.y);
        c.rotate(heading);
        c.drawImage(player, -25, -25, 50, 50);
      }
    },
  };
}
