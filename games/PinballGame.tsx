"use client";

import type { Microgame } from "@/data/microgames";
import { usePinballGameCanvas } from "@/games/usePinballGame";

export function PinballGame({
  microgame,
  beatDurationMs,
  isActive,
}: Readonly<{
  microgame: Microgame;
  beatDurationMs: number;
  isActive: boolean;
}>) {
  const canvasRef = usePinballGameCanvas(
    microgame.beatCount,
    beatDurationMs,
    isActive,
  );

  return (
    <canvas ref={canvasRef} className="block h-screen w-screen bg-[#05070f]" />
  );
}
