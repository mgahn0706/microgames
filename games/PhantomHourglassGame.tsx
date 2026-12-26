"use client";

import { useId } from "react";
import {
  boat,
  chartSrc,
  usePhantomHourglassGame,
} from "./usePhantomHourglassGame";

function Marker({
  x,
  y,
  label,
  color,
}: {
  x: number;
  y: number;
  label: string;
  color: string;
}) {
  const start = label === "출발";
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle
        r={start ? 50 : 60}
        fill="none"
        stroke="#522e25"
        strokeWidth="14"
      />
      <circle r={start ? 50 : 60} fill="none" stroke={color} strokeWidth="8" />
      <g transform={start ? "translate(0 229)" : undefined}>
        <g className="motion-safe:animate-bounce [transform-box:fill-box]">
          <path
            d={start ? "M-21 -147 H21 L0 -169Z" : "M-21 -93 H21 L0 -70Z"}
            fill={color}
            stroke="#522e25"
            strokeWidth="5"
          />
          <rect
            x="-63"
            y="-148"
            width="126"
            height="56"
            rx="18"
            fill="#44291e"
            stroke={color}
            strokeWidth="4"
          />
          <text
            y="-107"
            fill="white"
            textAnchor="middle"
            fontSize="36"
            fontWeight="900"
          >
            {label}
          </text>
        </g>
      </g>
    </g>
  );
}

export function PhantomHourglassGame({
  isActive,
}: Readonly<{ isActive: boolean }>) {
  const { port, route, pen, cleared, begin, move, finish, leave } =
    usePhantomHourglassGame(isActive);
  const ink = useId();
  const line = route.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <div className="grid h-dvh w-screen place-items-center overflow-hidden bg-[#261512]">
      <svg
        className="block aspect-[1456/1080] w-[min(100vw,134.8148dvh)] touch-none select-none cursor-none"
        aria-label="갈색 역삼각형 배에서 목표 항구까지 항로 그리기"
        viewBox="0 0 1456 1080"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onPointerLeave={leave}
      >
        <g pointerEvents="none">
          <image href={chartSrc} width="1456" height="1080" />
          <defs>
            <linearGradient
              id={ink}
              gradientUnits="userSpaceOnUse"
              x1={boat.x}
              y1={boat.y}
              x2={port.x}
              y2={port.y}
            >
              <stop stopColor="#1045e8" />
              <stop offset=".45" stopColor="#008eff">
                <animate
                  attributeName="offset"
                  values=".2;.8;.2"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
              </stop>
              <stop offset="1" stopColor="#00e9ba" />
            </linearGradient>
          </defs>
          {line && (
            <g strokeLinecap="round" strokeLinejoin="round" fill="none">
              <polyline points={line} stroke="#083e78" strokeWidth="19" />
              <polyline
                points={line}
                stroke={`url(#${ink})`}
                strokeWidth="14"
              />
              <polyline
                points={line}
                stroke="#47ffe6"
                strokeWidth="11"
                strokeDasharray="42 138"
                opacity=".78"
                className="motion-reduce:hidden"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="-180"
                  dur="1s"
                  repeatCount="indefinite"
                />
              </polyline>
            </g>
          )}
          {!route.length && <Marker {...boat} color="#a8ffbd" label="출발" />}
          <Marker
            {...port}
            color={cleared ? "#a8ffbd" : "#ffda48"}
            label={cleared ? "도착" : "목표"}
          />
          {pen && !cleared && (
            <image
              href="/games/phantom-hourglass/images/pen.png"
              x={pen.x - 35}
              y={pen.y - 183}
              width="200"
              height="200"
            />
          )}
        </g>
      </svg>
    </div>
  );
}
