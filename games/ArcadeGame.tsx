"use client";
import { useArcadeGame, type ArcadeProps } from "./useArcadeGame";
export function ArcadeGame({
  game,
  isActive,
  beatDurationMs,
  title,
}: ArcadeProps & { title: string }) {
  const ref = useArcadeGame(game, isActive, beatDurationMs);
  return (
    <div className="grid h-screen w-screen place-items-center bg-[#152138]">
      <canvas
        ref={ref}
        width={960}
        height={540}
        aria-label={title}
        className="block aspect-video w-[min(100vw,177.777vh)] touch-none"
      />
    </div>
  );
}
