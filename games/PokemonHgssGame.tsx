"use client";

import { slotPosition, usePokemonHgssGame } from "./usePokemonHgssGame";
import styles from "./PokemonHgssGame.module.css";

function position(slot: number) {
  const { x, y } = slotPosition(slot);
  return { left: `${(x / 256) * 100}%`, top: `${(y / 192) * 100}%` };
}

export function PokemonHgssGame({ isActive }: Readonly<{ isActive: boolean }>) {
  const { board, undo, canUndo, complete, pieces, drag, hover } =
    usePokemonHgssGame(isActive);
  return (
    <div className={styles.scene}>
      <div className={styles.board} ref={board}>
        <canvas className={styles.base} width={256} height={192} />
        <button
          type="button"
          className={styles.undo}
          disabled={!canUndo}
          onClick={undo}
        >
          ↶ 되돌리기
        </button>
        {pieces.map(
          (piece) =>
            !pieces.some((tile) => tile.slot === piece.home) && (
              <div
                key={piece.home}
                className={styles.socket}
                data-socket={piece.home}
                data-hover={hover === piece.home}
                style={position(piece.home)}
              />
            ),
        )}
        {pieces.map((piece) => {
          const held = drag?.home === piece.home;
          return (
            <button
              key={piece.home}
              type="button"
              className={styles.tile}
              aria-label={complete ? "맞춘 석판" : "석판 조각"}
              disabled={complete}
              data-tile={piece.home}
              data-held={held}
              data-target={hover === piece.slot}
              style={{
                ...position(piece.slot),
                translate: held
                  ? `${drag.offset.x * 100}% ${drag.offset.y * 100}%`
                  : undefined,
              }}
            >
              <canvas
                data-home={piece.home}
                width={32}
                height={32}
                style={{ rotate: `${piece.turns * 90}deg` }}
              />
            </button>
          );
        })}
        <div className={styles.hint}>
          {complete ? "석판 완성!" : "드래그로 이동　·　클릭으로 회전"}
        </div>
      </div>
    </div>
  );
}
