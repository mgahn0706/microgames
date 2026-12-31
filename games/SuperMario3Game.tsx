"use client";

import { useSuperMario3Game } from "./useSuperMario3Game";

export function SuperMario3Game({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const ref = useSuperMario3Game(beatDurationMs, isActive);
  return (
    <canvas
      ref={ref}
      width={640}
      height={360}
      aria-label="슈퍼 마리오브라더스 3 월드 1-1"
      className="block h-screen w-screen object-contain bg-[#000000]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
