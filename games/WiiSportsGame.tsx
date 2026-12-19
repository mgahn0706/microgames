"use client";

import Image from "next/image";
import type { Microgame } from "@/data/microgames";
import { useWiiSportsGame } from "@/games/useWiiSportsGame";

function ButtonMarker({
  button,
  pressed,
}: Readonly<{ button: "A" | "B"; pressed: boolean }>) {
  const isA = button === "A";
  return (
    <g transform={isA ? "translate(992.5 503)" : "translate(944 636)"}>
      <g
        className="transition-transform duration-100 motion-reduce:transition-none"
        style={{ transform: pressed ? "scale(1.22)" : "scale(1)" }}
      >
        <path
          d="M-5 27 0 43 5 27 A28 28 0 1 0 -5 27Z"
          transform={isA ? undefined : "rotate(-137)"}
          fill={pressed ? "#101010" : "white"}
          stroke={pressed ? "white" : "#151515"}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {isA ? (
          <circle r="15" fill="white" stroke="#101010" strokeWidth="2.5" />
        ) : (
          <path
            d="M-13 -15H13V15Q0 11 -13 15Z M-13 10Q0 6 13 10"
            fill="white"
            stroke="#101010"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        <text
          textAnchor="middle"
          y={isA ? 7 : 5}
          fontFamily="Arial,sans-serif"
          fontSize="21"
          fontWeight="bold"
          fill="#111"
        >
          {button}
        </text>
      </g>
    </g>
  );
}

export function WiiSportsGame({
  microgame,
}: Readonly<{ microgame: Microgame }>) {
  const { isHoldingA, isHoldingB } = useWiiSportsGame();

  return (
    <div className="relative grid h-screen w-screen place-items-center overflow-hidden bg-black">
      <div className="relative aspect-[1672/941] w-screen max-w-[calc(100vh*1672/941)]">
        <Image
          alt=""
          fill
          priority
          sizes="100vw"
          src={microgame.microscope.imageSrc}
          unoptimized
        />
        {/* Coordinates follow the controller and strap on the fixed title screen. */}
        <svg
          className="pointer-events-none absolute inset-0 size-full"
          viewBox="0 0 1360 765.43"
          role="img"
          aria-label={microgame.startPrompt}
        >
          <defs>
            <clipPath id="wii-stripes">
              <path
                clipRule="evenodd"
                d="M0 0H1360V766H0Z M915 550H1143V595L1151 598 1165 606 1187 612 1192 611 1216 616C1266 613 1325 589 1327 619L1325 636H1200L1160 623 1143 614 1136 606 1104 606 1075 606H915Z"
              />
            </clipPath>
          </defs>
          <g clipPath="url(#wii-stripes)" fill="none" strokeWidth="20.5">
            <path
              className="transition-opacity duration-100"
              opacity={isHoldingA ? 1 : 0}
              stroke="#ffa334"
              d="M0 599H889.58A107 107 0 0 0 1099.42 599H1360"
            />
            <path
              className="transition-opacity duration-100"
              opacity={isHoldingB ? 1 : 0}
              stroke="#10a9e2"
              d="M0 619H874.3A127 127 0 0 0 1114.7 619H1360"
            />
          </g>
          <ButtonMarker button="A" pressed={isHoldingA} />
          <ButtonMarker button="B" pressed={isHoldingB} />
        </svg>
      </div>
    </div>
  );
}
