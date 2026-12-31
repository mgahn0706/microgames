"use client";

import { useSwipeBrickBreakGame } from "./useSwipeBrickBreakGame";

export function SwipeBrickBreakGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const ref = useSwipeBrickBreakGame(beatDurationMs, isActive);
  return (
    <div className="grid h-dvh w-screen place-items-center bg-[#f7f7f7]">
      <canvas
        ref={ref}
        width={1200}
        height={840}
        aria-label="스와이프 벽돌깨기"
        className="block touch-none h-[min(100dvh,70vw)] w-[min(100vw,142.857dvh)]"
      />
    </div>
  );
}
