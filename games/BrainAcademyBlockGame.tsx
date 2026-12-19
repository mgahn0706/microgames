"use client";

import type { Microgame } from "@/data/microgames";
import { useBrainAcademyBlockGameCanvas } from "@/games/useBrainAcademyBlockGame";

export function BrainAcademyBlockGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  void microgame;

  const canvasRef = useBrainAcademyBlockGameCanvas();

  return (
    <div className="grid h-screen w-screen place-items-center bg-[#ffb19c]">
      <canvas
        ref={canvasRef}
        className="block aspect-[1672/941] w-[min(100vw,177.683vh)]"
      />
    </div>
  );
}
