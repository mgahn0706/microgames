"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { Microgame } from "@/data/microgames";
import { useRhythmStarGame } from "@/games/useRhythmStarGame";
import styles from "./RhythmStarGame.module.css";

const FALL_BEATS = 3.25;
const TARGET_PERCENT = 86.5;
const LANE_COLORS = [
  "#ff729e",
  "#ffaf49",
  "#ffe357",
  "#a0ef62",
  "#50edcb",
  "#50dfff",
  "#729dff",
  "#b18bff",
  "#ef87ff",
  "#ff729e",
];

export function RhythmStarGame({
  beatDurationMs,
  isActive,
  microgame,
}: Readonly<{
  beatDurationMs: number;
  isActive: boolean;
  microgame: Microgame;
}>) {
  const { activeLaneIndex, elapsedBeats, feedback, keys, notes } =
    useRhythmStarGame({
      beatCount: microgame.beatCount,
      beatDurationMs,
      isActive,
    });
  const hitCount = notes.filter((note) => note.status === "hit").length;
  return (
    <div className={styles.stage}>
      <div className={styles.cabinet}>
        <Image
          alt=""
          draggable={false}
          fill
          priority
          sizes="100vw"
          src="/games/rhythm-star/images/background.webp"
          unoptimized
        />
        <div className={styles.track}>
          <div className={styles.line} />
          {keys.map((key, index) => (
            <div
              key={key}
              className={styles.lane}
              data-active={activeLaneIndex === index}
              style={{ "--tone": LANE_COLORS[index] } as CSSProperties}
            >
              <div className={styles.key}>{key}</div>
              {notes.map((note) => {
                if (note.laneIndex !== index) return null;
                const progress =
                  1 - (note.targetBeat - elapsedBeats) / FALL_BEATS;
                if (progress < 0 || note.status === "missed") return null;
                if (note.status === "hit")
                  return (
                    <span key={note.id} className={styles.spark}>
                      ✦
                    </span>
                  );
                return (
                  <div
                    key={note.id}
                    className={styles.note}
                    style={{
                      top: Math.min(progress * TARGET_PERCENT, 100) + "%",
                    }}
                  >
                    {key}
                  </div>
                );
              })}
            </div>
          ))}
          {feedback && (
            <div
              key={feedback.id}
              className={styles.feedback}
              data-miss={feedback.judgement === "miss"}
            >
              {feedback.judgement.toUpperCase()}
            </div>
          )}
        </div>
        <div
          className={styles.display}
          aria-label={`${notes.length}개 중 ${hitCount}개 성공`}
        >
          <div className={styles.stars} aria-hidden="true">
            {notes.map((note) => (
              <span key={note.id} data-status={note.status}>
                ★
              </span>
            ))}
          </div>
          <span>
            {hitCount} / {notes.length}
          </span>
        </div>
      </div>
    </div>
  );
}
