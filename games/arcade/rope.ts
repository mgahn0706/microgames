import { disc, sound, type Point, type Round, type Win } from "./shared";

function load(name: string) {
  const image = new Image();
  image.src = "/games/cut-the-rope/images/" + name;
  return image;
}
function crosses(a: Point, b: Point, p: Point, q: Point) {
  const side = (u: Point, v: Point, w: Point) =>
    (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x);
  if (Math.hypot(b.x - a.x, b.y - a.y) < 0.5) return false;
  return (
    side(a, b, p) * side(a, b, q) <= 0 && side(p, q, a) * side(p, q, b) <= 0
  );
}
export function createRope(win: Win, beatDurationMs = 500): Round {
  const bg = load("bgr_01_hd.jpeg"),
    faces = load("faces.png"),
    candy = load("obj_candy_01_hd.png");
  const anchors = [
    { x: 325, y: 66 },
    { x: 635, y: 66 },
  ];
  const start = { x: 480, y: 250 };
  const length = Math.hypot(155, 184),
    gravity = 540;
  const mouth = { x: Math.random() < 0.5 ? 685 : 275, y: 443 };
  let ropes = [...anchors],
    pos = { ...start },
    vx = 0,
    vy = 0,
    theta = 0,
    omega = 0;
  let time = 0,
    ate = -1;
  // Keep the swing readable at high tempos without slowing the fall.
  const swingRate = Math.max(0.42, Math.min(0.8, beatDurationMs / 600));
  const canFeed = () => ropes.length === 1 && Math.abs(mouth.x - pos.x) <= 160;
  function releaseVelocity() {
    const flight =
      (Math.sqrt(vy * vy + 2 * gravity * (mouth.y - pos.y)) - vy) / gravity;
    return (mouth.x - pos.x) / flight;
  }
  const trail: (Point & { born: number })[] = [];
  return {
    stroke(from, to) {
      if (ate >= 0) return;
      trail.push({ ...from, born: time }, { ...to, born: time });
      const next = ropes.filter((p) => !crosses(from, to, p, pos));
      if (next.length === ropes.length) return;
      sound("ropeCut");
      if (canFeed()) vx = releaseVelocity();
      ropes = next;
      if (ropes.length === 1) {
        theta = Math.atan2(pos.x - ropes[0].x, pos.y - ropes[0].y);
        omega = 0;
      }
    },
    step(dt) {
      time += dt;
      while (trail.length && time - trail[0].born > 0.32) trail.shift();
      if (ate >= 0) return;
      if (ropes.length === 1) {
        const swingDt = dt * swingRate;
        omega -= (gravity / length) * Math.sin(theta) * swingDt;
        theta += omega * swingDt;
        pos.x = ropes[0].x + length * Math.sin(theta);
        pos.y = ropes[0].y + length * Math.cos(theta);
        vx = length * Math.cos(theta) * omega;
        vy = -length * Math.sin(theta) * omega;
      } else if (!ropes.length) {
        vy += gravity * dt;
        pos.x += vx * dt;
        pos.y += vy * dt;
        if (Math.hypot(pos.x - mouth.x, pos.y - mouth.y) < 72) {
          ate = time;
          sound("ropeYum");
          win();
        } else if (pos.y > 590) {
          pos = { ...start };
          vx = vy = 0;
          ropes = [...anchors];
        }
      }
    },
    draw(c) {
      c.fillStyle = "#ecb975";
      c.fillRect(0, 0, 960, 540);
      if (bg.naturalWidth) c.drawImage(bg, 0, 260, 762, 429, 0, 0, 960, 540);
      const shadow = c.createRadialGradient(mouth.x, 507, 3, mouth.x, 507, 98);
      shadow.addColorStop(0, "#6b310c94");
      shadow.addColorStop(1, "#6b310c00");
      c.save();
      c.translate(0, 507);
      c.scale(1, 0.15);
      c.translate(0, -507);
      disc(c, mouth.x, 507, 98, shadow);
      c.restore();
      const elapsed = time - ate;
      const face =
        ate >= 0
          ? [3, 4, 5, 6, 7][Math.min(4, Math.floor(elapsed * 9))]
          : !ropes.length
            ? 2
            : ropes.length === 1
              ? 1
              : 0;
      if (faces.naturalWidth)
        c.drawImage(
          faces,
          144 * face,
          0,
          144,
          146,
          mouth.x - 81,
          345,
          162,
          164,
        );
      if (ate >= 0) {
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6;
          const radius = 70 + elapsed * 80;
          disc(
            c,
            mouth.x + Math.cos(angle) * radius,
            419 + Math.sin(angle) * radius,
            Math.max(0, 8 - elapsed * 8),
            i % 2 ? "white" : "#ffe636",
          );
        }
        return;
      }
      c.lineCap = "round";
      const ready = canFeed();
      for (const pin of anchors) {
        if (ropes.includes(pin)) {
          c.beginPath();
          c.moveTo(pin.x, pin.y);
          c.lineTo(pos.x, pos.y);
          c.lineWidth = ready ? 14 : 8;
          c.strokeStyle = ready ? "#136329" : "#653811";
          c.stroke();
          c.lineWidth = ready ? 9 : 4;
          c.strokeStyle = ready ? "#8fff52" : "#ffe0a0";
          c.setLineDash([4, 5]);
          c.stroke();
          c.setLineDash([]);
        }
        disc(c, pin.x, pin.y, 17, "#522c18");
        disc(c, pin.x, pin.y - 2, 14, "#e0bc7e");
        disc(c, pin.x, pin.y - 2, 7, "#744322");
      }
      if (ropes.length === 1) {
        const launchX = ready ? releaseVelocity() : vx;
        for (let i = 1; i <= 7; i++) {
          const t = i * 0.105;
          disc(
            c,
            pos.x + launchX * t,
            pos.y + vy * t + (gravity * t * t) / 2,
            4,
            ready ? "#8fff52" : "#ffffffbd",
          );
        }
      }
      if (candy.naturalWidth) {
        c.save();
        c.translate(pos.x, pos.y);
        c.rotate((pos.x - 480) / 85);
        c.drawImage(candy, 2, 2, 140, 144, -40, -36, 96, 99);
        c.drawImage(candy, 145, 1, 100, 100, -34, -34, 68, 68);
        c.drawImage(candy, 2, 150, 100, 101, -34, -34, 68, 68);
        c.restore();
      }
      for (let i = 1; i < trail.length; i += 2) {
        const a = trail[i - 1],
          b = trail[i];
        c.strokeStyle = "white";
        c.lineWidth = 10 * Math.max(0.01, 1 - (time - b.born) / 0.32);
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    },
  };
}
