"use client";

import { useCatMarioGame } from "./useCatMarioGame";

export function CatMarioGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const ref = useCatMarioGame(beatDurationMs, isActive);
  return (
    <canvas
      ref={ref}
      width={512}
      height={288}
      aria-label="고양이 마리오"
      className="block h-screen w-screen object-contain bg-[#6699ff]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
