"use client";

import { useGamePause } from "@/hooks/useGamePause";

export function PauseMenu({
  onExit,
  practice = false,
}: Readonly<{ onExit: () => void; practice?: boolean }>) {
  const dialog = useGamePause();
  return (
    <dialog
      ref={dialog}
      aria-label="일시정지"
      className="m-auto w-[min(90vw,23rem)] rounded-3xl border border-cyan-200/60 bg-[#0b1631] p-7 text-center text-white shadow-[0_0_45px_#22d3ee33] backdrop:bg-[#020617]/75 backdrop:backdrop-blur-sm"
    >
      <div
        aria-hidden
        className="mx-auto mb-4 flex size-12 items-center justify-center gap-1.5 rounded-full bg-cyan-300 text-[#0b1631]"
      >
        <span className="h-5 w-1.5 rounded-sm bg-current" />
        <span className="h-5 w-1.5 rounded-sm bg-current" />
      </div>
      <h2 className="text-3xl font-black">일시정지</h2>
      <p className="mb-6 mt-2 text-sm text-cyan-100/80">
        ESC를 다시 누르면 이어서 플레이합니다.
      </p>
      <button
        type="button"
        className="w-full cursor-pointer rounded-xl bg-cyan-300 py-3 text-lg font-black text-slate-950 hover:bg-cyan-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        onClick={() => dialog.current?.close()}
      >
        재개
      </button>
      <button
        type="button"
        className="mt-3 w-full cursor-pointer rounded-xl border border-white/30 py-3 font-bold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        onClick={onExit}
      >
        {practice ? "연습 종료" : "게임 종료"}
      </button>
    </dialog>
  );
}
