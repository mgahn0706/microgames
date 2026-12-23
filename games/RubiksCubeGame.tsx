"use client";

import { faces, isHandle, positions, pitch, yaw, solved } from "./rubiksCube";
import { useRubiksCubeGame } from "./useRubiksCubeGame";
import styles from "./RubiksCubeGame.module.css";

export function RubiksCubeGame({
  isActive,
  beatDurationMs,
}: Readonly<{ isActive: boolean; beatDurationMs: number }>) {
  const { cube, solution, turn, begin, move, end } = useRubiksCubeGame(
    isActive,
    beatDurationMs,
  );
  const complete = solved(cube);
  const stickers = new Map(
    cube.map((s) => [`${s.position}:${s.normal}`, s.color]),
  );
  return (
    <div className={styles.scene} data-solved={complete}>
      <div className={styles.shadow} />
      <div
        className={styles.cube}
        style={{ transform: `rotateX(${pitch}deg) rotateY(${yaw}deg)` }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        aria-label="빛나는 한 줄을 드래그해서 큐브를 맞추세요"
      >
        {positions.map((position) => {
          const rotation =
            turn && position[turn.axis] === turn.layer
              ? `rotate${"XYZ"[turn.axis]}(${turn.angle}deg)`
              : "";
          return (
            <div
              key={position.join()}
              className={styles.piece}
              style={{
                transform: `${rotation} translate3d(${position[0] * 100}%,${position[1] * 100}%,${position[2]}em)`,
              }}
            >
              {faces.map(({ normal, transform }) => {
                const color = stickers.get(`${position}:${normal}`);
                const handle =
                  !complete && isHandle(position, normal, solution);
                return (
                  <div
                    key={normal.join()}
                    className={styles.face}
                    style={{ transform: `${transform} translateZ(.498em)` }}
                    data-handle={
                      handle
                        ? solution.axis === 1
                          ? "horizontal"
                          : "vertical"
                        : undefined
                    }
                    onPointerDown={handle ? begin : undefined}
                  >
                    {color && (
                      <div
                        className={styles.sticker}
                        style={{ backgroundColor: color }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
