"use client";

import { gameClock } from "@/lib/gameClock";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MICROGAME_BGM_BY_CANVAS } from "@/data/microgameBgmTracks";
import type { Microgame } from "@/data/microgames";
import { BEAR_REVEAL_MS } from "@/games/useMinigameExGame";
import { BOMB_EXPLOSION_MS } from "@/games/useWariowareTouchedGame";
import { SUDDEN_DEATH_ANIMATION_MS } from "@/games/useSurviveMolaMolaGame";
import type { InstructionStep } from "@/hooks/useBeatGameRound";
import {
  canResolveTimeout,
  useMicrogameInput,
} from "@/hooks/useMicrogameInput";
import {
  bgmLibrary,
  type SoundEffectTrack,
  unlockBgmLibrary,
} from "@/lib/bgmLibrary";
import { formatPracticeSpeedMultiplier } from "@/lib/practiceSpeed";

const RESULT_BEATS = 4;
const INSTRUCTION_BEATS = 8;
const EARLY_SUCCESS_RESULT_BEAT_INTERVAL = 4;
const EARLY_SUCCESS_RESULT_DELAY_MS = 500;
const BEAT_PROGRESS_INTERVAL_MS = 50;
const CLEAR_SOUND_EFFECTS = [
  "clear1",
  "clear2",
  "clear3",
  "clear4",
  "clear5",
] satisfies SoundEffectTrack[];

export type PracticeResult = "failure" | "success";
export type PracticePhase = "instruction" | "playing" | "result";

function getRandomClearSoundEffect() {
  return CLEAR_SOUND_EFFECTS[
    Math.floor(Math.random() * CLEAR_SOUND_EFFECTS.length)
  ];
}

export function usePracticeMicrogame(
  microgame: Microgame,
  beatDurationMs: number,
  practiceSpeedMultiplier: number,
) {
  const router = useRouter();
  const [beatsLeft, setBeatsLeft] = useState(microgame.beatCount);
  const [instructionStep, setInstructionStep] =
    useState<InstructionStep>("idle");
  const [phase, setPhase] = useState<PracticePhase>("instruction");
  const [result, setResult] = useState<PracticeResult | null>(null);
  const earlySuccessResultTimerRef = useRef<number | null>(null);
  const hasClearedRef = useRef(false);
  const hasResolvedRef = useRef(false);
  const latestPhaseRef = useRef(phase);

  const clearEarlySuccessResultTimer = useCallback(() => {
    if (earlySuccessResultTimerRef.current === null) {
      return;
    }

    gameClock.clearTimeout(earlySuccessResultTimerRef.current);
    earlySuccessResultTimerRef.current = null;
  }, []);

  const showResult = useCallback(
    (nextResult: PracticeResult) => {
      if (hasResolvedRef.current) {
        return;
      }

      clearEarlySuccessResultTimer();
      hasResolvedRef.current = true;
      setResult(nextResult);
      setPhase("result");
    },
    [clearEarlySuccessResultTimer],
  );

  const recordSuccess = useCallback(() => {
    if (hasClearedRef.current || hasResolvedRef.current) {
      return;
    }

    hasClearedRef.current = true;
    if (microgame.canvas === "superMario3") {
      showResult("success");
      return;
    }

    if (microgame.canvas === "babaIsYou") {
      return;
    }

    bgmLibrary
      .playSoundEffect(
        microgame.canvas === "wariowareTouched"
          ? "wariowareSuccess"
          : getRandomClearSoundEffect(),
      )
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [microgame.canvas, showResult]);

  const recordFailure = useCallback(() => {
    showResult("failure");
  }, [showResult]);

  useMicrogameInput({
    isActive: phase === "playing",
    onClear: recordSuccess,
    onFailure: recordFailure,
    roundNumber: 1,
  });

  useEffect(() => {
    latestPhaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const unlockPracticeBgm = () => {
      unlockBgmLibrary().catch((error: unknown) => {
        console.error(error);
      });
    };

    unlockPracticeBgm();
    window.addEventListener("pointerdown", unlockPracticeBgm);
    window.addEventListener("keydown", unlockPracticeBgm);

    return () => {
      window.removeEventListener("pointerdown", unlockPracticeBgm);
      window.removeEventListener("keydown", unlockPracticeBgm);
    };
  }, []);

  useEffect(() => {
    if (phase !== "instruction") {
      return;
    }

    const formPhotoTimer = gameClock.setTimeout(() => {
      setInstructionStep("formPhoto");
    }, 2 * beatDurationMs);
    const floorTimer = gameClock.setTimeout(() => {
      setInstructionStep("floor");
    }, 4 * beatDurationMs);
    const promptTransitionTimer = gameClock.setTimeout(
      () => {
        setInstructionStep("promptTransition");
      },
      (INSTRUCTION_BEATS - 1) * beatDurationMs,
    );
    const startTimer = gameClock.setTimeout(() => {
      setPhase("playing");
    }, INSTRUCTION_BEATS * beatDurationMs);

    return () => {
      gameClock.clearTimeout(formPhotoTimer);
      gameClock.clearTimeout(floorTimer);
      gameClock.clearTimeout(promptTransitionTimer);
      gameClock.clearTimeout(startTimer);
    };
  }, [beatDurationMs, phase]);

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const startedAt = gameClock.now();
    const durationMs = microgame.beatCount * beatDurationMs;
    const resultDelayMs =
      microgame.canvas === "minigameExBearMeat"
        ? BEAR_REVEAL_MS
        : microgame.canvas === "surviveMolaMolaShrimp"
          ? SUDDEN_DEATH_ANIMATION_MS
          : microgame.canvas === "wariowareTouched"
            ? BOMB_EXPLOSION_MS
            : 0;
    const endsAt = startedAt + durationMs;
    let timeoutFailureResultTimer: number | null = null;
    const beatTimer = gameClock.setInterval(() => {
      const remainingMs = Math.max(endsAt - gameClock.now(), 0);

      setBeatsLeft(
        Math.min(Math.ceil(remainingMs / beatDurationMs), microgame.beatCount),
      );
    }, BEAT_PROGRESS_INTERVAL_MS);
    const finishTimer = gameClock.setTimeout(() => {
      setBeatsLeft(0);
      if (hasClearedRef.current) {
        showResult("success");
        return;
      }

      if (!canResolveTimeout()) return;
      timeoutFailureResultTimer = gameClock.setTimeout(() => {
        timeoutFailureResultTimer = null;
        showResult(hasClearedRef.current ? "success" : "failure");
      }, resultDelayMs);
    }, durationMs);

    return () => {
      gameClock.clearInterval(beatTimer);
      gameClock.clearTimeout(finishTimer);
      if (timeoutFailureResultTimer !== null) {
        gameClock.clearTimeout(timeoutFailureResultTimer);
      }
    };
  }, [
    beatDurationMs,
    microgame.beatCount,
    microgame.canvas,
    phase,
    showResult,
  ]);

  useEffect(() => {
    const canShowSuccessfulResultEarly =
      phase === "playing" &&
      hasClearedRef.current &&
      !hasResolvedRef.current &&
      beatsLeft > 0 &&
      beatsLeft % EARLY_SUCCESS_RESULT_BEAT_INTERVAL === 0;

    if (
      !canShowSuccessfulResultEarly ||
      earlySuccessResultTimerRef.current !== null
    ) {
      return;
    }

    earlySuccessResultTimerRef.current = gameClock.setTimeout(() => {
      earlySuccessResultTimerRef.current = null;

      if (
        latestPhaseRef.current !== "playing" ||
        !hasClearedRef.current ||
        hasResolvedRef.current
      ) {
        return;
      }

      showResult("success");
    }, EARLY_SUCCESS_RESULT_DELAY_MS);
  }, [beatsLeft, phase, showResult]);

  useEffect(() => {
    if (phase !== "playing") {
      clearEarlySuccessResultTimer();
    }
  }, [clearEarlySuccessResultTimer, phase]);

  useEffect(() => {
    bgmLibrary.setBeatDurationMs(beatDurationMs);

    if (phase === "instruction") {
      bgmLibrary.play("intermission", "once").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    if (phase === "playing") {
      const track = MICROGAME_BGM_BY_CANVAS[microgame.canvas];

      if (!track) {
        bgmLibrary.stop();
        return;
      }

      bgmLibrary.play(track, "once", "now").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    if (!result) {
      return;
    }

    if (microgame.canvas === "wariowareTouched" && result === "failure") {
      void bgmLibrary.playSoundEffect("wariowareFail").catch(console.error);
    }

    const resultTrack = result === "failure" ? "fail" : "success";

    bgmLibrary.play(resultTrack, "once", "now").catch((error: unknown) => {
      console.error(error);
    });
  }, [beatDurationMs, microgame.canvas, phase, result]);

  useEffect(() => {
    if (phase !== "result") {
      return;
    }

    const returnTimer = gameClock.setTimeout(() => {
      router.replace(
        `/microscope?speed=${formatPracticeSpeedMultiplier(
          practiceSpeedMultiplier,
        )}`,
      );
    }, RESULT_BEATS * beatDurationMs);

    return () => {
      gameClock.clearTimeout(returnTimer);
    };
  }, [beatDurationMs, phase, practiceSpeedMultiplier, router]);

  useEffect(
    () => () => {
      clearEarlySuccessResultTimer();
      bgmLibrary.stop();
    },
    [clearEarlySuccessResultTimer],
  );

  const returnToMicroscope = useCallback(() => {
    router.replace(
      `/microscope?speed=${formatPracticeSpeedMultiplier(
        practiceSpeedMultiplier,
      )}`,
    );
  }, [practiceSpeedMultiplier, router]);

  return {
    beatsLeft,
    instructionStep,
    phase,
    result,
    returnToMicroscope,
  };
}
