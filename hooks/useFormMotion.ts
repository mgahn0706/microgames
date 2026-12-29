import { useLayoutEffect, useRef } from "react";
import { drawRoundEntrance } from "@/lib/roundEntrance";
import { gameClock } from "@/lib/gameClock";

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function useFormMotion(
  expanded: boolean,
  beatMs: number,
  round: number,
) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = ref.current;
    const grid = stage?.querySelector<HTMLElement>(
      ".instruction-idle-grid-card",
    );
    const card = stage?.querySelector<HTMLElement>(".instruction-photo-card");
    if (!stage || !grid || !card) return;
    let start: number | undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const strength = reduced ? 0.65 : 1;
    let frame: number;
    const draw = () => {
      const now = gameClock.now();
      start ??= now;
      // The round changes from idle to formPhoto after two beats.
      const beats = (expanded ? 2 : 0) + Math.max(0, now - start) / beatMs;
      if (!expanded) drawRoundEntrance(stage, beats * 1.6, strength);
      // Hit once per beat, then settle before the next downbeat.
      const phase = beats % 1;
      const kick = smooth(phase / 0.1) * (1 - smooth((phase - 0.1) / 0.36));
      // Scale the grid and its selected overlay together to keep them aligned.
      if (!expanded) {
        stage.style.transform = `scale(${1 + (reduced ? 0 : 0.095 * kick)})`;
        grid.style.filter = `brightness(${1 + 0.24 * kick})`;
      }
      const selection = smooth((beats - 0.2) / 0.14);
      const flash = !expanded && beats >= 1 ? kick : 0;
      const travel = expanded ? Math.min(1, (beats - 2) / 0.32) : 0;
      const zoom = 1 - (1 - travel) ** 3;
      const exit = smooth((beats - 3.65) / 0.35);
      const dim = smooth(beats - 1);
      grid.style.opacity = String((1 - 0.72 * dim) * (1 - zoom));
      card.style.opacity = String(selection * (1 - exit));
      card.style.setProperty("--travel", String(1 - zoom));
      card.style.setProperty("--zoom", String(zoom));
      card.style.setProperty("--pulse", String(kick));
      card.style.filter =
        flash > 0 ? `brightness(${1 + 0.65 * flash})` : "none";
      card.style.outline = `${(6 + 3 * flash) * (1 - zoom)}px solid ${flash > 0.5 ? "white" : "#65faff"}`;
      const bounce = (expanded ? 0.035 : 0.14) * kick;
      card.style.setProperty(
        "--bounce",
        String(1 + strength * bounce - exit * 0.06),
      );
      if (beats < (expanded ? 4 : 2))
        frame = gameClock.requestAnimationFrame(draw);
    };
    frame = gameClock.requestAnimationFrame(draw);
    return () => {
      gameClock.cancelAnimationFrame(frame);
      // The floor display reuses this stage and has its own entrance.
      grid.style.removeProperty("filter");
      stage.style.removeProperty("transform");
      stage.style.removeProperty("opacity");
      stage.style.removeProperty("scale");
      stage.style.removeProperty("translate");
    };
  }, [expanded, beatMs, round]);

  return ref;
}
