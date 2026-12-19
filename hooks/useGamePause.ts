"use client";

import { useLayoutEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";

export function useGamePause() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const held = new Set<string>();
    const released = new Map<string, KeyboardEvent>();
    const pointers = new Map<number, PointerEvent>();
    const pointer = (event: PointerEvent) => {
      if (paused) return;
      if (event.type === "pointerdown") pointers.set(event.pointerId, event);
      else pointers.delete(event.pointerId);
    };
    const animations = new Set<Animation>();
    let paused = false;
    const pause = () => {
      for (const [id, event] of pointers) {
        if (
          event.target instanceof Element &&
          event.target.hasPointerCapture(id)
        )
          event.target.releasePointerCapture(id);
      }
      paused = true;
      gameClock.pause();
      for (const animation of document.getAnimations()) {
        if (animation.playState === "running") {
          animations.add(animation);
          animation.pause();
        }
      }
      dialog.showModal();
    };
    const finish = (exiting: boolean) => {
      if (!paused) return;
      paused = false;
      dialog.close();
      if (exiting) bgmLibrary.stopSession();
      gameClock.resume(exiting);
      for (const animation of animations)
        if (animation.playState === "paused") animation.play();
      animations.clear();
      // Release keys that were held when the game stopped, without sending menu input.
      if (!exiting)
        for (const event of released.values()) {
          window.dispatchEvent(
            new KeyboardEvent("keyup", {
              code: event.code,
              key: event.key,
              bubbles: true,
            }),
          );
        }
      released.clear();
      if (!exiting)
        for (const event of [...pointers.values()]) {
          event.target?.dispatchEvent(
            new PointerEvent("pointercancel", {
              pointerId: event.pointerId,
              bubbles: true,
            }),
          );
        }
      pointers.clear();
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.type === "keydown" && !event.repeat) {
          if (paused) finish(false);
          else pause();
        }
        return;
      }
      if (paused) {
        event.stopImmediatePropagation();
        if (event.type === "keyup" && held.has(event.code))
          released.set(event.code, event);
        return;
      }
      if (event.type === "keydown") held.add(event.code);
      else held.delete(event.code);
    };
    const block = (event: Event) => {
      if (paused) event.stopImmediatePropagation();
    };
    const resume = () => {
      if (!dialog.open) finish(false);
    };
    const blocked = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "keypress",
      "wheel",
    ];
    window.addEventListener("keydown", keyboard, true);
    window.addEventListener("keyup", keyboard, true);
    for (const type of blocked) window.addEventListener(type, block, true);
    for (const type of ["pointerdown", "pointerup", "pointercancel"] as const)
      window.addEventListener(type, pointer, true);
    dialog.addEventListener("close", resume);
    return () => {
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("keyup", keyboard, true);
      for (const type of blocked) window.removeEventListener(type, block, true);
      for (const type of ["pointerdown", "pointerup", "pointercancel"] as const)
        window.removeEventListener(type, pointer, true);
      dialog.removeEventListener("close", resume);
      finish(true);
    };
  }, []);
  return ref;
}
