"use client";

import { gameClock } from "@/lib/gameClock";
import {
  BGM_THEME_TRACK_PATHS,
  DEFAULT_BGM_THEME_OPTION,
  getBgmThemeOption,
  type BgmThemeId,
  type BgmThemeTrack,
} from "@/data/bgmThemes";
import { RHYTHM_DURATION_MS } from "@/hooks/useSynchronizedRhythm";

export type BgmTrack =
  | "angryBird"
  | "anipang"
  | "animalCrossing"
  | "animalCrossingNewLeaf"
  | "cookingMama"
  | "cutTheRope"
  | "wanted"
  | "pokemonDp"
  | "pokemonHgss"
  | "zeldaOverworld"
  | "iLoveCoffee"
  | "ladybug"
  | "superMario3"
  | "catMario"
  | "donkeyKong"
  | "animalFarm"
  | "appleGame"
  | "babaIsYou"
  | "battleGround"
  | "brainAge"
  | "brainAcademy"
  | "bubbleShooter"
  | "cookieRun"
  | "cookieRunKingdom"
  | "crossword"
  | "crazyArcade"
  | "daveTheDiver"
  | "dobble"
  | "failNoControl"
  | "fireAndIce"
  | "fruitNinja"
  | "geometryDash"
  | "gogunbuntu"
  | "halliGalli"
  | "hancom"
  | "intermissionNoControl"
  | "infiniteStairs"
  | "isaac"
  | "kartrider"
  | "kirby"
  | "layton"
  | "leagueOfLegend"
  | "luigiMansion"
  | "maplestory"
  | "mapleRune"
  | "minigameEx"
  | "minecraft"
  | "modooMarble"
  | "molaMolaSuddenDeath"
  | "nanaimo"
  | "nintendogs"
  | "pikachuVolleyball"
  | "poppyPlaytime"
  | "pokerouge"
  | "pokemon"
  | "pokemonMysteryDungeon"
  | "pokemonTcgPocket"
  | "rhythmHero"
  | "discDog"
  | "rhythmStar"
  | "rummikub"
  | "runHex"
  | "starcraft"
  | "sudoku"
  | "superMarioGalaxy"
  | "superMario"
  | "successNoControl"
  | "surviveMolaMola"
  | "suikaGame"
  | "tetris"
  | "undertale"
  | "wariowareTouched"
  | "wiiSports"
  | "wordle"
  | "phantomHourglass"
  | "zelda"
  | BgmThemeTrack;

export type SoundEffectTrack =
  | "clear1"
  | "clear2"
  | "clear3"
  | "clear4"
  | "clear5"
  | "anipangMatch"
  | "anipangSwipe"
  | "animalCrossingStamp"
  | "animalCrossingNewLeafType"
  | "angryBirdFlying"
  | "angryBirdSlingshot"
  | "battleGroundPlane"
  | "bubbleShooterPop"
  | "bubbleShooterShoot"
  | "kingdomDarkchoco"
  | "kingdomEspresso"
  | "kingdomLicorice"
  | "kingdomPomegranate"
  | "kingdomVampire"
  | "kingdomSkill"
  | "wantedLuigi"
  | "wantedMario"
  | "wantedYoshi"
  | "wantedWario"
  | "mamaWrong"
  | "mamaSuccess"
  | "ropeCut"
  | "ropeYum"
  | "helixPop"
  | "pacIntro"
  | "pacDot"
  | "pacDotAlt"
  | "pacPower"
  | "pacEat"
  | "pacDeath"
  | "stackPerfect"
  | "stackNote1"
  | "stackNote2"
  | "stackNote3"
  | "stackNote4"
  | "badgeRub"
  | "badgeShine"
  | "knifeThrow"
  | "knifeWood"
  | "knifeClash"
  | "hammerGrip"
  | "potLanding"
  | "coffeeSteam"
  | "brickLaunch"
  | "brickBounce"
  | "brickBreak"
  | "brickBonus"
  | "zeldaHurt"
  | "zeldaPickup"
  | "smbJump"
  | "smbCoin"
  | "smbCourseClear"
  | "smbDeath"
  | "smbItem"
  | "catMarioJump"
  | "donkeyKongJump"
  | "cookieRunJump"
  | "cookieRunSlide"
  | "crazyArcadeBombInstall"
  | "daveTheDiverGig"
  | "halliGalliBell"
  | "halliGalliCard"
  | "fruitNinjaImpact"
  | "infiniteStairsStep"
  | "isaacTearFire"
  | "isaacTearImpact"
  | "minecraftDig1"
  | "minecraftDig2"
  | "miniMetroSelectedStation"
  | "miniMetroSuccess"
  | "minesweeperClick"
  | "minesweeperExplosion"
  | "minesweeperStart"
  | "modooDiceRoll"
  | "molaMolaDeath"
  | "molaMolaEat"
  | "nintendogsBark"
  | "nintendogsRub"
  | "pinballBounce"
  | "pinballFlipper"
  | "pinballGameOver"
  | "pinballStart"
  | "poppyPlaytimeHandExtended"
  | "volleyballSpike"
  | "discDogJump"
  | "discDogCatch"
  | "discDogAllRight"
  | "discDogLost"
  | "volleyballSave"
  | "pongHit"
  | "poppyPlaytimeScanning"
  | "leagueChampionSelect"
  | "luigiMansionGhost"
  | "luigiMansionSuccess"
  | "pokerougeBuy"
  | "pokerougeSelect"
  | "rhythmHeroSpin"
  | "wariowareSuccess"
  | "wariowareFail"
  | "rummikubTilePlaced"
  | "runeEffect"
  | "starcraftMove"
  | "twentyFortyEightSwipe";

export type SoundEffectPlayback = Readonly<{
  stop: () => void;
}>;

const BGM_THEME_TRACKS: ReadonlySet<BgmTrack> = new Set([
  "bossStage",
  "fail",
  "gameOver",
  "intermission",
  "mainLoop",
  "oneUp",
  "setup",
  "speedUp",
  "success",
]);

function isBgmThemeTrack(
  track: BgmTrack | SoundEffectTrack,
): track is BgmThemeTrack {
  return BGM_THEME_TRACKS.has(track as BgmTrack);
}

const STATIC_BGM_TRACK_PATHS = {
  angryBird: "/games/angry-bird/sounds/angry-bird-bgm.mp3",
  anipang: "/games/anipang/sounds/anipang-bgm.mp3",
  animalCrossing: "/games/animal-crossing/sounds/animal-crossing-bgm.mp3",
  animalCrossingNewLeaf:
    "/games/animal-crossing-new-leaf/sounds/animal-crossing-bgm.mp3",
  cookingMama: "/games/cooking-mama/sounds/round.mp3",
  cutTheRope: "/games/cut-the-rope/sounds/round.mp3",
  wanted: "/games/supermario-64-ds/sounds/round.mp3",
  pokemonHgss: "/games/pokemon-hgss/sounds/1-30. Ruins of Alph_.mp3",
  pokemonDp: "/games/pokemon-dp/sounds/round.mp3",
  zeldaOverworld: "/games/legend-of-zelda/sounds/02. Overworld.mp3",
  iLoveCoffee: "/games/i-love-coffee/아이러브커피BGM.mp3",
  ladybug: "/games/ladybug/모바일게임 레이디버그 OST.mp3",
  superMario3: "/games/supermario-bros-3/09. Overworld.mp3",
  catMario: "/games/cat-mario/sounds/round.mp3",
  donkeyKong: "/games/donkey-kong/sounds/round.mp3",
  animalFarm: "/games/animal-farm/sounds/animal-farm-bgm.mp3",
  appleGame: "/games/apple-game/sounds/apple-game-bgm.mp3",
  babaIsYou: "/games/baba-is-you/sounds/baba-is-you.mp3",
  battleGround: "/games/battle-ground/sounds/battle-ground-bgm.mp3",
  brainAge: "/games/brain-age/sounds/brain-age-bgm.mp3",
  brainAcademy: "/games/brain-academy/sounds/brain-academy-bgm.mp3",
  bubbleShooter: "/games/bubble-shooter/sounds/Bubbleshoot Theme Music.mp3",
  cookieRun: "/games/cookie-run/sounds/cookie-run-bgm.mp3",
  cookieRunKingdom:
    "/games/cookie-run-kingdom/sounds/cookie-run-kingdom-bgm.mp3",
  crossword: "/games/crossword/sounds/turkey-bgm.mp3",
  crazyArcade: "/games/crazy-arcade/sounds/crazy-arcade-bgm.mp3",
  daveTheDiver: "/games/dave-the-diver/sounds/dave-the-diver-bgm.mp3",
  dobble: "/games/dobble/sounds/dobble-bgm.mp3",
  failNoControl: "/games/game-flow/sounds/fail-no-control.mp3",
  fireAndIce: "/games/a-dance-of-fire-and-ice/sounds/fire-and-ice-bgm.mp3",
  fruitNinja: "/games/fruit-ninja/sounds/Game-start.wav",
  geometryDash: "/games/geometry-dash/sounds/geometry-dash-bgm.mp3",
  gogunbuntu: "/games/gogunbuntu/sounds/gogunbuntu-bgm.mp3",
  halliGalli: "/games/halli-galli/sounds/halli-galli-bgm.mp3",
  hancom: "/games/hancom/sounds/hancom-bgm.mp3",
  intermissionNoControl: "/games/game-flow/sounds/intermission-no-control.mp3",
  infiniteStairs: "/games/infinite-stairs/sounds/infinite-stair-bgm.mp3",
  isaac: "/games/the-binding-of-isaac/sounds/isaac-bgm.mp3",
  kartrider: "/games/kartrider/sounds/kartrider-bgm.mp3",
  kirby: "/games/kirby/sounds/kirby-bgm.mp3",
  layton: "/games/layton/sounds/layton-bgm.mp3",
  leagueOfLegend: "/games/league-of-legend/sounds/league-of-legend-ban-bgm.mp3",
  luigiMansion: "/games/luigi-mansion/sounds/luigi-mansion-bgm.mp3",
  maplestory: "/games/maplestory-lie-detector/sounds/maplestory-bgm.mp3",
  mapleRune: "/games/maple-story-rune/sounds/maple-rune-bgm.mp3",
  minigameEx: "/games/minigame-ex/sounds/minigame-ex-bgm.mp3",
  minecraft: "/games/minecraft/sounds/minecraft-bgm.mp3",
  modooMarble: "/games/modoo-marble/sounds/modoo-bgm.mp3",
  molaMolaSuddenDeath: "/games/survive-mola-mola/sounds/sudden-death-bgm.mp3",
  nanaimo: "/games/nana-imo/sounds/nanaimo-bgm.mp3",
  nintendogs: "/games/nintendogs/sounds/nintendogs-bgm.mp3",
  pikachuVolleyball: "/games/pikachu-volleyball/sounds/round.mp3",
  poppyPlaytime: "/games/poppy-playtime/sounds/poppy-playtime-bgm.mp3",
  pokerouge: "/games/pokerouge/sounds/pokegoruge-bgm.mp3",
  pokemon: "/games/pokemon/sounds/pokemon-bgm.mp3",
  pokemonMysteryDungeon:
    "/games/pokemon-mystery-dungeon/sounds/bgm-mystery-dungeon.mp3",
  pokemonTcgPocket:
    "/games/pokemon-tcg-pocket/sounds/pokemon-card-pocket-bgm.mp3",
  rhythmHero: "/games/rhythm-hero/sounds/rhythm-hero-bgm.mp3",
  discDog: "/games/rhythm-heaven-groove/sounds/round.mp3",
  rhythmStar: "/games/rhythm-star/sounds/rhythm-star-bgm.mp3",
  rummikub: "/games/rummikub/sounds/rummikub-bgm.mp3",
  runHex: "/games/run!/sounds/645_04 (main theme).mp3",
  starcraft: "/games/starcraft/sounds/starcraft-bgm.mp3",
  sudoku: "/games/sudoku/sounds/sudoku-bgm.mp3",
  superMarioGalaxy:
    "/games/super-mario-galaxy/sounds/super-mario-galaxy-bgm.mp3",
  superMario: "/games/supermario/sounds/overworld-theme.mp3",
  successNoControl: "/games/game-flow/sounds/success-no-control.mp3",
  surviveMolaMola: "/games/survive-mola-mola/sounds/mola-mola-bgm.mp3",
  suikaGame: "/games/suika-game/sounds/suika-game-bgm.mp3",
  tetris: "/games/tetris/sounds/tetris-bgm.mp3",
  undertale: "/games/undertale/sounds/undertale-bgm.mp3",
  wariowareTouched: "/games/warioware-touched/sounds/bgm.mp3",
  wiiSports: "/games/wii-sports/sounds/wii-sports-bgm.mp3",
  wordle: "/games/wordle/sounds/wordle-bgm.mp3",
  phantomHourglass: "/games/phantom-hourglass/sounds/01. Title.mp3",
  zelda: "/games/zelda/sounds/zelda-bgm.mp3",
} satisfies Record<Exclude<BgmTrack, BgmThemeTrack>, string>;

const SOUND_EFFECT_TRACK_PATHS = {
  kingdomDarkchoco:
    "/games/cookie-run-kingdom/sounds/skill-voice-darkchoco.wav",
  kingdomEspresso: "/games/cookie-run-kingdom/sounds/skill-voice-espresso.wav",
  kingdomLicorice: "/games/cookie-run-kingdom/sounds/skill-voice-licorice.wav",
  kingdomPomegranate:
    "/games/cookie-run-kingdom/sounds/skill-voice-pomegranate.wav",
  kingdomVampire: "/games/cookie-run-kingdom/sounds/skill-voice-vampire.wav",
  kingdomSkill: "/games/cookie-run-kingdom/sounds/skill-effect.wav",

  clear1: "/games/game-flow/sounds/clear-1.mp3",
  clear2: "/games/game-flow/sounds/clear-2.mp3",
  clear3: "/games/game-flow/sounds/clear-3.mp3",
  clear4: "/games/game-flow/sounds/clear-4.mp3",
  clear5: "/games/game-flow/sounds/clear-5.mp3",
  anipangMatch: "/games/anipang/sounds/anipang-animal-matched.mp3",
  anipangSwipe: "/games/anipang/sounds/anipang-swipe.mp3",
  animalCrossingStamp: "/games/animal-crossing/sounds/stamp.mp3",
  animalCrossingNewLeafType: "/games/animal-crossing-new-leaf/sounds/type.wav",
  angryBirdFlying: "/games/angry-bird/sounds/angry-birds-flying.mp3",
  angryBirdSlingshot: "/games/angry-bird/sounds/angry-birds-slingshot.mp3",
  battleGroundPlane: "/games/battle-ground/sounds/plane-sfx.mp3",
  bubbleShooterPop: "/games/bubble-shooter/sounds/bubble-pop.mp3",
  bubbleShooterShoot: "/games/bubble-shooter/sounds/bubble-shoot.mp3",
  wantedLuigi: "/games/supermario-64-ds/sounds/NCS_SE_MGT_LUIGI_RIGHT_L0.wav",
  wantedMario: "/games/supermario-64-ds/sounds/NCS_SE_MGT_LUIGI_RIGHT_M0.wav",
  wantedYoshi: "/games/supermario-64-ds/sounds/NCS_SE_MGT_LUIGI_RIGHT_Y1.wav",
  wantedWario: "/games/supermario-64-ds/sounds/NCS_SE_MGT_LUIGI_RIGHT_W1.wav",
  mamaWrong: "/games/cooking-mama/sounds/fail.WAV",
  mamaSuccess: "/games/cooking-mama/sounds/success.WAV",
  ropeCut: "/games/cut-the-rope/sounds/cut.mp3",
  ropeYum: "/games/cut-the-rope/sounds/yum.mp3",
  helixPop: "/games/helix-jump/sounds/pop.wav",
  pacIntro: "/games/pac-man/sounds/intro.mp3",
  pacDot: "/games/pac-man/sounds/dot.mp3",
  pacDotAlt: "/games/pac-man/sounds/dot-alt.mp3",
  pacPower: "/games/pac-man/sounds/power.mp3",
  pacEat: "/games/pac-man/sounds/eat.mp3",
  pacDeath: "/games/pac-man/sounds/death.mp3",
  stackPerfect: "/games/stack/sounds/perfect.mp3",
  stackNote1: "/games/stack/sounds/note1.mp3",
  stackNote2: "/games/stack/sounds/note2.mp3",
  stackNote3: "/games/stack/sounds/note3.mp3",
  stackNote4: "/games/stack/sounds/note4.mp3",
  badgeRub: "/games/pokemon-dp/sounds/rub.wav",
  badgeShine: "/games/pokemon-dp/sounds/shine.wav",
  knifeThrow: "/games/knife-hit/sounds/throw.wav",
  knifeWood: "/games/knife-hit/sounds/wood.wav",
  knifeClash: "/games/knife-hit/sounds/clash.wav",
  hammerGrip: "/games/getting-over-it/sounds/player.wav",
  potLanding: "/games/getting-over-it/sounds/pot.wav",
  coffeeSteam: "/games/i-love-coffee/steam-hissing.mp3",
  brickLaunch: "/games/swipe-brick-break/sounds/launch.wav",
  brickBounce: "/games/swipe-brick-break/sounds/bounce.wav",
  brickBreak: "/games/swipe-brick-break/sounds/break.wav",
  brickBonus: "/games/swipe-brick-break/sounds/bonus.wav",
  zeldaHurt:
    "/games/legend-of-zelda/sounds/The Legend of Zelda Cartoon Sound Effects Player Hurt.wav",
  zeldaPickup:
    "/games/legend-of-zelda/sounds/The Legend of Zelda Cartoon Sound Effects Item Received.wav",
  smbJump: "/games/supermario-bros-3/jump (1).wav",
  smbCoin: "/games/supermario-bros-3/coin.wav",
  smbCourseClear: "/games/supermario-bros-3/27. Course Clear.mp3",
  smbDeath: "/games/supermario-bros-3/death.wav",
  smbItem: "/games/supermario-bros-3/item.wav",
  catMarioJump:
    "/games/cat-mario/sounds/3-08. SFX jump (Jump SFX - Super Mario Bros.).mp3",
  donkeyKongJump: "/games/donkey-kong/sounds/jump.wav",
  cookieRunJump: "/games/cookie-run/sounds/cookie-jump.mp3",
  cookieRunSlide: "/games/cookie-run/sounds/cookie-slide.mp3",
  crazyArcadeBombInstall:
    "/games/crazy-arcade/sounds/crazy-arcade-bomb-install.mp3",
  daveTheDiverGig: "/games/dave-the-diver/sounds/gig-used.mp3",
  halliGalliBell: "/games/halli-galli/sounds/bell-chime.mp3",
  halliGalliCard: "/games/halli-galli/sounds/card-draw.mp3",
  fruitNinjaImpact: "/games/fruit-ninja/sounds/Impact-Watermelon.wav",
  infiniteStairsStep: "/games/infinite-stairs/sounds/button-click.mp3",
  isaacTearFire: "/games/the-binding-of-isaac/sounds/tear-fire.mp3",
  isaacTearImpact: "/games/the-binding-of-isaac/sounds/tear-impacts.mp3",
  leagueChampionSelect: "/games/league-of-legend/sounds/champ-select.mp3",
  luigiMansionGhost: "/games/luigi-mansion/sounds/ghost-sfx.mp3",
  luigiMansionSuccess: "/games/luigi-mansion/sounds/luigi-success.mp3",
  minecraftDig1: "/games/minecraft/sounds/dig-1.mp3",
  minecraftDig2: "/games/minecraft/sounds/dig-2.mp3",
  miniMetroSelectedStation: "/games/mini-metro/sounds/selected-station.mp3",
  miniMetroSuccess: "/games/mini-metro/sounds/mini-metro-success.mp3",
  minesweeperClick: "/games/minesweeper/sounds/01. Click.mp3",
  minesweeperExplosion: "/games/minesweeper/sounds/05. Lose Minesweeper.mp3",
  minesweeperStart: "/games/minesweeper/sounds/06. Start.mp3",
  modooDiceRoll: "/games/modoo-marble/sounds/dice-roll.mp3",
  molaMolaDeath: "/games/survive-mola-mola/sounds/death-sfx.mp3",
  molaMolaEat: "/games/survive-mola-mola/sounds/eat-sfx.mp3",
  nintendogsBark: "/games/nintendogs/sounds/dog-barking.mp3",
  nintendogsRub: "/games/nintendogs/sounds/srubbing.mp3",
  pinballBounce: "/games/pinball/sounds/bounced-electronic.mp3",
  pinballFlipper: "/games/pinball/sounds/flipper-hand.mp3",
  pinballGameOver: "/games/pinball/sounds/game-over.mp3",
  pinballStart: "/games/pinball/sounds/start.mp3",
  poppyPlaytimeHandExtended: "/games/poppy-playtime/sounds/hand-extended.mp3",
  volleyballSpike: "/games/pikachu-volleyball/sounds/spike.wav",
  discDogJump: "/games/rhythm-heaven-groove/sounds/flydisc_00_jump_00.fj.wav",
  discDogCatch: "/games/rhythm-heaven-groove/sounds/flydisc_00_catch_00.fj.wav",
  discDogAllRight: "/games/rhythm-heaven-groove/sounds/allright.mp3",
  discDogLost: "/games/rhythm-heaven-groove/sounds/flydisc_00_lost_00.fj.wav",
  volleyballSave: "/games/pikachu-volleyball/sounds/success.wav",
  pongHit: "/games/pong/sounds/pong-hit.mp3",
  poppyPlaytimeScanning: "/games/poppy-playtime/sounds/scanning.mp3",
  pokerougeBuy: "/games/pokerouge/sounds/buy.wav",
  pokerougeSelect: "/games/pokerouge/sounds/select.wav",
  rhythmHeroSpin: "/games/rhythm-hero/sounds/spinning-sound.mp3",
  wariowareSuccess: "/games/warioware-touched/sounds/success.wav",
  wariowareFail: "/games/warioware-touched/sounds/fail.wav",
  rummikubTilePlaced: "/games/rummikub/sounds/tile-placed.mp3",
  runeEffect: "/games/maple-story-rune/sounds/rune-effect.mp3",
  starcraftMove: "/games/starcraft/sounds/moving-voice.wav",
  twentyFortyEightSwipe: "/games/two-thousand-forty-eight/sounds/swipe.mp3",
} satisfies Record<SoundEffectTrack, string>;

const STATIC_AUDIO_TRACK_PATHS = {
  ...STATIC_BGM_TRACK_PATHS,
  ...SOUND_EFFECT_TRACK_PATHS,
};

export const BGM_LIBRARY_PRELOAD_ASSET_PATHS: ReadonlySet<string> = new Set([
  ...Object.values(STATIC_AUDIO_TRACK_PATHS),
  ...Object.values(BGM_THEME_TRACK_PATHS).flatMap((tracks) =>
    Object.values(tracks),
  ),
]);

const AUDIO_PRELOAD_SKIP_TRACKS: ReadonlySet<BgmTrack | SoundEffectTrack> =
  new Set(["mainLoop"]);

const DEFAULT_BEAT_DURATION_SECONDS = RHYTHM_DURATION_MS / 1000;
const BGM_GAIN = 0.72;
const BGM_TRACK_GAINS: Partial<Record<BgmTrack, number>> = {
  anipang: 1.12,
  kartrider: 0.94,
  mapleRune: 0.94,
  poppyPlaytime: 1.08,
  surviveMolaMola: 1.18,
  undertale: 0.52,
};
const SOUND_EFFECT_GAIN = 0.86;
const SOUND_EFFECT_TRACK_GAINS: Partial<Record<SoundEffectTrack, number>> = {
  kingdomDarkchoco: 1,
  kingdomEspresso: 1,
  kingdomLicorice: 1,
  kingdomPomegranate: 1,
  kingdomVampire: 1,
  kingdomSkill: 0.58,
  runeEffect: 1,
};
const ATTACK_FADE_SECONDS = 0.012;
const RELEASE_FADE_SECONDS = 0.045;

const BGM_TRACK_BEATS = {
  angryBird: 8,
  anipang: 8,
  animalCrossing: 8,
  animalCrossingNewLeaf: 12,
  cookingMama: 8,
  cutTheRope: 12,
  wanted: 8,
  pokemonDp: 8,
  pokemonHgss: 36,
  zeldaOverworld: 12,
  iLoveCoffee: 8,
  ladybug: 8,
  superMario3: 64,
  catMario: 8,
  donkeyKong: 48,
  animalFarm: 36,
  appleGame: 12,
  babaIsYou: 8,
  battleGround: 12,
  bossStage: 8,
  brainAge: 12,
  brainAcademy: 12,
  bubbleShooter: 18,
  cookieRun: 12,
  cookieRunKingdom: 8,
  crossword: 8,
  crazyArcade: 12,
  daveTheDiver: 8,
  dobble: 12,
  fail: 4,
  failNoControl: 4,
  fireAndIce: 8,
  fruitNinja: 8,
  geometryDash: 12,
  gogunbuntu: 10,
  halliGalli: 36,
  hancom: 12,
  intermission: 8,
  intermissionNoControl: 4,
  infiniteStairs: 8,
  isaac: 12,
  kartrider: 36,
  kirby: 8,
  layton: 8,
  leagueOfLegend: 12,
  luigiMansion: 12,
  maplestory: 12,
  mapleRune: 8,
  minigameEx: 16,
  minecraft: 8,
  modooMarble: 8,
  molaMolaSuddenDeath: 4,
  nanaimo: 8,
  nintendogs: 8,
  oneUp: 8,
  poppyPlaytime: 8,
  pikachuVolleyball: 8,
  pokerouge: 8,
  pokemon: 12,
  pokemonMysteryDungeon: 8,
  pokemonTcgPocket: 12,
  mainLoop: 83,
  rhythmHero: 8,
  discDog: 10,
  rhythmStar: 12,
  rummikub: 12,
  runHex: 12,
  setup: 4,
  speedUp: 8,
  starcraft: 8,
  sudoku: 12,
  superMarioGalaxy: 12,
  superMario: 8,
  success: 4,
  successNoControl: 4,
  surviveMolaMola: 8,
  suikaGame: 8,
  tetris: 12,
  undertale: 8,
  wariowareTouched: 20,
  wiiSports: 8,
  wordle: 52,
  phantomHourglass: 12,
  zelda: 12,
} satisfies Record<Exclude<BgmTrack, "gameOver">, number>;

const BGM_TRACK_SOURCE_BEAT_DURATION_SECONDS: Partial<
  Record<BgmTrack, number>
> = {
  angryBird: DEFAULT_BEAT_DURATION_SECONDS,
  anipang: DEFAULT_BEAT_DURATION_SECONDS,
  animalCrossingNewLeaf: DEFAULT_BEAT_DURATION_SECONDS,
  battleGround: DEFAULT_BEAT_DURATION_SECONDS,
  bubbleShooter: DEFAULT_BEAT_DURATION_SECONDS,
  crossword: DEFAULT_BEAT_DURATION_SECONDS,
  brainAge: DEFAULT_BEAT_DURATION_SECONDS,
  daveTheDiver: DEFAULT_BEAT_DURATION_SECONDS,
  gogunbuntu: DEFAULT_BEAT_DURATION_SECONDS,
  infiniteStairs: DEFAULT_BEAT_DURATION_SECONDS,
  luigiMansion: DEFAULT_BEAT_DURATION_SECONDS,
  nanaimo: DEFAULT_BEAT_DURATION_SECONDS,
  nintendogs: DEFAULT_BEAT_DURATION_SECONDS,
  poppyPlaytime: DEFAULT_BEAT_DURATION_SECONDS,
  phantomHourglass: DEFAULT_BEAT_DURATION_SECONDS,
  pikachuVolleyball: DEFAULT_BEAT_DURATION_SECONDS,
  pokerouge: DEFAULT_BEAT_DURATION_SECONDS,
  pokemonHgss: DEFAULT_BEAT_DURATION_SECONDS,
  pokemonMysteryDungeon: DEFAULT_BEAT_DURATION_SECONDS,
  discDog: DEFAULT_BEAT_DURATION_SECONDS,
  rhythmStar: DEFAULT_BEAT_DURATION_SECONDS,
  rummikub: DEFAULT_BEAT_DURATION_SECONDS,
  runHex: DEFAULT_BEAT_DURATION_SECONDS,
  surviveMolaMola: DEFAULT_BEAT_DURATION_SECONDS,
  wordle: DEFAULT_BEAT_DURATION_SECONDS,
};

const BGM_TRACK_SOURCE_START_SECONDS: Partial<Record<BgmTrack, number>> = {
  anipang: 6,
  luigiMansion: 8,
  poppyPlaytime: 8,
  rhythmStar: 8,
  runHex: 63.33,
};

export const GAME_OVER_DURATION_MS = 5208;

export type BgmPlaybackMode = "loop" | "once";
export type BgmStartPolicy = "beat" | "now";

type PlayingSource = Readonly<{
  gainNode: GainNode;
  mode: BgmPlaybackMode;
  source: AudioBufferSourceNode;
  stopAt: number;
  track: BgmTrack;
  trackPath: string;
}>;

type ScheduledSource = Readonly<{
  gainNode: GainNode;
  mode: BgmPlaybackMode;
  source: AudioBufferSourceNode;
  stopAt: number;
  track: BgmTrack;
  trackPath: string;
}>;

type DesiredPlayback = Readonly<{
  mode: BgmPlaybackMode;
  startPolicy: BgmStartPolicy;
  track: BgmTrack;
}>;

const LOBBY_MUSIC_KEY = "microgames-lobby-music";

function readLobbyMusicEnabled() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(LOBBY_MUSIC_KEY) !== "off";
  } catch {
    return true;
  }
}

class BgmLibrary {
  private lobbyMusicEnabled = readLobbyMusicEnabled();
  private audioContext: AudioContext | null = null;
  private bgmThemeId: BgmThemeId = DEFAULT_BGM_THEME_OPTION.id;
  private buffers = new Map<string, AudioBuffer>();
  private loadingBuffers = new Map<string, Promise<AudioBuffer>>();
  private currentSource: PlayingSource | null = null;
  private desiredPlayback: DesiredPlayback | null = null;
  private playRequestId = 0;
  private scheduledSources: ScheduledSource[] = [];
  private scheduledTransitionTimer: number | null = null;
  private beatDurationSeconds = DEFAULT_BEAT_DURATION_SECONDS;
  private timelineOriginSeconds = 0;

  isLobbyMusicEnabled() {
    return this.lobbyMusicEnabled;
  }

  setLobbyMusicEnabled(enabled: boolean) {
    this.lobbyMusicEnabled = enabled;
    try {
      window.localStorage.setItem(LOBBY_MUSIC_KEY, enabled ? "on" : "off");
    } catch {
      // Keep the selection for this session when storage is unavailable.
    }
    if (this.desiredPlayback?.track === "mainLoop") {
      void this.play("mainLoop", "loop", "now").catch(console.error);
    }
  }

  async unlock() {
    const audioContext = this.getAudioContext();
    await gameClock.resumeAudioContext(audioContext);

    if (this.desiredPlayback) {
      await this.play(
        this.desiredPlayback.track,
        this.desiredPlayback.mode,
        this.desiredPlayback.startPolicy,
      );
    }
  }

  setBgmTheme(themeId: string) {
    const nextTheme = getBgmThemeOption(themeId);

    if (this.bgmThemeId === nextTheme.id) {
      return;
    }

    this.bgmThemeId = nextTheme.id;
    this.preloadTheme(nextTheme.id, { includeSkippedTracks: true }).catch(
      (error: unknown) => {
        console.error(error);
      },
    );

    if (!this.desiredPlayback || !isBgmThemeTrack(this.desiredPlayback.track)) {
      return;
    }

    this.play(
      this.desiredPlayback.track,
      this.desiredPlayback.mode,
      this.desiredPlayback.startPolicy,
    ).catch((error: unknown) => {
      console.error(error);
    });
  }

  async preloadAll() {
    const jobs = new Map<string, BgmTrack | SoundEffectTrack>();
    for (const [track, path] of Object.entries(STATIC_AUDIO_TRACK_PATHS)) {
      jobs.set(path, track as BgmTrack | SoundEffectTrack);
    }
    for (const theme of Object.values(BGM_THEME_TRACK_PATHS)) {
      for (const [track, path] of Object.entries(theme)) {
        jobs.set(path, track as BgmThemeTrack);
      }
    }

    // Bound concurrent downloads and decodes without deferring any gameplay audio.
    const pending = jobs.entries();
    const worker = async () => {
      for (const [path, track] of pending) {
        if (!AUDIO_PRELOAD_SKIP_TRACKS.has(track)) {
          await this.loadTrackPath(track, path);
        }
      }
    };
    await Promise.all(Array.from({ length: 12 }, worker));
  }

  setBeatDurationMs(beatDurationMs: number) {
    this.beatDurationSeconds = beatDurationMs / 1000;
  }

  async getTrackDurationMs(track: BgmTrack) {
    const buffer = await this.loadTrack(track);

    return buffer.duration * 1000;
  }

  async preloadSoundEffects(tracks: readonly SoundEffectTrack[]) {
    await Promise.all(tracks.map((track) => this.loadTrack(track)));
  }

  private readonly effects = new Set<AudioBufferSourceNode>();
  private sessionId = 0;

  stopSession() {
    this.sessionId++;
    this.stop();
    for (const effect of this.effects) effect.stop();
    this.effects.clear();
  }

  async playSoundEffect(
    track: SoundEffectTrack,
    timing?: Readonly<{
      delayBeats: number;
      syncToTempo: boolean;
      semitones?: number;
      onEnded?: () => void;
    }>,
  ) {
    const audioContext = this.getAudioContext();
    const sessionId = this.sessionId;
    const beatSeconds = this.beatDurationSeconds;
    const startAt =
      audioContext.currentTime + (timing?.delayBeats ?? 0) * beatSeconds;
    const buffer = await this.loadTrack(track);
    const gainNode = audioContext.createGain();
    const source = audioContext.createBufferSource();
    if (sessionId !== this.sessionId) return { stop: () => {} };
    let hasStopped = false;

    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(audioContext.destination);
    gainNode.gain.setValueAtTime(
      this.getSoundEffectGain(track),
      audioContext.currentTime,
    );
    if (timing?.semitones) source.detune.value = timing.semitones * 100;
    if (timing?.syncToTempo) {
      source.playbackRate.value = DEFAULT_BEAT_DURATION_SECONDS / beatSeconds;
    }
    source.start(Math.max(startAt, audioContext.currentTime));

    this.effects.add(source);
    source.onended = () => {
      this.effects.delete(source);
      if (!hasStopped) timing?.onEnded?.();
      hasStopped = true;
    };

    return {
      stop: () => {
        if (hasStopped) {
          return;
        }

        hasStopped = true;
        const stopAt = audioContext.currentTime + RELEASE_FADE_SECONDS;

        gainNode.gain.cancelScheduledValues(audioContext.currentTime);
        gainNode.gain.setValueAtTime(
          gainNode.gain.value,
          audioContext.currentTime,
        );
        gainNode.gain.linearRampToValueAtTime(0, stopAt);

        try {
          source.stop(stopAt);
        } catch {
          // The sound effect may have already ended naturally.
        }
      },
    } satisfies SoundEffectPlayback;
  }

  async play(
    track: BgmTrack,
    mode: BgmPlaybackMode,
    startPolicy: BgmStartPolicy = mode === "loop" ? "beat" : "now",
  ) {
    if (track === "mainLoop" && !this.lobbyMusicEnabled) {
      // Cancel any pending load but remember what to resume on unmute.
      this.stop();
      this.desiredPlayback = { mode, startPolicy, track };
      return;
    }
    this.desiredPlayback = { mode, startPolicy, track };
    const requestId = this.playRequestId + 1;

    this.playRequestId = requestId;

    const audioContext = this.getAudioContext();
    const trackPath = this.getTrackPath(track);
    const buffer = await this.loadTrack(track);

    if (requestId !== this.playRequestId) {
      return;
    }

    this.clearScheduledTransitionTimer();

    if (
      this.isCurrentSource(track, mode, trackPath, audioContext.currentTime)
    ) {
      return;
    }

    if (
      this.isScheduledSource(track, mode, trackPath, audioContext.currentTime)
    ) {
      return;
    }

    this.clearScheduledSources();

    const startAt =
      startPolicy === "beat"
        ? this.getNextBeatTime(audioContext.currentTime)
        : audioContext.currentTime;
    const gainNode = audioContext.createGain();
    const source = audioContext.createBufferSource();
    const targetDurationSeconds = this.getTargetDurationSeconds(track, buffer);
    const sourceStartSeconds = this.getSourceStartSeconds(track, buffer);
    const sourceDurationSeconds = this.getSourceDurationSeconds(track, buffer);
    const playbackRate =
      mode === "once" ? sourceDurationSeconds / targetDurationSeconds : 1;

    source.buffer = buffer;
    source.loop = mode === "loop";
    source.playbackRate.value = playbackRate;
    source.connect(gainNode);
    gainNode.connect(audioContext.destination);
    gainNode.gain.setValueAtTime(0, startAt);
    gainNode.gain.linearRampToValueAtTime(
      this.getTrackGain(track),
      startAt + ATTACK_FADE_SECONDS,
    );
    if (mode === "once") {
      source.start(startAt, sourceStartSeconds, sourceDurationSeconds);
    } else {
      source.start(startAt);
    }

    this.stopCurrentSource(startAt);
    const stopAt =
      mode === "loop"
        ? Number.POSITIVE_INFINITY
        : startAt + targetDurationSeconds;

    this.currentSource = {
      gainNode,
      mode,
      source,
      stopAt,
      track,
      trackPath,
    };

    if (mode === "once") {
      gameClock.setTimeout(() => {
        if (this.currentSource?.source === source) {
          this.currentSource = null;
        }
      }, targetDurationSeconds * 1000);
    }
  }

  async playSequence(
    firstTrack: BgmTrack,
    firstMode: BgmPlaybackMode,
    nextTrack: BgmTrack,
    nextMode: BgmPlaybackMode,
  ) {
    this.desiredPlayback = {
      mode: firstMode,
      startPolicy: "now",
      track: firstTrack,
    };
    const requestId = this.playRequestId + 1;

    this.playRequestId = requestId;

    const audioContext = this.getAudioContext();
    const [firstBuffer, nextBuffer] = await Promise.all([
      this.loadTrack(firstTrack),
      this.loadTrack(nextTrack),
    ]);

    if (requestId !== this.playRequestId) {
      return;
    }

    this.clearScheduledSources();

    const firstStartAt = audioContext.currentTime;
    const firstTrackPath = this.getTrackPath(firstTrack);
    const nextTrackPath = this.getTrackPath(nextTrack);
    const firstTargetDurationSeconds = this.getTargetDurationSeconds(
      firstTrack,
      firstBuffer,
    );
    const nextStartAt = firstStartAt + firstTargetDurationSeconds;

    const firstSource = this.createSource(
      firstTrack,
      firstMode,
      firstBuffer,
      firstStartAt,
      firstTrackPath,
    );
    const nextSource = this.createSource(
      nextTrack,
      nextMode,
      nextBuffer,
      nextStartAt,
      nextTrackPath,
    );

    this.stopCurrentSource(firstStartAt);
    this.currentSource = firstSource;
    this.scheduledSources = [nextSource];

    this.clearScheduledTransitionTimer();
    this.scheduledTransitionTimer = gameClock.setTimeout(() => {
      if (requestId === this.playRequestId) {
        this.currentSource = nextSource;
        this.scheduledSources = [];
      }
      this.scheduledTransitionTimer = null;
    }, firstTargetDurationSeconds * 1000);
  }

  stop() {
    this.desiredPlayback = null;

    if (!this.audioContext) {
      return;
    }

    this.playRequestId += 1;
    this.clearScheduledTransitionTimer();
    this.clearScheduledSources();
    this.stopCurrentSource(this.audioContext.currentTime);
    this.currentSource = null;
  }

  private createSource(
    track: BgmTrack,
    mode: BgmPlaybackMode,
    buffer: AudioBuffer,
    startAt: number,
    trackPath: string,
  ) {
    const gainNode = this.getAudioContext().createGain();
    const source = this.getAudioContext().createBufferSource();
    const targetDurationSeconds = this.getTargetDurationSeconds(track, buffer);
    const sourceStartSeconds = this.getSourceStartSeconds(track, buffer);
    const sourceDurationSeconds = this.getSourceDurationSeconds(track, buffer);
    const playbackRate =
      mode === "once" ? sourceDurationSeconds / targetDurationSeconds : 1;
    const stopAt =
      mode === "loop"
        ? Number.POSITIVE_INFINITY
        : startAt + targetDurationSeconds;

    source.buffer = buffer;
    source.loop = mode === "loop";
    source.playbackRate.value = playbackRate;
    source.connect(gainNode);
    gainNode.connect(this.getAudioContext().destination);
    gainNode.gain.setValueAtTime(0, startAt);
    gainNode.gain.linearRampToValueAtTime(
      this.getTrackGain(track),
      startAt + ATTACK_FADE_SECONDS,
    );
    if (mode === "once") {
      source.start(startAt, sourceStartSeconds, sourceDurationSeconds);
    } else {
      source.start(startAt);
    }

    return {
      gainNode,
      mode,
      source,
      stopAt,
      track,
      trackPath,
    };
  }

  private getAudioContext() {
    if (this.audioContext) {
      return this.audioContext;
    }

    this.audioContext = gameClock.createAudioContext();
    this.timelineOriginSeconds = this.audioContext.currentTime;

    return this.audioContext;
  }

  private async loadTrack(track: BgmTrack | SoundEffectTrack) {
    const trackPath = this.getTrackPath(track);

    return this.loadTrackPath(track, trackPath);
  }

  private async fetchAudioBuffer(
    track: BgmTrack | SoundEffectTrack,
    path: string,
  ) {
    const decode = async (response: Response) => {
      if (!response.ok) throw new Error(`Failed to load BGM track: ${track}`);
      return this.getAudioContext().decodeAudioData(
        await response.arrayBuffer(),
      );
    };

    // Only fixed-length game cues use a prefix. Full songs, loops and SFX
    // depend on the decoded file duration and must keep the entire buffer.
    if (
      path.endsWith(".mp3") &&
      track in BGM_TRACK_SOURCE_BEAT_DURATION_SECONDS
    ) {
      const cue = track as keyof typeof BGM_TRACK_BEATS;
      const end =
        (BGM_TRACK_SOURCE_START_SECONDS[cue] ?? 0) +
        BGM_TRACK_BEATS[cue] * BGM_TRACK_SOURCE_BEAT_DURATION_SECONDS[cue]!;
      // Allow for ID3 artwork, 320 kbps audio and an extra second of frames.
      const bytes = 192 * 1024 + Math.ceil((end + 1) * 40000);
      try {
        const response = await fetch(path, {
          headers: { Range: `bytes=0-${bytes - 1}` },
        });
        if (response.status === 200) return decode(response);
        if (response.status === 206) {
          const buffer = await decode(response);
          if (buffer.duration >= end) return buffer;
        }
      } catch {
        // Some browsers require a complete MP3, or the server rejects ranges.
      }
    }
    return decode(await fetch(path));
  }

  private async loadTrackPath(
    track: BgmTrack | SoundEffectTrack,
    trackPath: string,
  ) {
    const decodedBuffer = this.buffers.get(trackPath);

    if (decodedBuffer) {
      return decodedBuffer;
    }

    const loadingBuffer = this.loadingBuffers.get(trackPath);

    if (loadingBuffer) {
      return loadingBuffer;
    }

    const nextLoadingBuffer = this.fetchAudioBuffer(track, trackPath)
      .then((audioBuffer) => {
        this.buffers.set(trackPath, audioBuffer);
        this.loadingBuffers.delete(trackPath);

        return audioBuffer;
      })
      .catch((error: unknown) => {
        this.loadingBuffers.delete(trackPath);
        throw error;
      });

    this.loadingBuffers.set(trackPath, nextLoadingBuffer);

    return nextLoadingBuffer;
  }

  private async preloadTheme(
    themeId: BgmThemeId,
    options: Readonly<{ includeSkippedTracks?: boolean }> = {},
  ) {
    const tracks = BGM_THEME_TRACK_PATHS[themeId];

    await Promise.all(
      (Object.entries(tracks) as [BgmThemeTrack, string][])
        .filter(
          ([track]) =>
            options.includeSkippedTracks ||
            !AUDIO_PRELOAD_SKIP_TRACKS.has(track),
        )
        .map(([track, trackPath]) => this.loadTrackPath(track, trackPath)),
    );
  }

  private getTrackPath(track: BgmTrack | SoundEffectTrack) {
    if (isBgmThemeTrack(track)) {
      return BGM_THEME_TRACK_PATHS[this.bgmThemeId][track];
    }

    return STATIC_AUDIO_TRACK_PATHS[track];
  }

  private getNextBeatTime(currentTime: number) {
    const elapsedSeconds = currentTime - this.timelineOriginSeconds;
    const elapsedBeats = Math.ceil(elapsedSeconds / this.beatDurationSeconds);

    return this.timelineOriginSeconds + elapsedBeats * this.beatDurationSeconds;
  }

  private getTargetDurationSeconds(track: BgmTrack, buffer: AudioBuffer) {
    if (
      track === "gameOver" ||
      track === "setup" ||
      track === "iLoveCoffee" ||
      track === "ladybug" ||
      track === "superMario3" ||
      track === "zeldaOverworld"
    ) {
      return buffer.duration;
    }

    return BGM_TRACK_BEATS[track] * this.beatDurationSeconds;
  }

  private getSourceDurationSeconds(track: BgmTrack, buffer: AudioBuffer) {
    if (track === "gameOver") {
      return buffer.duration;
    }

    const sourceStartSeconds = this.getSourceStartSeconds(track, buffer);
    const sourceBeatDurationSeconds =
      BGM_TRACK_SOURCE_BEAT_DURATION_SECONDS[track];

    if (!sourceBeatDurationSeconds) {
      return buffer.duration - sourceStartSeconds;
    }

    return Math.min(
      buffer.duration - sourceStartSeconds,
      BGM_TRACK_BEATS[track] * sourceBeatDurationSeconds,
    );
  }

  private getSourceStartSeconds(track: BgmTrack, buffer: AudioBuffer) {
    return Math.min(
      BGM_TRACK_SOURCE_START_SECONDS[track] ?? 0,
      buffer.duration,
    );
  }

  private getTrackGain(track: BgmTrack) {
    return BGM_TRACK_GAINS[track] ?? BGM_GAIN;
  }

  private getSoundEffectGain(track: SoundEffectTrack) {
    return SOUND_EFFECT_TRACK_GAINS[track] ?? SOUND_EFFECT_GAIN;
  }

  private isCurrentSource(
    track: BgmTrack,
    mode: BgmPlaybackMode,
    trackPath: string,
    currentTime: number,
  ) {
    return (
      this.currentSource?.track === track &&
      this.currentSource.trackPath === trackPath &&
      this.currentSource.mode === mode &&
      this.currentSource.stopAt > currentTime
    );
  }

  private isScheduledSource(
    track: BgmTrack,
    mode: BgmPlaybackMode,
    trackPath: string,
    currentTime: number,
  ) {
    return this.scheduledSources.some(
      (scheduledSource) =>
        scheduledSource.track === track &&
        scheduledSource.trackPath === trackPath &&
        scheduledSource.mode === mode &&
        scheduledSource.stopAt > currentTime,
    );
  }

  private clearScheduledSources() {
    const audioContext = this.getAudioContext();

    this.scheduledSources.forEach(({ gainNode, source }) => {
      gainNode.gain.cancelScheduledValues(audioContext.currentTime);
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);

      try {
        source.stop(audioContext.currentTime);
      } catch {
        // Scheduled sources may have already ended or been stopped by another request.
      }
    });
    this.scheduledSources = [];
  }

  private clearScheduledTransitionTimer() {
    if (this.scheduledTransitionTimer === null) {
      return;
    }

    gameClock.clearTimeout(this.scheduledTransitionTimer);
    this.scheduledTransitionTimer = null;
  }

  private stopCurrentSource(stopAt: number) {
    if (!this.currentSource) {
      return;
    }

    const { gainNode, source } = this.currentSource;
    const audioContext = this.getAudioContext();
    const nextStopAt =
      stopAt <= audioContext.currentTime
        ? audioContext.currentTime + RELEASE_FADE_SECONDS
        : stopAt;

    this.fadeOutSource(gainNode, nextStopAt);
    try {
      source.stop(nextStopAt);
    } catch {
      // The source may have already ended naturally; the rhythm boundary still wins.
    }
  }

  private fadeOutSource(gainNode: GainNode, stopAt: number) {
    const audioContext = this.getAudioContext();
    const fadeStart = Math.max(
      audioContext.currentTime,
      stopAt - RELEASE_FADE_SECONDS,
    );

    gainNode.gain.cancelScheduledValues(fadeStart);
    gainNode.gain.setValueAtTime(gainNode.gain.value, fadeStart);
    gainNode.gain.linearRampToValueAtTime(0, stopAt);
  }
}

export const bgmLibrary = new BgmLibrary();

export function unlockBgmLibrary() {
  return bgmLibrary.unlock();
}
