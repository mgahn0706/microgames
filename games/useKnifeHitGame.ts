"use client";

import { useEffect, useState } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
  MICROGAME_TIMEOUT_EVENT,
} from "@/hooks/useMicrogameInput";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { gameClock } from "@/lib/gameClock";

export const goal = 3;
export const readyY = 510;
export const embeddedY = 299;
export const centerY = 211;
export const knifeHeight = 102;
const bounceMs = 720;
const initialKnives = [68, 218];
const initial = {
  rotation: 0,
  knives: initialKnives,
  hits: 0,
  tip: readyY,
  bounce: null as number | null,
};

export function useKnifeHitGame(isActive: boolean, beatDurationMs: number) {
  const [scene, setScene] = useState(initial);
  useEffect(() => {
    if (!isActive) return;
    const speed = beatDurationMs > 0 ? 500 / beatDurationMs : 1;
    const degreesPerMs = (360 / 2600) * speed;
    const flightMs = 160 / speed;
    // The knife accelerates quadratically. Invert that curve for first contact.
    const contactMs =
      flightMs * Math.sqrt(1 - knifeHeight / (readyY - embeddedY));
    const start = gameClock.now();
    const rotationAt = (time: number) => (time - start) * degreesPerMs;
    let knives = initialKnives;
    let launch: number | null = null;
    let frame = 0;
    let finished = false;
    function throwKnife(event: KeyboardEvent) {
      if (event.code !== "Space" || finished) return;
      event.preventDefault();
      if (!event.repeat && launch === null) {
        launch = gameClock.now();
        void bgmLibrary.playSoundEffect("knifeThrow").catch(console.error);
      }
    }
    function holdTimeout(event: Event) {
      event.preventDefault();
    }
    function tick() {
      const now = gameClock.now();
      let tip = readyY;
      if (launch !== null) {
        const elapsed = Math.min(flightMs, now - launch);
        tip = readyY + (embeddedY - readyY) * (elapsed / flightMs) ** 2;
        if (elapsed >= contactMs) {
          // Sweep the overlapping part of the flight, even if a frame was skipped.
          const first = rotationAt(launch + contactMs);
          const last = rotationAt(launch + elapsed);
          const middle = (first + last) / 2;
          const collision = knives.some((angle) => {
            const distance = Math.abs(((angle + middle + 180) % 360) - 180);
            return distance <= 9 + (last - first) / 2;
          });
          if (collision) {
            void bgmLibrary.playSoundEffect("knifeClash").catch(console.error);
            finished = true;
            window.addEventListener(MICROGAME_TIMEOUT_EVENT, holdTimeout);
            const impact = {
              rotation: last,
              knives,
              hits: knives.length - initialKnives.length,
              tip,
            };
            function rebound() {
              const bounce = Math.min(1, (gameClock.now() - now) / bounceMs);
              setScene({ ...impact, bounce });
              if (bounce < 1) {
                frame = gameClock.requestAnimationFrame(rebound);
              } else {
                // Give the final frame a chance to paint before changing screens.
                frame = gameClock.requestAnimationFrame(() => {
                  window.removeEventListener(
                    MICROGAME_TIMEOUT_EVENT,
                    holdTimeout,
                  );
                  window.dispatchEvent(
                    new CustomEvent(MICROGAME_FAILURE_EVENT),
                  );
                });
              }
            }
            rebound();
            return;
          }
          if (elapsed === flightMs) {
            void bgmLibrary.playSoundEffect("knifeWood").catch(console.error);
            knives = [...knives, (360 - (last % 360)) % 360];
            launch = null;
            tip = readyY;
          }
        }
      }
      const hits = knives.length - initialKnives.length;
      setScene({ rotation: rotationAt(now), knives, hits, tip, bounce: null });
      if (hits === goal) {
        finished = true;
        window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
        return;
      }
      frame = gameClock.requestAnimationFrame(tick);
    }
    window.addEventListener("keydown", throwKnife);
    frame = gameClock.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener(MICROGAME_TIMEOUT_EVENT, holdTimeout);
      gameClock.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", throwKnife);
    };
  }, [isActive, beatDurationMs]);
  return scene;
}
