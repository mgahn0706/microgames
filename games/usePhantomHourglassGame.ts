"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

type Point = Readonly<{ x: number; y: number }>;
type PenEvent = PointerEvent<SVGSVGElement>;
// Coordinates in the original chart, including its border.
export const boat = { x: 1175, y: 531 };
// The anchor above the boat is the current harbor.
const ports = [
  { x: 291, y: 682 },
  { x: 966, y: 734 },
  { x: 1147, y: 996 },
];
const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) <= 78;
function point(event: PenEvent) {
  const bounds = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) * width) / bounds.width,
    y: ((event.clientY - bounds.top) * height) / bounds.height,
  };
}

export const chartSrc = "/games/phantom-hourglass/images/map.png";
const width = 1456;
const height = 1080;
const nib = Array.from({ length: 12 }, (_, i) => ({
  x: Math.round(10 * Math.cos((i * Math.PI) / 6)),
  y: Math.round(10 * Math.sin((i * Math.PI) / 6)),
}));

// Read the printed shoreline once. The ship, portrait and anchors are
// annotations over water, so their ink must not obstruct the route.
function readWater(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const water = new Uint8Array(width * height);
  for (let i = 0; i < water.length; i++) {
    const blue = pixels[i * 4 + 2];
    if (blue - pixels[i * 4] >= 45 && blue - pixels[i * 4 + 1] >= 10)
      water[i] = 1;
  }
  for (const { x, y } of [
    boat,
    ...ports,
    { x: 1180, y: 434 },
    { x: 961, y: 531 },
  ]) {
    const radius = y === 531 ? 55 : 40;
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = Math.floor(Math.sqrt(radius ** 2 - dy ** 2));
      const center = (y + dy) * width + x;
      water.fill(1, center - dx, center + dx + 1);
    }
  }
  return water;
}

function trace(water: Uint8Array, from: Point, to: Point) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const steps = Math.ceil(Math.hypot(dx, dy));
  for (let i = 1; i <= steps; i++) {
    const x = Math.round(from.x + (dx * i) / steps),
      y = Math.round(from.y + (dy * i) / steps);
    const index = y * width + x;
    if (
      x < 11 ||
      y < 11 ||
      x >= width - 11 ||
      y >= height - 11 ||
      !water[index] ||
      nib.some((n) => !water[index + n.x + n.y * width])
    ) {
      return {
        x: from.x + (dx * (i - 1)) / steps,
        y: from.y + (dy * (i - 1)) / steps,
      };
    }
  }
  return to;
}

function slide(mask: Uint8Array, from: Point, dx: number, dy: number) {
  for (const angle of [
    0,
    Math.PI / 6,
    -Math.PI / 6,
    Math.PI / 3,
    -Math.PI / 3,
    Math.PI * 0.47,
    -Math.PI * 0.47,
  ]) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const next = {
      x: from.x + dx * cos - dy * sin,
      y: from.y + dx * sin + dy * cos,
    };
    if (trace(mask, from, next) === next) return next;
  }
}

export function usePhantomHourglassGame(isActive: boolean) {
  const [port] = useState(
    () => ports[Math.floor(Math.random() * ports.length)],
  );
  const [route, setRoute] = useState<readonly Point[]>([]);
  const [pen, setPen] = useState<Point | null>(null);
  const [cleared, setCleared] = useState(false);
  const water = useRef<Uint8Array | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      water.current = readWater(image);
    };
    image.src = chartSrc;
    return () => {
      image.onload = null;
    };
  }, []);
  const stroke = useRef<{ id: number; tip: Point; pen: Point } | null>(null);

  function extend(p: Point) {
    const current = stroke.current;
    const mask = water.current;
    if (!current || !mask) return;
    const contact = trace(mask, current.tip, p);
    const points: Point[] = [];
    if (contact.x !== current.tip.x || contact.y !== current.tip.y)
      points.push(contact);

    // Slide along the shore in the direction of the pen. Reconnect as
    // soon as the whole segment to the pen is over water.
    if (contact !== p) {
      const dx = p.x - current.pen.x;
      const dy = p.y - current.pen.y;
      const length = Math.hypot(dx, dy);
      const steps = Math.ceil(Math.min(length, 96) / 6);
      for (let i = 0; i < steps; i++) {
        const from = points.at(-1) ?? contact;
        const scale = Math.min(6, length / steps) / length;
        const next = slide(mask, from, dx * scale, dy * scale);
        if (!next) break;
        points.push(next);
        if (trace(mask, next, p) === p) {
          points.push(p);
          break;
        }
      }
    }
    const tip = points.at(-1) ?? contact;
    // The route can reach the harbor even when the pen is over land.
    const arrival = points.findIndex((point) => near(point, port));
    if (arrival !== -1) {
      stroke.current = null;
      setRoute((previous) => [
        ...previous,
        ...points.slice(0, arrival + 1),
        port,
      ]);
      setCleared(true);
      window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
      return;
    }
    stroke.current = { id: current.id, tip, pen: p };
    if (points.length) setRoute((previous) => [...previous, ...points]);
  }
  function begin(event: PenEvent) {
    if (
      !isActive ||
      cleared ||
      stroke.current ||
      !water.current ||
      event.button !== 0
    )
      return;
    const p = point(event);
    setPen(p);
    if (!near(p, boat)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { id: event.pointerId, tip: boat, pen: p };
    setRoute([boat]);
  }
  function move(event: PenEvent) {
    if (!isActive || cleared || !event.isPrimary) return;
    const p = point(event);
    setPen(p);
    if (stroke.current?.id === event.pointerId) extend(p);
  }
  function finish(event: PenEvent) {
    if (stroke.current?.id !== event.pointerId) return;
    const p = point(event);
    if (isActive && event.type === "pointerup") extend(p);
    setPen(event.pointerType === "mouse" ? p : null);
    if (stroke.current) {
      stroke.current = null;
      setRoute([]);
    }
  }
  return {
    port,
    route,
    pen,
    cleared,
    begin,
    move,
    finish,
    leave: () => setPen(null),
  };
}
