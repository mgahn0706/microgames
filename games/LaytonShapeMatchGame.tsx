"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import { useLaytonShapeMatchGame } from "@/games/useLaytonShapeMatchGame";

// Centers of the four printed numbers on the 1600 × 900 puzzle sheets.
const answers = [1, 2, 3, 4] as const;

export function LaytonShapeMatchGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  void microgame;

  const { chooseAnswer, hasCleared, hasFailed, lastWrongAnswer, puzzle } =
    useLaytonShapeMatchGame();

  return (
    <div className="grid h-screen w-screen place-items-center overflow-hidden bg-[#30261d]">
      <div className="relative aspect-video w-[min(100vw,177.777vh)]">
        <Image
          alt=""
          fill
          priority
          sizes="100vw"
          src={puzzle.src}
          unoptimized
        />
        {answers.map((answer, index) => {
          const wrong = lastWrongAnswer === answer;
          const correct = (hasFailed || hasCleared) && puzzle.answer === answer;
          return (
            <button
              key={answer}
              aria-label={`${answer}번 선택`}
              className="absolute top-[61%] h-[27.5%] w-[16%] -translate-x-1/2 cursor-pointer rounded-xl focus-visible:outline-[#865336]"
              disabled={hasFailed || hasCleared}
              onClick={() => chooseAnswer(answer)}
              style={{ left: `${(395 + 290 * index) / 16}%` }}
              type="button"
            >
              {(wrong || correct) && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  className="absolute left-1/2 top-[86.5%] w-[31%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
                  fill="none"
                  stroke={wrong ? "#a12c1d" : "#416340"}
                  strokeWidth="6"
                  strokeLinecap="round"
                >
                  {wrong ? (
                    <path d="M10 12L90 88M91 10L9 90" />
                  ) : (
                    <path d="M78 15C36 -9 2 20 5 57S53 106 81 83S95 12 48 7" />
                  )}
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
