"use client";

import {
  isPlaced,
  slotPosition,
  tileSize,
  usePokemonHgssGame,
} from "./usePokemonHgssGame";
import styles from "./PokemonHgssGame.module.css";

function position(slot: number) {
  const { x, y } = slotPosition(slot);
  return { left: `${(x / 256) * 100}%`, top: `${(y / 192) * 100}%` };
}

export function PokemonHgssGame({ isActive }: Readonly<{ isActive: boolean }>) {
  const {
    board,
    undo,
    canUndo,
    complete,
    pieces,
    drag,
    hover,
    begin,
    move,
    finish,
  } = usePokemonHgssGame(isActive);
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
            piece.slot !== piece.home && (
              <div
                key={piece.home}
                className={styles.socket}
                data-hover={hover === piece.home}
                style={position(piece.home)}
              />
            ),
        )}
        {pieces.map((piece) => {
          const held = drag?.home === piece.home;
          const locked = isPlaced(piece);
          return (
            <button
              key={piece.home}
              type="button"
              className={styles.tile}
              aria-label={locked ? "맞춘 석판" : "석판 조각"}
              disabled={locked}
              data-held={held}
              data-rotate={!locked && piece.slot === piece.home}
              style={{
                ...position(piece.slot),
                translate: held
                  ? `${(drag.offset.x / tileSize) * 100}% ${(drag.offset.y / tileSize) * 100}%`
                  : undefined,
              }}
              onPointerDown={(e) => begin(e, piece)}
              onPointerMove={move}
              onPointerUp={finish}
              onPointerCancel={finish}
              onLostPointerCapture={finish}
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
          {complete
            ? "석판 완성!"
            : pieces.some(
                  (piece) => piece.slot === piece.home && !isPlaced(piece),
                )
              ? "↻ 표시를 눌러 돌리세요"
              : "드래그로 이동　·　클릭으로 회전"}
        </div>
      </div>
    </div>
  );
}
