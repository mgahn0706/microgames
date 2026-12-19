"use client";

import { useSuperMarioWantedGame } from "./useSuperMarioWantedGame";

export function SuperMarioWantedGame({
  isActive,
  beatDurationMs,
}: Readonly<{ isActive: boolean; beatDurationMs: number }>) {
  const ref = useSuperMarioWantedGame(isActive, beatDurationMs);
  return (
    <div className="grid h-screen w-screen place-items-center bg-black">
      <canvas
        ref={ref}
        width={480}
        height={270}
        aria-label="수배자를 찾아라"
        className="block aspect-video w-[min(100vw,177.777vh)] touch-none cursor-pointer"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}
