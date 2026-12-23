"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FAST_START_INITIAL_SPEED_MULTIPLIER,
  type ChallengeModes,
} from "@/data/challengeModes";
import { MICROGAME_BGM_BY_CANVAS } from "@/data/microgameBgmTracks";
import { getMicrogamePoolForRound, type Microgame } from "@/data/microgames";
import { BEAR_REVEAL_MS } from "@/games/useMinigameExGame";
import { BOMB_EXPLOSION_MS } from "@/games/useWariowareTouchedGame";
import { SUDDEN_DEATH_ANIMATION_MS } from "@/games/useSurviveMolaMolaGame";
import { useBeatGameRound } from "@/hooks/useBeatGameRound";
import { useMicrogameInput } from "@/hooks/useMicrogameInput";
import { useSynchronizedRhythm } from "@/hooks/useSynchronizedRhythm";
import { bgmLibrary, type SoundEffectTrack } from "@/lib/bgmLibrary";
import { getRoundTransition, isBossMicrogameRound } from "@/lib/roundRules";
import { FixedLivesOverlay } from "./FixedLivesOverlay";
import {
  NO_CONTROL_RESULT_BGM_TRACKS,
  RESULT_BGM_TRACKS,
} from "./gameFlowConstants";
import { NeonShell } from "./NeonShell";
import {
  BossStageScreen,
  InstructionRoundScreen,
  MicrogameRoundScreen,
  OneUpScreen,
  ResultRoundScreen,
  SpeedUpScreen,
} from "./roundScreens";

const CLEAR_SOUND_EFFECTS = [
  "clear1",
  "clear2",
  "clear3",
  "clear4",
  "clear5",
] satisfies SoundEffectTrack[];

function getRandomClearSoundEffect() {
  return CLEAR_SOUND_EFFECTS[
    Math.floor(Math.random() * CLEAR_SOUND_EFFECTS.length)
  ];
}

function createSeededRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;

    let value = state;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function getStringHash(value: string) {
  return Array.from(value).reduce(
    (hash, character) => (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0,
    0,
  );
}

function shuffleMicrogames(microgames: readonly Microgame[], seed: number) {
  const nextMicrogames = [...microgames];
  const random = createSeededRandom(seed);

  for (let index = nextMicrogames.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const currentMicrogame = nextMicrogames[index];
    const swapMicrogame = nextMicrogames[swapIndex];

    nextMicrogames[index] = swapMicrogame;
    nextMicrogames[swapIndex] = currentMicrogame;
  }

  return nextMicrogames;
}

function getRoundMicrogame(roundNumber: number, sessionSeed: number) {
  if (roundNumber < 1) throw new Error("Round number must be at least 1.");

  // The two pools shuffle independently. Only replay refills of the requested pool.
  const pool = getMicrogamePoolForRound(roundNumber);
  const seed = sessionSeed + getStringHash(pool.map(({ id }) => id).join("|"));
  let index = 0;
  for (let round = 1; round < roundNumber; round += 1) {
    if (getMicrogamePoolForRound(round) === pool) index += 1;
  }

  let bag = shuffleMicrogames(pool, seed >>> 0);
  for (let refill = 1; refill <= Math.floor(index / pool.length); refill += 1) {
    bag = avoidImmediateMicrogameRepeat(
      shuffleMicrogames(pool, (seed + refill * 2654435761) >>> 0),
      bag[bag.length - 1],
    );
  }
  return bag[index % pool.length];
}

function avoidImmediateMicrogameRepeat(
  microgames: readonly Microgame[],
  previousMicrogame: Microgame | undefined,
) {
  const nextMicrogames = [...microgames];

  if (
    !previousMicrogame ||
    nextMicrogames.length <= 1 ||
    nextMicrogames[0]?.id !== previousMicrogame.id
  ) {
    return nextMicrogames;
  }

  const replacementIndex = nextMicrogames.findIndex(
    (microgame) => microgame.id !== previousMicrogame.id,
  );

  if (replacementIndex <= 0) {
    return nextMicrogames;
  }

  const repeatedMicrogame = nextMicrogames[0];
  const replacementMicrogame = nextMicrogames[replacementIndex];

  nextMicrogames[0] = replacementMicrogame;
  nextMicrogames[replacementIndex] = repeatedMicrogame;

  return nextMicrogames;
}

export function GameScreen({
  challengeModes,
  lives,
  maxLives,
  onFinish,
  onGainLife,
  onLoseLife,
  onReachRound,
  onResetResult,
  onSuccess,
}: Readonly<{
  challengeModes: ChallengeModes;
  lives: number;
  maxLives: number;
  onFinish: (reachedRound: number) => void;
  onGainLife: () => void;
  onLoseLife: () => void;
  onReachRound: (roundNumber: number) => void;
  onResetResult: () => void;
  onSuccess: () => void;
}>) {
  const oneUpAppliedRoundRef = useRef<number | null>(null);
  const clearSoundPlayedRoundRef = useRef<number | null>(null);
  const [microgameSessionSeed] = useState(() =>
    Math.floor(Math.random() * 4294967296),
  );
  const getMicrogameForRound = useCallback(
    (nextRoundNumber: number) =>
      getRoundMicrogame(nextRoundNumber, microgameSessionSeed),
    [microgameSessionSeed],
  );

  const {
    beatDurationMs,
    beatsLeft,
    confirmSuccessFeedback,
    gameBeatCount,
    instructionStep,
    microgame,
    phase,
    recordFailure,
    recordSuccess,
    roundNumber,
    roundResult,
  } = useBeatGameRound({
    getMicrogameForRound,
    getGameTimeoutDelayMs: (game) =>
      game.canvas === "minigameExBearMeat"
        ? BEAR_REVEAL_MS
        : game.canvas === "surviveMolaMolaShrimp"
          ? SUDDEN_DEATH_ANIMATION_MS
          : game.canvas === "wariowareTouched"
            ? BOMB_EXPLOSION_MS
            : 0,
    initialSpeedMultiplier: challengeModes.fastStart
      ? FAST_START_INITIAL_SPEED_MULTIPLIER
      : 1,
    noControlHints: challengeModes.noControlHints,
    onFailure: onLoseLife,
    onFinish,
    onResetResult,
    onSuccess,
    shouldFinishAfterResult: lives <= 0,
    shouldPlayOneUp:
      !challengeModes.singleLife && lives > 0 && lives < maxLives,
  });
  const { getStaggeredRhythmStyle, rhythmStyle } =
    useSynchronizedRhythm(beatDurationMs);
  const backdropTone =
    phase === "bossStage" || phase === "speedUp" ? "warning" : "default";
  const shouldShowCanvasTransition =
    phase === "instruction" && instructionStep === "promptTransition";
  const shouldShowStartPrompt =
    (phase === "instruction" && instructionStep === "promptTransition") ||
    (phase === "game" && beatsLeft === gameBeatCount);
  const recordSuccessWithClearSound = useCallback(() => {
    if (!recordSuccess()) {
      return;
    }

    if (microgame.canvas === "babaIsYou" || microgame.canvas === "discDog") {
      return;
    }

    if (clearSoundPlayedRoundRef.current === roundNumber) {
      return;
    }

    clearSoundPlayedRoundRef.current = roundNumber;
    bgmLibrary
      .playSoundEffect(
        microgame.canvas === "wariowareTouched"
          ? "wariowareSuccess"
          : getRandomClearSoundEffect(),
      )
      .then(confirmSuccessFeedback)
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [confirmSuccessFeedback, microgame.canvas, recordSuccess, roundNumber]);

  useMicrogameInput({
    isActive: phase === "game",
    onClear: recordSuccessWithClearSound,
    onFailure: recordFailure,
    roundNumber,
  });

  useEffect(() => {
    if (phase !== "game") {
      return;
    }

    onReachRound(roundNumber);
  }, [onReachRound, phase, roundNumber]);

  useEffect(() => {
    bgmLibrary.setBeatDurationMs(beatDurationMs);

    if (phase === "instruction") {
      bgmLibrary
        .play(
          challengeModes.noControlHints
            ? "intermissionNoControl"
            : "intermission",
          "once",
        )
        .catch((error: unknown) => {
          console.error(error);
        });
      return;
    }

    if (phase === "game") {
      const microgameBgmTrack = MICROGAME_BGM_BY_CANVAS[microgame.canvas];

      if (!microgameBgmTrack) {
        bgmLibrary.stop();
        return;
      }

      bgmLibrary
        .play(microgameBgmTrack, "once", "now")
        .catch((error: unknown) => {
          console.error(error);
        });
      return;
    }

    if (phase === "speedUp") {
      bgmLibrary.play("speedUp", "once").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    if (phase === "bossStage") {
      bgmLibrary.play("bossStage", "once").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    if (phase === "oneUp") {
      if (oneUpAppliedRoundRef.current === roundNumber) {
        return;
      }

      oneUpAppliedRoundRef.current = roundNumber;
      onGainLife();
      bgmLibrary.play("oneUp", "once").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    const resultBgmTracks = challengeModes.noControlHints
      ? NO_CONTROL_RESULT_BGM_TRACKS
      : RESULT_BGM_TRACKS;
    const nextResultBgmTrack = resultBgmTracks[roundResult];
    const intermissionTrack = challengeModes.noControlHints
      ? "intermissionNoControl"
      : "intermission";
    const shouldGoToGameOver = roundResult === "failure" && lives <= 0;
    const shouldQueueIntermission =
      !shouldGoToGameOver &&
      !isBossMicrogameRound(roundNumber) &&
      getRoundTransition(roundNumber) === "instruction";

    if (!nextResultBgmTrack) {
      return;
    }

    if (microgame.canvas === "wariowareTouched" && roundResult === "failure") {
      void bgmLibrary.playSoundEffect("wariowareFail").catch(console.error);
    }

    if (!shouldQueueIntermission) {
      bgmLibrary.play(nextResultBgmTrack, "once").catch((error: unknown) => {
        console.error(error);
      });
      return;
    }

    bgmLibrary
      .playSequence(nextResultBgmTrack, "once", intermissionTrack, "once")
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [
    beatDurationMs,
    challengeModes.noControlHints,
    lives,
    microgame.canvas,
    onGainLife,
    phase,
    roundNumber,
    roundResult,
  ]);

  return (
    <NeonShell
      backdropTone={backdropTone}
      roundResult={roundResult}
      rhythmStyle={rhythmStyle}
      showBackdrop={phase !== "game"}
      shouldDim={false}
      transition={phase === "result" ? "toElevator" : "none"}
    >
      {phase === "game" ? null : (
        <FixedLivesOverlay
          getStaggeredRhythmStyle={getStaggeredRhythmStyle}
          lives={lives}
          maxLives={maxLives}
        />
      )}
      <div className={phase === "instruction" ? "contents" : "hidden"}>
        <InstructionRoundScreen
          beatDurationMs={beatDurationMs}
          hideControlIndicator={challengeModes.noControlHints}
          instructionStep={instructionStep}
          microgame={microgame}
          rhythmStyle={rhythmStyle}
          roundNumber={roundNumber}
        />
      </div>
      {phase === "game" || shouldShowCanvasTransition ? (
        <MicrogameRoundScreen
          beatDurationMs={beatDurationMs}
          beatsLeft={beatsLeft}
          isTransitioning={shouldShowCanvasTransition}
          microgame={microgame}
          roundNumber={roundNumber}
        />
      ) : phase === "speedUp" ? (
        <SpeedUpScreen />
      ) : phase === "bossStage" ? (
        <BossStageScreen />
      ) : phase === "oneUp" ? (
        <OneUpScreen />
      ) : phase === "instruction" ? null : (
        <ResultRoundScreen />
      )}
      {shouldShowStartPrompt ? (
        <div
          className="microgame-start-prompt pointer-events-none fixed inset-0 z-30 grid place-items-center"
          key={`${roundNumber}-${microgame.id}`}
        >
          <p>{microgame.startPrompt}</p>
        </div>
      ) : null}
    </NeonShell>
  );
}
