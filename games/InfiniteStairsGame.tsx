"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import {
  type InfiniteStairsDirection,
  useInfiniteStairsGame,
} from "@/games/useInfiniteStairsGame";

const BACKGROUND_SRC = "/games/infinite-stairs/images/background.webp";
const IDLE_PLAYER_SRC = "/games/infinite-stairs/images/player-first-idle.webp";
const GOING_UP_PLAYER_SRC =
  "/games/infinite-stairs/images/player-going-up.webp";
const STAIR_SRC = "/games/infinite-stairs/images/stair-brick.png";
const BACKGROUND_ASPECT_RATIO = 1672 / 941;
const STAIR_ASPECT_RATIO = 222 / 424;
const STAIR_WIDTH_PERCENT = 9.2;
const STAIR_HEIGHT_PERCENT =
  STAIR_WIDTH_PERCENT * BACKGROUND_ASPECT_RATIO * STAIR_ASPECT_RATIO;
const BASE_TILE = { left: 46, top: 81 } as const;
// The idle sprite has 98 transparent rows below the soles.
const IDLE_FOOT_OFFSET = (1438 / 1536) * 100;

type StairTile = Readonly<{
  direction: InfiniteStairsDirection;
  left: number;
  top: number;
}>;

function getStepPositions(
  sequence: readonly InfiniteStairsDirection[],
): readonly StairTile[] {
  const startTile = {
    direction: "right",
    left: BASE_TILE.left,
    top: BASE_TILE.top,
  } satisfies StairTile;
  return sequence.reduce<StairTile[]>(
    (tilePositions, direction) => {
      const previousTile = tilePositions[tilePositions.length - 1] ?? startTile;
      const left =
        previousTile.left +
        (direction === "left" ? -STAIR_WIDTH_PERCENT : STAIR_WIDTH_PERCENT);
      const top = previousTile.top - STAIR_HEIGHT_PERCENT;

      return [...tilePositions, { direction, left, top }];
    },
    [startTile],
  );
}

export function InfiniteStairsGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  const { failed, progress, sequence, stepKey } = useInfiniteStairsGame();
  const positions = getStepPositions(sequence);
  const currentStep = positions[progress] ?? positions[0];
  const isIdle = failed || progress === 0;
  const playerSrc = isIdle ? IDLE_PLAYER_SRC : GOING_UP_PLAYER_SRC;
  const playerScaleX = !isIdle && currentStep.direction === "right" ? -1 : 1;

  return (
    <div
      aria-label={microgame.startPrompt}
      className="grid h-screen w-screen place-items-center overflow-hidden bg-black"
    >
      <div className="relative aspect-[1672/941] w-screen max-w-[calc(100vh*1672/941)] overflow-hidden bg-[#9bc4dd]">
        <Image
          alt=""
          className="pointer-events-none select-none object-cover"
          draggable={false}
          fill
          priority
          sizes="100vw"
          src={BACKGROUND_SRC}
          unoptimized
        />
        <div className="absolute inset-0 bg-white/10" />

        {positions.map((position, index) => {
          const isPassed = index < progress;
          const isCurrent = index === progress;

          return (
            <div
              aria-hidden="true"
              className={[
                "absolute z-10 aspect-[424/222] transition duration-150",
                isPassed ? "opacity-75" : "opacity-100",
                isCurrent && !failed
                  ? "drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]"
                  : "drop-shadow-[0_8px_8px_rgba(0,0,0,0.22)]",
              ].join(" ")}
              key={`${position.left}-${position.top}-${index}`}
              style={{
                left: `${position.left}%`,
                top: `${position.top}%`,
                width: `${STAIR_WIDTH_PERCENT}%`,
              }}
            >
              <Image
                alt=""
                className="select-none object-contain"
                draggable={false}
                fill
                priority
                sizes="204px"
                src={STAIR_SRC}
                unoptimized
              />
            </div>
          );
        })}

        <div
          className="absolute z-20 -translate-x-1/2 transition-[left,top] duration-120 ease-out"
          style={{
            left: `${currentStep.left + STAIR_WIDTH_PERCENT / 2}%`,
            top: `${currentStep.top}%`,
            width: isIdle ? "10.8%" : "11.2%",
            transform: `translateY(-${isIdle ? IDLE_FOOT_OFFSET : 100}%)`,
          }}
        >
          {failed ? (
            <div className="absolute -top-[24%] left-1/2 z-30 -translate-x-1/2 text-[clamp(3rem,8vmin,6rem)] font-black leading-none text-[#ffdf2e] drop-shadow-[3px_4px_0_rgba(0,0,0,0.8)]">
              !
            </div>
          ) : null}
          <div
            className={[
              "relative",
              isIdle ? "aspect-[1024/1536]" : "aspect-[788/1120]",
            ].join(" ")}
            key={failed ? "failed" : stepKey}
            style={{ transform: `scaleX(${playerScaleX})` }}
          >
            <div
              className={[
                "absolute inset-0 origin-bottom",
                !failed && stepKey > 0
                  ? "animate-[infinite-stairs-step_120ms_ease-out]"
                  : "",
              ].join(" ")}
            >
              <Image
                alt=""
                className="select-none object-contain drop-shadow-[0_8px_8px_rgba(0,0,0,0.28)]"
                draggable={false}
                fill
                priority
                sizes="160px"
                src={playerSrc}
                unoptimized
              />
            </div>
          </div>
        </div>

        <style>{`
          @keyframes infinite-stairs-step {
            0% { transform: scale(0.96); }
            45% { transform: translateY(-5%); }
            100% { transform: translateY(0) scale(1); }
          }
        `}</style>
      </div>
    </div>
  );
}
