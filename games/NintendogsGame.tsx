"use client";

import { useNintendogsGameCanvas } from "@/games/useNintendogsGame";

export function NintendogsGame({ isActive }: Readonly<{ isActive: boolean }>) {
  const ref = useNintendogsGameCanvas(isActive);
  return (
    <div className="grid h-screen w-screen place-items-center bg-gradient-to-b from-[#89cffa] to-[#87bb46]">
      <canvas
        ref={ref}
        width={1280}
        height={720}
        aria-label="강아지를 쓰다듬어 하트를 채워 주세요"
        className="block aspect-video w-[min(100vw,177.777vh)] touch-none cursor-none"
      />
    </div>
  );
}
