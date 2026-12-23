"use client";

import { useWariowareTouchedGame } from "./useWariowareTouchedGame";

export function WariowareTouchedGame({
  beatCount,
  isActive,
  beatDurationMs,
}: Readonly<{ beatCount: number; isActive: boolean; beatDurationMs: number }>) {
  const ref = useWariowareTouchedGame(isActive, beatDurationMs, beatCount);
  return (
    <div className="grid h-dvh w-screen place-items-center overflow-hidden bg-black">
      <canvas
        ref={ref}
        width={256}
        height={192}
        aria-label="샤프 위쪽의 빨간 버튼을 20번 누르세요"
        className="block aspect-[4/3] w-screen max-w-[133.333dvh] touch-none select-none [image-rendering:pixelated]"
      />
    </div>
  );
}
