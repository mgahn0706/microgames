"use client";

import { usePikachuVolleyball } from "./usePikachuVolleyball";

export function PikachuVolleyballGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>) {
  const canvasRef = usePikachuVolleyball(beatDurationMs, isActive);

  return (
    <canvas
      ref={canvasRef}
      width={432}
      height={272}
      aria-label="오른쪽 ‘나’ 표시가 있는 피카츄를 좌우 방향키로 이동하고 위 방향키로 점프하세요"
      className="block h-screen w-screen bg-sky-400 object-contain [image-rendering:pixelated]"
    />
  );
}
