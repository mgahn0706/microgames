import { useLayoutEffect, useRef } from "react";
import { drawRoundEntrance } from "@/lib/roundEntrance";
import { gameClock } from "@/lib/gameClock";

export function useFloorSlide(roundNumber: number, beatDurationMs: number) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const start = gameClock.now();
    const amount = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.55
      : 1;
    let frame: number;
    const draw = (now: number) => {
      const beats = Math.max(0, now - start) / beatDurationMs;
      drawRoundEntrance(panel, beats, amount);
      const progress = Math.min(1, Math.max(0, beats - 1));
      const slide = progress * progress * (3 - 2 * progress);
      panel.style.setProperty("--slide", `${(slide - 1) * 50}%`);
      panel.style.setProperty("--rise", String(Math.min(1, beats / 2)));
      if (progress < 1) frame = gameClock.requestAnimationFrame(draw);
    };
    draw(start);
    return () => gameClock.cancelAnimationFrame(frame);
  }, [roundNumber, beatDurationMs]);

  return ref;
}
