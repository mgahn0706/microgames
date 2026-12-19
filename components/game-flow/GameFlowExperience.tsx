"use client";

import { PauseMenu } from "./PauseMenu";
import { useState } from "react";
import {
  DEFAULT_CHALLENGE_MODES,
  type ChallengeModes,
} from "@/data/challengeModes";
import { useGameScreenFlow } from "@/hooks/useGameScreenFlow";
import { GameScreen } from "./GameScreen";
import type { HomeView } from "./HomeHeader";
import {
  GameOverScreen,
  LoadingScreen,
  MainScreen,
  SetupScreen,
} from "./flowScreens";

export function GameFlowExperience({
  homeView,
}: Readonly<{
  homeView: HomeView;
}>) {
  const [challengeModes, setChallengeModes] = useState<ChallengeModes>(
    DEFAULT_CHALLENGE_MODES,
  );
  const {
    completeSetup,
    finalReachedRound,
    finishGame,
    gainLife,
    highestReachedRound,
    lives,
    loseLife,
    maxLives,
    preloadStatus,
    recordReachedRound,
    recordSuccess,
    resetRoundResult,
    returnToMain,
    retryPreload,
    screen,
    startGame,
  } = useGameScreenFlow(challengeModes.singleLife ? 1 : 4);

  if (screen === "loading") {
    return (
      <LoadingScreen onRetry={retryPreload} preloadStatus={preloadStatus} />
    );
  }

  if (screen === "setup") {
    return (
      <>
        {" "}
        <PauseMenu onExit={returnToMain} />
        <SetupScreen
          lives={lives}
          maxLives={maxLives}
          onComplete={completeSetup}
        />
      </>
    );
  }

  if (screen === "playing") {
    return (
      <>
        {" "}
        <PauseMenu onExit={returnToMain} />
        <GameScreen
          challengeModes={challengeModes}
          lives={lives}
          maxLives={maxLives}
          onFinish={finishGame}
          onGainLife={gainLife}
          onLoseLife={loseLife}
          onReachRound={recordReachedRound}
          onResetResult={resetRoundResult}
          onSuccess={recordSuccess}
        />
      </>
    );
  }

  if (screen === "gameOver") {
    return (
      <GameOverScreen
        finalReachedRound={finalReachedRound}
        highestReachedRound={highestReachedRound}
        onReturnToMain={returnToMain}
      />
    );
  }

  return (
    <MainScreen
      challengeModes={challengeModes}
      highestReachedRound={highestReachedRound}
      homeView={homeView}
      onChallengeModesChange={setChallengeModes}
      onStart={startGame}
    />
  );
}
