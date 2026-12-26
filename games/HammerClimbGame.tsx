"use client";

import { memo } from "react";
import {
  floor,
  ledge,
  radius,
  shoulderHeight,
  type Point,
} from "./hammerPhysics";
import { useHammerClimbGame } from "./useHammerClimbGame";

const Valley = memo(function Valley() {
  return (
    <>
      <defs>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#152a2b" />
          <stop offset=".33" stopColor="#526c43" />
          <stop offset=".77" stopColor="#d6c76b" />
          <stop offset="1" stopColor="#efad51" />
        </linearGradient>
        <linearGradient id="granite" x2=".22" y2="1">
          <stop stopColor="#ffd17a" />
          <stop offset=".28" stopColor="#b67b3c" />
          <stop offset=".75" stopColor="#543c29" />
          <stop offset="1" stopColor="#201d19" />
        </linearGradient>
        <linearGradient id="steel">
          <stop stopColor="#222223" />
          <stop offset=".38" stopColor="#c5bfaa" />
          <stop offset=".52" stopColor="#828079" />
          <stop offset="1" stopColor="#272529" />
        </linearGradient>
        <radialGradient id="pot" cx=".32" cy=".25" r=".8">
          <stop stopColor="#666358" />
          <stop offset=".22" stopColor="#353433" />
          <stop offset=".72" stopColor="#100f11" />
          <stop offset=".95" stopColor="#272222" />
          <stop offset="1" stopColor="#886341" />
        </radialGradient>
        <linearGradient id="skin" x2=".85" y2=".35">
          <stop stopColor="#76391e" />
          <stop offset=".3" stopColor="#dc884c" />
          <stop offset=".49" stopColor="#ffb678" />
          <stop offset=".78" stopColor="#ba6335" />
          <stop offset="1" stopColor="#67311e" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".23 .08"
            numOctaves="4"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <filter id="haze">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <path fill="url(#mist)" d="M0 0H960V540H0Z" />
      <g filter="url(#haze)">
        <path
          fill="#34473c"
          d="M0 168L92 183 169 232 210 228 318 334 428 382 637 245 758 195 835 189 960 108V540H0Z"
        />
        <path
          fill="#182c2b"
          d="M0 225L92 247 152 299 235 317 300 393 460 409 682 308 741 249 802 231 864 189 960 169V540H0Z"
        />
      </g>
      <g fill="#172b21">
        <path
          fill="#382e20"
          d="M167 432L177 280 157 204 119 163 155 192 143 74 168 193 190 139 171 212 187 274 217 234 187 295 187 434Z"
        />
        {Array.from({ length: 14 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${151 + Math.sin(i * 4) * 13} ${30 + i * 12}) scale(${(i + 6) / 20})`}
          >
            <path d="M0 0L-131 32 -86 33 -102 41 -32 25 -51 39 0 22 87 35 55 22 121 28 68 9Z" />
            <path fill="#455536" d="M-134 30L-69 8 -78 15 -32 0 4 2 -56 17Z" />
          </g>
        ))}
      </g>
      <path
        fill="url(#granite)"
        d={`M0 ${floor}H${ledge.x}V${ledge.y}H960V540H0Z`}
      />
      <path
        fill="#674629"
        d="M480 304L511 331 492 417 543 365 560 407 607 313 665 361 793 308 710 433 495 499 473 416ZM0 422L128 446 210 421 182 498 283 446 406 484 474 416 309 513 0 532Z"
      />
      <path
        fill="#e1a751"
        d="M480 304H960L856 341 793 308 693 332 611 314 548 348 503 326ZM0 416H480L373 431 247 423 178 443 81 420Z"
      />
      <path
        fill="#ffdb87"
        d="M480 304H960L819 312 717 307 654 317 554 310 490 320ZM0 416H480L458 424 340 418 235 426 151 419 60 428Z"
      />
      <path
        fill="#382f22"
        d="M624 311L665 360 624 444 679 359ZM195 418L212 461 166 496 221 462Z"
      />
      <path
        fill="#182721"
        opacity=".86"
        d="M0 480Q150 477 340 481T960 479V540H0Z"
      />
      <path
        fill="#afaa58"
        d="M0 480L240 477 583 482 960 479 671 485 239 481Z"
      />
      <rect
        width="960"
        height="540"
        filter="url(#grain)"
        opacity=".16"
        style={{ mixBlendMode: "overlay" }}
      />
    </>
  );
});

function Arm({
  shoulder,
  hand,
  side,
}: {
  shoulder: Point;
  hand: Point;
  side: number;
}) {
  const dx = hand.x - shoulder.x,
    dy = hand.y - shoulder.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const bend =
    (side * Math.sqrt(Math.max(0, 32 ** 2 - distance ** 2 / 4))) / distance;
  const elbow = {
    x: shoulder.x + dx * 0.5 - dy * bend,
    y: shoulder.y + dy * 0.5 + dx * bend,
  };
  return (
    <g strokeLinecap="round" fill="none">
      <path
        d={`M${shoulder.x} ${shoulder.y}L${elbow.x} ${elbow.y}L${hand.x} ${hand.y}`}
        stroke="#67351f"
        strokeWidth="13"
      />
      <path
        d={`M${shoulder.x} ${shoulder.y - 1}L${elbow.x} ${elbow.y - 1}L${hand.x} ${hand.y - 1}`}
        stroke={side > 0 ? "#b96638" : "#dc8951"}
        strokeWidth="10"
      />
      <path
        d={`M${shoulder.x} ${shoulder.y - 5}L${elbow.x} ${elbow.y - 5}`}
        stroke="#ffbc7f"
        strokeWidth="2"
      />
      <circle cx={hand.x} cy={hand.y} r="7" fill="url(#skin)" />
    </g>
  );
}

export function HammerClimbGame({ isActive }: Readonly<{ isActive: boolean }>) {
  const { svg, body, head, contact, tilt, won } = useHammerClimbGame(isActive);
  const pivot = { x: body.x + tilt * 0.56, y: body.y - shoulderHeight };
  const angle = Math.atan2(head.y - pivot.y, head.x - pivot.x);
  const length = Math.hypot(head.x - pivot.x, head.y - pivot.y);
  const grip = (offset: number) => ({
    x: pivot.x + Math.cos(angle) * offset,
    y: pivot.y + Math.sin(angle) * offset,
  });
  const ground = body.x >= ledge.x ? ledge.y : floor;
  return (
    <svg
      ref={svg}
      viewBox="0 0 960 540"
      className="block h-dvh w-screen select-none cursor-crosshair bg-[#182921]"
      aria-label="망치로 바위를 짚고 오른쪽 턱에 올라가세요"
    >
      <Valley />
      <ellipse
        cx={body.x}
        cy={ground + 2}
        rx="34"
        ry="5"
        fill="#21150d"
        opacity={0.58 * Math.exp(-(ground - radius - body.y) / 70)}
      />
      <g transform={`translate(${body.x} ${body.y}) rotate(${tilt * 0.65})`}>
        <path
          fill="url(#skin)"
          d="M-16 -13Q-13 -27 -21 -43Q-26 -58 -8 -59L-5 -69H7L9 -59Q27 -57 19 -39L14 -13Z"
        />
        <path
          fill="#763623"
          opacity=".6"
          d="M-17 -44Q-3 -39 1 -47Q4 -39 17 -46L6 -38 1 -41 -5 -38Z"
        />
        <path
          fill="url(#skin)"
          d="M-9 -67Q-14 -85 3 -84Q13 -84 12 -73L15 -68 12 -67Q12 -58 6 -59L-4 -61Z"
        />
        <path
          fill="#42291e"
          d="M-10 -68Q-16 -84 0 -86Q10 -86 12 -78L-1 -79 -3 -71 -6 -74 -6 -67ZM-2 -69L5 -65 12 -66 10 -59 3 -58Z"
        />
        <path stroke="#432415" strokeWidth="2" d="M5 -73l6 1" />
        <path
          fill="url(#pot)"
          d="M-22 -19C-22 -10 -36 6 -22 21Q-15 31 15 27C37 19 25 -6 22 -19Z"
        />
        <rect x="-26" y="-22" width="52" height="7" rx="3" fill="#171519" />
        <path stroke="#928471" strokeWidth="1.7" d="M-24 -21H22" />
      </g>
      <g
        transform={`translate(${head.x} ${head.y}) rotate(${(angle * 180) / Math.PI})`}
      >
        <path
          stroke="#613418"
          strokeWidth="7"
          strokeLinecap="round"
          d="M-166 0H0"
        />
        <path
          stroke="#e5a146"
          strokeWidth="4"
          strokeLinecap="round"
          d="M-166 -1H0"
        />
        <path
          fill="url(#steel)"
          stroke="#39342d"
          strokeWidth="1.4"
          d="M-8 -16H8L6 -8V8L8 16H-8L-6 8V-8Z"
        />
      </g>
      <Arm
        shoulder={{ x: pivot.x + 13, y: pivot.y - 4 }}
        hand={grip(Math.min(49, length - 16))}
        side={1}
      />
      <Arm
        shoulder={{ x: pivot.x - 14, y: pivot.y - 3 }}
        hand={grip(Math.min(21, length - 51))}
        side={-1}
      />
      {!won && (
        <g transform={`translate(${ledge.x + 103} ${ledge.y - 31})`}>
          <path
            fill="#fff5c2"
            stroke="#483923"
            strokeWidth="2"
            d="M-12 -3H12L0 10Z"
          />
          <text
            y="-12"
            fontWeight="800"
            fontSize="18"
            fill="#fff8d7"
            stroke="#332413"
            strokeWidth="3"
            paintOrder="stroke"
            textAnchor="middle"
          >
            {contact ? "↙ 밀어!" : "여기로!"}
          </text>
        </g>
      )}
    </svg>
  );
}
