"use client";

import { memo } from "react";
import { ArcadeGame } from "@/games/ArcadeGame";
import { SuperMarioWantedGame } from "@/games/SuperMarioWantedGame";
import { PokemonHgssGame } from "@/games/PokemonHgssGame";
import { PokemonDpGame } from "@/games/PokemonDpGame";
import { SwipeBrickBreakGame } from "@/games/SwipeBrickBreakGame";
import { ZeldaOverworldGame } from "@/games/ZeldaOverworldGame";
import { SuperMario3Game } from "@/games/SuperMario3Game";
import { CatMarioGame } from "@/games/CatMarioGame";
import { DonkeyKongBossGame } from "@/games/DonkeyKongBossGame";
import { AngryBirdGame } from "@/games/AngryBirdGame";
import { AnipangGame } from "@/games/AnipangGame";
import { AnimalCrossingNewLeafGame } from "@/games/AnimalCrossingNewLeafGame";
import { AnimalCrossingStampGame } from "@/games/AnimalCrossingStampGame";
import { AnimalFarmBossGame } from "@/games/AnimalFarmBossGame";
import { AppleGame } from "@/games/AppleGame";
import { AmongUsWireGame } from "@/games/AmongUsWireGame";
import { BabaIsYouGame } from "@/games/BabaIsYouGame";
import { BattleGroundGame } from "@/games/BattleGroundGame";
import { BindingOfIsaacGame } from "@/games/BindingOfIsaacGame";
import { BounceBallGame } from "@/games/BounceBallGame";
import { BrainAgeMathGame } from "@/games/BrainAgeMathGame";
import { BrainAcademyBlockGame } from "@/games/BrainAcademyBlockGame";
import { BubbleBobbleGame } from "@/games/BubbleBobbleGame";
import { BubbleShooterBossGame } from "@/games/BubbleShooterBossGame";
import { ChessGame } from "@/games/ChessGame";
import { ChromeDinoSpaceGame } from "@/games/ChromeDinoSpaceGame";
import { CookieClickerGame } from "@/games/CookieClickerGame";
import { CookieRunGame } from "@/games/CookieRunGame";
import { CookieRunKingdomGame } from "@/games/CookieRunKingdomGame";
import { CourseRegistrationNumberGame } from "@/games/CourseRegistrationNumberGame";
import { CrosswordGame } from "@/games/CrosswordGame";
import { CrazyArcadeGame } from "@/games/CrazyArcadeGame";
import { DancingBehindTeacherGame } from "@/games/DancingBehindTeacherGame";
import { DaveTheDiverGame } from "@/games/DaveTheDiverGame";
import { DefaultMicrogameCanvas } from "@/games/DefaultMicrogameCanvas";
import { DobbleGame } from "@/games/DobbleGame";
import { FireAndIceDanceGame } from "@/games/FireAndIceDanceGame";
import { FireBoyWaterGirlGame } from "@/games/FireBoyWaterGirlGame";
import { FlickingGame } from "@/games/FlickingGame";
import { FlappyBirdGame } from "@/games/FlappyBirdGame";
import { FruitNinjaGame } from "@/games/FruitNinjaGame";
import { GeometryDashGame } from "@/games/GeometryDashGame";
import { GogunbuntuGame } from "@/games/GogunbuntuGame";
import { GomokuGame } from "@/games/GomokuGame";
import { HalliGalliBossGame } from "@/games/HalliGalliBossGame";
import { HancomTypingGame } from "@/games/HancomTypingGame";
import { InfiniteStairsGame } from "@/games/InfiniteStairsGame";
import { KartriderBossGame } from "@/games/KartriderBossGame";
import { KirbyInhaleGame } from "@/games/KirbyInhaleGame";
import { LaytonShapeMatchGame } from "@/games/LaytonShapeMatchGame";
import { LeagueChampionBanGame } from "@/games/LeagueChampionBanGame";
import { LuigiMansionGame } from "@/games/LuigiMansionGame";
import { MaplestoryLieDetectorGame } from "@/games/MaplestoryLieDetectorGame";
import { MaplestoryRuneGame } from "@/games/MaplestoryRuneGame";
import { MinecraftMiningGame } from "@/games/MinecraftMiningGame";
import { MiniMetroGame } from "@/games/MiniMetroGame";
import { MinesweeperGame } from "@/games/MinesweeperGame";
import { MinigameExGame } from "@/games/MinigameExGame";
import { ModooMarbleGame } from "@/games/ModooMarbleGame";
import { NanaimoGame } from "@/games/NanaimoGame";
import { NintendogsGame } from "@/games/NintendogsGame";
import type { Microgame } from "@/data/microgames";
import { PikachuVolleyballGame } from "@/games/PikachuVolleyballGame";
import { PianoMelodyGame } from "@/games/PianoMelodyGame";
import { PinballGame } from "@/games/PinballGame";
import { PongGame } from "@/games/PongGame";
import { PoppyPlaytimeGame } from "@/games/PoppyPlaytimeGame";
import { PokerougeShopGame } from "@/games/PokerougeShopGame";
import { PokemonMysteryDungeonGame } from "@/games/PokemonMysteryDungeonGame";
import { PokemonTcgPocketGame } from "@/games/PokemonTcgPocketGame";
import { PokemonTypingGame } from "@/games/PokemonTypingGame";
import { DiscDogGame } from "@/games/DiscDogGame";
import { RhythmHeavenChorusGame } from "@/games/RhythmHeavenChorusGame";
import { RhythmHeroGame } from "@/games/RhythmHeroGame";
import { RhythmStarGame } from "@/games/RhythmStarGame";
import { RubiksCubeGame } from "@/games/RubiksCubeGame";
import { RummikubGame } from "@/games/RummikubGame";
import { SnakeGame } from "@/games/SnakeGame";
import { StarcraftMoveGame } from "@/games/StarcraftMoveGame";
import { SquidGameBossGame } from "@/games/SquidGameBossGame";
import { SubmitAssignmentGame } from "@/games/SubmitAssignmentGame";
import { SurviveMolaMolaGame } from "@/games/SurviveMolaMolaGame";
import { SudokuGame } from "@/games/SudokuGame";
import { SuperMarioGalaxyGame } from "@/games/SuperMarioGalaxyGame";
import { SuperMarioCoinGame } from "@/games/SuperMarioCoinGame";
import { SuikaGame } from "@/games/SuikaGame";
import { TetrisLineClearGame } from "@/games/TetrisLineClearGame";
import { TheWorldHardestGame } from "@/games/TheWorldHardestGame";
import { TicTacToeGame } from "@/games/TicTacToeGame";
import { TwoThousandFortyEightBossGame } from "@/games/TwoThousandFortyEightBossGame";
import { UndertaleMouseGame } from "@/games/UndertaleMouseGame";
import { WariowareTouchedGame } from "@/games/WariowareTouchedGame";
import { WiiSportsGame } from "@/games/WiiSportsGame";
import { WordleBossGame } from "@/games/WordleBossGame";
import { KnifeHitGame } from "@/games/KnifeHitGame";
import { HammerClimbGame } from "@/games/HammerClimbGame";
import { PhantomHourglassGame } from "@/games/PhantomHourglassGame";
import { ZeldaCircleDrawGame } from "@/games/ZeldaCircleDrawGame";
import { ZeldaOcarinaGame } from "@/games/ZeldaOcarinaGame";

type GameCanvasProps = Readonly<{
  beatsLeft: number;
  beatDurationMs: number;
  isActive: boolean;
  microgame: Microgame;
}>;

function renderGameCanvas(
  microgame: Microgame,
  beatDurationMs: number,
  isActive: boolean,
  beatsLeft: number,
) {
  if (microgame.canvas === "hammerClimb")
    return <HammerClimbGame isActive={isActive} />;

  if (microgame.canvas === "angryBirdLaunch") {
    return <AngryBirdGame microgame={microgame} />;
  }

  if (microgame.canvas === "animalCrossingStamps") {
    return <AnimalCrossingStampGame microgame={microgame} />;
  }

  if (microgame.canvas === "animalCrossingNewLeafTyping") {
    return <AnimalCrossingNewLeafGame microgame={microgame} />;
  }

  if (microgame.canvas === "anipangMatchThree") {
    return <AnipangGame microgame={microgame} />;
  }

  if (microgame.canvas === "animalFarmReverseTyping") {
    return <AnimalFarmBossGame microgame={microgame} />;
  }

  if (microgame.canvas === "appleNumberSum") {
    return <AppleGame microgame={microgame} />;
  }

  if (microgame.canvas === "amongUsWires") {
    return <AmongUsWireGame microgame={microgame} />;
  }

  if (microgame.canvas === "babaIsYou") {
    return <BabaIsYouGame microgame={microgame} />;
  }

  if (microgame.canvas === "battleGroundPlaneDrop") {
    return (
      <BattleGroundGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "bindingOfIsaacFlies") {
    return <BindingOfIsaacGame isActive={isActive} microgame={microgame} />;
  }

  if (microgame.canvas === "bounceBall") {
    return <BounceBallGame isActive={isActive} microgame={microgame} />;
  }

  if (microgame.canvas === "brainAgeMath") {
    return <BrainAgeMathGame microgame={microgame} />;
  }

  if (microgame.canvas === "brainAcademyBlocks") {
    return <BrainAcademyBlockGame microgame={microgame} />;
  }

  if (microgame.canvas === "bubbleBobble") {
    return <BubbleBobbleGame microgame={microgame} />;
  }

  if (
    microgame.canvas === "agarSurvival" ||
    microgame.canvas === "iLoveCoffee" ||
    microgame.canvas === "ladybug" ||
    microgame.canvas === "pacMan" ||
    microgame.canvas === "cookingMama" ||
    microgame.canvas === "cutTheRope" ||
    microgame.canvas === "runHex" ||
    microgame.canvas === "slitherSurvival" ||
    microgame.canvas === "stack" ||
    microgame.canvas === "helixJump"
  ) {
    return (
      <ArcadeGame
        game={microgame.canvas}
        title={microgame.title}
        isActive={isActive}
        beatDurationMs={beatDurationMs}
      />
    );
  }

  if (microgame.canvas === "superMarioWanted") {
    return (
      <SuperMarioWantedGame
        isActive={isActive}
        beatDurationMs={beatDurationMs}
      />
    );
  }

  if (microgame.canvas === "pokemonHgss") {
    return <PokemonHgssGame isActive={isActive} />;
  }

  if (microgame.canvas === "pokemonDp") {
    return <PokemonDpGame isActive={isActive} />;
  }

  if (microgame.canvas === "swipeBrickBreak") {
    return (
      <SwipeBrickBreakGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "zeldaOverworld") {
    return (
      <ZeldaOverworldGame beatDurationMs={beatDurationMs} isActive={isActive} />
    );
  }

  if (microgame.canvas === "superMario3") {
    return (
      <SuperMario3Game beatDurationMs={beatDurationMs} isActive={isActive} />
    );
  }

  if (microgame.canvas === "catMario") {
    return <CatMarioGame beatDurationMs={beatDurationMs} isActive={isActive} />;
  }

  if (microgame.canvas === "donkeyKongBoss") {
    return (
      <DonkeyKongBossGame beatDurationMs={beatDurationMs} isActive={isActive} />
    );
  }

  if (microgame.canvas === "bubbleShooterBoss") {
    return (
      <BubbleShooterBossGame
        isActive={isActive}
        beatDurationMs={beatDurationMs}
      />
    );
  }

  if (microgame.canvas === "chessCapture") {
    return <ChessGame microgame={microgame} />;
  }

  if (microgame.canvas === "daveTheDiverGig") {
    return <DaveTheDiverGame microgame={microgame} />;
  }

  if (microgame.canvas === "dancingBehindTeacher") {
    return (
      <DancingBehindTeacherGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "undertaleMouse") {
    return <UndertaleMouseGame microgame={microgame} />;
  }

  if (microgame.canvas === "wariowareTouched") {
    return (
      <WariowareTouchedGame
        beatCount={microgame.beatCount}
        isActive={isActive}
        beatDurationMs={beatDurationMs}
      />
    );
  }

  if (microgame.canvas === "wiiSportsDualPress") {
    return <WiiSportsGame microgame={microgame} />;
  }

  if (microgame.canvas === "superMarioCoins") {
    return <SuperMarioCoinGame microgame={microgame} />;
  }

  if (microgame.canvas === "superMarioGalaxyStarBits") {
    return <SuperMarioGalaxyGame microgame={microgame} />;
  }

  if (microgame.canvas === "snakeApple") {
    return <SnakeGame isActive={isActive} microgame={microgame} />;
  }

  if (microgame.canvas === "starcraftMove") {
    return (
      <StarcraftMoveGame
        beatDurationMs={beatDurationMs}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "pokemonTyping") {
    return <PokemonTypingGame microgame={microgame} />;
  }

  if (microgame.canvas === "pokemonMysteryDungeon") {
    return (
      <PokemonMysteryDungeonGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "pokemonTcgPocket") {
    return <PokemonTcgPocketGame microgame={microgame} />;
  }

  if (microgame.canvas === "discDog") {
    return <DiscDogGame isActive={isActive} beatDurationMs={beatDurationMs} />;
  }

  if (microgame.canvas === "rhythmHeavenChorus") {
    return <RhythmHeavenChorusGame microgame={microgame} />;
  }

  if (microgame.canvas === "rhythmHeroSpinner") {
    return (
      <RhythmHeroGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "rhythmStar") {
    return (
      <RhythmStarGame
        key={isActive ? "playing" : "preview"}
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "rubiksCube") {
    return (
      <RubiksCubeGame isActive={isActive} beatDurationMs={beatDurationMs} />
    );
  }

  if (microgame.canvas === "rummikubAttach") {
    return <RummikubGame microgame={microgame} />;
  }

  if (microgame.canvas === "minecraftMining") {
    return <MinecraftMiningGame beatDurationMs={beatDurationMs} />;
  }

  if (microgame.canvas === "miniMetroLine") {
    return <MiniMetroGame microgame={microgame} />;
  }

  if (microgame.canvas === "minesweeperMineClick") {
    return <MinesweeperGame microgame={microgame} />;
  }

  if (microgame.canvas === "modooMarble") {
    return <ModooMarbleGame microgame={microgame} />;
  }

  if (microgame.canvas === "knifeHit") {
    return <KnifeHitGame isActive={isActive} beatDurationMs={beatDurationMs} />;
  }

  if (microgame.canvas === "nanaimoBulletHell") {
    return (
      <NanaimoGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "nintendogsPet") {
    return <NintendogsGame isActive={isActive} />;
  }

  if (microgame.canvas === "maplestoryLieDetector") {
    return <MaplestoryLieDetectorGame microgame={microgame} />;
  }

  if (microgame.canvas === "maplestoryRune") {
    return <MaplestoryRuneGame microgame={microgame} />;
  }

  if (microgame.canvas === "minigameExBearMeat") {
    return (
      <MinigameExGame
        microgame={microgame}
        isActive={isActive}
        beatDurationMs={beatDurationMs}
      />
    );
  }

  if (microgame.canvas === "laytonShapeMatch") {
    return <LaytonShapeMatchGame microgame={microgame} />;
  }

  if (microgame.canvas === "leagueChampionBan") {
    return (
      <LeagueChampionBanGame microgame={microgame} beatsLeft={beatsLeft} />
    );
  }

  if (microgame.canvas === "luigiMansionHide") {
    return (
      <LuigiMansionGame beatDurationMs={beatDurationMs} microgame={microgame} />
    );
  }

  if (microgame.canvas === "pianoMelody") {
    return <PianoMelodyGame microgame={microgame} />;
  }

  if (microgame.canvas === "pikachuVolleyball") {
    return (
      <PikachuVolleyballGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "pinballSurvival") {
    return (
      <PinballGame
        microgame={microgame}
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "pongSurvival") {
    return <PongGame microgame={microgame} />;
  }

  if (microgame.canvas === "poppyPlaytimeScanner") {
    return <PoppyPlaytimeGame microgame={microgame} />;
  }

  if (microgame.canvas === "pokerougeShop") {
    return <PokerougeShopGame microgame={microgame} />;
  }

  if (microgame.canvas === "chromeDinoSpace") {
    return <ChromeDinoSpaceGame microgame={microgame} />;
  }

  if (microgame.canvas === "cookieRun") {
    return <CookieRunGame microgame={microgame} />;
  }

  if (microgame.canvas === "cookieClicker") {
    return <CookieClickerGame microgame={microgame} />;
  }

  if (microgame.canvas === "cookieRunKingdom") {
    return <CookieRunKingdomGame microgame={microgame} />;
  }

  if (microgame.canvas === "crazyArcade") {
    return (
      <CrazyArcadeGame
        microgame={microgame}
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "crosswordPuzzle") {
    return <CrosswordGame microgame={microgame} />;
  }

  if (microgame.canvas === "dobble") {
    return (
      <DobbleGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "geometryDashSpikes") {
    return <GeometryDashGame microgame={microgame} />;
  }

  if (microgame.canvas === "gogunbuntuCoinRun") {
    return <GogunbuntuGame isActive={isActive} microgame={microgame} />;
  }

  if (microgame.canvas === "flappyBird") {
    return <FlappyBirdGame microgame={microgame} />;
  }

  if (microgame.canvas === "fruitNinja") {
    return <FruitNinjaGame microgame={microgame} />;
  }

  if (microgame.canvas === "flickingGame") {
    return <FlickingGame microgame={microgame} />;
  }

  if (microgame.canvas === "fireAndIceDance") {
    return (
      <FireAndIceDanceGame
        microgame={microgame}
        beatDurationMs={beatDurationMs}
        isActive={isActive}
      />
    );
  }

  if (microgame.canvas === "fireBoyWaterGirl") {
    return <FireBoyWaterGirlGame microgame={microgame} />;
  }

  if (microgame.canvas === "gomokuWhiteStone") {
    return <GomokuGame microgame={microgame} />;
  }

  if (microgame.canvas === "hancomTyping") {
    return <HancomTypingGame microgame={microgame} />;
  }

  if (microgame.canvas === "infiniteStairs") {
    return <InfiniteStairsGame microgame={microgame} />;
  }

  if (microgame.canvas === "halliGalliBoss") {
    return <HalliGalliBossGame microgame={microgame} />;
  }

  if (microgame.canvas === "squidGameRedLight") {
    return (
      <SquidGameBossGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "kartriderCourse") {
    return <KartriderBossGame microgame={microgame} />;
  }

  if (microgame.canvas === "kirbyInhale") {
    return <KirbyInhaleGame microgame={microgame} />;
  }

  if (microgame.canvas === "submitAssignment") {
    return <SubmitAssignmentGame microgame={microgame} />;
  }

  if (microgame.canvas === "surviveMolaMolaShrimp") {
    return (
      <SurviveMolaMolaGame
        beatDurationMs={beatDurationMs}
        isActive={isActive}
        microgame={microgame}
      />
    );
  }

  if (microgame.canvas === "sudokuMissingNumber") {
    return <SudokuGame />;
  }

  if (microgame.canvas === "suikaGame") {
    return <SuikaGame microgame={microgame} />;
  }

  if (microgame.canvas === "tetrisLineClear") {
    return <TetrisLineClearGame microgame={microgame} />;
  }

  if (microgame.canvas === "theWorldHardestGame") {
    return <TheWorldHardestGame microgame={microgame} />;
  }

  if (microgame.canvas === "ticTacToe") {
    return <TicTacToeGame isActive={isActive} microgame={microgame} />;
  }

  if (microgame.canvas === "twoThousandFortyEightBoss") {
    return <TwoThousandFortyEightBossGame microgame={microgame} />;
  }

  if (microgame.canvas === "courseRegistrationNumber") {
    return <CourseRegistrationNumberGame microgame={microgame} />;
  }

  if (microgame.canvas === "zeldaPhantomHourglass") {
    return <PhantomHourglassGame isActive={isActive} />;
  }

  if (microgame.canvas === "zeldaCircleDraw") {
    return <ZeldaCircleDrawGame microgame={microgame} />;
  }

  if (microgame.canvas === "zeldaOcarinaOfTime") {
    return <ZeldaOcarinaGame microgame={microgame} />;
  }

  if (microgame.canvas === "wordleBoss") {
    return <WordleBossGame microgame={microgame} />;
  }

  return <DefaultMicrogameCanvas microgame={microgame} />;
}

export const MicrogameCanvas = memo(function MicrogameCanvas({
  beatsLeft,
  beatDurationMs,
  isActive,
  microgame,
}: GameCanvasProps) {
  return renderGameCanvas(microgame, beatDurationMs, isActive, beatsLeft);
});
