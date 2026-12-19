"use client";

import { useDiscDogGame } from "./useDiscDogGame";

export function DiscDogGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const canvasRef = useDiscDogGame(beatDurationMs, isActive);
  return (
    <canvas
      ref={canvasRef}
      width={1280}
      height={720}
      className="block h-screen w-screen object-contain bg-[#0646bd]"
      aria-label="두 번의 신호 후 숫자 7에 스페이스를 누르세요"
    />
  );
}
