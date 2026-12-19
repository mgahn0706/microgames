"use client";

import type { Microgame } from "@/data/microgames";
import { useCrazyArcadeGameCanvas } from "@/games/useCrazyArcadeGame";

export function CrazyArcadeGame({
  microgame,
  beatDurationMs,
  isActive,
}: Readonly<{
  microgame: Microgame;
  beatDurationMs: number;
  isActive: boolean;
}>) {
  const canvasRef = useCrazyArcadeGameCanvas(
    microgame.beatCount,
    beatDurationMs,
    isActive,
  );

  return (
    <canvas
      ref={canvasRef}
      className="block h-screen w-screen touch-none bg-[#0062bc]"
    />
  );
}
