import { bgmLibrary, type SoundEffectTrack } from "@/lib/bgmLibrary";
export type Point = { x: number; y: number };
export type Context = CanvasRenderingContext2D;
export type Round = {
  draw: (ctx: Context) => void;
  step: (beats: number, direction: number) => void;
  turn?: (code: string) => void;
  place?: () => void;
  hover?: (point: Point) => void;
  grab?: (point: Point) => boolean;
  drop?: (point: Point | null) => void;
  stroke?: (from: Point, to: Point) => void;
};
export type Win = () => void;
export function sound(track: SoundEffectTrack, semitones = 0) {
  void bgmLibrary
    .playSoundEffect(track, { delayBeats: 0, syncToTempo: false, semitones })
    .catch(console.error);
}
export function disc(
  c: Context,
  x: number,
  y: number,
  r: number,
  color: string | CanvasGradient,
) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
export function progress(c: Context, total: number, done: number) {
  const x = 480 - (total - 1) * 16;
  c.fillStyle = "#11204488";
  c.beginPath();
  c.roundRect(x - 26, 22, total * 32 + 20, 40, 20);
  c.fill();
  for (let i = 0; i < total; i++) {
    disc(c, x + i * 32, 42, 9, "#ffffff77");
    disc(c, x + i * 32, 42, 7, i < done ? "#ffea88" : "#263352");
  }
}
