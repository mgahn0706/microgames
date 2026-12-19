"use client";

import type { Microgame } from "@/data/microgames";
import { useFireAndIceDanceGameCanvas } from "@/games/useFireAndIceDanceGame";

export function FireAndIceDanceGame({
  microgame,
  beatDurationMs,
  isActive,
}: Readonly<{
  microgame: Microgame;
  beatDurationMs: number;
  isActive: boolean;
}>) {
  const canvasRef = useFireAndIceDanceGameCanvas(
    microgame.beatCount,
    beatDurationMs,
    isActive,
  );

  return (
    <canvas ref={canvasRef} className="block h-screen w-screen bg-[#16052f]" />
  );
}
