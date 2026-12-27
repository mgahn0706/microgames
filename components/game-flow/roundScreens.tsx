"use client";

import floor from "./FloorDisplay.module.css";
import { useFormMotion } from "@/hooks/useFormMotion";
import { useFloorSlide } from "@/hooks/useFloorSlide";
import { usePhaseTitle } from "@/hooks/usePhaseTitle";
import Image from "next/image";
import type { CSSProperties } from "react";
import { useState } from "react";
import { FORM_INSTRUCTIONS } from "@/data/formInstructions";
import type { Microgame } from "@/data/microgames";
import { getMicrogameFormInstruction } from "@/data/microgames";
import type { InstructionStep } from "@/hooks/useBeatGameRound";
import type { SynchronizedRhythmStyle } from "@/hooks/useSynchronizedRhythm";
import {
  getRandomBossStageMessage,
  getRandomSpeedUpMessage,
} from "./gameFlowConstants";
import { MicrogameCanvas } from "./MicrogameCanvas";

const formColumns = Math.ceil(Math.sqrt(FORM_INSTRUCTIONS.length));
const formGridStyle = {
  "--instruction-columns": formColumns,
  "--instruction-rows": Math.ceil(FORM_INSTRUCTIONS.length / formColumns),
} as CSSProperties;

function CurrentFloorDisplay({
  beatDurationMs,
  roundNumber,
  rhythmStyle,
}: Readonly<{
  beatDurationMs: number;
  roundNumber: number;
  rhythmStyle: SynchronizedRhythmStyle;
}>) {
  const previousRoundNumber = Math.max(roundNumber - 1, 0);
  const panel = useFloorSlide(roundNumber, beatDurationMs);
  return (
    <div className={floor.display} ref={panel} style={rhythmStyle}>
      <p>현재 층</p>
      <div className={floor.readout}>
        <svg
          aria-hidden="true"
          viewBox="0 0 40 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
        >
          <path d="M3 22 20 6 37 22" opacity="var(--rise, 1)" />
          <path d="M3 40 20 24 37 40" opacity=".72" />
          <path d="M3 58 20 42 37 58" opacity=".36" />
        </svg>
        <div className={floor.window} data-wide={roundNumber >= 100}>
          <div className={floor.strip}>
            <span>{String(roundNumber).padStart(2, "0")}</span>
            <span aria-hidden="true">
              {String(previousRoundNumber).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InstructionRoundScreen({
  beatDurationMs,
  hideControlIndicator = false,
  instructionStep,
  microgame,
  rhythmStyle,
  roundNumber,
}: Readonly<{
  beatDurationMs: number;
  hideControlIndicator?: boolean;
  instructionStep: InstructionStep;
  microgame: Microgame;
  rhythmStyle: SynchronizedRhythmStyle;
  roundNumber: number;
}>) {
  const formInstruction = getMicrogameFormInstruction(microgame);
  const selectedFormIndex = FORM_INSTRUCTIONS.findIndex(
    (candidate) => candidate.imageSrc === formInstruction.imageSrc,
  );
  const stage = useFormMotion(
    instructionStep === "formPhoto",
    beatDurationMs,
    roundNumber,
  );
  const shouldShowFloor = instructionStep === "floor";
  const shouldHideInstruction = instructionStep === "promptTransition";

  if (shouldHideInstruction) {
    return <div className="mx-auto min-h-screen w-full max-w-5xl" />;
  }

  if (hideControlIndicator) {
    return (
      <div className="mx-auto w-full max-w-5xl text-center">
        <CurrentFloorDisplay
          beatDurationMs={beatDurationMs}
          rhythmStyle={rhythmStyle}
          roundNumber={roundNumber}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 text-center">
      <div className="instruction-form-stage" ref={stage} style={formGridStyle}>
        {shouldShowFloor ? (
          <CurrentFloorDisplay
            beatDurationMs={beatDurationMs}
            rhythmStyle={rhythmStyle}
            roundNumber={roundNumber}
          />
        ) : null}
        {instructionStep !== "floor" ? (
          <>
            <div className="instruction-idle-grid-card rounded-lg border border-cyan-100/45 bg-black/35 shadow-[0_0_22px_rgba(103,232,249,0.14)]">
              <div className="instruction-selection-grid">
                {FORM_INSTRUCTIONS.map((candidate) => (
                  <div
                    className="relative rounded-md border border-cyan-100/25 bg-black/50 shadow-[0_0_10px_rgba(103,232,249,0.1)]"
                    key={candidate.imageSrc}
                  >
                    <Image
                      src={candidate.thumbnailSrc}
                      loading="eager"
                      decoding="sync"
                      alt=""
                      fill
                      sizes="96px"
                      className="object-contain drop-shadow-[0_0_14px_rgba(103,232,249,0.5)]"
                      unoptimized
                    />
                  </div>
                ))}
              </div>
            </div>
            <div
              className="instruction-photo-card rounded-lg border border-cyan-100/80 bg-black/75"
              style={
                {
                  "--instruction-selected-column":
                    selectedFormIndex % formColumns,
                  "--instruction-selected-row": Math.floor(
                    selectedFormIndex / formColumns,
                  ),
                } as CSSProperties
              }
            >
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src={formInstruction.imageSrc}
                  loading="eager"
                  decoding="sync"
                  alt={formInstruction.alt}
                  fill
                  sizes="(min-width: 640px) 360px, 78vw"
                  className="object-contain drop-shadow-[0_0_22px_rgba(103,232,249,0.62)]"
                  unoptimized
                />
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export function MicrogameRoundScreen({
  beatDurationMs,
  beatsLeft,
  isTransitioning = false,
  microgame,
  roundNumber,
}: Readonly<{
  beatDurationMs: number;
  beatsLeft: number;
  isTransitioning?: boolean;
  microgame: Microgame;
  roundNumber: number;
}>) {
  return (
    <div
      className={`fixed inset-0 bg-black ${
        isTransitioning ? "microgame-canvas-transition pointer-events-none" : ""
      }`}
    >
      <MicrogameCanvas
        beatsLeft={
          microgame.canvas === "leagueChampionBan"
            ? beatsLeft
            : microgame.beatCount
        }
        beatDurationMs={beatDurationMs}
        isActive={!isTransitioning}
        key={`${roundNumber}-${microgame.id}`}
        microgame={microgame}
      />
      {isTransitioning ||
      microgame.canvas === "crazyArcade" ||
      microgame.canvas === "wariowareTouched" ||
      microgame.canvas === "leagueChampionBan" ? null : (
        <>
          <div
            className={`timer-beat-shell absolute z-50 ${
              microgame.canvas === "pokemonHgss"
                ? "left-[2vmin] top-[2vmin] size-[min(18vmin,8rem)]"
                : "left-4 top-4 size-28 sm:left-6 sm:top-6 sm:size-32"
            }`}
          >
            <Image
              src="/games/game-flow/images/timer.webp"
              alt=""
              fill
              sizes="(min-width: 640px) 128px, 112px"
              className="object-contain drop-shadow-[0_0_16px_rgba(103,232,249,0.55)]"
              priority
              unoptimized
            />
            <p
              className={`timer-beat-number absolute inset-0 grid place-items-center font-black leading-none text-white ${
                microgame.canvas === "pokemonHgss"
                  ? "pt-[6%] text-[length:min(6vmin,3rem)]"
                  : "pt-2 text-4xl sm:text-5xl"
              }`}
            >
              {beatsLeft}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export function ResultRoundScreen() {
  return <div className="mx-auto min-h-screen w-full max-w-5xl text-center" />;
}

function PhaseTitle({
  phase,
  title,
  message,
}: Readonly<{
  phase: "speed" | "boss" | "life";
  title: string;
  message: string;
}>) {
  const ref = usePhaseTitle(phase);
  const parts = phase === "life" ? [...title] : title.split(" ");
  return (
    <div className="phase-title" data-phase={phase} style={{ opacity: 0 }}>
      <h1 ref={ref} aria-label={title}>
        {parts.map((part) => (
          <span aria-hidden="true" key={part}>
            {part}
          </span>
        ))}
      </h1>
      <p>{message}</p>
    </div>
  );
}

export function SpeedUpScreen() {
  const [message] = useState(getRandomSpeedUpMessage);
  return <PhaseTitle phase="speed" title="SPEED UP" message={message} />;
}

export function BossStageScreen() {
  const [message] = useState(getRandomBossStageMessage);
  return <PhaseTitle phase="boss" title="BOSS STAGE" message={message} />;
}

export function OneUpScreen() {
  return <PhaseTitle phase="life" title="1-UP" message="목숨 하나 추가!" />;
}
