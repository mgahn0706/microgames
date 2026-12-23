"use client";

import { SUDOKU_DIGITS, useSudokuGame } from "@/games/useSudokuGame";
import styles from "./Puzzle.module.css";

export function SudokuGame() {
  const { cells, selection, choose, solved } = useSudokuGame();
  return (
    <div className={`${styles.desk} ${styles.sudoku}`}>
      <section className={styles.page}>
        <h2>
          {solved
            ? "정답!"
            : selection !== null
              ? "아쉬워요!"
              : "빈칸에 들어갈 숫자는?"}
        </h2>
        <div className={styles.board}>
          {cells.map(({ value: cell, inBox, aligned }, index) => (
            <div
              key={index}
              data-highlight={inBox ? "box" : aligned ? "line" : undefined}
              className={cell === null ? styles.answer : undefined}
              data-state={
                cell === null && selection !== null
                  ? solved
                    ? "correct"
                    : "wrong"
                  : undefined
              }
            >
              {cell ?? selection ?? "?"}
            </div>
          ))}
        </div>
        <div className={styles.keys}>
          {SUDOKU_DIGITS.map((digit) => (
            <button
              type="button"
              key={digit}
              disabled={selection !== null}
              onClick={() => choose(digit)}
            >
              {digit}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
