import {
  disc,
  progress,
  sound,
  type Context,
  type Round,
  type Win,
} from "./shared";
const radius = 171,
  tilt = 0.29,
  gap = 0.63,
  tau = Math.PI * 2;
const floors = [1.32, -0.96, 1.04];
const colors = ["#55e4d4", "#70c2ff", "#c092ff", "#ffdd80"];
const spacing = 127;
const front = Math.PI / 2;
function ring(c: Context, y: number, level: number, angle: number) {
  const base = front + angle;
  const start = base + gap,
    end = base + tau - gap;
  const inner = 37;
  const color = colors[level];
  c.save();
  c.translate(480, y);
  // Project the visible outer wall and the two cut faces before the top.
  for (let n = 0; n < 56; n++) {
    const a = start + ((end - start) * n) / 56,
      b = a + (end - start) / 56 + 0.004;
    if (Math.sin(a) < 0) continue;
    const x = radius * Math.cos(a),
      h = radius * tilt * Math.sin(a);
    const x2 = radius * Math.cos(b),
      h2 = radius * tilt * Math.sin(b);
    c.beginPath();
    c.moveTo(x, h);
    c.lineTo(x2, h2);
    c.lineTo(x2, h2 + 20);
    c.lineTo(x, h + 20);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.fillStyle = "#19205b66";
    c.fill();
  }
  for (const a of [start, end]) {
    c.beginPath();
    const x = Math.cos(a),
      dy = tilt * Math.sin(a);
    c.moveTo(inner * x, inner * dy);
    c.lineTo(radius * x, radius * dy);
    c.lineTo(radius * x, radius * dy + 20);
    c.lineTo(inner * x, inner * dy + 20);
    c.closePath();
    c.fillStyle = "#383d73";
    c.fill();
  }
  c.scale(1, tilt);
  c.beginPath();
  c.arc(0, 0, radius, start, end);
  c.arc(0, 0, inner, end, start, true);
  c.closePath();
  const g = c.createLinearGradient(-radius, 0, radius, 0);
  g.addColorStop(0, "#f2ffff");
  g.addColorStop(0.36, color);
  g.addColorStop(1, color);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = "#ffffff9c";
  c.stroke();
  c.restore();
}

export function createHelix(win: Win): Round {
  let rotation = 0,
    level = 0,
    camera = 0,
    ball = -60,
    velocity = 0;
  const first = Math.random() < 0.5 ? 1 : -1;
  const angle = (i: number) => first * floors[i] + rotation;
  const trail: { x: number; y: number; t: number }[] = [];
  function pop() {
    sound("helixPop");
    for (let i = -4; i <= 4; i++)
      trail.push({ x: i * 19, y: level * spacing, t: 0 });
  }
  return {
    step(dt, direction) {
      if (level < 3) {
        rotation -= direction * dt * 1.6;
        velocity += 670 * dt;
        ball += velocity * dt;
        if (ball >= level * spacing) {
          if (Math.cos(angle(level)) > Math.cos(gap - 0.09)) {
            pop();
            level++;
            if (level === 3) win();
          } else {
            ball = level * spacing;
            velocity = -262;
            sound("helixPop");
          }
        }
      } else {
        velocity += 670 * dt;
        ball += velocity * dt;
        if (ball >= 3 * spacing) {
          ball = 3 * spacing;
          velocity = -Math.abs(velocity) * 0.45;
        }
      }
      camera +=
        (Math.min(level * spacing, Math.max(0, ball)) - camera) *
        (1 - Math.exp(-dt * 11));
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].t += dt;
        if (trail[i].t > 0.7) trail.splice(i, 1);
      }
    },
    draw(c) {
      const sky = c.createLinearGradient(0, 0, 960, 540);
      sky.addColorStop(0, "#163569");
      sky.addColorStop(1, "#512967");
      c.fillStyle = sky;
      c.fillRect(0, 0, 960, 540);
      for (let i = 0; i < 28; i++)
        disc(
          c,
          (i * 349) % 960,
          ((i * 219 + 600 - camera * 0.32) % 600) - 20,
          3 + (i % 5) * 4,
          "#ffffff0e",
        );
      const center = 185 - camera;
      for (let i = 3; i >= level; i--) {
        if (i === 3) {
          c.fillStyle = colors[i];
          c.beginPath();
          c.ellipse(
            480,
            center + i * spacing,
            radius,
            tilt * radius,
            0,
            0,
            tau,
          );
          c.fill();
        } else ring(c, center + i * spacing, i, angle(i));
        const pole = c.createLinearGradient(441, 0, 519, 0);
        pole.addColorStop(0, "#737ea5");
        pole.addColorStop(0.4, "#d7e4ff");
        pole.addColorStop(1, "#636887");
        c.fillStyle = pole;
        c.fillRect(442, center + i * spacing - 127, 76, 128);
        c.beginPath();
        c.ellipse(480, center + i * spacing, 38, 11, 0, 0, tau);
        c.fill();
      }
      c.fillStyle = "#8b9dcc";
      c.fillRect(442, 0, 76, Math.max(0, center + level * spacing - spacing));
      const y = center + ball + tilt * 136 - 17;
      const g = c.createRadialGradient(474, y - 7, 2, 480, y, 18);
      g.addColorStop(0, "#fff7ca");
      g.addColorStop(0.35, "#ff9563");
      g.addColorStop(1, "#f03062");
      disc(c, 480, y, 18, g);
      for (const dot of trail) {
        c.globalAlpha = 1 - dot.t / 0.7;
        disc(
          c,
          480 + dot.x * dot.t * 2,
          center + dot.y + 38 - 135 * dot.t + 180 * dot.t ** 2,
          5,
          "#fff3ca",
        );
      }
      c.globalAlpha = 1;
      progress(c, 3, level);
    },
  };
}
