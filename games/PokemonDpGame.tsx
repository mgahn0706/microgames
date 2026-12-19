"use client";

import { usePokemonDpGame } from "./usePokemonDpGame";

export function PokemonDpGame({ isActive }: Readonly<{ isActive: boolean }>) {
  const ref = usePokemonDpGame(isActive);
  return (
    <div className="grid h-screen w-screen place-items-center bg-[#8dbbd3]">
      <canvas
        ref={ref}
        width={256}
        height={192}
        aria-label="신오지방 배지 케이스"
        className="block aspect-[4/3] w-[min(100vw,133.333vh)] touch-none cursor-grab active:cursor-grabbing"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}
