"use client";

import { useMinecraftMiningGameCanvas } from "@/games/useMinecraftMiningGame";

export function MinecraftMiningGame({
  beatDurationMs,
}: Readonly<{ beatDurationMs: number }>) {
  const canvasRef = useMinecraftMiningGameCanvas(beatDurationMs);

  return (
    <canvas
      ref={canvasRef}
      className="block h-screen w-screen touch-none bg-slate-900"
    />
  );
}
