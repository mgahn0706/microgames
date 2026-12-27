// Start on mount and settle within the first beat, independently of the loop.
export function drawRoundEntrance(
  element: HTMLElement,
  beats: number,
  amount: number,
) {
  const t = Math.min(1, beats / 0.8);
  const remaining = (1 - t) ** 3;
  const pop = 1 + (2.5 * (t - 1) + 1.5) * (t - 1) ** 2;
  element.style.opacity = String(1 - remaining);
  element.style.scale = String(1 + 0.24 * amount * (pop - 1));
  element.style.translate = `0 ${amount * remaining * 24}px`;
}
