import type { FormInstruction } from "@/data/formInstructions";
import { FORM_INSTRUCTIONS } from "@/data/formInstructions";
import { isBossMicrogameRound } from "@/lib/roundRules";

export type MicrogameControl =
  | "arrowAndSpace"
  | "arrowKeys"
  | "koreanKeyboard"
  | "mouseClick"
  | "mouseMovement"
  | "mouseDrag"
  | "mouseHold"
  | "numberKeys"
  | "space";

export type MicrogameType = "boss" | "normal";
export type MicrogameCanvas =
  | "agarSurvival"
  | "angryBirdLaunch"
  | "anipangMatchThree"
  | "animalCrossingNewLeafTyping"
  | "animalCrossingStamps"
  | "animalFarmReverseTyping"
  | "appleNumberSum"
  | "amongUsWires"
  | "babaIsYou"
  | "battleGroundPlaneDrop"
  | "bindingOfIsaacFlies"
  | "bounceBall"
  | "brainAgeMath"
  | "brainAcademyBlocks"
  | "bubbleBobble"
  | "superMario3"
  | "catMario"
  | "donkeyKongBoss"
  | "bubbleShooterBoss"
  | "chessCapture"
  | "chromeDinoSpace"
  | "cutTheRope"
  | "cookieClicker"
  | "cookieRun"
  | "cookieRunKingdom"
  | "courseRegistrationNumber"
  | "slitherSurvival"
  | "stack"
  | "crosswordPuzzle"
  | "cookingMama"
  | "crazyArcade"
  | "daveTheDiverGig"
  | "default"
  | "dancingBehindTeacher"
  | "dobble"
  | "fireAndIceDance"
  | "fireBoyWaterGirl"
  | "flickingGame"
  | "hammerClimb"
  | "flappyBird"
  | "helixJump"
  | "fruitNinja"
  | "geometryDashSpikes"
  | "gogunbuntuCoinRun"
  | "gomokuWhiteStone"
  | "halliGalliBoss"
  | "hancomTyping"
  | "infiniteStairs"
  | "kartriderCourse"
  | "kirbyInhale"
  | "iLoveCoffee"
  | "ladybug"
  | "laytonShapeMatch"
  | "leagueChampionBan"
  | "luigiMansionHide"
  | "maplestoryLieDetector"
  | "maplestoryRune"
  | "miniMetroLine"
  | "minigameExBearMeat"
  | "minecraftMining"
  | "minesweeperMineClick"
  | "modooMarble"
  | "knifeHit"
  | "nanaimoBulletHell"
  | "nintendogsPet"
  | "pacMan"
  | "pianoMelody"
  | "pinballSurvival"
  | "pikachuVolleyball"
  | "pongSurvival"
  | "poppyPlaytimeScanner"
  | "pokerougeShop"
  | "pokemonMysteryDungeon"
  | "pokemonDp"
  | "pokemonHgss"
  | "pokemonTcgPocket"
  | "pokemonTyping"
  | "discDog"
  | "rhythmHeavenChorus"
  | "rhythmHeroSpinner"
  | "rhythmStar"
  | "rubiksCube"
  | "rummikubAttach"
  | "runHex"
  | "snakeApple"
  | "starcraftMove"
  | "superMarioWanted"
  | "superMarioGalaxyStarBits"
  | "superMarioCoins"
  | "submitAssignment"
  | "surviveMolaMolaShrimp"
  | "sudokuMissingNumber"
  | "squidGameRedLight"
  | "suikaGame"
  | "tetrisLineClear"
  | "theWorldHardestGame"
  | "ticTacToe"
  | "twoThousandFortyEightBoss"
  | "undertaleMouse"
  | "wariowareTouched"
  | "wiiSportsDualPress"
  | "wordleBoss"
  | "swipeBrickBreak"
  | "zeldaOverworld"
  | "zeldaCircleDraw"
  | "zeldaOcarinaOfTime"
  | "zeldaPhantomHourglass";

export type MicrogameMicroscope = Readonly<{
  imageAlt: string;
  imageSrc: string;
}>;

export type Microgame = Readonly<{
  beatCount: number;
  canvas: MicrogameCanvas;
  microscope: MicrogameMicroscope;
  control: MicrogameControl;
  id: string;
  startPrompt: string;
  title: string;
  type: MicrogameType;
}>;

const FORM_INSTRUCTIONS_BY_CONTROL = {
  arrowAndSpace: getFormInstructionByControl("arrowAndSpace"),
  arrowKeys: getFormInstructionByControl("arrowKeys"),
  koreanKeyboard: getFormInstructionByControl("koreanKeyboard"),
  mouseClick: getFormInstructionByControl("mouseClick"),
  mouseMovement: getFormInstructionByControl("mouseMovement"),
  mouseDrag: getFormInstructionByControl("mouseDrag"),
  mouseHold: getFormInstructionByControl("mouseHold"),
  numberKeys: getFormInstructionByControl("numberKeys"),
  space: getFormInstructionByControl("space"),
} satisfies Record<MicrogameControl, FormInstruction>;

export const MICROGAMES = [
  {
    beatCount: 10,
    canvas: "gogunbuntuCoinRun",
    microscope: {
      imageAlt: "고군분투 달리는 고양이",
      imageSrc: "/games/gogunbuntu/images/running-player.webp",
    },
    control: "space",
    id: "gogunbuntu-coin-run",
    startPrompt: "15개를 모아라!",
    title: "고군분투",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "catMario",
    microscope: {
      imageAlt: "고양이 마리오",
      imageSrc: "/games/cat-mario/images/cat.png",
    },
    control: "arrowAndSpace",
    id: "cat-mario",
    startPrompt: "적을 밟아라!",
    title: "고양이 마리오",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "submitAssignment",
    microscope: {
      imageAlt: "과제 제출 화면",
      imageSrc: "/games/submit-assignment/images/background.webp",
    },
    control: "mouseClick",
    id: "submit-assignment",
    startPrompt: "제출해라!",
    title: "과제 제출",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "animalCrossingNewLeafTyping",
    microscope: {
      imageAlt: "놀러와요 동물의 숲 키보드 화면",
      imageSrc: "/games/animal-crossing-new-leaf/images/background.webp",
    },
    control: "koreanKeyboard",
    id: "animal-crossing-new-leaf-apology-typing",
    startPrompt: "입력해라!",
    title: "놀러와요 동물의 숲",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "nanaimoBulletHell",
    microscope: {
      imageAlt: "나나이모 숲속 탄막 전투",
      imageSrc: "/games/nana-imo/images/player.webp",
    },
    control: "arrowAndSpace",
    id: "nanaimo-bullet-hell",
    startPrompt: "피하고 공격해라!",
    title: "나나이모",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "nintendogsPet",
    microscope: {
      imageAlt: "닌텐독스 강아지 세 마리",
      imageSrc: "/games/nintendogs/images/background-and-dogs.webp",
    },
    control: "mouseDrag",
    id: "nintendogs",
    startPrompt: "쓰다듬어라!",
    title: "닌텐독스",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "daveTheDiverGig",
    microscope: {
      imageAlt: "데이브 더 다이버 클라운피시",
      imageSrc: "/games/dave-the-diver/images/clownfish.png",
    },
    control: "mouseHold",
    id: "dave-the-diver-clownfish",
    startPrompt: "사냥해라!",
    title: "데이브 더 다이버",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "dobble",
    microscope: {
      imageAlt: "도블 물음표 아이콘",
      imageSrc: "/games/dobble/images/question_mark.png",
    },
    control: "mouseClick",
    id: "dobble-symbol-match",
    startPrompt: "같은 그림을 찾아라!",
    title: "도블",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "rhythmHeroSpinner",
    microscope: {
      imageAlt: "도와줘! 리듬 히어로 스피너",
      imageSrc: "/games/rhythm-hero/images/spinner.webp",
    },
    control: "mouseDrag",
    id: "rhythm-hero-spinner",
    startPrompt: "돌려라!",
    title: "도와줘! 리듬 히어로",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "ladybug",
    microscope: {
      imageAlt: "노란 무당벌레",
      imageSrc: "/games/ladybug/player.png",
    },
    control: "mouseMovement",
    id: "ladybug",
    startPrompt: "피해라!",
    title: "레이디버그",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "laytonShapeMatch",
    microscope: {
      imageAlt: "레이튼 모양 문제",
      imageSrc: "/games/layton/images/one-A.webp",
    },
    control: "numberKeys",
    id: "layton-shape-match",
    startPrompt: "같은 모양을 찾아라!",
    title: "레이튼 교수와 이상한 마을",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "leagueChampionBan",
    microscope: {
      imageAlt: "리그 오브 레전드 챔피언 선택 배경",
      imageSrc: "/games/league-of-legend/images/background.webp",
    },
    control: "mouseClick",
    id: "league-of-legend-champion-ban",
    startPrompt: "챔피언을 밴해라!",
    title: "리그 오브 레전드",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "rhythmHeavenChorus",
    microscope: {
      imageAlt: "노래하는 코러스맨",
      imageSrc: "/games/rhythm-heaven/images/chorus-man-singing.webp",
    },
    control: "mouseHold",
    id: "rhythm-heaven-chorus",
    startPrompt: "제때 멈춰라!",
    title: "리듬 세상",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "rhythmStar",
    microscope: {
      imageAlt: "리듬스타 노트 레인",
      imageSrc: "/games/rhythm-star/images/background.webp",
    },
    control: "numberKeys",
    id: "rhythm-star-note-lanes",
    startPrompt: "박자에 맞춰 눌러라!",
    title: "리듬스타",
    type: "normal",
  },

  {
    beatCount: 10,
    canvas: "discDog",
    microscope: {
      imageAlt: "원반을 기다리는 강아지",
      imageSrc: "/games/rhythm-heaven-groove/images/pup.png",
    },
    control: "space",
    id: "disc-dog",
    startPrompt: "7에 잡아라!",
    title: "리듬천국 미라클스타즈",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "luigiMansionHide",
    microscope: {
      imageAlt: "루이지 맨션 어두운 홀",
      imageSrc: "/games/luigi-mansion/images/background.webp",
    },
    control: "mouseClick",
    id: "luigi-mansion-hidden-ghost",
    startPrompt: "숨어든 곳을 찾아라!",
    title: "루이지 맨션",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "rummikubAttach",
    microscope: {
      imageAlt: "루미큐브 숫자 타일",
      imageSrc: "/games/rummikub/images/tile.webp",
    },
    control: "mouseDrag",
    id: "rummikub-attach-tile",
    startPrompt: "타일을 붙여라!",
    title: "루미큐브",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "rubiksCube",
    microscope: {
      imageAlt: "루빅스 큐브",
      imageSrc: "/games/rubiks-cube/images/thumbnail.svg",
    },
    control: "mouseDrag",
    id: "rubiks-cube",
    startPrompt: "큐브를 맞춰라!",
    title: "루빅스 큐브",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "minecraftMining",
    microscope: {
      imageAlt: "마인크래프트 다이아몬드 광석",
      imageSrc: "/games/minecraft/images/diamond-ore.png",
    },
    control: "mouseHold",
    id: "minecraft-diamond-mining",
    startPrompt: "다이아몬드를 캐라!",
    title: "마인크래프트",
    type: "normal",
  },

  {
    beatCount: 20,
    canvas: "wariowareTouched",
    microscope: {
      imageAlt: "샤프의 빨간 버튼",
      imageSrc: "/games/warioware-touched/images/thumbnail.svg",
    },
    control: "mouseClick",
    id: "warioware-touched",
    startPrompt: "샤프를 20번 눌러라!",
    title: "만져라! 메이드 인 와리오",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "brainAcademyBlocks",
    microscope: {
      imageAlt: "두뇌교실 블록 문제 배경",
      imageSrc: "/games/brain-academy/images/background.webp",
    },
    control: "numberKeys",
    id: "brain-academy-block-count",
    startPrompt: "블록은 몇 개?",
    title: "말랑말랑 두뇌교실",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "brainAgeMath",
    microscope: {
      imageAlt: "닌텐도 DS 두뇌 트레이닝 계산 화면",
      imageSrc: "/games/brain-age/images/background.webp",
    },
    control: "numberKeys",
    id: "brain-age-ds-math",
    startPrompt: "계산해라!",
    title: "매일매일 DS 두뇌 트레이닝",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "maplestoryLieDetector",
    microscope: {
      imageAlt: "메이플스토리 몬스터",
      imageSrc: "/games/maplestory-lie-detector/images/slime-stump.webp",
    },
    control: "koreanKeyboard",
    id: "maplestory-lie-detector",
    startPrompt: "입력해라!",
    title: "메이플스토리",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "maplestoryRune",
    microscope: {
      imageAlt: "메이플스토리 룬",
      imageSrc: "/games/maple-story-rune/images/rune.webp",
    },
    control: "arrowKeys",
    id: "maplestory-rune-sequence",
    startPrompt: "순서대로 입력해라!",
    title: "메이플스토리 룬",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "modooMarble",
    microscope: {
      imageAlt: "모두의마블 배경",
      imageSrc: "/games/modoo-marble/images/background.webp",
    },
    control: "mouseHold",
    id: "modoo-marble-big-number",
    startPrompt: "12를 굴려라!",
    title: "모두의 마블",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "animalCrossingStamps",
    microscope: {
      imageAlt: "동물의 숲 스탬프",
      imageSrc: "/games/animal-crossing/images/stamp.webp",
    },
    control: "mouseClick",
    id: "animal-crossing-stamp-card",
    startPrompt: "찍어라!",
    title: "모여봐요 동물의 숲",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "infiniteStairs",
    microscope: {
      imageAlt: "무한의계단 계단",
      imageSrc: "/games/infinite-stairs/images/stair-brick.png",
    },
    control: "arrowKeys",
    id: "infinite-stairs-climb",
    startPrompt: "올라가라!",
    title: "무한의계단",
    type: "normal",
  },

  {
    beatCount: 16,
    canvas: "minigameExBearMeat",
    microscope: {
      imageAlt: "미니게임EX 곰",
      imageSrc: "/games/minigame-ex/images/idle-bear.webp",
    },
    control: "numberKeys",
    id: "minigame-ex-bear-meat",
    startPrompt: "곰을 잘 봐라!",
    title: "미니게임EX",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "miniMetroLine",
    microscope: {
      imageAlt: "미니 메트로 노선도",
      imageSrc: "/games/mini-metro/images/background.webp",
    },
    control: "mouseDrag",
    id: "mini-metro-green-line",
    startPrompt: "노선을 연결해라!",
    title: "미니 메트로",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "bounceBall",
    microscope: {
      imageAlt: "바운스볼 노란 공",
      imageSrc: "/games/bounce-ball/images/ball.png",
    },
    control: "arrowKeys",
    id: "bounce-ball-star",
    startPrompt: "별을 먹어라!",
    title: "바운스볼",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "battleGroundPlaneDrop",
    microscope: {
      imageAlt: "배틀그라운드 비행기와 목표 구간",
      imageSrc: "/games/battle-ground/images/map.webp",
    },
    control: "space",
    id: "baatle-ground",
    startPrompt: "내려라!",
    title: "배틀그라운드",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "bubbleBobble",
    microscope: {
      imageAlt: "버블보블 버블 드래곤",
      imageSrc: "/games/bubble-bobble/images/background.webp",
    },
    control: "arrowAndSpace",
    id: "bubble-bobble-defeat-enemies",
    startPrompt: "무찔러라!",
    title: "버블보블",
    type: "normal",
  },

  {
    beatCount: 18,
    canvas: "bubbleShooterBoss",
    microscope: {
      imageAlt: "버블슈터 빨간 버블",
      imageSrc: "/games/bubble-shooter/images/red.png",
    },
    control: "space",
    id: "bubble-shooter-boss",
    startPrompt: "버블을 2번 터뜨려라!",
    title: "버블슈터",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "kirbyInhale",
    microscope: {
      imageAlt: "별의 커비 흡입 자세",
      imageSrc: "/games/kirby/images/kirby-ready.png",
    },
    control: "mouseHold",
    id: "kirby-inhale",
    startPrompt: "빨아들여라!",
    title: "별의 커비: 울트라 슈퍼 디럭스",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "fireAndIceDance",
    microscope: {
      imageAlt: "불과 얼음의 춤 별빛 배경",
      imageSrc: "/games/a-dance-of-fire-and-ice/images/background.webp",
    },
    control: "space",
    id: "a-dance-of-fire-and-ice",
    startPrompt: "박자에 맞춰 눌러라!",
    title: "불과 얼음의 춤",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "appleNumberSum",
    microscope: {
      imageAlt: "사과게임 보드",
      imageSrc: "/games/apple-game/images/apple.png",
    },
    control: "mouseDrag",
    id: "apple-game-number-sum",
    startPrompt: "10을 만들어라!",
    title: "사과게임",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "surviveMolaMolaShrimp",
    microscope: {
      imageAlt: "살아남아라! 개복치",
      imageSrc: "/games/survive-mola-mola/images/mola-mola.png",
    },
    control: "mouseClick",
    id: "survive-mola-mola-shrimp",
    startPrompt: "새우를 먹어라!",
    title: "살아남아라! 개복치",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "dancingBehindTeacher",
    microscope: {
      imageAlt: "선생님이 칠판을 보는 교실",
      imageSrc: "/games/dancing-behind-the-teacher/images/background.webp",
    },
    control: "space",
    id: "dancing-behind-the-teacher",
    startPrompt: "춤춰라!",
    title: "선생님 안 볼 때 춤추기",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "suikaGame",
    microscope: {
      imageAlt: "수박게임 수박",
      imageSrc: "/games/suika-game/images/watermelon.webp",
    },
    control: "arrowAndSpace",
    id: "suika-game-watermelon",
    startPrompt: "수박을 만들어라!",
    title: "수박게임",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "superMarioCoins",
    microscope: {
      imageAlt: "슈퍼 마리오 코인",
      imageSrc: "/games/supermario/images/coin.png",
    },
    control: "space",
    id: "super-mario-coin-count",
    startPrompt: "코인을 모아라!",
    title: "슈퍼 마리오",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "superMarioWanted",
    microscope: {
      imageAlt: "슈퍼마리오64 DS 수배서 속 마리오",
      imageSrc: "/games/supermario-64-ds/images/icon.png",
    },
    control: "mouseClick",
    id: "supermario-64-ds",
    startPrompt: "수배자를 찾아라!",
    title: "슈퍼마리오64 DS",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "superMarioGalaxyStarBits",
    microscope: {
      imageAlt: "슈퍼마리오 갤럭시 스타구슬",
      imageSrc: "/games/super-mario-galaxy/images/blue-bits.png",
    },
    control: "mouseMovement",
    id: "super-mario-galaxy-star-bits",
    startPrompt: "스타구슬을 모아라!",
    title: "슈퍼마리오 갤럭시",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "snakeApple",
    microscope: {
      imageAlt: "스네이크 게임 썸네일",
      imageSrc: "/games/snake/images/thumbnail.svg",
    },
    control: "arrowKeys",
    id: "snake-apple",
    startPrompt: "사과를 먹어라!",
    title: "스네이크",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "sudokuMissingNumber",
    microscope: {
      imageAlt: "빈칸이 하나 있는 9×9 스도쿠",
      imageSrc: "/games/sudoku/images/thumbnail.svg",
    },
    control: "numberKeys",
    id: "sudoku-missing-number",
    startPrompt: "빈칸을 채워라!",
    title: "스도쿠",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "swipeBrickBreak",
    microscope: {
      imageAlt: "스와이프 벽돌깨기",
      imageSrc: "/games/swipe-brick-break/images/ref-image.png",
    },
    control: "mouseDrag",
    id: "swipe-brick-break",
    startPrompt: "7개 깨라!",
    title: "스와이프 벽돌깨기",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "starcraftMove",
    microscope: {
      imageAlt: "스타크래프트 드라군",
      imageSrc: "/games/starcraft/images/idle.png",
    },
    control: "mouseClick",
    id: "starcraft-dragoon-mineral",
    startPrompt: "미네랄로 이동시켜라!",
    title: "스타크래프트",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "stack",
    microscope: {
      imageAlt: "블록 탑",
      imageSrc: "/games/stack/images/icon.svg",
    },
    control: "space",
    id: "stack",
    startPrompt: "4층을 쌓아라!",
    title: "스택",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "crosswordPuzzle",
    microscope: {
      imageAlt: "십자말풀이 4칸 격자",
      imageSrc: "/games/crossword/images/thumbnail.svg",
    },
    control: "koreanKeyboard",
    id: "crossword-four-character-idiom",
    startPrompt: "빈칸을 채워라!",
    title: "십자말풀이",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "iLoveCoffee",
    microscope: {
      imageAlt: "우유 온도계",
      imageSrc: "/games/i-love-coffee/dial.png",
    },
    control: "space",
    id: "i-love-coffee",
    startPrompt: "알맞은 온도에 멈춰라!",
    title: "아이러브커피",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "flickingGame",
    microscope: {
      imageAlt: "알까기 판",
      imageSrc: "/games/flicking-game/images/board.png",
    },
    control: "mouseDrag",
    id: "flicking-game",
    startPrompt: "밀어내라!",
    title: "알까기",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "bindingOfIsaacFlies",
    microscope: {
      imageAlt: "아이작의 번제 아이작",
      imageSrc: "/games/the-binding-of-isaac/images/player-down.png",
    },
    control: "arrowAndSpace",
    id: "binding-of-isaac-fly-room",
    startPrompt: "모두 처치해라!",
    title: "아이작의 번제",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "anipangMatchThree",
    microscope: {
      imageAlt: "애니팡 고양이 동물 블록",
      imageSrc: "/games/anipang/images/cat.webp",
    },
    control: "mouseDrag",
    id: "anipang-match-three",
    startPrompt: "동물을 없애라!",
    title: "애니팡",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "angryBirdLaunch",
    microscope: {
      imageAlt: "앵그리버드 빨간 새",
      imageSrc: "/games/angry-bird/images/angry-bird.png",
    },
    control: "mouseDrag",
    id: "angry-bird-launch",
    startPrompt: "날려라!",
    title: "앵그리버드",
    type: "normal",
  },

  {
    beatCount: 18,
    canvas: "amongUsWires",
    microscope: {
      imageAlt: "어몽어스 전선 작업 배경",
      imageSrc: "/games/among-us/images/background.webp",
    },
    control: "mouseDrag",
    id: "among-us-wire-task",
    startPrompt: "연결해라!",
    title: "어몽어스",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "undertaleMouse",
    microscope: {
      imageAlt: "언더테일 샌즈",
      imageSrc: "/games/undertale/images/sans.png",
    },
    control: "arrowKeys",
    id: "undertale-bone-dodge",
    startPrompt: "피해라!",
    title: "언더테일",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "gomokuWhiteStone",
    microscope: {
      imageAlt: "오목판",
      imageSrc: "/games/gomoku/images/board.png",
    },
    control: "mouseClick",
    id: "gomoku-white-five",
    startPrompt: "흰돌을 놓아 이겨라!",
    title: "오목",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "zeldaOverworld",
    microscope: {
      imageAlt: "하트 그릇",
      imageSrc: "/games/legend-of-zelda/images/heart.png",
    },
    control: "arrowKeys",
    id: "legend-of-zelda",
    startPrompt: "하트를 얻어라!",
    title: "젤다의 전설",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "zeldaPhantomHourglass",
    microscope: {
      imageAlt: "몽환의 모래시계 해도",
      imageSrc: "/games/phantom-hourglass/images/map.png",
    },
    control: "mouseDrag",
    id: "phantom-hourglass",
    startPrompt: "항로를 그려라!",
    title: "젤다의 전설: 몽환의 모래시계",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "zeldaCircleDraw",
    microscope: {
      imageAlt: "젤다 원 그리기 배경",
      imageSrc: "/games/zelda/images/background.webp",
    },
    control: "mouseDrag",
    id: "zelda-circle-draw",
    startPrompt: "동그라미를 그려라!",
    title: "젤다의 전설: 스카이워드 소드",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "zeldaOcarinaOfTime",
    microscope: {
      imageAlt: "시간의 오카리나 악보",
      imageSrc: "/games/zelda-ocarina-of-time/images/zeldas_lullaby.png",
    },
    control: "arrowAndSpace",
    id: "zelda-ocarina-song",
    startPrompt: "연주해라!",
    title: "젤다의 전설: 시간의 오카리나",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "minesweeperMineClick",
    microscope: {
      imageAlt: "지뢰찾기 숨겨진 칸",
      imageSrc: "/games/minesweeper/images/TileUnknown.png",
    },
    control: "mouseClick",
    id: "minesweeper-click-mine",
    startPrompt: "터뜨려라!",
    title: "지뢰찾기",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "geometryDashSpikes",
    microscope: {
      imageAlt: "지오메트리 대시 플레이어",
      imageSrc: "/games/geometry-dash/images/player.png",
    },
    control: "space",
    id: "geometry-dash-spike-dodge",
    startPrompt: "가시를 피해라!",
    title: "지오메트리 대시",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "chessCapture",
    microscope: {
      imageAlt: "6×6 체스판과 흑색 기물",
      imageSrc: "/games/chess/images/chess_board.png",
    },
    control: "mouseDrag",
    id: "chess-one-move-capture",
    startPrompt: "킹을 잡아라!",
    title: "체스",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "cutTheRope",
    microscope: {
      imageAlt: "사탕을 기다리는 옴놈",
      imageSrc: "/games/cut-the-rope/images/icon.png",
    },
    control: "mouseDrag",
    id: "cut-the-rope",
    startPrompt: "줄을 잘라 먹여라!",
    title: "컷더로프",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "cookieClicker",
    microscope: {
      imageAlt: "쿠키 클리커 쿠키",
      imageSrc: "/games/cookie-clicker/images/cookie.png",
    },
    control: "mouseClick",
    id: "cookie-clicker",
    startPrompt: "10개 모아라!",
    title: "쿠키 클리커",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "cookieRun",
    microscope: {
      imageAlt: "쿠키런 배경",
      imageSrc: "/games/cookie-run/images/background.webp",
    },
    control: "arrowAndSpace",
    id: "cookie-run-obstacle-dodge",
    startPrompt: "달려라!",
    title: "쿠키런: 오븐브레이크",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "cookieRunKingdom",
    microscope: {
      imageAlt: "쿠키런 킹덤 전투 화면",
      imageSrc: "/games/cookie-run-kingdom/images/background.webp",
    },
    control: "numberKeys",
    id: "cookie-run-kingdom-skill",
    startPrompt: "스킬을 발동해라!",
    title: "쿠키런: 킹덤",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "cookingMama",
    microscope: {
      imageAlt: "쿠킹마마의 마마",
      imageSrc: "/games/cooking-mama/images/icon.png",
    },
    control: "mouseDrag",
    id: "cooking-mama",
    startPrompt: "주문한 토핑을 올려라!",
    title: "쿠킹마마",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "crazyArcade",
    microscope: {
      imageAlt: "크레이지 아케이드 배경",
      imageSrc: "/games/crazy-arcade/images/background.webp",
    },
    control: "arrowAndSpace",
    id: "crazy-arcade-water-bomb",
    startPrompt: "물풍선을 설치해라!",
    title: "크레이지 아케이드",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "chromeDinoSpace",
    microscope: {
      imageAlt: "크롬 공룡게임",
      imageSrc: "/games/chrome-dino/images/dinosaur.png",
    },
    control: "space",
    id: "jump-gap",
    startPrompt: "점프해라!",
    title: "크롬 공룡게임",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "tetrisLineClear",
    microscope: {
      imageAlt: "테트리스 썸네일",
      imageSrc: "/games/tetris/images/thumbnail.svg",
    },
    control: "arrowAndSpace",
    id: "tetris-four-line-clear",
    startPrompt: "4줄 없애라!",
    title: "테트리스",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "ticTacToe",
    microscope: {
      imageAlt: "틱택토 보드",
      imageSrc: "/games/tic-tac-toe/images/thumbnail.svg",
    },
    control: "mouseClick",
    id: "tic-tac-toe-random-ai",
    startPrompt: "이겨라!",
    title: "틱택토",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "poppyPlaytimeScanner",
    microscope: {
      imageAlt: "파피 플레이타임 파란 손 스캐너",
      imageSrc: "/games/poppy-playtime/images/hand-scanner.webp",
    },
    control: "mouseHold",
    id: "poppy-playtime-hand-scan",
    startPrompt: "스캔해라!",
    title: "파피 플레이타임",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pokemonMysteryDungeon",
    microscope: {
      imageAlt: "포켓몬 불가사의 던전 계단 타일",
      imageSrc: "/games/pokemon-mystery-dungeon/images/target-stair-tile.png",
    },
    control: "arrowKeys",
    id: "pokemon-mystery-dungeon-stairs",
    startPrompt: "계단으로 가라!",
    title: "포켓몬 불가사의 던전: 어둠의 탐험대",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "pokemonTyping",
    microscope: {
      imageAlt: "포켓몬 도감 배경",
      imageSrc: "/games/pokemon/images/pokedex-background.webp",
    },
    control: "koreanKeyboard",
    id: "pokemon-name-typing",
    startPrompt: "이 포켓몬의 이름은?",
    title: "포켓몬스터",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pokemonDp",
    microscope: {
      imageAlt: "신오지방의 포레스트배지",
      imageSrc: "/games/pokemon-dp/images/icon.png",
    },
    control: "mouseDrag",
    id: "pokemon-dp",
    startPrompt: "배지를 닦아라!",
    title: "포켓몬스터 DP 디아루가",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "pokemonTcgPocket",
    microscope: {
      imageAlt: "포켓몬 카드 게임 Pocket의 파이리 카드",
      imageSrc: "/games/pokemon-tcg-pocket/images/fire-card.png",
    },
    control: "mouseDrag",
    id: "pokemon-tcg-pocket-type-card",
    startPrompt: "맞는 타입 카드를 내라!",
    title: "포켓몬 카드 게임 Pocket",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pokerougeShop",
    microscope: {
      imageAlt: "포켓로그 마스터볼",
      imageSrc: "/games/pokerouge/images/master-ball.png",
    },
    control: "arrowAndSpace",
    id: "pokerouge-master-ball-shop",
    startPrompt: "마스터볼을 골라라!",
    title: "포켓로그",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pongSurvival",
    microscope: {
      imageAlt: "퐁 게임 화면",
      imageSrc: "/games/pong/images/thumbnail.svg",
    },
    control: "arrowKeys",
    id: "pong-survival",
    startPrompt: "버텨라!",
    title: "퐁",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "flappyBird",
    microscope: {
      imageAlt: "플래피버드",
      imageSrc: "/games/flappy-bird/images/bird.png",
    },
    control: "space",
    id: "flappy-bird-pipe-dodge",
    startPrompt: "피해라!",
    title: "플래피버드",
    type: "normal",
  },

  {
    beatCount: 10,
    canvas: "pianoMelody",
    microscope: {
      imageAlt: "피아노 배경",
      imageSrc: "/games/piano/images/background.png",
    },
    control: "numberKeys",
    id: "piano-melody-repeat",
    startPrompt: "연주해라!",
    title: "피아노",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pikachuVolleyball",
    microscope: {
      imageAlt: "피카츄 배구",
      imageSrc: "/games/pikachu-volleyball/images/thumbnail.png",
    },
    control: "arrowKeys",
    id: "pikachu-volleyball",
    startPrompt: "스파이크를 받아라!",
    title: "피카츄 배구",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "pinballSurvival",
    microscope: {
      imageAlt: "핀볼 테이블과 플리퍼",
      imageSrc: "/games/pinball/images/background.webp",
    },
    control: "space",
    id: "pinball-survival",
    startPrompt: "떨어뜨리지 마라!",
    title: "핀볼",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "hancomTyping",
    microscope: {
      imageAlt: "한컴 타자 배경",
      imageSrc: "/games/hancom/images/background.webp",
    },
    control: "koreanKeyboard",
    id: "hancom-word-typing",
    startPrompt: "입력해라!",
    title: "한컴 타자연습",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "hammerClimb",
    microscope: {
      imageAlt: "망치를 든 항아리 등반가",
      imageSrc: "/games/getting-over-it/images/ref_image.png",
    },
    control: "mouseMovement",
    id: "getting-over-it",
    startPrompt: "턱을 올라라!",
    title: "항아리 게임",
    type: "normal",
  },

  {
    beatCount: 10,
    canvas: "helixJump",
    microscope: {
      imageAlt: "회전 발판과 공",
      imageSrc: "/games/helix-jump/images/icon.svg",
    },
    control: "arrowKeys",
    id: "helix-jump",
    startPrompt: "3층을 내려가라!",
    title: "헬릭스 점프",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "fruitNinja",
    microscope: {
      imageAlt: "후르츠 닌자 수박",
      imageSrc: "/games/fruit-ninja/images/watermelon.webp",
    },
    control: "mouseDrag",
    id: "fruit-ninja-watermelon-slice",
    startPrompt: "베어라!",
    title: "후르츠 닌자",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "agarSurvival",
    microscope: {
      imageAlt: "격자 위의 알록달록한 세포",
      imageSrc: "/games/agar-io/images/icon.svg",
    },
    control: "mouseMovement",
    id: "agar-io",
    startPrompt: "먹히지 마라!",
    title: "Agar.io",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "babaIsYou",
    microscope: {
      imageAlt: "Baba Is You의 Baba 캐릭터",
      imageSrc: "/games/baba-is-you/images/baba.png",
    },
    control: "arrowKeys",
    id: "baba-is-you-reach-flag",
    startPrompt: "깃대에 도달해라!",
    title: "Baba Is You",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "fireBoyWaterGirl",
    microscope: {
      imageAlt: "파이어보이와 워터걸 캐릭터",
      imageSrc: "/games/fire-boy-and-water-girl/images/fire-boy-idle.png",
    },
    control: "arrowKeys",
    id: "fire-boy-water-girl-escape",
    startPrompt: "건너가라!",
    title: "Fire Boy and Water Girl",
    type: "normal",
  },

  {
    beatCount: 10,
    canvas: "knifeHit",
    microscope: {
      imageAlt: "Knife Hit의 빨간 손잡이 칼",
      imageSrc: "/games/knife-hit/images/knife.png",
    },
    control: "space",
    id: "knife-hit",
    startPrompt: "칼 3개를 꽂아라!",
    title: "Knife Hit",
    type: "normal",
  },

  {
    beatCount: 12,
    canvas: "runHex",
    microscope: {
      imageAlt: "별빛 속 육각 터널",
      imageSrc: "/games/run!/images/icon.svg",
    },
    control: "arrowAndSpace",
    id: "run-hex",
    startPrompt: "떨어지지 마라!",
    title: "Run!",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "slitherSurvival",
    microscope: {
      imageAlt: "빛나는 줄무늬 뱀",
      imageSrc: "/games/slither-io/images/icon.svg",
    },
    control: "mouseMovement",
    id: "slither-io",
    startPrompt: "부딪히지 마라!",
    title: "Slither.io",
    type: "normal",
  },

  {
    beatCount: 8,
    canvas: "wiiSportsDualPress",
    microscope: {
      imageAlt: "Wii Sports A와 B 버튼 안내",
      imageSrc: "/games/wii-sports/images/backgroud-default.webp",
    },
    control: "koreanKeyboard",
    id: "wii-sports-dual-button",
    startPrompt: "A와 B를 눌러라!",
    title: "Wii Sports",
    type: "normal",
  },

  {
    beatCount: 36,
    canvas: "twoThousandFortyEightBoss",
    microscope: {
      imageAlt: "2048 보드",
      imageSrc: "/games/two-thousand-forty-eight/images/thumbnail.svg",
    },
    control: "arrowKeys",
    id: "two-thousand-forty-eight-boss",
    startPrompt: "32를 만들어라!",
    title: "2048",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "animalFarmReverseTyping",
    microscope: {
      imageAlt: "동물농장 배경",
      imageSrc: "/games/animal-farm/images/background.webp",
    },
    control: "koreanKeyboard",
    id: "animal-farm-reverse-typing",
    startPrompt: "단어를 거꾸로 써라!",
    title: "동물농장",
    type: "boss",
  },

  {
    beatCount: 48,
    canvas: "donkeyKongBoss",
    microscope: {
      imageAlt: "동키콩 25M 스테이지",
      imageSrc: "/games/donkey-kong/images/preview.png",
    },
    control: "arrowAndSpace",
    id: "donkey-kong-boss",
    startPrompt: "꼭대기까지 올라가라!",
    title: "동키콩",
    type: "boss",
  },

  {
    beatCount: 50,
    canvas: "theWorldHardestGame",
    microscope: {
      imageAlt: "세상에서 제일 어려운 게임 레벨",
      imageSrc: "/games/the-world-hardest-game/images/background.webp",
    },
    control: "arrowKeys",
    id: "the-world-hardest-game",
    startPrompt: "끝까지 가라!",
    title: "세상에서 제일 어려운 게임",
    type: "boss",
  },

  {
    beatCount: 64,
    canvas: "superMario3",
    microscope: {
      imageAlt: "마리오",
      imageSrc: "/games/supermario-bros-3/jump.png",
    },
    control: "arrowAndSpace",
    id: "supermario-bros-3",
    startPrompt: "끝까지 도달해라!",
    title: "슈퍼 마리오브라더스 3",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "squidGameRedLight",
    microscope: {
      imageAlt: "무궁화 꽃이 피었습니다 인형",
      imageSrc: "/games/squid-game/images/doll-red-light.webp",
    },
    control: "mouseHold",
    id: "squid-game-red-light-green-light",
    startPrompt: "결승선을 통과해라!",
    title: "오징어 게임",
    type: "boss",
  },

  {
    beatCount: 52,
    canvas: "wordleBoss",
    microscope: {
      imageAlt: "워들 5글자 단어 퍼즐 보드",
      imageSrc: "/games/wordle/images/thumbnail.svg",
    },
    control: "koreanKeyboard",
    id: "wordle-boss",
    startPrompt: "단어를 맞춰라!",
    title: "워들",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "kartriderCourse",
    microscope: {
      imageAlt: "카트라이더 운하 코스",
      imageSrc: "/games/kartrider/images/track.webp",
    },
    control: "arrowKeys",
    id: "kartrider-village-canal-course",
    startPrompt: "완주해라!",
    title: "카트라이더",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "pacMan",
    microscope: {
      imageAlt: "팩맨과 유령",
      imageSrc: "/games/pac-man/images/icon.png",
    },
    control: "arrowKeys",
    id: "pac-man",
    startPrompt: "유령을 두 마리 먹어라!",
    title: "팩맨",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "pokemonHgss",
    microscope: {
      imageAlt: "알프의 유적 석판 퍼즐",
      imageSrc: "/games/pokemon-hgss/images/thumbnail.svg",
    },
    control: "mouseDrag",
    id: "pokemon-hgss",
    startPrompt: "석판을 맞춰라!",
    title: "포켓몬스터 하트골드",
    type: "boss",
  },

  {
    beatCount: 36,
    canvas: "halliGalliBoss",
    microscope: {
      imageAlt: "할리갈리 종",
      imageSrc: "/games/halli-galli/images/bell.webp",
    },
    control: "mouseClick",
    id: "halli-galli-bell-boss",
    startPrompt: "과일이 5개일 때 종을 쳐라!",
    title: "할리갈리",
    type: "boss",
  },
] satisfies Microgame[];

const NORMAL_MICROGAMES = MICROGAMES.filter(
  (microgame) => microgame.type === "normal",
);
const BOSS_MICROGAMES = MICROGAMES.filter(
  (microgame) => microgame.type === "boss",
);

function getSeededMicrogameIndex(
  roundNumber: number,
  sessionSeed: number,
  poolSize: number,
) {
  const seed = Math.sin((roundNumber + 1) * 9301 + sessionSeed * 49297);
  const normalizedSeed = seed - Math.floor(seed);

  return Math.floor(normalizedSeed * poolSize);
}

export { isBossMicrogameRound };

export function getMicrogamePoolForRound(roundNumber: number) {
  return isBossMicrogameRound(roundNumber)
    ? BOSS_MICROGAMES
    : NORMAL_MICROGAMES;
}

export function getMicrogameForRound(roundNumber: number, sessionSeed: number) {
  const microgamePool = getMicrogamePoolForRound(roundNumber);

  return microgamePool[
    getSeededMicrogameIndex(roundNumber, sessionSeed, microgamePool.length)
  ];
}

export function getMicrogameFormInstruction(microgame: Microgame) {
  return FORM_INSTRUCTIONS_BY_CONTROL[microgame.control];
}

function getFormInstructionByControl(control: MicrogameControl) {
  const formInstruction = FORM_INSTRUCTIONS.find(
    (instruction) => instruction.control === control,
  );

  if (!formInstruction) {
    throw new Error(`Missing form instruction for control: ${control}`);
  }

  return formInstruction;
}
