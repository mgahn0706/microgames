import {
  disc,
  progress,
  sound,
  type Context,
  type Round,
  type Win,
} from "./shared";
const focalLength = 1350;
const radius = 184,
  inner = 38,
  depth = 145,
  thickness = 21;
const gap = 0.63,
  tau = Math.PI * 2;
const floors = [1.32, -0.96, 1.04];
const colors = ["#38ead1", "#55baff", "#be87ff", "#ffcd54"];
const spacing = 127;
const front = Math.PI / 2;

// Positive z points toward the camera. Each lower deck exposes more of its top.
function project(x: number, y: number, z: number) {
  const scale = focalLength / (focalLength - z);
  return { x: 480 + x * scale, y: -155 + (y + 155) * scale, scale };
}
function polar(y: number, r: number, a: number) {
  return project(r * Math.cos(a), y, r * Math.sin(a));
}
function arc(y: number, r: number, start: number, end: number) {
  const count = Math.max(1, Math.ceil(Math.abs(end - start) * 24));
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / count;
    return polar(y, r, a);
  });
}
type Vertex = ReturnType<typeof project>;
function path(c: Context, points: Vertex[]) {
  c.beginPath();
  for (const p of points) c.lineTo(p.x, p.y);
}
function ring(
  c: Context,
  y: number,
  level: number,
  angle: number,
  shadowHeight: number | null,
) {
  const cut = level === 3 ? 0 : gap;
  const start = front + angle + cut,
    end = start + tau - 2 * cut;
  const color = colors[level];
  const side = c.createLinearGradient(294, 0, 666, 0);
  side.addColorStop(0, "#141736af");
  side.addColorStop(0.22, "#14205d40");
  side.addColorStop(0.6, "#14205d88");
  side.addColorStop(1, "#100f36df");
  function wall(top: Vertex[], bottom: Vertex[]) {
    path(c, [...top, ...bottom.slice().reverse()]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.fillStyle = side;
    c.fill();
    path(c, top);
    c.strokeStyle = "#ffffff77";
    c.lineWidth = 2;
    c.stroke();
  }
  // Only the near-facing portion of the curved skirt is visible.
  const tangent = Math.acos(radius / focalLength);
  const nearest = Math.floor((start - front + tangent) / tau);
  for (const turn of [nearest, nearest + 1]) {
    const a = Math.max(start, front - tangent + turn * tau);
    const b = Math.min(end, front + tangent + turn * tau);
    if (a < b) wall(arc(y, radius, a, b), arc(y + thickness, radius, a, b));
  }
  if (cut)
    for (const a of [start, end]) {
      const edge = (h: number) => [polar(h, inner, a), polar(h, radius, a)];
      wall(edge(y), edge(y + thickness));
    }
  const top = new Path2D();
  for (const p of [...arc(y, radius, start, end), ...arc(y, inner, end, start)])
    top.lineTo(p.x, p.y);
  top.closePath();
  c.save();
  c.clip(top);
  c.fillStyle = color;
  c.fill(top);
  const light = c.createRadialGradient(480, y, 30, 480, y, 180);
  light.addColorStop(0, "#132351aa");
  light.addColorStop(0.38, "#19305b22");
  light.addColorStop(1, "#ffffff33");
  c.fillStyle = light;
  c.fill(top);
  // Inlaid ribs make the direction and speed of rotation visible.
  for (let i = 1; i < 16; i++) {
    const a = start + ((end - start) * i) / 16;
    path(c, [polar(y, inner, a), polar(y, radius, a)]);
    c.strokeStyle = "#18335a30";
    c.lineWidth = 1.5;
    c.stroke();
  }
  path(c, arc(y, radius - 10, start, end));
  c.strokeStyle = "#ffffff96";
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = "#efffffba";
  c.lineWidth = 5;
  c.stroke(top);
  if (shadowHeight !== null) {
    const p = project(0, y, depth);
    c.translate(p.x, p.y);
    c.scale(1, 0.32);
    c.globalAlpha = 0.64 * Math.exp(-shadowHeight / 65);
    const size = 24 + shadowHeight * 0.15;
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, size);
    shade.addColorStop(0, "#100933");
    shade.addColorStop(1, "#10093300");
    disc(c, 0, 0, size, shade);
  }
  c.restore();
}
function tower(
  c: Context,
  center: number,
  level: number,
  angle: (i: number) => number,
  ball: number,
) {
  const pole = c.createLinearGradient(442, 0, 518, 0);
  pole.addColorStop(0, "#344674");
  pole.addColorStop(0.24, "#b2dafa");
  pole.addColorStop(0.34, "#f5ffff");
  pole.addColorStop(0.66, "#8199cf");
  pole.addColorStop(1, "#283362");
  for (let i = 3; i >= level; i--) {
    const y = center + i * spacing;
    ring(
      c,
      y,
      i,
      i === 3 ? 0 : angle(i),
      i === level ? Math.max(0, i * spacing - ball) : null,
    );
    const top = i === level ? -50 : y - spacing - 30;
    path(c, [
      project(inner, top, 0),
      ...arc(y, inner, 0, Math.PI),
      project(-inner, top, 0),
    ]);
    c.closePath();
    c.fillStyle = pole;
    c.fill();
    if (i !== level) {
      const shade = c.createLinearGradient(0, y - spacing, 0, y - 30);
      shade.addColorStop(0, "#101538eb");
      shade.addColorStop(1, "#10153800");
      c.fillStyle = shade;
      c.fill();
    }
  }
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
      tower(c, center, level, angle, ball);
      const { y, scale } = project(0, center + ball - 18, depth);
      c.save();
      c.translate(480, y);
      c.scale(scale, scale);
      const g = c.createRadialGradient(-6, -8, 1, 0, 0, 18);
      g.addColorStop(0, "#fffbc6");
      g.addColorStop(0.32, "#ffad45");
      g.addColorStop(0.72, "#ff4353");
      g.addColorStop(0.94, "#ad174b");
      g.addColorStop(1, "#ff838b");
      disc(c, 0, 0, 18, g);
      disc(c, -6, -9, 3, "#ffffffcc");
      c.restore();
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
