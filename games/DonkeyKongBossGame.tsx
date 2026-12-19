"use client";

import { useDonkeyKongBossGame } from "./useDonkeyKongBossGame";

export function DonkeyKongBossGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const ref = useDonkeyKongBossGame(beatDurationMs, isActive);
  return (
    <canvas
      ref={ref}
      width={224}
      height={256}
      aria-label="동키콩 25M"
      className="block h-screen w-screen object-contain bg-black"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
