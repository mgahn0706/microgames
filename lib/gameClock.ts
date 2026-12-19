// Only gameplay uses this clock. Browser, React and navigation timers keep running.
type Timer = {
  callback: () => void;
  due: number;
  interval?: number;
  handle?: number;
};
const timers = new Map<number, Timer>();
const frames = new Map<
  number,
  { callback: FrameRequestCallback; handle?: number }
>();
const contexts = new Set<AudioContext>();
const playing = new Set<HTMLAudioElement>();
const suspended = new Set<AudioContext>();
const muted = new Set<HTMLAudioElement>();
let pausedAt: number | null = null;
let offset = 0;
let nextId = 1;

function now() {
  return (pausedAt ?? performance.now()) - offset;
}

function schedule(id: number, timer: Timer) {
  if (pausedAt !== null) return;
  timer.handle = window.setTimeout(
    () => {
      if (timer.interval === undefined) timers.delete(id);
      else {
        timer.due = now() + timer.interval;
        schedule(id, timer);
      }
      timer.callback();
    },
    Math.max(0, timer.due - now()),
  );
}
function addTimer(callback: () => void, delay = 0, interval?: number) {
  const id = nextId++;
  const timer = { callback, due: now() + delay, interval };
  timers.set(id, timer);
  schedule(id, timer);
  return id;
}
function clearTimer(id: number) {
  window.clearTimeout(timers.get(id)?.handle);
  timers.delete(id);
}
function scheduleFrame(id: number) {
  const frame = frames.get(id);
  if (!frame || pausedAt !== null) return;
  frame.handle = window.requestAnimationFrame((timestamp) => {
    frames.delete(id);
    frame.callback(timestamp - offset);
  });
}

function suspendContext(context: AudioContext) {
  if (context.state === "closed") return;
  suspended.add(context);
  void context.suspend().catch(console.error);
}
function pauseAudio(audio: HTMLAudioElement) {
  muted.add(audio);
  audio.pause();
}

export const gameClock = {
  now,
  setTimeout: (callback: () => void, delay?: number) =>
    addTimer(callback, delay),
  setInterval: (callback: () => void, delay: number) =>
    addTimer(callback, delay, delay),
  clearTimeout: clearTimer,
  clearInterval: clearTimer,
  requestAnimationFrame(callback: FrameRequestCallback) {
    const id = nextId++;
    frames.set(id, { callback });
    scheduleFrame(id);
    return id;
  },
  cancelAnimationFrame(id: number) {
    const frame = frames.get(id);
    if (frame?.handle !== undefined) window.cancelAnimationFrame(frame.handle);
    frames.delete(id);
  },
  createAudio(src: string) {
    const audio = new Audio(src);
    audio.addEventListener("play", () => {
      if (audio.paused) return;
      playing.add(audio);
      if (pausedAt !== null) pauseAudio(audio);
    });
    audio.addEventListener("pause", () => playing.delete(audio));
    audio.addEventListener("ended", () => playing.delete(audio));
    return audio;
  },
  createAudioContext() {
    const context = new AudioContext();
    contexts.add(context);
    context.addEventListener("statechange", () => {
      if (context.state === "closed") contexts.delete(context);
    });
    if (pausedAt !== null) suspendContext(context);
    return context;
  },
  async resumeAudioContext(context: AudioContext) {
    if (pausedAt === null) await context.resume();
  },
  pause() {
    if (pausedAt !== null) return;
    pausedAt = performance.now();
    for (const timer of timers.values()) window.clearTimeout(timer.handle);
    for (const frame of frames.values())
      if (frame.handle !== undefined) window.cancelAnimationFrame(frame.handle);
    for (const context of contexts)
      if (context.state !== "closed") suspendContext(context);
    for (const audio of playing) if (!audio.paused) pauseAudio(audio);
  },
  resume(exiting = false) {
    if (pausedAt === null) return;
    offset += performance.now() - pausedAt;
    pausedAt = null;
    if (exiting) {
      frames.clear();
      timers.clear();
    }
    for (const [id, timer] of timers) schedule(id, timer);
    for (const id of frames.keys()) scheduleFrame(id);
    for (const context of suspended)
      if (context.state !== "closed")
        void context.resume().catch(console.error);
    suspended.clear();
    if (!exiting)
      for (const audio of muted) void audio.play().catch(console.error);
    muted.clear();
  },
};
