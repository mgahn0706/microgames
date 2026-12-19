import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import { useEffect, useRef } from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";

// round.mp3 aligns the 119 BPM recording to 120 BPM before mixing the cues.
// The pickup starts halfway through whistle two. The first attack lands on count 1.
const INTRO = 2;
const JUMP_AT = INTRO + 6;
const CATCH_AT = JUMP_AT + 1;
const CHEER_AT = CATCH_AT + 0.25;

function isOnTime(attempt: number | null) {
  return (
    attempt !== null && attempt >= JUMP_AT - 0.25 && attempt <= JUMP_AT + 0.45
  );
}

function drawCount(c: CanvasRenderingContext2D, beat: number) {
  const digit = String(Math.floor(beat) - INTRO + 1);
  const pulse = Math.sin(Math.PI * Math.min(1, (beat % 1) / 0.42));
  const scale = 1 + 0.16 * pulse ** 2;
  c.save();
  c.translate(640, 360);
  c.scale(scale, scale);
  c.font = '900 76px "Arial Black", sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 6;
  c.strokeStyle = "#000000";
  c.fillStyle = "#2196ff";
  c.strokeText(digit, 0, 0);
  c.fillText(digit, 0, 0);
  c.restore();
}

function drawLandscape(
  c: CanvasRenderingContext2D,
  sky: HTMLImageElement,
  islands: HTMLImageElement,
  planet: HTMLImageElement,
) {
  c.drawImage(sky, 0, 0, 1280, 520);
  c.save();
  c.globalAlpha = 0.49;
  c.drawImage(planet, 374, -48, 532, 500);
  c.restore();
  const haze = c.createLinearGradient(0, 80, 0, 380);
  haze.addColorStop(0, "#007aff44");
  haze.addColorStop(0.8, "#dcf3ffee");
  haze.addColorStop(1, "#e0f5ff");
  c.fillStyle = haze;
  c.fillRect(0, 0, 1280, 380);
  const water = c.createLinearGradient(0, 375, 0, 620);
  water.addColorStop(0, "#b5bbff");
  water.addColorStop(1, "#5471f9");
  c.fillStyle = water;
  c.fillRect(0, 375, 1280, 345);
  const tile = (
    x: number,
    y: number,
    w: number,
    h: number,
    left: number,
    top: number,
    width: number,
    height: number,
  ) =>
    c.drawImage(
      islands,
      (x - 495) * 2.5,
      y * 2.5,
      w * 2.5,
      h * 2.5,
      left,
      top,
      width,
      height,
    );
  function cliffs() {
    tile(630, 0, 129, 197, 194, 156, 118, 216);
    tile(496, 0, 128, 202, 1002, 121, 136, 260);
    tile(496, 205, 123, 146, -62, 68, 276, 335);
    tile(625, 198, 134, 165, 946, -46, 370, 470);
  }
  c.save();
  c.translate(0, 775);
  c.scale(1, -1);
  c.globalAlpha = 0.29;
  cliffs();
  c.restore();
  cliffs();
  const shore =
    "M-60 574 Q163 491 518 474 Q883 461 423 449 L269 438 Q312 424 708 430 Q1178 444 661 474 Q365 491 664 500 Q1128 519 1340 562 V750 H-60Z";
  c.fillStyle = "#ffebaf";
  c.fill(new Path2D(shore));
  c.fillStyle = "#e9fba9";
  c.fill(
    new Path2D(
      "M-10 584 Q240 509 535 475 Q812 450 416 443 Q620 418 827 453 Q690 474 510 487 Q591 507 850 522 Q1243 548 1300 610 L1196 665 Q864 707 0 674Z",
    ),
  );
  c.fillStyle = "#e9fba9";
  c.fill(
    new Path2D(
      "M0 555 Q229 524 425 547 Q635 530 918 552 Q1100 563 1280 590 V720 H0Z",
    ),
  );
  c.fillStyle = "#e2fcff";
  c.fill(
    new Path2D(
      "M0 529 Q250 463 585 505 Q950 506 1195 567 Q874 570 664 555 Q374 521 0 554Z",
    ),
  );
  tile(625, 459, 74, 62, 108, 440, 74, 56);
  tile(700, 459, 44, 65, 1186, 530, 69, 97);
  tile(625, 459, 74, 62, 610, 434, 53, 44);
  tile(700, 459, 44, 65, 807, 412, 18, 29);
  for (const [x, y, angle] of [
    [466, 580, 0],
    [584, 586, 0],
    [646, 573, 0.18],
    [732, 586, 0.11],
    [519, 579, -0.1],
    [570, 559, 0.07],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    drawGroundDisc(c, 0, 0, 56);
    c.restore();
  }
}

function drawGroundDisc(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(r, r * 0.34);
  c.strokeStyle = "#291634";
  for (const size of [1, 0.78, 0.53]) {
    c.beginPath();
    c.ellipse(0, 0, size, size, 0, 0, Math.PI * 2);
    c.fillStyle = size === 0.78 ? "#ffd2fa" : "#f682ef";
    c.fill();
    c.lineWidth = 0.075;
    c.stroke();
  }
  c.restore();
}

function drawFlyingDisc(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(radius, radius);
  c.lineWidth = 0.065;
  c.strokeStyle = "#130c21";
  c.fillStyle = "#f98aef";
  c.beginPath();
  c.ellipse(0, 0, 1, 0.29, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Seen from below, the near rim hides part of the recessed underside.
  c.fillStyle = "#ad509c";
  c.lineWidth = 0.045;
  c.beginPath();
  c.moveTo(-0.91, 0.07);
  c.bezierCurveTo(-0.76, -0.18, 0.76, -0.18, 0.91, 0.07);
  c.bezierCurveTo(0.66, 0.2, -0.66, 0.2, -0.91, 0.07);
  c.fill();
  c.stroke();
  c.lineWidth = 0.028;
  c.beginPath();
  c.moveTo(-0.38, 0.055);
  c.quadraticCurveTo(0, 0.14, 0.38, 0.055);
  c.stroke();
  c.restore();
}

function paint(
  c: CanvasRenderingContext2D,
  landscape: HTMLCanvasElement,
  sheet: HTMLImageElement,
  beat: number,
  result: "caught" | "miss" | null,
  attemptedAt: number | null = null,
) {
  c.fillStyle = "#0668d6";
  c.fillRect(0, 0, 1280, 720);
  c.drawImage(landscape, 0, 0);
  if (!sheet.naturalWidth) return;
  const sprite = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) => c.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);

  const shadow = (x: number, y: number, r: number) => {
    c.fillStyle = "#22222199";
    c.beginPath();
    c.ellipse(x, y, r, r * 0.19, 0, 0, Math.PI * 2);
    c.fill();
  };
  shadow(540, 428, 31);
  shadow(932, 589, 79);
  shadow(198, 576, 34);
  const caught = result === "caught";
  const missed = result === "miss";
  const cheer = caught
    ? Math.abs(Math.sin((beat - CATCH_AT) * Math.PI * 1.5))
    : 0;
  const intro = beat < INTRO && !result;
  sprite(3494, caught ? 16 : 180, 150, 122, 150, 505 - 32 * cheer, 92, 74);
  c.save();
  c.translate(540, 428 - 26 * cheer);
  const throwing = beat >= INTRO && beat < INTRO + 1;
  if (throwing) {
    sprite(12, 10, 365, 582, -42, -95, 64, 96);
  } else {
    sprite(406, 12, 295, 478, -28, -81, 50, 81);
  }
  if (caught) sprite(3070, 10, 195, 222, -17, -115, 38, 44);
  else if (missed) sprite(3070, 510, 195, 222, -18, -108, 38, 44);
  else {
    sprite(3070, 253, 195, 222, -17, -115, 38, 44);
    if (throwing) {
      // Use only the open mouth from the adjacent face, keeping the eyes fixed.
      c.save();
      c.translate(0.8, -80.4);
      c.rotate(0.16);
      c.beginPath();
      c.moveTo(-4, -3.5);
      c.lineTo(4, -1.3);
      c.lineTo(4, 3.3);
      c.lineTo(-4, 3.3);
      c.closePath();
      c.clip();
      sprite(3345, 389, 55, 45, -4, -3.3, 8, 6.6);
      c.restore();
    }
  }
  c.restore();
  if (intro) {
    c.save();
    c.translate(566, 327);
    c.scale(0.8, 0.8);
    sprite(1370, 430, 278, 201, 0, -107, 148, 107);
    if (beat < 1) sprite(3756, 10, 108, 125, 45, -86, 54, 64);
    else sprite(3480, 513, 153, 127, 39, -84, 70, 58);
    c.restore();
  }
  const airborne = attemptedAt === null ? 0 : Math.max(0, beat - attemptedAt);
  // Every valid jump peaks on count eight, even for slightly early or late input.
  const jump =
    attemptedAt !== null && isOnTime(attemptedAt)
      ? Math.max(
          0,
          1 -
            ((beat - CATCH_AT) /
              (beat < CATCH_AT ? CATCH_AT - attemptedAt : 1)) **
              2,
        )
      : Math.sin(Math.PI * Math.min(1, airborne / 0.85));
  const drawJumpPose = () => sprite(1356, 12, 303, 391, -100, -129, 200, 258);
  if (caught) {
    // Finish the turn before touchdown, leaving the last part of the beat to settle.
    const sinceCatch = Math.max(0, beat - CATCH_AT);
    const turn = Math.min(1, Math.max(0, (sinceCatch - 0.1) / 0.62));
    const descent = Math.min(1, sinceCatch / 0.83);
    c.save();
    if (turn < 1) {
      c.translate(950 - 18 * turn, 303 + 182 * descent ** 2);
      c.rotate(2 * Math.PI * turn);
      drawJumpPose();
      drawFlyingDisc(c, -87, -5, 52);
    } else {
      const settle = Math.max(0, Math.min(1, (sinceCatch - 0.83) / 0.16));
      const squash = Math.sin(Math.PI * settle);
      const unfold = Math.min(1, (sinceCatch - 0.72) / 0.11);
      c.translate(948 - 16 * unfold, 357 + 50 * unfold + 182 * descent ** 2);
      c.scale(1 + 0.06 * squash, 1 - 0.13 * squash);
      sprite(2724, 14, 330, 315, -118, -210, 220, 210);
      drawFlyingDisc(c, -103, -59, 52);
    }
    c.restore();
    return;
  }
  if (missed) {
    c.save();
    c.translate(930, 586);
    c.rotate(-0.23);
    sprite(2004, 380, 326, 330, -133, -197, 206, 197);
    c.restore();
    const fall = (beat * 1.7) % 1;
    c.save();
    c.globalAlpha = 1 - fall;
    c.fillStyle = "#57c8ff";
    c.strokeStyle = "#143868";
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(851, 527 + 48 * fall, 6, 10, 0.18, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  } else if (jump > 0.05) {
    c.save();
    c.translate(950, 461 - 158 * jump);
    drawJumpPose();
    c.restore();
  } else sprite(2724, 14, 330, 315, 793, 382, 220, 210);
  const flight = Math.max(0, (beat - INTRO) / (CATCH_AT - INTRO));
  const depth = flight * flight;
  const missTravel = missed ? Math.max(0, beat - CATCH_AT) : 0;
  const travel = Math.min(1, flight);
  const x = 568 + 295 * travel - 1120 * missTravel ** 1.4;
  // Rise past the counter while moving right immediately from release.
  const y = 360 - 62 * flight - 500 * travel * (1 - travel) ** 3;
  const r = 13 + 39 * depth;
  if (x + r > 0) {
    if (!intro) shadow(x, 430 + 160 * Math.min(1, depth), r * 0.65);
    drawFlyingDisc(c, x, y, r);
  }
  if (!intro && beat < CATCH_AT) drawCount(c, beat);
}

export function useDiscDogGame(beatDurationMs: number, isActive: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const landscape = document.createElement("canvas");
    landscape.width = 1280;
    landscape.height = 720;
    const planet = new Image();
    planet.src = "/games/rhythm-heaven-groove/images/planet.webp";
    const islands = new Image();
    islands.src = "/games/rhythm-heaven-groove/images/islands.webp";
    const sky = new Image(),
      sheet = new Image();
    sky.src = "/games/rhythm-heaven-groove/images/sky.webp";
    sheet.src = "/games/rhythm-heaven-groove/images/sprites.png";
    const layer = landscape.getContext("2d");
    if (layer)
      Promise.all([sky.decode(), islands.decode(), planet.decode()])
        .then(() => drawLandscape(layer, sky, islands, planet))
        .catch(console.error);
    const start = gameClock.now();
    let result: "caught" | "miss" | null = null;
    let attemptedAt: number | null = null;
    let frame = 0;
    const elapsed = () =>
      isActive ? (gameClock.now() - start) / beatDurationMs : 0;

    function press(e: KeyboardEvent) {
      if (!isActive || e.code !== "Space" || e.repeat || result) return;
      e.preventDefault();
      if (attemptedAt !== null || elapsed() >= CATCH_AT) return;
      attemptedAt = elapsed();
      void bgmLibrary.playSoundEffect("discDogJump").catch(console.error);
    }
    const render = () => {
      const beat = elapsed();
      if (
        !result &&
        attemptedAt !== null &&
        isOnTime(attemptedAt) &&
        beat >= CATCH_AT
      ) {
        result = "caught";
        void bgmLibrary.playSoundEffect("discDogCatch").catch(console.error);
        // The voice takes are a quarter beat apart at the source tempo (125 ms).
        void bgmLibrary
          .playSoundEffect("discDogAllRight", {
            delayBeats: Math.max(0, CHEER_AT - beat),
            syncToTempo: true,
          })
          .catch(console.error);
        window.dispatchEvent(new Event(MICROGAME_CLEAR_EVENT));
      } else if (!result && beat >= CATCH_AT) {
        result = "miss";
        void bgmLibrary.playSoundEffect("discDogLost").catch(console.error);
        window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
      }
      paint(c, landscape, sheet, beat, result, attemptedAt);
      frame = gameClock.requestAnimationFrame(render);
    };
    render();
    window.addEventListener("keydown", press);
    return () => {
      gameClock.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
