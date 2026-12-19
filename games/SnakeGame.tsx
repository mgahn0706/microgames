"use client";

import type { Microgame } from "@/data/microgames";
import { useSnakeGameCanvas } from "@/games/useSnakeGame";

export function SnakeGame({
  microgame,
  isActive,
}: Readonly<{ microgame: Microgame; isActive: boolean }>) {
  const canvasRef = useSnakeGameCanvas(microgame.beatCount, isActive);

  return (
    <canvas
      ref={canvasRef}
      className="block h-screen w-screen bg-emerald-950"
    />
  );
}
