import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import {
  disc,
  sound,
  type Context,
  type Point,
  type Round,
  type Win,
} from "./shared";

const faceAngle = Math.PI / 3;
const finish = 11.5;
// Stay just below the two-beat gaps that require a turn.
const flight = 1.98;
const jumpStart = 24;
const jumpEnd = 27;
const floorY = 428;
const horizon = 214;
const panels = [
  "#5687bc",
  "#7861b4",
  "#4666a7",
  "#60539b",
  "#47679d",
  "#655fad",
];
const runningFrames = [
  [0, 0, 76, 72],
  [77, 0, 82, 74],
  [160, 0, 85, 74],
  [246, 0, 85, 74],
  [332, 0, 85, 74],
  [418, 0, 84, 74],
  [503, 0, 81, 74],
  [585, 0, 75, 74],
] as const;

// Each row lasts a quarter beat. Missing faces are both the visible holes
// and the collision map, so the leading edge meets the runner at depth zero.
function gap(row: number, lane: number) {
  const side = ((lane % 6) + 6) % 6;
  if (row >= 12 && row < 20) return side === 0;
  if (row >= jumpStart && row < jumpEnd) return true;
  return row >= 35 && row < 43 && (side === 1 || side === 5);
}

function project(angle: number, depth: number): Point {
  const radius =
    (((floorY - horizon) / Math.cos(faceAngle / 2)) * 2.4) / (2.4 + depth);
  return {
    x: 480 + Math.sin(angle) * radius,
    y: horizon + Math.cos(angle) * radius,
  };
}

function tunnel(c: Context, travel: number, rotation: number) {
  const firstRow = Math.floor(travel * 4) - 7;
  for (let lane = 0; lane < 6; lane++) {
    const angle = (lane - rotation) * faceAngle;
    const a = angle - faceAngle / 2;
    const b = angle + faceAngle / 2;
    const shade = c.createLinearGradient(
      480,
      horizon,
      480 + Math.sin(angle) * (floorY - horizon),
      horizon + Math.cos(angle) * (floorY - horizon),
    );
    shade.addColorStop(0, "#10132b");
    shade.addColorStop(1, panels[lane]);

    // Draw each uninterrupted stretch as one surface to avoid seams.
    let row = firstRow;
    while (row <= 58) {
      if (gap(row, lane)) {
        row++;
        continue;
      }
      const start = row;
      const goal = start === finish * 4;
      row++;
      while (!goal && row <= 58 && row !== finish * 4 && !gap(row, lane)) row++;
      const nearDepth = start / 4 - travel;
      const farDepth = row / 4 - travel;
      const near = project(a, nearDepth);
      const right = project(b, nearDepth);
      const end = project(b, farDepth);
      const far = project(a, farDepth);
      c.beginPath();
      c.moveTo(near.x, near.y);
      c.lineTo(right.x, right.y);
      c.lineTo(end.x, end.y);
      c.lineTo(far.x, far.y);
      c.closePath();
      c.fillStyle = goal ? "#8993ae" : shade;
      c.fill();
    }
  }
}

export function createRunHex(win: Win): Round {
  const sprite = new Image();
  sprite.src = "/games/run!/images/sprites.png";
  const stars = Array.from({ length: 320 }, () => ({
    x: Math.random() * 960,
    y: Math.random() * 540,
    r: Math.random() * 1.6 + 0.35,
  }));
  let travel = 0,
    rotation = 0,
    target = 0,
    spin = 0,
    air = 0,
    fall = 0,
    done = false;
  return {
    turn(code) {
      if (done || fall > 0 || Math.abs(target - rotation) > 0.65) return;
      if (code === "ArrowLeft") target--;
      if (code === "ArrowRight") target++;
    },
    place() {
      if (done || air > 0 || fall > 0) return;
      air = flight;
      sound("cookieRunJump");
    },
    step(dt) {
      if (done) return;
      if (fall > 0) {
        fall += dt;
        if (fall > 0.38) {
          done = true;
          window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
        }
        return;
      }
      travel += dt;
      // A critically damped turn eases into the next face without overshoot.
      spin += (196 * (target - rotation) - 28 * spin) * dt;
      rotation += spin * dt;
      air = Math.max(0, air - dt);
      if (!air && gap(Math.floor(travel * 4), Math.round(rotation))) {
        fall = dt;
      } else if (travel >= finish) {
        done = true;
        win();
      }
    },
    draw(c) {
      c.fillStyle = "#070a1e";
      c.fillRect(0, 0, 960, 540);
      c.save();
      c.translate(480, horizon);
      c.rotate(rotation * faceAngle * 0.18);
      for (const star of stars) {
        const drift = 1 + travel * star.r * 0.012;
        disc(
          c,
          (star.x - 480) * drift,
          (star.y - horizon) * drift,
          star.r,
          "#d7e6ff",
        );
      }
      c.restore();
      tunnel(c, travel, rotation);
      const phase = 1 - air / flight;
      const lift = 4 * phase * (1 - phase);
      const height = 128 * lift * (1.28 - 0.28 * lift);
      const drift = Math.sin(phase * Math.PI * 2) * lift;
      if (!fall && !gap(Math.floor(travel * 4), Math.round(rotation))) {
        c.beginPath();
        c.ellipse(480, floorY, 31 - height * 0.1, 7, 0, 0, Math.PI * 2);
        c.fillStyle = `rgba(8,14,48,${0.6 - 0.48 * lift})`;
        c.fill();
      }
      const frame = air
        ? [503, 0, 81, 74]
        : runningFrames[Math.floor(travel * 10) % runningFrames.length];
      const [sx, sy, w, h] = frame;
      const size = 68 * (1 - fall * 1.7);
      c.save();
      c.translate(480 + drift * 6, floorY - height + fall * 140);
      c.rotate(spin * 0.045 + drift * 0.16 + fall * 5);
      if (sprite.naturalWidth)
        c.drawImage(
          sprite,
          sx,
          sy,
          w,
          h,
          (-size * w) / h / 2,
          -size,
          (size * w) / h,
          size,
        );
      c.restore();
      if (fall) return;
      const ready =
        !air && travel >= jumpEnd / 4 - flight + 0.02 && travel < jumpStart / 4;
      const needsTurn =
        (travel < 5 && gap(12, target)) ||
        (travel >= jumpEnd / 4 && travel < 10.75 && gap(35, target));
      const cue = ready
        ? "SPACE  점프!"
        : needsTurn
          ? "←  회전  →"
          : travel >= finish
            ? "도착!"
            : travel >= jumpEnd / 4
              ? "결승선까지!"
              : air
                ? "점프 중"
                : "점프 준비";
      c.fillStyle = ready ? "#ffe872" : "#080e30de";
      c.beginPath();
      c.roundRect(393, 480, 174, 40, 20);
      c.fill();
      c.fillStyle = ready ? "#171c38" : "#e8fcff";
      c.font = "bold 20px system-ui";
      c.textAlign = "center";
      c.fillText(cue, 480, 507);
    },
  };
}
