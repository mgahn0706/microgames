import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import { sound, type Round, type Win } from "./shared";

// The supplied maze has 28 × 31 cells, each eight source pixels wide.
const maze = [
  "############################",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#o####.#####.##.#####.####o#",
  "#.####.#####.##.#####.####.#",
  "#..........................#",
  "#.####.##.########.##.####.#",
  "#.####.##.########.##.####.#",
  "#......##....##....##......#",
  "######.##### ## #####.######",
  "######.##### ## #####.######",
  "######.##          ##.######",
  "######.## ######## ##.######",
  "######.## ######## ##.######",
  "      .   ########   .      ",
  "######.## ######## ##.######",
  "######.## ######## ##.######",
  "######.##          ##.######",
  "######.## ######## ##.######",
  "######.## ######## ##.######",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#.####.#####.##.#####.####.#",
  "#o..##.......  .......##..o#",
  "###.##.##.########.##.##.###",
  "###.##.##.########.##.##.###",
  "#......##....##....##......#",
  "#.##########.##.##########.#",
  "#.##########.##.##########.#",
  "#..........................#",
  "############################",
];
const width = maze[0].length;
const keys = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"];
const offsets = [1, -1, -width, width];
const tiles = maze.join("");
const powerBeats = 10;
const goal = 2;
const cell = (x: number, y: number) => y * width + x;

function neighbor(at: number, dir: number) {
  if (at === cell(0, 14) && dir === 1) return cell(27, 14);
  if (at === cell(27, 14) && dir === 0) return cell(0, 14);
  return at + offsets[dir];
}

function actor(x: number, y: number, dir: number) {
  return { at: cell(x, y), dir, progress: 0 };
}
type Actor = ReturnType<typeof actor>;
function position(a: Actor) {
  return {
    x: (a.at % width) + (a.dir === 0 ? 1 : a.dir === 1 ? -1 : 0) * a.progress,
    y:
      Math.floor(a.at / width) +
      (a.dir === 3 ? 1 : a.dir === 2 ? -1 : 0) * a.progress,
  };
}
function reverse(a: Actor) {
  if (a.progress > 0) {
    a.at = neighbor(a.at, a.dir);
    a.progress = 1 - a.progress;
  }
  a.dir ^= 1;
}
function open(a: Actor, dir: number) {
  return tiles[neighbor(a.at, dir)] !== "#";
}

// Carry excess distance across tile centers, even on a late animation frame.
function advance(
  a: Actor,
  distance: number,
  choose: () => number,
  enter?: () => void,
) {
  while (distance > 0) {
    if (a.progress === 0) {
      a.dir = choose();
      if (!open(a, a.dir)) return;
    }
    const step = Math.min(distance, 1 - a.progress);
    a.progress += step;
    distance -= step;
    if (a.progress >= 1) {
      a.at = neighbor(a.at, a.dir);
      a.progress = 0;
      enter?.();
    }
  }
}

export function createPacMan(win: Win): Round {
  const sheet = new Image();
  sheet.src = "/games/pac-man/images/sheet.png";
  const player = actor(13, 23, 1);
  const ghosts = [
    actor(13, 11, 1),
    actor(14, 17, 0),
    actor(6, 8, 3),
    actor(21, 8, 3),
  ];
  const eaten = new Map<Actor, { time: number; points: number }>();
  const pellets = new Set(
    Array.from(tiles, (tile, i) =>
      tile === "." || tile === "o" ? i : -1,
    ).filter((i) => i >= 0),
  );
  let queued = -1,
    clock = 0,
    power = 0,
    score = 0,
    combo = 0,
    alternateDot = false;
  let result: "caught" | "dead" | null = null;
  let endTime = 0;
  function eat() {
    if (!pellets.delete(player.at)) return;
    if (tiles[player.at] === "o") {
      score += 50;
      power = powerBeats;
      combo = 0;
      for (const ghost of ghosts) {
        if (!eaten.has(ghost)) reverse(ghost);
      }
      sound("pacPower");
    } else {
      score += 10;
      sound(alternateDot ? "pacDotAlt" : "pacDot");
      alternateDot = !alternateDot;
    }
  }

  function steer(g: Actor, i: number) {
    const options = [0, 1, 2, 3].filter((d) => d !== (g.dir ^ 1) && open(g, d));
    if (options.length === 0) return g.dir ^ 1;
    if (options.length === 1) return options[0];
    if (power > 0 || Math.random() < 0.12)
      return options[Math.floor(Math.random() * options.length)];
    const p = position(player);
    const lead = i === 1 ? 4 : 0;
    const x = p.x + (player.dir === 0 ? lead : player.dir === 1 ? -lead : 0);
    const y = p.y + (player.dir === 3 ? lead : player.dir === 2 ? -lead : 0);
    const scatter =
      i === 3 &&
      Math.hypot(x - (g.at % width), y - Math.floor(g.at / width)) < 6;
    const distance = (d: number) => {
      const n = neighbor(g.at, d);
      return Math.hypot(
        (n % width) - (scatter ? 1 : x),
        Math.floor(n / width) - (scatter ? 29 : y),
      );
    };
    return options.reduce((best, d) =>
      distance(d) < distance(best) ? d : best,
    );
  }
  return {
    turn(code) {
      const d = keys.indexOf(code);
      if (result || d < 0) return;
      queued = d;
      if (d === (player.dir ^ 1)) reverse(player);
    },
    step(dt) {
      if (clock === 0) sound("pacIntro");
      clock += dt;
      if (result) return;
      power = Math.max(0, power - dt);
      if (queued >= 0) {
        advance(
          player,
          dt * 3.6,
          () => (open(player, queued) ? queued : player.dir),
          eat,
        );
      }
      if (clock < 1) return;
      const p = position(player);
      for (const [i, g] of ghosts.entries()) {
        if (eaten.has(g)) continue;
        advance(g, dt * (power > 0 ? 1.55 : 2.35), () => steer(g, i));
        const q = position(g);
        const dx = Math.abs(p.x - q.x);
        if (Math.hypot(Math.min(dx, width - dx), p.y - q.y) > 0.94) continue;
        endTime = clock;
        if (power > 0) {
          const points = combo === 0 ? 200 : 400;
          combo += 1;
          eaten.set(g, { time: clock, points });
          score += points;
          sound("pacEat");
          if (eaten.size === goal) {
            result = "caught";
            win();
            break;
          }
          continue;
        } else {
          result = "dead";
          sound("pacDeath");
          window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
        }
        break;
      }
    },
    draw(c) {
      c.fillStyle = "#000";
      c.fillRect(0, 0, 960, 540);
      if (!sheet.naturalWidth) return;
      c.imageSmoothingEnabled = false;
      c.save();
      c.translate(256, 22);
      c.scale(2, 2);
      c.drawImage(sheet, 228, 0, 224, 248, 0, 0, 224, 248);
      c.fillStyle = "#ffb8ae";
      for (const n of pellets) {
        const x = (n % width) * 8 + 4,
          y = Math.floor(n / width) * 8 + 4;
        if (tiles[n] === "o") {
          if (clock % 1 < 0.76)
            c.drawImage(sheet, 8, 24, 8, 8, x - 4, y - 4, 8, 8);
        } else c.fillRect(x - 1, y - 1, 2, 2);
      }
      c.beginPath();
      c.rect(0, 0, 224, 248);
      c.clip();
      const sprite = (a: Actor, sx: number, sy: number) => {
        const p = position(a);
        const x = Math.round(p.x * 8) - 4,
          y = Math.round(p.y * 8) - 4;
        c.drawImage(sheet, sx, sy, 16, 16, x, y, 16, 16);
        if (x < 0 || x > 208)
          c.drawImage(
            sheet,
            sx,
            sy,
            16,
            16,
            x + (x < 0 ? 224 : -224),
            y,
            16,
            16,
          );
      };
      const frame = Math.floor(clock * 8) % 2;
      for (const [i, g] of ghosts.entries()) {
        if (eaten.has(g)) continue;
        if (power > 0)
          sprite(
            g,
            584 +
              frame * 16 +
              (power < 3 && Math.floor(clock * 4) % 2 ? 32 : 0),
            64,
          );
        else sprite(g, 456 + g.dir * 32 + frame * 16, 64 + i * 16);
      }
      if (result === "dead") {
        const death = Math.min(10, Math.floor((clock - endTime) * 9));
        sprite(player, 488 + death * 16, 0);
      } else if (eaten.size && clock - endTime < 0.2) {
        sprite(player, 488, 0);
      } else {
        const mouth =
          player.progress === 0
            ? 0
            : [0, 1, 2, 1][Math.floor(player.progress * 4)];
        sprite(player, 456 + mouth * 16, mouth === 2 ? 0 : player.dir * 16);
      }
      // Animate the eyes and score independently of the still-moving player.
      for (const [ghost, hit] of eaten) {
        const age = clock - hit.time;
        if (age >= 1.4) continue;
        const p = position(ghost);
        const x = Math.max(0, Math.min(208, Math.round(p.x * 8) - 4));
        const y = Math.round(p.y * 8) - 4;
        const sign = y < 28 ? 1 : -1;
        c.globalAlpha = Math.min(1, (1.4 - age) * 2);
        c.drawImage(
          sheet,
          hit.points === 200 ? 456 : 472,
          128,
          16,
          16,
          x,
          y + sign * Math.round(13 + age * 5),
          16,
          16,
        );
        if (age < 0.7) {
          c.globalAlpha = 1 - age / 0.7;
          c.drawImage(
            sheet,
            584 + ghost.dir * 16,
            80,
            16,
            16,
            x,
            y - sign * Math.round(7 + age * 16),
            16,
            16,
          );
        }
      }
      c.restore();
      c.textAlign = "center";
      c.font = "bold 24px monospace";
      c.fillStyle = "#ff4444";
      c.fillText("1UP", 143, 225);
      c.fillStyle = "white";
      c.fillText(String(score).padStart(6, "0"), 143, 259);
      c.drawImage(sheet, 456, 0, 16, 16, 92, 282, 40, 40);
      c.drawImage(sheet, 584, 64, 16, 16, 151, 282, 40, 40);
      c.fillStyle = "#62edff";
      c.font = "bold 24px monospace";
      c.fillText(`${eaten.size} / ${goal}`, 833, 198);
      c.fillStyle = "#ffcb32";
      c.font = "bold 21px sans-serif";
      c.fillText(
        result === "caught"
          ? "CLEAR!"
          : result === "dead"
            ? "GAME OVER"
            : power > 0
              ? "유령을 먹어라!"
              : "큰 점을 먹어라!",
        833,
        242,
      );
      if (power > 0 && !result) {
        c.fillStyle = "#203e84";
        c.fillRect(750, 264, 166, 10);
        c.fillStyle = "#61daff";
        c.fillRect(750, 264, (166 * power) / powerBeats, 10);
      } else if (!result) {
        c.drawImage(sheet, 8, 24, 8, 8, 819, 263, 28, 28);
      }
    },
  };
}
