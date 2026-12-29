import { useLayoutEffect, useRef } from "react";
import { drawRoundEntrance } from "@/lib/roundEntrance";
import { gameClock } from "@/lib/gameClock";

export function useFloorSlide(roundNumber: number, beatDurationMs: number) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const start = gameClock.now();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const amount = reduced ? 0.55 : 1;
    let frame: number;
    const draw = (now: number) => {
      const beats = Math.max(0, now - start) / beatDurationMs;
      drawRoundEntrance(panel, beats, amount);
      const progress = Math.min(1, Math.max(0, beats - 1));
      const slide = progress * progress * (3 - 2 * progress);
      const phase = beats - Math.min(2, Math.floor(beats));
      // Hold the impact briefly, then compress and rebound between beats.
      const amplitude = beats < 2 ? 0.8 : 1;
      const decay = Math.max(0, phase - 0.09);
      const accent = amplitude * Math.exp(-5 * decay);
      const kick = accent * Math.cos(4 * Math.PI * decay);
      panel.style.setProperty("--slide", `${(slide - 1) * 50}%`);
      panel.style.setProperty("--rise", String(0.45 + 0.55 * accent));
      panel.style.setProperty("--accent", String(accent));
      panel.style.setProperty("--kick", String(reduced || beats >= 2.9 ? 0 : kick));
      if (beats < 2.9) frame = gameClock.requestAnimationFrame(draw);
    };
    draw(start);
    return () => gameClock.cancelAnimationFrame(frame);
  }, [roundNumber, beatDurationMs]);

  return ref;
}
