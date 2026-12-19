"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import {
  type PokemonCard,
  usePokemonTcgPocketGame,
} from "@/games/usePokemonTcgPocketGame";
import styles from "./PokemonTcgPocketGame.module.css";

function CardImage({ card }: Readonly<{ card: PokemonCard }>) {
  return (
    <Image
      alt={`${card.label} 타입 카드`}
      className="pointer-events-none object-contain"
      draggable={false}
      fill
      priority
      sizes="220px"
      src={card.imageSrc}
      unoptimized
    />
  );
}

export function PokemonTcgPocketGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  const {
    cards,
    containerRef,
    drag,
    handlePointerCancel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    placedCard,
    target,
  } = usePokemonTcgPocketGame();
  return (
    <div
      aria-label={microgame.startPrompt}
      className={styles.table}
      onPointerCancel={handlePointerCancel}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      ref={containerRef}
    >
      <div className={styles.mat} aria-hidden="true">
        <div className={styles.ring} />
        <div className={styles.opponent}>
          {[-2, -1, 0, 1, 2].map((i) => (
            <div
              key={i}
              className={styles.sleeve}
              style={{
                rotate: `${-i * 6}deg`,
                translate: `0 ${-i * i * 0.65}vh`,
              }}
            />
          ))}
        </div>
        <div className={`${styles.sleeve} ${styles.deck}`} />
        <div className={`${styles.sleeve} ${styles.deck} ${styles.rival}`} />
        <div className={styles.bench}>
          {[1, 2, 3].map((n) => (
            <div key={n} />
          ))}
        </div>
      </div>
      <div className={styles.prompt}>
        <span
          aria-hidden="true"
          className={styles.energy}
          style={{
            backgroundImage: `url("${target.imageSrc}")`,
            backgroundColor: target.color,
          }}
        />
        <strong>{target.label} 타입</strong>을 배틀필드에 내세요
      </div>
      <div
        className={styles.slot}
        data-card-slot="active"
        data-dragging={!!drag}
      >
        {placedCard ? (
          <div
            className={styles.placed}
            data-correct={placedCard.id === target.id}
          >
            <CardImage card={placedCard} />
          </div>
        ) : (
          <>
            <svg
              viewBox="0 0 48 48"
              width="35%"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M24 6v28m-11-11 11 11 11-11M9 42h30" />
            </svg>
            배틀필드
          </>
        )}
      </div>
      <div className={styles.hand}>
        {cards.map((card, index) => {
          const offset = index - (cards.length - 1) / 2;
          return (
            <button
              key={card.id}
              type="button"
              aria-label={`${card.label} 타입 카드 내기`}
              className={styles.card}
              disabled={!!placedCard}
              style={{
                rotate: `${offset * 5}deg`,
                translate: `0 ${offset * offset * 0.45}vh`,
                visibility:
                  placedCard === card || drag?.card === card
                    ? "hidden"
                    : "visible",
              }}
              onPointerDown={(event) => handlePointerDown(event, card)}
            >
              <span style={{ animationDelay: `${index * 38}ms` }}>
                <CardImage card={card} />
              </span>
            </button>
          );
        })}
      </div>
      {drag && (
        <div className={styles.lifted} style={{ left: drag.x, top: drag.y }}>
          <CardImage card={drag.card} />
        </div>
      )}
    </div>
  );
}
