"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import type { BearNumber } from "@/games/useMinigameExGame";
import { useMinigameExGame } from "@/games/useMinigameExGame";

const BACKGROUND_SRC = "/games/minigame-ex/images/background.webp";
const EATING_BEAR_SRC = "/games/minigame-ex/images/eating-bear.webp";
const IDLE_BEAR_SRC = "/games/minigame-ex/images/idle-bear.webp";
const bears = [1, 2, 3] as const satisfies readonly BearNumber[];
// Anchor the visible paws, excluding the different transparent margins of each pose.
const poses = {
  idle: { src: IDLE_BEAR_SRC, x: 777, feet: 741, height: 512 },
  eating: { src: EATING_BEAR_SRC, x: 772, feet: 828, height: 641 },
};

export function MinigameExGame({
  microgame,
  isActive,
  beatDurationMs,
}: Readonly<{
  microgame: Microgame;
  isActive: boolean;
  beatDurationMs: number;
}>) {
  const {
    activeEatingBears,
    counts,
    correctBear,

    isChoosing,
    wrongBear,
  } = useMinigameExGame(isActive, beatDurationMs, microgame.beatCount);

  return (
    <div className="grid h-screen w-screen place-items-center overflow-hidden bg-[#203412]">
      <div className="relative aspect-[1672/941] w-[min(100vw,177.683vh)] overflow-hidden [container-type:inline-size]">
        <Image
          alt=""
          fill
          priority
          sizes="100vw"
          src={BACKGROUND_SRC}
          unoptimized
        />
        {isChoosing && (
          <div className="absolute top-[9%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[1cqw] border-[0.35cqw] border-[#482315] bg-[#ffd489] px-[3cqw] py-[0.8cqw] text-[3cqw] font-black text-[#492517] shadow-[inset_0_0.35cqw_#fff2bb,inset_0_-0.4cqw_#dc873d,0_0.5cqw_#34160988]">
            {correctBear
              ? `정답은 ${correctBear}번 곰!`
              : "가장 많이 먹은 곰은?"}
          </div>
        )}
        {bears.map((number) => {
          const eating = activeEatingBears.includes(number);
          const pose = eating ? poses.eating : poses.idle;
          const correct = correctBear === number;
          const wrong = wrongBear === number;
          return (
            <div
              key={number}
              aria-label={`${number}번 곰`}
              className="absolute top-[72%] w-[22%] -translate-x-1/2"
              style={{ left: `${50 + (number - 2) * 24}%` }}
            >
              {correctBear && (
                <span
                  className={`absolute bottom-[22cqw] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-[0.3cqw] border-[#482315] px-[1.6cqw] py-[0.25cqw] text-[2.5cqw] font-black text-[#482315] shadow-[0_0.3cqw_#34160988] ${correct ? "bg-[#b9e57a]" : "bg-[#fff2c5]"}`}
                >
                  {counts[number - 1]}개
                </span>
              )}
              <div className="absolute bottom-0 h-[21cqw] w-full overflow-hidden">
                <div
                  className="absolute left-1/2 bottom-0 aspect-[3/2]"
                  style={{
                    width: `${((eating ? 20 : 19) * 1536) / pose.height}cqw`,
                    transform: `translate(${(-100 * pose.x) / 1536}%,${100 * (1 - pose.feet / 1024)}%)`,
                  }}
                >
                  <Image alt="" fill sizes="55vw" src={pose.src} unoptimized />
                </div>
              </div>
              <span
                className={`absolute left-1/2 top-[1cqw] grid size-[5.4cqw] -translate-x-1/2 place-items-center rounded-[1.2cqw] border-[0.35cqw] border-[#452319] text-[3.4cqw] font-black leading-none shadow-[inset_0_0.32cqw_#ffffff66,0_0.4cqw_#512614] ${correct ? "bg-[#b9e57a] text-[#253717]" : wrong ? "bg-[#c74227] text-white" : isChoosing && !correctBear ? "bg-[#ffdf66] text-[#49200b]" : "bg-[#884326] text-[#fff2c5]"}`}
              >
                {number}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
