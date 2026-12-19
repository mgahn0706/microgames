"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import { useNanaimoGame } from "@/games/useNanaimoGame";

const ASSET_BASE = "/games/nana-imo";
const BACKGROUND_SRC = `${ASSET_BASE}/images/background.webp`;
const BOSS_BULLET_SRC = `${ASSET_BASE}/images/boss-bullet.png`;
const BOSS_SRC = `${ASSET_BASE}/images/boss.webp`;
const PLAYER_SRC = `${ASSET_BASE}/images/player.webp`;

export function NanaimoGame({
  beatDurationMs,
  isActive,
  microgame,
}: Readonly<{
  beatDurationMs: number;
  isActive: boolean;
  microgame: Microgame;
}>) {
  const {
    bossHit,
    bullets,
    elapsedProgress,
    failureStartedAt,
    hasFailed,
    hitFlashMs,
    player,
    shots,
  } = useNanaimoGame({
    beatCount: microgame.beatCount,
    beatDurationMs,
    isActive,
  });
  const playerWasHit = failureStartedAt !== null;

  return (
    <div className="grid h-screen w-screen place-items-center overflow-hidden bg-[#10250d]">
      <div className="relative aspect-[1672/941] w-screen max-w-[calc(100vh*1672/941)] select-none overflow-hidden">
        <Image
          alt=""
          className="pointer-events-none select-none object-cover"
          draggable={false}
          fill
          priority
          sizes="100vw"
          src={BACKGROUND_SRC}
          unoptimized
        />

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(16,10,38,0.4))]" />
        <div
          aria-hidden="true"
          className={[
            "absolute z-10 aspect-[1536/1024] -translate-x-1/2 -translate-y-1/2 transition-[filter,transform] duration-100",
            bossHit
              ? "drop-shadow-[0_0_24px_rgba(96,165,250,0.84)]"
              : "drop-shadow-[0_12px_22px_rgba(0,0,0,0.42)]",
            hitFlashMs > 0 ? "scale-105 brightness-125" : "",
          ].join(" ")}
          style={{
            height: "114%",
            left: "82%",
            top: "50%",
          }}
        >
          <Image
            alt=""
            className="object-contain"
            draggable={false}
            fill
            priority
            sizes="420px"
            style={{
              clipPath:
                "polygon(32% 31%, 39% 26%, 45% 13%, 51% 10%, 65% 10%, 78% 21%, 86% 64%, 81% 85%, 70% 89%, 69% 96%, 49% 96%, 48% 86%, 31% 72%)",
            }}
            src={BOSS_SRC}
            unoptimized
          />
        </div>

        {shots.map((shot) => (
          <div
            aria-hidden="true"
            className="absolute z-30 h-[1.2%] w-[4.2%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan-400/10 via-cyan-200 to-white shadow-[0_0_9px_#36efff]"
            key={shot.id}
            style={{ left: `${shot.x}%`, top: `${shot.y}%` }}
          />
        ))}

        {bullets.map((bullet) => (
          <div
            aria-hidden="true"
            className="absolute z-20 aspect-[178/84] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500 shadow-[0_0_0_1px_#9a3011,0_0_7px_2px_#ff752b]"
            key={bullet.id}
            style={{
              left: `${bullet.x}%`,
              top: `${bullet.y}%`,
              transform: `rotate(${bullet.rotationDeg}deg)`,
              width: `${bullet.radius * 3.2}%`,
            }}
          >
            <Image
              alt=""
              className="object-contain"
              draggable={false}
              fill
              priority
              sizes="120px"
              src={BOSS_BULLET_SRC}
              unoptimized
            />
          </div>
        ))}

        <div
          aria-hidden="true"
          className={[
            "absolute z-40 aspect-[2850/1970] transition-[filter] duration-100",
            playerWasHit
              ? "animate-[nanaimo-player-hit-fall_760ms_ease-in_forwards] drop-shadow-[0_0_24px_rgba(248,113,113,0.9)]"
              : hasFailed
                ? "grayscale brightness-75"
                : "drop-shadow-[0_3px_3px_#301429] drop-shadow-[0_0_5px_#fff6ab]",
          ].join(" ")}
          style={{
            transform: "translate(-50%, -50%)",
            left: `${player.x}%`,
            top: `${player.y}%`,
            width: "9.2%",
          }}
        >
          <Image
            alt=""
            className="object-contain"
            draggable={false}
            fill
            priority
            sizes="220px"
            src={PLAYER_SRC}
            unoptimized
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[4%] z-50 flex -translate-x-1/2 items-center gap-[1vw] rounded-full border-2 border-[#ffda85] bg-[#321e2b]/95 px-[1.3vw] py-[0.6vh] text-[clamp(11px,1.5vw,24px)] font-black whitespace-nowrap text-[#fff2c6] shadow-[0_3px_0_#52291a,0_5px_10px_#21091570]"
        >
          <span className={bossHit ? "text-lime-300" : "text-amber-200"}>
            {bossHit ? "✓ 명중" : "보스 맞히기"}
          </span>
          <div className="relative h-[1.4vh] w-[17vw] overflow-hidden rounded-full bg-[#110f20] ring-1 ring-[#976936]">
            <div
              className="absolute inset-0 origin-left rounded-full bg-gradient-to-b from-[#fff987] to-[#fc9827]"
              style={{ transform: `scaleX(${elapsedProgress})` }}
            />
          </div>
          <span className={bossHit ? "text-white" : "text-[#d1bca3]"}>
            끝까지 피하기
          </span>
        </div>
      </div>
    </div>
  );
}
