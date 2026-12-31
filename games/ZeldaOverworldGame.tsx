"use client";

import { useZeldaOverworldGame } from "./useZeldaOverworldGame";

export function ZeldaOverworldGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const ref = useZeldaOverworldGame(beatDurationMs, isActive);
  return (
    <canvas
      ref={ref}
      width={256}
      height={144}
      aria-label="젤다의 전설"
      className="block h-screen w-screen object-contain bg-[#000000]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
