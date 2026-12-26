export type Point = Readonly<{ x: number; y: number }>;
export const floor = 416;
export const ledge = { x: 480, y: 304 };
export const radius = 28;
export const shoulderHeight = 47;
const reach = 181;
const tipRadius = 10;
const gravity = 1450;
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
const zero = { x: 0, y: 0 };
const start = { x: 377, y: floor - radius };
const initialHead = { x: 521, y: 251 };
type Contact = Readonly<{ origin: Point; pointer: Point }>;
export type Motion = Readonly<{
  body: Point;
  velocity: Point;
  head: Point;
  swing: Point;
  contact: Contact | null;
  tilt: number;
  won: boolean;
}>;
export const initialMotion: Motion = {
  body: start,
  velocity: zero,
  head: initialHead,
  swing: zero,
  contact: null,
  tilt: 0,
  won: false,
};
export const stepSeconds = 1 / 180;

export function advanceHammer(state: Motion, pointer: Point): Motion {
  const dt = stepSeconds;
  const { body, head, velocity } = state;
  const overLedge = body.x >= ledge.x + 16;
  const pivot = { x: body.x, y: body.y - shoulderHeight };
  let contact = overLedge ? null : state.contact;
  let nextHead = head;
  let swing = state.swing;
  let ax = overLedge ? -10 * velocity.x : 0,
    ay = gravity;
  if (contact) {
    // The planted head resists the arm's commanded displacement. Only
    // compression pushes the pot. Unloading the hammer preserves momentum.
    const compression =
      (pointer.y - contact.pointer.y) * 1.28 + body.y - contact.origin.y;
    const shear =
      (pointer.x - contact.pointer.x) * 1.28 + body.x - contact.origin.x;
    const normal = clamp(520 * compression + 32 * velocity.y, 0, 18500);
    if (
      compression < -3 ||
      Math.hypot(pivot.x - head.x, pivot.y - head.y) > reach + 5
    ) {
      contact = null;
    } else {
      ay -= normal;
      const friction = normal * 1.65;
      ax = -clamp(460 * shear + 30 * velocity.x, -friction, friction);
    }
  }
  if (!contact) {
    const dx = overLedge ? 119 : pointer.x - pivot.x,
      dy = overLedge ? -62 : pointer.y - pivot.y;
    const length = Math.hypot(dx, dy);
    const scale = clamp(length, 58, reach) / Math.max(1, length);
    const vx =
      state.swing.x +
      dt * (2500 * (pivot.x + dx * scale - head.x) - 83 * state.swing.x);
    const vy =
      state.swing.y +
      dt * (2500 * (pivot.y + dy * scale - head.y) - 83 * state.swing.y);
    const limit = Math.min(1, 1650 / Math.max(1, Math.hypot(vx, vy)));
    const x = head.x + vx * limit * dt;
    const y = head.y + vy * limit * dt;
    const top = (x >= ledge.x ? ledge.y : floor) - tipRadius;
    if (
      !overLedge &&
      head.y <= top &&
      y >= top &&
      pointer.y >= top &&
      Math.hypot(x - pivot.x, top - pivot.y) <= reach + 4
    ) {
      nextHead = { x, y: top };
      swing = zero;
      contact = { origin: body, pointer };
    } else {
      const wall = y > ledge.y - tipRadius && x > ledge.x - tipRadius;
      nextHead = {
        x: wall ? ledge.x - tipRadius : x,
        y: Math.min(y, floor - tipRadius),
      };
      swing = {
        x: wall ? 0 : vx * limit,
        y: y >= floor - tipRadius ? 0 : vy * limit,
      };
      if (!overLedge && wall && head.x < ledge.x - tipRadius && vx > 0)
        ax -= Math.min(13500, vx * 17);
    }
  }
  // Resolve the round pot against the floor, vertical face and rounded lip.
  let vx = clamp((velocity.x + ax * dt) * 0.996, -690, 690);
  let vy = clamp(velocity.y + ay * dt, -585, 950);
  let x = body.x + vx * dt,
    y = body.y + vy * dt;
  const dx = Math.min(0, x - ledge.x),
    dy = Math.min(0, y - ledge.y);
  const dist = Math.hypot(dx, dy);
  if (dist < radius && dist > 0) {
    const nx = dx / dist,
      ny = dy / dist;
    x += nx * (radius - dist);
    y += ny * (radius - dist);
    const inward = Math.min(0, vx * nx + vy * ny);
    vx -= inward * nx;
    vy -= inward * ny;
  }
  if (y >= floor - radius) {
    y = floor - radius;
    vy = vy > 280 ? -vy * 0.12 : 0;
    vx *= 0.91;
  }
  if (x < radius) {
    x = radius;
    vx = Math.abs(vx) * 0.18;
  }
  const tilt =
    state.tilt +
    (clamp(vx * 0.034 + ax * 0.00065, -22, 22) - state.tilt) * dt * 14;
  return {
    body: { x, y },
    velocity: { x: vx, y: vy },
    head: nextHead,
    swing,
    contact,
    tilt,
    won:
      x >= ledge.x + 16 && Math.abs(y - (ledge.y - radius)) < 0.01 && vy >= 0,
  };
}
