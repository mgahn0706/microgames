"use client";

import Image from "next/image";
import styles from "./MicroscopePanel.module.css";
import Link from "next/link";
import { useCatalogLayout } from "@/hooks/useCatalogLayout";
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
  const { ref, columns, rows, pageSize, pages } = useCatalogLayout(
    games.length,
  );
  const [pageIndex, setPageIndex] = useState(0);
  const page = Math.max(0, Math.min(pageIndex, pages - 1));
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
              onChange={(event) => {
                setPageIndex(0);
                setCategory(event.target.value as typeof category);
              }}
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
              onChange={(event) => {
                setPageIndex(0);
                setQuery(event.target.value);
              }}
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
              onClick={() => {
                setPageIndex(0);
                setControl(control === item.control ? "" : item.control);
              }}
              className="cursor-pointer rounded-full border border-cyan-200/20 bg-slate-950/40 px-1.5 py-1 text-[11px] font-bold text-cyan-50 transition hover:border-cyan-200 aria-pressed:border-cyan-200 aria-pressed:bg-cyan-200 aria-pressed:text-slate-950 sm:px-3 sm:text-xs"
            >
              {item.title}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={ref}
        className="flex min-h-0 flex-1 flex-col overflow-hidden p-2 [container-type:size]"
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
          <div
            className={styles.catalog}
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridAutoRows: `min(58px, calc((100% + 4px) / ${rows} - 4px))`,
            }}
          >
            {games.slice(page * pageSize, (page + 1) * pageSize).map((game) => (
              <Link
                key={game.id}
                aria-label={`${game.title}${game.type === "boss" ? " 보스" : ""} 연습하기`}
                href={`/microscope/${game.id}?speed=${multiplier}`}
                title={`${game.title} · ${getMicrogameFormInstruction(game).title}`}
                prefetch={false}
                className={styles.game}
                data-boss={game.type === "boss"}
              >
                <Image
                  alt=""
                  className={styles.thumb}
                  height={64}
                  width={64}
                  sizes="48px"
                  src={game.microscope.imageSrc}
                />
                <div className="min-w-0">
                  <h2>
                    {game.type === "boss" && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 18"
                        fill="currentColor"
                      >
                        <path d="M1 4l5 3 4-6 4 6 5-3-2.5 9h-13zM4 15h12v2H4z" />
                      </svg>
                    )}
                    {game.title}
                  </h2>
                  <span className={styles.control}>
                    {getMicrogameFormInstruction(game).title}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        {pages > 1 && (
          <nav
            aria-label="도감 페이지"
            className="flex h-10 shrink-0 items-center justify-center gap-4 pt-2 text-sm font-bold"
          >
            <button
              type="button"
              className={styles.pageButton}
              disabled={page === 0}
              onClick={() => setPageIndex(page - 1)}
            >
              이전
            </button>
            <span className="tabular-nums" aria-live="polite">
              {page + 1} / {pages}
            </span>
            <button
              type="button"
              className={styles.pageButton}
              disabled={page === pages - 1}
              onClick={() => setPageIndex(page + 1)}
            >
              다음
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
