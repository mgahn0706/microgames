"use client";

import type { Microgame } from "@/data/microgames";
import { useBounceBallGameCanvas } from "@/games/useBounceBallGame";

export function BounceBallGame({
  microgame,
  isActive,
}: Readonly<{ microgame: Microgame; isActive: boolean }>) {
  const canvasRef = useBounceBallGameCanvas(microgame.beatCount, isActive);

  return (
    <canvas ref={canvasRef} className="block h-screen w-screen bg-[#79c9f5]" />
  );
}
