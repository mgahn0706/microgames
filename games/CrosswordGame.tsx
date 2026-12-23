"use client";

import type { Microgame } from "@/data/microgames";
import { useCrosswordGame } from "@/games/useCrosswordGame";

import styles from "./Puzzle.module.css";

function Clue({ horizontal, word }: { horizontal: boolean; word: string }) {
  return (
    <div className={horizontal ? styles.across : styles.down}>
      <strong>{horizontal ? "가로 →" : "세로 ↓"}</strong>
      {Array.from(word).map((letter, index) => (
        <span key={index}>{letter === "□" ? "?" : letter}</span>
      ))}
    </div>
  );
}

export function CrosswordGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  void microgame;

  const {
    grid,
    horizontalClue,
    inputHandlers,
    inputRef,
    isMistake,
    isSolved,
    verticalClue,
  } = useCrosswordGame();

  return (
    <div className={styles.desk}>
      <section className={styles.page}>
        <h2>{isSolved ? "정답!" : "겹치는 한 글자는?"}</h2>
        <div className={styles.board}>
          {grid.flatMap((row, r) => {
            const horizontal = row.some((cell) => cell.isAnswer);
            return row.map((cell, col) => (
              <div
                key={r * 4 + col}
                className={
                  !cell.isFilled
                    ? styles.block
                    : cell.isAnswer
                      ? styles.answer
                      : horizontal
                        ? styles.across
                        : styles.down
                }
                data-state={
                  cell.isAnswer
                    ? isSolved
                      ? "correct"
                      : isMistake
                        ? "wrong"
                        : undefined
                    : undefined
                }
              >
                {cell.isAnswer ? (
                  <input
                    ref={inputRef}
                    aria-label="십자말풀이 빈칸"
                    autoCapitalize="off"
                    autoComplete="off"
                    autoFocus
                    inputMode="text"
                    lang="ko"
                    placeholder="?"
                    spellCheck={false}
                    type="text"
                    {...inputHandlers}
                  />
                ) : (
                  cell.character
                )}
              </div>
            ));
          })}
        </div>
        <div className={styles.clues}>
          <Clue horizontal word={horizontalClue} />
          <Clue horizontal={false} word={verticalClue} />
        </div>
      </section>
    </div>
  );
}
