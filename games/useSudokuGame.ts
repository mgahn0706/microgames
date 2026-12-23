"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MICROGAME_CLEAR_EVENT } from "@/hooks/useMicrogameInput";

const BOX_SIZE = 3;
const SIDE = BOX_SIZE ** 2;
export const SUDOKU_DIGITS = Array.from({ length: SIDE }, (_, i) => i + 1);

function boxIndex(index: number) {
  return (
    Math.floor(index / (SIDE * BOX_SIZE)) * BOX_SIZE +
    Math.floor((index % SIDE) / BOX_SIZE)
  );
}

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function shuffleNumbers(numbers: readonly number[]) {
  const shuffledNumbers = [...numbers];

  for (let index = shuffledNumbers.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const currentNumber = shuffledNumbers[index];
    const swapNumber = shuffledNumbers[swapIndex];

    shuffledNumbers[index] = swapNumber;
    shuffledNumbers[swapIndex] = currentNumber;
  }

  return shuffledNumbers;
}

// Shuffle whole bands and rows within each band to preserve every 3×3 box.
function shuffledAxis() {
  const offsets = [0, 1, 2];
  return shuffleNumbers(offsets).flatMap((band) =>
    shuffleNumbers(offsets).map((offset) => band * BOX_SIZE + offset),
  );
}

function createPuzzle() {
  const digits = shuffleNumbers(SUDOKU_DIGITS);
  const columns = shuffledAxis();
  const numbers = shuffledAxis().flatMap((row) => {
    const shift = (row % BOX_SIZE) * BOX_SIZE + Math.floor(row / BOX_SIZE);
    return columns.map((col) => digits[(shift + col) % SIDE]);
  });
  const missingIndex = Math.floor(Math.random() * numbers.length);
  return {
    answer: numbers[missingIndex],
    cells: numbers.map((value, index) =>
      index === missingIndex ? null : value,
    ),
    missingIndex,
  };
}

function parseNumberKey(event: KeyboardEvent) {
  if (/^[1-9]$/.test(event.key)) {
    return Number(event.key);
  }

  if (/^Numpad[1-9]$/.test(event.code)) {
    return Number(event.code.replace("Numpad", ""));
  }

  return null;
}

export function useSudokuGame() {
  const [puzzle] = useState(createPuzzle);
  const [selection, setSelection] = useState<number | null>(null);
  const answered = useRef(false);
  const choose = useCallback(
    (value: number) => {
      if (answered.current) return;
      answered.current = true;
      setSelection(value);
      if (value === puzzle.answer) dispatchClear();
    },
    [puzzle.answer],
  );
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const value = parseNumberKey(event);
      if (value === null) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      choose(value);
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [choose]);
  return {
    cells: puzzle.cells.map((value, index) => ({
      value,
      inBox: boxIndex(index) === boxIndex(puzzle.missingIndex),
      aligned:
        index % SIDE === puzzle.missingIndex % SIDE ||
        Math.floor(index / SIDE) === Math.floor(puzzle.missingIndex / SIDE),
    })),
    selection,
    choose,
    solved: selection === puzzle.answer,
  };
}
