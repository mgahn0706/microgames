"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { Microgame } from "@/data/microgames";
import { useRhythmHeroGame } from "@/games/useRhythmHeroGame";

import styles from "./RhythmHeroGame.module.css";

const SEGMENTS = 13;

function Meter({ gauge }: { gauge: number }) {
  return (
    <div className={styles.meter} aria-hidden="true">
      {Array.from({ length: SEGMENTS }, (_, index) => {
        const fraction = Math.max(
          0,
          Math.min(1, (gauge * SEGMENTS) / 100 - index),
        );
        return (
          <div key={index}>
            <span
              style={{
                transform: `scaleY(${fraction})`,
                backgroundColor: `hsl(${5 + index * 4} 100% 55%)`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

export function RhythmHeroGame({
  beatDurationMs,
  isActive,
  microgame,
}: Readonly<{
  beatDurationMs: number;
  isActive: boolean;
  microgame: Microgame;
}>) {
  const {
    gauge,
    pulse,
    handlePointerCancel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    isDragging,
    spinnerRotation,
    discRef,
  } = useRhythmHeroGame({ beatDurationMs, isActive });

  return (
    <div className={styles.screen}>
      <div
        className={styles.stage}
        data-active={isDragging}
        style={{ "--pulse": Math.abs(pulse) } as CSSProperties}
        data-beat={pulse > 0 ? "kick" : pulse < 0 ? "snare" : undefined}
      >
        <Meter gauge={gauge} />
        <div className={styles.field}>
          <div
            className={styles.disc}
            onPointerCancel={handlePointerCancel}
            onLostPointerCapture={handlePointerCancel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            ref={discRef}
          >
            <div
              className={styles.rotor}
              style={{ transform: `rotate(${spinnerRotation}deg)` }}
            >
              <Image
                alt=""
                draggable={false}
                fill
                priority
                sizes="90vh"
                src={microgame.microscope.imageSrc}
                unoptimized
              />
            </div>
            <div className={styles.hub} />
            {!isDragging && gauge === 0 && (
              <svg
                className={styles.guide}
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                {[0, 180].map((angle) => (
                  <g key={angle} transform={`rotate(${angle} 50 50)`}>
                    <path
                      d="M 9 40 A 42 42 0 0 1 81 22"
                      fill="none"
                      stroke="white"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path d="M 76 24 L 85 28 L 83 18 Z" fill="white" />
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>
        <Meter gauge={gauge} />
      </div>
    </div>
  );
}
