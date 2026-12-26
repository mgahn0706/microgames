"use client";
import { useEffect, useRef, useState } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { advanceHammer, initialMotion, stepSeconds } from "./hammerPhysics";

export function useHammerClimbGame(isActive: boolean) {
  const svg = useRef<SVGSVGElement>(null);
  const [scene, setScene] = useState(initialMotion);
  useEffect(() => {
    if (!isActive) return;
    let motion = initialMotion;
    let target = motion.head;
    let previous = gameClock.now();
    let pending = 0;
    let frame = 0;
    let lastImpact = -Infinity;
    function move(event: PointerEvent) {
      const matrix = svg.current?.getScreenCTM();
      if (!matrix) return;
      target = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        matrix.inverse(),
      );
    }
    function tick() {
      const now = gameClock.now();
      pending += Math.min(0.075, (now - previous) / 1000);
      previous = now;
      while (pending >= stepSeconds && !motion.won) {
        const next = advanceHammer(motion, target);
        const planted = next.contact && !motion.contact;
        const landed = motion.velocity.y > 180 && next.velocity.y <= 0;
        if (next.won || ((planted || landed) && now - lastImpact > 230)) {
          void bgmLibrary
            .playSoundEffect(next.won || landed ? "potLanding" : "hammerGrip")
            .catch(console.error);
          lastImpact = now;
        }
        motion = next;
        pending -= stepSeconds;
      }
      setScene(motion);
      if (motion.won) {
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
        return;
      }
      frame = gameClock.requestAnimationFrame(tick);
    }
    window.addEventListener("pointermove", move);
    frame = gameClock.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      gameClock.cancelAnimationFrame(frame);
    };
  }, [isActive]);
  return { svg, ...scene };
}
