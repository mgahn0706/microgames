import { useCallback, useEffect, useRef, useState } from "react";
import { gameClock } from "@/lib/gameClock";

export function useSpinBeat(beatDurationMs: number, isActive: boolean) {
  const travel = useRef(0);
  const [pulse, setPulse] = useState(0);

  const recordTurn = useCallback((radians: number) => {
    travel.current += Math.abs(radians);
  }, []);
  useEffect(() => {
    if (!isActive) return;
    const start = gameClock.now();
    const interval = beatDurationMs / 2;
    let last = 0;
    let frame = 0;
    const tick = () => {
      const step = Math.floor((gameClock.now() - start) / interval);
      if (step > last) {
        const power = Math.min(1, travel.current / Math.PI);
        travel.current = 0;
        last = step;
        if (power > 0.12) {
          const kick = step % 2 === 1;
          setPulse(kick ? power : -power);
        } else {
          setPulse(0);
        }
      }
      frame = gameClock.requestAnimationFrame(tick);
    };
    tick();
    return () => gameClock.cancelAnimationFrame(frame);
  }, [beatDurationMs, isActive]);
  return { recordTurn, pulse };
}
