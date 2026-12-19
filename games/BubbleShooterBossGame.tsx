"use client";

import { useBubbleShooterBossGameCanvas } from "@/games/useBubbleShooterBossGame";

export function BubbleShooterBossGame({
  isActive,
  beatDurationMs,
}: Readonly<{ isActive: boolean; beatDurationMs: number }>) {
  const canvasRef = useBubbleShooterBossGameCanvas(isActive, beatDurationMs);
  return (
    <canvas ref={canvasRef} className="block h-screen w-screen bg-[#07112f]" />
  );
}
