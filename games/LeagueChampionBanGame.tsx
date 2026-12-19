"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import {
  LEAGUE_CHAMPIONS,
  useLeagueChampionBanGame,
} from "@/games/useLeagueChampionBanGame";
import styles from "./LeagueChampionBanGame.module.css";

// The last two rows in the artwork are slightly farther apart.
const COLUMN_CENTERS = [309, 393, 476, 560, 644, 728];
const ROW_CENTERS = [119, 198, 276, 355, 435];

export function LeagueChampionBanGame({
  microgame,
  beatsLeft,
}: Readonly<{ microgame: Microgame; beatsLeft: number }>) {
  const {
    banChampion,
    failByMissClick,
    hasFailed,
    selectedChampionId,
    targetChampion,
  } = useLeagueChampionBanGame();
  return (
    <div className="grid h-screen w-screen place-items-center overflow-hidden bg-black">
      <div className={styles.board} onPointerDown={failByMissClick}>
        <Image
          alt=""
          fill
          priority
          sizes="100vw"
          src={microgame.microscope.imageSrc}
          unoptimized
        />
        <div className={styles.header}>
          <div className={styles.title}>
            <span>
              {hasFailed
                ? "금지 실패"
                : selectedChampionId
                  ? "금지 완료"
                  : "금지할 챔피언"}
            </span>
            <strong>{targetChampion.nameKo}</strong>
          </div>
          <div className={styles.timer} aria-label={`남은 시간 ${beatsLeft}박`}>
            {beatsLeft}
          </div>
          <div
            className={styles.line}
            style={{ transform: `scaleX(${beatsLeft / microgame.beatCount})` }}
          />
        </div>
        {LEAGUE_CHAMPIONS.map((champion, index) => {
          const selected = selectedChampionId === champion.id;
          return (
            <button
              key={champion.id}
              type="button"
              className={styles.cell}
              style={{
                left: `${(COLUMN_CENTERS[index % COLUMN_CENTERS.length] / 1050) * 100}%`,
                top: `${(ROW_CENTERS[Math.floor(index / COLUMN_CENTERS.length)] / 591) * 100}%`,
              }}
              aria-label={`${champion.nameKo} 밴`}
              aria-pressed={selected}
              disabled={hasFailed || selectedChampionId !== null}
              onPointerDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                banChampion(champion);
              }}
            >
              <span className={styles.portrait}>
                {selected && (
                  <svg
                    viewBox="0 0 50 50"
                    fill="none"
                    stroke="#ff5555"
                    strokeWidth="4"
                    aria-hidden="true"
                  >
                    <circle cx="25" cy="25" r="19" />
                    <path d="M12 12L38 38" />
                  </svg>
                )}
              </span>
              <span className={styles.name}>{champion.nameKo}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
