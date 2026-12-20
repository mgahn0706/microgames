"use client";

import type { Microgame } from "@/data/microgames";
import { gameClock } from "@/lib/gameClock";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GameRoundResult } from "@/hooks/useGameScreenFlow";
import { RHYTHM_DURATION_MS } from "@/hooks/useSynchronizedRhythm";

const DEFAULT_GAME_BEATS = 8;
const INSTRUCTION_BEATS = 8;
const NO_CONTROL_INSTRUCTION_BEATS = 4;
const RESULT_BEATS = 4;
const SPEED_UP_BEATS = 8;
const BOSS_STAGE_BEATS = 8;
const ONE_UP_BEATS = 8;
const SPEED_UP_INTERVAL_ROUNDS = 4;
const BOSS_STAGE_INTERVAL_ROUNDS = 12;
const EARLY_SUCCESS_RESULT_BEAT_INTERVAL = 4;
const EARLY_SUCCESS_RESULT_DELAY_MS = 500;
const SPEED_UP_BEAT_DURATION_MULTIPLIER = 1 / 1.1;
const BEAT_PROGRESS_INTERVAL_MS = 50;

export type GameRoundPhase =
  | "bossStage"
  | "instruction"
  | "game"
  | "oneUp"
  | "result"
  | "speedUp";
export type InstructionStep =
  | "floor"
  | "formPhoto"
  | "idle"
  | "promptTransition";

const PHASE_LABELS = {
  game: "본게임",
  bossStage: "보스 스테이지",
  instruction: "조작법 안내",
  oneUp: "목숨 회복",
  result: "성공/실패 안내",
  speedUp: "속도 증가",
} satisfies Record<GameRoundPhase, string>;

type UseBeatGameRoundParams = Readonly<{
  getMicrogameForRound: (roundNumber: number) => Microgame;
  getGameTimeoutDelayMs?: (game: Microgame) => number;
  initialSpeedMultiplier?: number;
  noControlHints?: boolean;
  shouldPlayOneUp: boolean;
  onFailure: () => void;
  onFinish: (reachedRound: number) => void;
  onResetResult: () => void;
  onSuccess: (roundNumber: number) => void;
  shouldFinishAfterResult: boolean;
}>;

function getPhaseBeatCount(
  phase: GameRoundPhase,
  gameBeatCount: number,
  noControlHints: boolean,
) {
  if (phase === "instruction") {
    return noControlHints ? NO_CONTROL_INSTRUCTION_BEATS : INSTRUCTION_BEATS;
  }

  if (phase === "result") {
    return RESULT_BEATS;
  }

  if (phase === "speedUp") {
    return SPEED_UP_BEATS;
  }

  if (phase === "bossStage") {
    return BOSS_STAGE_BEATS;
  }

  if (phase === "oneUp") {
    return ONE_UP_BEATS;
  }

  return gameBeatCount;
}

function getSpeedRate(speedLevel: number) {
  return Math.pow(SPEED_UP_BEAT_DURATION_MULTIPLIER, speedLevel);
}

function getBeatDurationMs(speedLevel: number, initialSpeedMultiplier: number) {
  const speedRate = getSpeedRate(speedLevel);

  return (RHYTHM_DURATION_MS * speedRate) / initialSpeedMultiplier;
}

function getBossStageSpeedLevel(roundNumber: number) {
  return Math.max(roundNumber / BOSS_STAGE_INTERVAL_ROUNDS - 1, 0);
}

function getPostBossGameSpeedLevel(roundNumber: number) {
  return getBossStageSpeedLevel(roundNumber - 1) + 1;
}

function isBossGameRound(roundNumber: number) {
  return (
    roundNumber > 1 && (roundNumber - 1) % BOSS_STAGE_INTERVAL_ROUNDS === 0
  );
}

function getPhaseBeatDurationMs(
  phase: GameRoundPhase,
  speedLevel: number,
  initialSpeedMultiplier: number,
) {
  if (phase === "oneUp") {
    return RHYTHM_DURATION_MS;
  }

  return getBeatDurationMs(speedLevel, initialSpeedMultiplier);
}

export function useBeatGameRound({
  getMicrogameForRound,
  getGameTimeoutDelayMs,
  initialSpeedMultiplier = 1,
  noControlHints = false,
  onFailure,
  onFinish,
  onResetResult,
  onSuccess,
  shouldPlayOneUp,
  shouldFinishAfterResult,
}: UseBeatGameRoundParams) {
  const [phase, setPhase] = useState<GameRoundPhase>("instruction");
  const [instructionStep, setInstructionStep] = useState<InstructionStep>(
    noControlHints ? "floor" : "idle",
  );
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundResult, setRoundResult] = useState<GameRoundResult>("idle");
  const [gameBeatProgress, setGameBeatProgress] = useState({
    beatsLeft: DEFAULT_GAME_BEATS,
    key: "instruction-1",
  });
  const [speedLevel, setSpeedLevel] = useState(0);
  const earlySuccessResultTimerRef = useRef<number | null>(null);
  const hasResolvedRef = useRef(false);
  const hasClearedCurrentGameRef = useRef(false);
  const latestRoundStateRef = useRef({ phase, roundNumber });
  const [successFeedbackRound, setSuccessFeedbackRound] = useState<
    number | null
  >(null);
  const [failureFeedbackRound, setFailureFeedbackRound] = useState<
    number | null
  >(null);
  const [shouldOneUpAfterResult, setShouldOneUpAfterResult] = useState(false);
  const microgame = useMemo(
    () => getMicrogameForRound(roundNumber),
    [getMicrogameForRound, roundNumber],
  );
  const currentGameBeatCount = microgame.beatCount;
  const currentGameTimeoutDelayMs = getGameTimeoutDelayMs?.(microgame) ?? 0;
  const phaseBeatCount = getPhaseBeatCount(
    phase,
    currentGameBeatCount,
    noControlHints,
  );
  const beatDurationMs = getPhaseBeatDurationMs(
    phase,
    speedLevel,
    initialSpeedMultiplier,
  );
  const phaseDurationMs = phaseBeatCount * beatDurationMs;
  const beatProgressKey = `${phase}-${roundNumber}-${phaseBeatCount}`;

  const clearEarlySuccessResultTimer = useCallback(() => {
    if (earlySuccessResultTimerRef.current === null) {
      return;
    }

    gameClock.clearTimeout(earlySuccessResultTimerRef.current);
    earlySuccessResultTimerRef.current = null;
  }, []);

  const beginInstruction = useCallback(() => {
    clearEarlySuccessResultTimer();
    setInstructionStep(noControlHints ? "floor" : "idle");
    setPhase("instruction");
    setRoundResult("idle");
    hasResolvedRef.current = false;
    hasClearedCurrentGameRef.current = false;
    setSuccessFeedbackRound(null);
    setFailureFeedbackRound(null);
    onResetResult();
  }, [clearEarlySuccessResultTimer, noControlHints, onResetResult]);

  const showResult = useCallback(
    (result: Exclude<GameRoundResult, "idle">) => {
      if (phase !== "game" || hasResolvedRef.current) {
        return;
      }

      hasResolvedRef.current = true;
      clearEarlySuccessResultTimer();
      setRoundResult(result);
      setPhase("result");

      if (result === "success") {
        onSuccess(roundNumber);
      } else {
        onFailure();
      }

      if (isBossGameRound(roundNumber)) {
        setShouldOneUpAfterResult(result === "success");
      }
    },
    [clearEarlySuccessResultTimer, onFailure, onSuccess, phase, roundNumber],
  );

  useEffect(() => {
    latestRoundStateRef.current = { phase, roundNumber };
  }, [phase, roundNumber]);

  useEffect(() => {
    let timeoutFailureResultTimer: number | null = null;
    const phaseTimer = gameClock.setTimeout(() => {
      if (phase === "instruction") {
        setGameBeatProgress({
          beatsLeft: currentGameBeatCount,
          key: `game-${roundNumber}-${currentGameBeatCount}`,
        });
        setPhase("game");
        return;
      }

      if (phase === "game") {
        if (hasClearedCurrentGameRef.current) {
          showResult("success");
          return;
        }

        if (currentGameTimeoutDelayMs > 0) {
          timeoutFailureResultTimer = gameClock.setTimeout(() => {
            timeoutFailureResultTimer = null;
            showResult(
              hasClearedCurrentGameRef.current ? "success" : "failure",
            );
          }, currentGameTimeoutDelayMs);
          return;
        }

        showResult("failure");
        return;
      }

      if (shouldFinishAfterResult) {
        onFinish(roundNumber);
        return;
      }

      if (phase === "result" && shouldOneUpAfterResult && shouldPlayOneUp) {
        setShouldOneUpAfterResult(false);
        setPhase("oneUp");
        return;
      }

      if (phase === "result" && shouldOneUpAfterResult) {
        setShouldOneUpAfterResult(false);
        setSpeedLevel(getPostBossGameSpeedLevel(roundNumber));
        setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
        beginInstruction();
        return;
      }

      if (phase === "result" && isBossGameRound(roundNumber)) {
        setSpeedLevel(getPostBossGameSpeedLevel(roundNumber));
        setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
        beginInstruction();
        return;
      }

      if (
        phase === "result" &&
        roundNumber % BOSS_STAGE_INTERVAL_ROUNDS === 0
      ) {
        setSpeedLevel(getBossStageSpeedLevel(roundNumber));
        setPhase("bossStage");
        return;
      }

      if (phase === "result" && roundNumber % SPEED_UP_INTERVAL_ROUNDS === 0) {
        setPhase("speedUp");
        return;
      }

      if (phase === "speedUp") {
        setSpeedLevel((currentSpeedLevel) => currentSpeedLevel + 1);
        setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
        beginInstruction();
        return;
      }

      if (phase === "bossStage") {
        setShouldOneUpAfterResult(false);
        setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
        beginInstruction();
        return;
      }

      if (phase === "oneUp") {
        setSpeedLevel(getPostBossGameSpeedLevel(roundNumber));
        setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
        beginInstruction();
        return;
      }

      setRoundNumber((currentRoundNumber) => currentRoundNumber + 1);
      beginInstruction();
    }, phaseDurationMs);

    return () => {
      gameClock.clearTimeout(phaseTimer);
      if (timeoutFailureResultTimer !== null) {
        gameClock.clearTimeout(timeoutFailureResultTimer);
      }
    };
  }, [
    beginInstruction,
    currentGameBeatCount,
    currentGameTimeoutDelayMs,
    onFinish,
    phase,
    phaseDurationMs,
    roundNumber,
    shouldOneUpAfterResult,
    shouldFinishAfterResult,
    shouldPlayOneUp,
    showResult,
  ]);

  useEffect(() => {
    if (phase !== "instruction") {
      return;
    }

    if (noControlHints) {
      const promptTransitionTimer = gameClock.setTimeout(
        () => {
          setInstructionStep("promptTransition");
        },
        (NO_CONTROL_INSTRUCTION_BEATS - 1) * beatDurationMs,
      );

      return () => {
        gameClock.clearTimeout(promptTransitionTimer);
      };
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

    return () => {
      gameClock.clearTimeout(formPhotoTimer);
      gameClock.clearTimeout(floorTimer);
      gameClock.clearTimeout(promptTransitionTimer);
    };
  }, [beatDurationMs, noControlHints, phase, roundNumber]);

  useEffect(() => {
    if (phase !== "game") {
      return;
    }

    const startedAt = gameClock.now();
    const phaseEndsAt = startedAt + phaseBeatCount * beatDurationMs;

    // Keep the same polling cadence and final tick without re-rendering on every poll.
    let lastBeat = phaseBeatCount;
    const publishBeat = (beatsLeft: number) => {
      if (lastBeat === beatsLeft) return;
      lastBeat = beatsLeft;
      setGameBeatProgress({ beatsLeft, key: beatProgressKey });
    };
    const beatTimer = gameClock.setInterval(() => {
      const remainingMs = Math.max(phaseEndsAt - gameClock.now(), 0);
      publishBeat(
        Math.min(Math.ceil(remainingMs / beatDurationMs), phaseBeatCount),
      );
    }, BEAT_PROGRESS_INTERVAL_MS);
    const finalBeatTimer = gameClock.setTimeout(
      () => publishBeat(0),
      Math.max(phaseBeatCount * beatDurationMs - BEAT_PROGRESS_INTERVAL_MS, 0),
    );

    return () => {
      gameClock.clearInterval(beatTimer);
      gameClock.clearTimeout(finalBeatTimer);
    };
  }, [beatDurationMs, beatProgressKey, phase, phaseBeatCount]);

  const phaseLabel = PHASE_LABELS[phase];
  const beatsLeft =
    gameBeatProgress.key === beatProgressKey
      ? gameBeatProgress.beatsLeft
      : phaseBeatCount;

  useEffect(() => {
    const canShowSuccessfulResultEarly =
      hasClearedCurrentGameRef.current && successFeedbackRound === roundNumber;
    const canShowFailureResultEarly = failureFeedbackRound === roundNumber;
    const canShowResultEarly =
      phase === "game" &&
      beatsLeft > 0 &&
      beatsLeft % EARLY_SUCCESS_RESULT_BEAT_INTERVAL === 0 &&
      (canShowSuccessfulResultEarly || canShowFailureResultEarly);

    if (!canShowResultEarly || earlySuccessResultTimerRef.current !== null) {
      return;
    }

    const scheduledRoundNumber = roundNumber;

    earlySuccessResultTimerRef.current = gameClock.setTimeout(() => {
      earlySuccessResultTimerRef.current = null;

      if (
        latestRoundStateRef.current.phase !== "game" ||
        latestRoundStateRef.current.roundNumber !== scheduledRoundNumber ||
        (!canShowSuccessfulResultEarly && !canShowFailureResultEarly)
      ) {
        return;
      }

      showResult(canShowSuccessfulResultEarly ? "success" : "failure");
    }, EARLY_SUCCESS_RESULT_DELAY_MS);
  }, [
    beatsLeft,
    failureFeedbackRound,
    phase,
    roundNumber,
    showResult,
    successFeedbackRound,
  ]);

  useEffect(() => {
    if (phase !== "game") {
      clearEarlySuccessResultTimer();
    }
  }, [clearEarlySuccessResultTimer, phase]);

  useEffect(() => {
    return () => {
      clearEarlySuccessResultTimer();
    };
  }, [clearEarlySuccessResultTimer]);

  return useMemo(
    () => ({
      beatDurationMs,
      beatsLeft,
      confirmSuccessFeedback: () => {
        setSuccessFeedbackRound(roundNumber);
      },
      microgame,
      gameBeatCount: currentGameBeatCount,
      instructionStep,
      phase,
      phaseBeatCount,
      phaseLabel,
      recordFailure: () => {
        setFailureFeedbackRound(roundNumber);
      },
      recordSuccess: () => {
        if (hasResolvedRef.current) {
          return false;
        }

        hasClearedCurrentGameRef.current = true;
        return true;
      },
      roundNumber,
      roundResult,
      speedLevel,
    }),
    [
      beatDurationMs,
      beatsLeft,
      currentGameBeatCount,
      microgame,
      instructionStep,
      phase,
      phaseBeatCount,
      phaseLabel,
      roundNumber,
      roundResult,
      speedLevel,
    ],
  );
}
