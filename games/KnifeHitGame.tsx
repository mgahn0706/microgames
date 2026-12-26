"use client";

import styles from "./KnifeHitGame.module.css";
import {
  centerY,
  embeddedY,
  goal,
  knifeHeight,
  readyY,
  useKnifeHitGame,
} from "./useKnifeHitGame";

function Knife({ y }: { y: number }) {
  return (
    <image
      href="/games/knife-hit/images/knife.png"
      x="-17.5"
      y={y}
      width="35"
      height={knifeHeight}
    />
  );
}

function Log() {
  return (
    <>
      <circle r="110" fill="#683425" stroke="#321f23" strokeWidth="5" />
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${15 * i})`}
          d="M-11 -94L-10 -109L6 -111L12 -98Z"
          fill={i % 3 ? "#a7532c" : "#87402b"}
        />
      ))}
      <circle r="96" fill="#ffbe65" stroke="#572823" strokeWidth="5" />
      <circle r="89" fill="#e99342" stroke="#ffd889" strokeWidth="4" />
      {[76, 63, 48, 37, 23, 12].map((r, i) => (
        <ellipse
          key={r}
          cx={i - 5}
          cy={i * 1.5}
          rx={r}
          ry={r - 3}
          stroke="#bd622e"
          strokeWidth="3"
          fill="none"
          opacity=".78"
        />
      ))}
      <path
        fill="#713722"
        d="M-89 -36L-51 -18L-67 -32L-60 -34L-82 -47ZM68 68L42 31L49 54L43 53L57 78ZM16 -95L8 -66L24 -93Z"
      />
      <ellipse
        cx="43"
        cy="-40"
        rx="10"
        ry="6"
        fill="#ad5528"
        stroke="#ffc268"
        strokeWidth="3"
        transform="rotate(30 43 -40)"
      />
    </>
  );
}

function Splinters() {
  return (
    <g transform={`translate(240 ${centerY + 110})`}>
      <g className={styles.flash}>
        <path
          fill="#fff7b7"
          d="M-60 -9L-13 -12L-22 -37L0 -13L25 -34L16 -9L64 -4L17 4L32 24L0 12L-35 28L-16 4Z"
        />
      </g>
      {[-158, -136, -115, -62, -44, -18, 15, 38, 140, 161].map((angle, i) => (
        <g
          key={angle}
          transform={`rotate(${angle}) scale(${0.64 + (i % 4) * 0.17})`}
        >
          <path
            className={styles.chip}
            fill={i % 2 ? "#ffdb82" : "#e68a3c"}
            d="M-9 -3L7 -5L12 1L-4 4Z"
          />
        </g>
      ))}
    </g>
  );
}
export function KnifeHitGame({
  isActive,
  beatDurationMs,
}: Readonly<{ isActive: boolean; beatDurationMs: number }>) {
  const { rotation, knives, hits, tip, bounce } = useKnifeHitGame(
    isActive,
    beatDurationMs,
  );
  return (
    <div className="grid h-dvh w-screen place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_32%,#287576,#102c40_65%,#08192d)]">
      <svg
        viewBox="0 0 480 640"
        className="h-dvh w-full"
        aria-label="스페이스바로 칼 세 자루를 겹치지 않게 꽂기"
      >
        <g key={hits} className={hits ? styles.kick : undefined}>
          <g transform={`translate(240 ${centerY}) rotate(${rotation})`}>
            {knives.map((angle) => (
              <g key={angle} transform={`rotate(${angle})`}>
                <Knife y={embeddedY - centerY} />
              </g>
            ))}
            <Log />
          </g>
        </g>
        {hits > 0 && <Splinters key={`burst-${hits}`} />}
        <g transform="translate(240 0)">
          {tip < readyY && bounce === null && (
            <path
              transform={`translate(0 ${tip})`}
              fill="#ccffff"
              opacity=".68"
              d="M-15 38l4 22 -3 67z M14 12l3 31 -4 56z M-4 91h8L0 173Z"
            />
          )}
          {hits < goal && bounce === null && <Knife y={tip} />}
          {bounce !== null && (
            <>
              <g
                transform={`translate(${-215 * bounce} ${tip + knifeHeight / 2 - 260 * bounce + 720 * bounce * bounce}) rotate(${-525 * bounce})`}
              >
                <Knife y={-knifeHeight / 2} />
              </g>
              {bounce < 0.25 && (
                <g
                  transform={`translate(0 ${tip}) scale(${0.6 + bounce * 4})`}
                  opacity={1 - bounce * 4}
                >
                  <path
                    fill="#ffe275"
                    d="M-48 -8L-11 -10L-15 -36L4 -13L27 -29L15 -6L51 2L12 7L22 30L0 14L-24 31L-12 6Z"
                  />
                  <circle r="12" fill="white" />
                </g>
              )}
            </>
          )}
          {Array.from({ length: goal }, (_, i) => (
            <rect
              key={i}
              x="-190"
              y={590 - i * 19}
              width="26"
              height="9"
              rx="4.5"
              fill={i < hits ? "#98ffac" : "#0b2434"}
              stroke={i < hits ? "#ceffda" : "#67939c"}
              strokeWidth="2"
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
