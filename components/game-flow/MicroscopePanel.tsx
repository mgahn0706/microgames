"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FORM_INSTRUCTIONS } from "@/data/formInstructions";
import { MICROGAMES, getMicrogameFormInstruction } from "@/data/microgames";
import { usePracticeSpeedMultiplierState } from "@/hooks/usePracticeSpeedMultiplierState";
import {
  formatPracticeSpeedMultiplier,
  MAX_PRACTICE_SPEED_MULTIPLIER,
  MIN_PRACTICE_SPEED_MULTIPLIER,
  normalizePracticeSpeedMultiplier,
  PRACTICE_SPEED_STEP,
} from "@/lib/practiceSpeed";

const categories = [
  ["all", "전체"],
  ["normal", "일반"],
  ["boss", "보스"],
] as const;

function normalize(text: string) {
  return text.toLowerCase().replace(/\s/g, "");
}

export function MicroscopePanel() {
  const [speed, setSpeed] = usePracticeSpeedMultiplierState();
  const [query, setQuery] = useState("");
  const [category, setCategory] =
    useState<(typeof categories)[number][0]>("all");
  const [control, setControl] = useState("");
  const search = normalize(query);
  const games = MICROGAMES.filter(
    (game) =>
      (category === "all" || game.type === category) &&
      (!control || game.control === control) &&
      normalize(game.title).includes(search),
  );
  const multiplier = formatPracticeSpeedMultiplier(speed);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 border-b border-white/10 bg-gradient-to-r from-cyan-400/10 to-indigo-400/10 p-2 sm:px-4">
        <div className="flex items-center justify-between gap-3 sm:contents">
          <h1 className="flex items-center gap-2 text-xl font-black tracking-tight whitespace-nowrap">
            게임 도감
            <span
              aria-live="polite"
              className="text-sm tabular-nums text-cyan-300"
            >
              {games.length}개
            </span>
          </h1>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-200 sm:order-2 sm:text-sm">
            연습 속도
            <input
              aria-label="연습 게임 속도"
              className="h-6 w-16 cursor-pointer accent-cyan-300 sm:w-24"
              max={MAX_PRACTICE_SPEED_MULTIPLIER}
              min={MIN_PRACTICE_SPEED_MULTIPLIER}
              onChange={(event) =>
                setSpeed(
                  normalizePracticeSpeedMultiplier(event.target.valueAsNumber),
                )
              }
              step={PRACTICE_SPEED_STEP}
              type="range"
              value={speed}
            />
            <span className="font-black tabular-nums text-cyan-200">
              {multiplier}×
            </span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold sm:flex-1">
          <div className="relative shrink-0">
            <select
              aria-label="게임 유형"
              className="h-8 cursor-pointer appearance-none rounded-lg border border-white/15 bg-slate-900 pl-3 pr-9 text-slate-100"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as typeof category)
              }
            >
              {categories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2 text-cyan-100"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m2 4 4 4 4-4" />
            </svg>
          </div>
          <label className="flex h-8 flex-1 items-center gap-2 rounded-lg border border-white/15 bg-slate-950/60 px-3 focus-within:border-cyan-300 sm:ml-auto sm:w-auto sm:max-w-80 sm:flex-1">
            <svg
              aria-hidden="true"
              className="size-5 shrink-0 text-cyan-200"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6" />
            </svg>
            <input
              aria-label="게임 이름 검색"
              type="search"
              placeholder="게임 이름 검색"
              className="min-w-0 flex-1 outline-none placeholder:text-slate-400 [color-scheme:dark]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div
          role="group"
          aria-label="조작법"
          className="order-3 flex w-full flex-wrap gap-1 sm:gap-1.5"
        >
          {FORM_INSTRUCTIONS.map((item) => (
            <button
              type="button"
              key={item.control}
              aria-pressed={control === item.control}
              onClick={() =>
                setControl(control === item.control ? "" : item.control)
              }
              className="cursor-pointer rounded-full border border-cyan-200/20 bg-slate-950/40 px-2 py-1 text-[11px] font-bold text-cyan-50 transition hover:border-cyan-200 aria-pressed:border-cyan-200 aria-pressed:bg-cyan-200 aria-pressed:text-slate-950 sm:px-3 sm:text-xs"
            >
              {item.title}
            </button>
          ))}
        </div>
      </div>
      <div
        key={JSON.stringify([category, control, search])}
        className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-color:#385373_transparent] [container-type:size]"
      >
        {games.length === 0 ? (
          <div className="grid h-full place-content-center justify-items-center gap-4 text-slate-200">
            조건에 맞는 게임이 없어요.
            <button
              type="button"
              className="rounded-lg bg-cyan-200 px-4 py-2 font-bold text-slate-950"
              onClick={() => {
                setQuery("");
                setControl("");
                setCategory("all");
              }}
            >
              전체 게임 보기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1 min-[540px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-10 lg:auto-rows-[max(44px,calc((100cqh_-_36px)/10))]">
            {games.map((game) => (
              <Link
                key={game.id}
                aria-label={`${game.title} 연습하기`}
                href={`/microscope/${game.id}?speed=${multiplier}`}
                title={`${game.title} · ${getMicrogameFormInstruction(game).title}`}
                prefetch={false}
                className={`group relative flex min-w-0 items-center gap-1.5 rounded-md border bg-gradient-to-b px-1 py-1 lg:min-h-0 lg:max-xl:px-0.5 lg:gap-1 lg:py-0 xl:gap-1.5 transition hover:border-cyan-300 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-cyan-200 motion-safe:hover:-translate-y-0.5  ${game.type === "boss" ? "border-amber-300/40 from-amber-300/10 to-amber-800/5" : "border-white/10 from-slate-700/50 to-slate-800/30"}`}
              >
                <Image
                  alt=""
                  className="size-8 shrink-0 rounded bg-slate-950 object-cover ring-1 ring-white/15 lg:size-[clamp(23px,min(2.4cqw,7cqh),48px)]"
                  height={64}
                  width={64}
                  sizes="48px"
                  src={game.microscope.imageSrc}
                />
                {game.type === "boss" && (
                  <span className="absolute bottom-0 left-0 rounded-sm bg-amber-300 px-0.5 text-[8px] font-black text-amber-950">
                    BOSS
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="break-keep text-xs font-bold leading-[1.15] wrap-normal group-hover:text-cyan-100 lg:line-clamp-4 lg:text-balance lg:text-[clamp(11px,1cqw,14px)] lg:tracking-tight lg:leading-[1.05] xl:leading-[1.12]">
                    {game.title}
                  </h2>
                  <span className="mt-1 hidden text-[10px] text-cyan-200 [@media(min-height:1150px)_and_(min-width:1280px)]:block">
                    {getMicrogameFormInstruction(game).title}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
