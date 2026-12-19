// Rasterize the stationary door and its lighting once per round.
export function paintFactory(
  c: CanvasRenderingContext2D,
  wall: HTMLImageElement,
  scanner: HTMLImageElement,
) {
  const { width, height } = c.canvas;
  function panel(
    x: number,
    y: number,
    w: number,
    h: number,
    ...colors: string[]
  ) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  }
  c.drawImage(wall, 0, 0, width, height);
  c.fillStyle = "#06132675";
  c.fillRect(0, 0, width, height);
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(width, 0);
      c.scale(-1, 1);
    }
    // Recessed shutters and their steel guide rails.
    panel(448, 78, 388, 774, "#060a10", "#121925");
    for (let row = 0; row < 11; row++) {
      panel(470, 94 + row * 69, 361, 65, "#475563", "#293541", "#19212c");
    }
    panel(400, 80, 70, 775, "#54616a", "#242b34", "#0b1016");
    c.fillStyle = "#121519";
    c.fillRect(413, 128, 39, 670);
    c.save();
    c.beginPath();
    c.rect(413, 128, 39, 670);
    c.clip();
    c.fillStyle = "#d49b37";
    for (let y = 100; y < 820; y += 80) {
      c.beginPath();
      c.moveTo(413, y);
      c.lineTo(452, y + 39);
      c.lineTo(452, y + 79);
      c.lineTo(413, y + 40);
      c.fill();
    }
    c.restore();
    for (const x of [28, 370, 484, 810]) {
      for (const y of [138, 451, 498, 824]) {
        c.fillStyle = "#0009";
        c.beginPath();
        c.arc(x, y, 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#bacbd084";
        c.beginPath();
        c.arc(x, y - 2, 5, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }
  panel(355, 28, 962, 88, "#68717a", "#29313e", "#0a1019");
  c.fillStyle = "#080c12";
  c.fillRect(566, 45, 540, 52);
  c.shadowColor = "#bafaff";
  c.shadowBlur = 36;
  c.fillStyle = "#e6fcff";
  c.fillRect(583, 59, 506, 20);
  c.shadowBlur = 0;
  const light = c.createRadialGradient(836, 74, 0, 836, 74, 660);
  light.addColorStop(0, "#b6eaff60");
  light.addColorStop(1, "#9de8ff00");
  c.fillStyle = light;
  c.fillRect(0, 0, width, height);
  c.font = "900 62px monospace";
  c.textAlign = "center";
  c.fillStyle = "#cfdae380";
  c.fillText("0", 792, 218);
  c.fillText("3", 880, 218);
  panel(0, 850, width, 14, "#080c12", "#535866");
  const shade = c.createRadialGradient(836, 442, 265, 836, 442, 925);
  shade.addColorStop(0, "#03061100");
  shade.addColorStop(1, "#020510eb");
  c.fillStyle = shade;
  c.fillRect(0, 0, width, height);
  c.shadowColor = "#000d";
  c.shadowBlur = 32;
  c.shadowOffsetY = 22;
  c.drawImage(scanner, 658, 278, 356, 456);
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
}
