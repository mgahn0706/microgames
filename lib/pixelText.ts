// Each row uses five bits, with the leftmost pixel in bit 4.
const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  R: [30, 17, 17, 30, 20, 18, 17],
  V: [17, 17, 17, 17, 17, 10, 4],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [30, 1, 1, 14, 16, 16, 31],
  "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 16, 30, 1, 1, 30],
  "6": [14, 16, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "×": [0, 17, 10, 4, 10, 17, 0],
  "9": [14, 17, 17, 15, 1, 1, 14],
  "/": [1, 1, 2, 4, 8, 16, 16],
} as const;

export function drawPixelText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  centerY: number,
  pixel = 3,
  color = "#fff",
) {
  const top = Math.round(centerY - 3.5 * pixel);
  context.fillStyle = color;
  let left = Math.round(x);
  for (const character of text) {
    if (!Object.hasOwn(GLYPHS, character)) {
      left += 3 * pixel;
      continue;
    }
    const rows = GLYPHS[character as keyof typeof GLYPHS];
    rows.forEach((bits, row) => {
      for (let column = 0; column < 5; column++) {
        if (bits & (16 >> column)) {
          context.fillRect(
            left + column * pixel,
            top + row * pixel,
            pixel,
            pixel,
          );
        }
      }
    });
    left += 6 * pixel;
  }
}
