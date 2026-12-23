"use client";

import { useSpinBeat } from "./useSpinBeat";
import { gameClock } from "@/lib/gameClock";
import type { PointerEvent, RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";
import { RHYTHM_DURATION_MS } from "@/hooks/useSynchronizedRhythm";

const CLEAR_GAUGE = 100;
const GAUGE_PER_TURN = 30;
const INERTIA_DECAY_PER_SECOND = 3.4;
const MAX_ANGULAR_VELOCITY = 24;
const MIN_INERTIA_VELOCITY = 0.22;
const SPIN_SOUND_SRC = "/games/rhythm-hero/sounds/spinning-sound.mp3";
function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function normalizeAngleDelta(delta: number) {
  if (delta > Math.PI) {
    return delta - Math.PI * 2;
  }

  if (delta < -Math.PI) {
    return delta + Math.PI * 2;
  }

  return delta;
}

function getPointerAngle(
  disc: HTMLDivElement,
  event: PointerEvent<HTMLDivElement>,
) {
  const bounds = disc.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  // The axle has no reliable drag direction.
  return Math.hypot(x, y) < bounds.width * 0.065 ? null : Math.atan2(y, x);
}

function clampAngularVelocity(velocity: number) {
  return Math.max(
    -MAX_ANGULAR_VELOCITY,
    Math.min(MAX_ANGULAR_VELOCITY, velocity),
  );
}

export function useRhythmHeroGame({
  beatDurationMs,
  isActive,
}: Readonly<{ beatDurationMs: number; isActive: boolean }>): Readonly<{
  gauge: number;
  pulse: number;
  handlePointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
  handlePointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  handlePointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  handlePointerUp: (event: PointerEvent<HTMLDivElement>) => void;
  isDragging: boolean;
  spinnerRotation: number;
  discRef: RefObject<HTMLDivElement | null>;
}> {
  const { recordTurn, pulse } = useSpinBeat(beatDurationMs, isActive);
  const animationFrameRef = useRef<number | null>(null);
  const angularVelocityRef = useRef(0);
  const hasClearedRef = useRef(false);
  const inertiaStepRef = useRef<(timestamp: number) => void>(() => {});
  const pointerRef = useRef<number | null>(null);
  const gaugeRef = useRef(0);
  const lastAngleRef = useRef<number | null>(null);
  const lastMoveTimeRef = useRef<number | null>(null);
  const previousFrameTimeRef = useRef<number | null>(null);
  const spinSoundRef = useRef<HTMLAudioElement | null>(null);
  const discRef = useRef<HTMLDivElement | null>(null);
  const [gauge, setGauge] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [spinnerRotation, setSpinnerRotation] = useState(0);

  const stopSpinSound = useCallback(() => {
    const spinSound = spinSoundRef.current;

    if (!spinSound) {
      return;
    }

    spinSound.pause();
    spinSound.currentTime = 0;
  }, []);

  const playSpinSound = useCallback(() => {
    if (!spinSoundRef.current) {
      const nextSpinSound = gameClock.createAudio(SPIN_SOUND_SRC);

      nextSpinSound.loop = true;
      nextSpinSound.volume = 0.84;
      spinSoundRef.current = nextSpinSound;
    }

    const spinSound = spinSoundRef.current;

    if (!spinSound.paused) {
      return;
    }

    spinSound.currentTime = 0;
    spinSound.play().catch(() => {
      // Pointer input unlocks audio in browsers that block autoplay.
    });
  }, []);

  const clearInertiaFrame = useCallback(() => {
    if (animationFrameRef.current === null) {
      return;
    }

    gameClock.cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = null;
    previousFrameTimeRef.current = null;
  }, []);

  const increaseGauge = useCallback(
    (angleTravel: number) => {
      if (hasClearedRef.current) {
        return;
      }

      recordTurn(angleTravel);
      const speedScale = RHYTHM_DURATION_MS / beatDurationMs;
      const turns = Math.abs(angleTravel) / (Math.PI * 2);
      const increase = turns * GAUGE_PER_TURN * speedScale;

      const nextGauge = Math.min(CLEAR_GAUGE, gaugeRef.current + increase);
      gaugeRef.current = nextGauge;
      setGauge(nextGauge);
      if (nextGauge >= CLEAR_GAUGE) {
        hasClearedRef.current = true;
        stopSpinSound();
        setIsDragging(false);
        dispatchClear();
      }
    },
    [beatDurationMs, stopSpinSound, recordTurn],
  );

  const stepInertia = useCallback(
    (timestamp: number) => {
      if (hasClearedRef.current) {
        clearInertiaFrame();
        stopSpinSound();
        setIsDragging(false);
        return;
      }

      const previousFrameTime = previousFrameTimeRef.current ?? timestamp;
      const deltaSeconds = Math.min(
        Math.max((timestamp - previousFrameTime) / 1000, 0),
        0.05,
      );

      previousFrameTimeRef.current = timestamp;

      const angularVelocity = angularVelocityRef.current;

      if (Math.abs(angularVelocity) < MIN_INERTIA_VELOCITY) {
        angularVelocityRef.current = 0;
        clearInertiaFrame();
        stopSpinSound();
        setIsDragging(false);
        return;
      }

      const angleTravel = angularVelocity * deltaSeconds;
      const rotationDelta = (angleTravel * 180) / Math.PI;
      const nextVelocity =
        angularVelocity * Math.exp(-INERTIA_DECAY_PER_SECOND * deltaSeconds);

      angularVelocityRef.current = nextVelocity;
      setSpinnerRotation((rotation) => rotation + rotationDelta);
      increaseGauge(angleTravel);

      animationFrameRef.current = gameClock.requestAnimationFrame(
        inertiaStepRef.current,
      );
    },
    [clearInertiaFrame, increaseGauge, stopSpinSound],
  );

  useEffect(() => {
    inertiaStepRef.current = stepInertia;
  }, [stepInertia]);

  const startInertia = useCallback(() => {
    clearInertiaFrame();

    if (Math.abs(angularVelocityRef.current) < MIN_INERTIA_VELOCITY) {
      angularVelocityRef.current = 0;
      stopSpinSound();
      setIsDragging(false);
      return;
    }

    setIsDragging(true);
    playSpinSound();
    animationFrameRef.current = gameClock.requestAnimationFrame(
      inertiaStepRef.current,
    );
  }, [clearInertiaFrame, playSpinSound, stopSpinSound]);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const stage = discRef.current;

      if (!stage || hasClearedRef.current || pointerRef.current !== null)
        return;
      pointerRef.current = event.pointerId;
      event.preventDefault();
      clearInertiaFrame();
      angularVelocityRef.current = 0;
      stage.setPointerCapture(event.pointerId);
      lastAngleRef.current = getPointerAngle(stage, event);
      lastMoveTimeRef.current = gameClock.now();
      setIsDragging(true);
      playSpinSound();
    },
    [clearInertiaFrame, playSpinSound],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const stage = discRef.current;
      const lastAngle = lastAngleRef.current;

      if (
        !stage ||
        event.pointerId !== pointerRef.current ||
        hasClearedRef.current
      ) {
        return;
      }

      event.preventDefault();

      const nextAngle = getPointerAngle(stage, event);
      lastAngleRef.current = nextAngle;
      if (lastAngle === null || nextAngle === null) {
        angularVelocityRef.current = 0;
        lastMoveTimeRef.current = gameClock.now();
        return;
      }
      const angleDelta = normalizeAngleDelta(nextAngle - lastAngle);
      const rotationDelta = (angleDelta * 180) / Math.PI;
      const moveTime = gameClock.now();
      const previousMoveTime = lastMoveTimeRef.current ?? moveTime;
      const deltaSeconds = Math.max(
        (moveTime - previousMoveTime) / 1000,
        0.001,
      );

      lastMoveTimeRef.current = moveTime;
      angularVelocityRef.current = clampAngularVelocity(
        angleDelta / deltaSeconds,
      );
      setSpinnerRotation((rotation) => rotation + rotationDelta);
      increaseGauge(angleDelta);
    },
    [increaseGauge],
  );

  const releaseDragging = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (pointerRef.current !== event.pointerId) return;
      pointerRef.current = null;
      lastAngleRef.current = null;
      if (
        lastMoveTimeRef.current === null ||
        gameClock.now() - lastMoveTimeRef.current > 90
      ) {
        angularVelocityRef.current = 0;
      }
      lastMoveTimeRef.current = null;
      if (!hasClearedRef.current) startInertia();
    },
    [startInertia],
  );

  const cancelDragging = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (pointerRef.current !== event.pointerId) return;
      pointerRef.current = null;
      lastAngleRef.current = null;
      lastMoveTimeRef.current = null;
      angularVelocityRef.current = 0;
      clearInertiaFrame();
      setIsDragging(false);
      stopSpinSound();
    },
    [clearInertiaFrame, stopSpinSound],
  );

  useEffect(
    () => () => {
      clearInertiaFrame();
      stopSpinSound();
    },
    [clearInertiaFrame, stopSpinSound],
  );

  return {
    gauge,
    pulse,
    handlePointerCancel: cancelDragging,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: releaseDragging,
    isDragging,
    spinnerRotation,
    discRef,
  };
}
