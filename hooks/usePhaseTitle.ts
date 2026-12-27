import { useLayoutEffect, useRef } from "react";
import { drawRoundEntrance } from "@/lib/roundEntrance";
import { gameClock } from "@/lib/gameClock";

export function usePhaseTitle(phase: "speed" | "boss" | "life") {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const title = ref.current;
    if (!title) return;
    const parts = title.querySelectorAll("span");
    const beat =
      parseFloat(
        getComputedStyle(title).getPropertyValue("--game-rhythm-duration"),
      ) || 500;
    const start = gameClock.now();
    const panel = title.parentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const amount = reduced ? 0.55 : 1;
    const message = title.parentElement?.querySelector("p");
    // Peak on the beat, settle before the reply half a beat later.
    const pulse = (t: number) => Math.cos(Math.PI * t) ** 6;
    let settled = false;
    let frame: number;
    function draw(now: number) {
      if (!title) return;
      const beats = Math.max(0, now - start) / beat;
      if (panel && !settled) {
        drawRoundEntrance(panel, beats, amount);
        settled = beats >= 0.8;
      }
      const t = beats % 1;
      const kick = pulse(t);
      const clap = pulse((t + 0.5) % 1);
      title.style.scale = String(1 + amount * (0.17 * kick - 0.025));
      title.style.translate = `0 ${amount * (0.04 * clap - 0.105 * kick)}em`;
      title.parentElement?.style.setProperty("--glow", String(kick));
      if (message) {
        message.style.scale = String(1 + 0.14 * amount * clap);
        message.style.translate = `0 ${-0.32 * amount * clap}em`;
        message.style.setProperty("--glow", String(clap));
      }
      if (phase === "speed") {
        title.style.setProperty("--trail", String(t));
        title.style.setProperty("--echo", String((t + 0.5) % 1));
      } else if (phase === "boss") {
        const entry = Math.max(0, 1 - beats) ** 3 * amount;
        parts.forEach((part, index) => {
          part.style.transform = `translateX(${(index ? 65 : -65) * entry}%)`;
        });
      } else {
        parts.forEach((part, index) => {
          const step = (beats + 2 - index * 0.25) % 2;
          const hop = Math.sin(Math.min(1, step / 0.75) * Math.PI) * amount;
          part.style.transform = `translateY(${-0.14 * hop}em) rotate(${-3 * hop}deg)`;
        });
      }
      frame = gameClock.requestAnimationFrame(draw);
    }
    draw(start);
    return () => gameClock.cancelAnimationFrame(frame);
  }, [phase]);
  return ref;
}
