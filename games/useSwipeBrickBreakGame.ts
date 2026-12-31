import { useEffect, useRef } from "react";
import { gameClock } from "@/lib/gameClock";
import { bgmLibrary } from "@/lib/bgmLibrary";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";

type Ball = { x: number; y: number; vx: number; vy: number };
const colors = ["#fc7856", "#fe594c", "#f33948", "#dc2841"];
const floor = 390;
const goal = 7;
function createRound() {
  const bricks = [
    [4, 0, 3, 4, 0, 2, 3, 4],
    [3, 2, 0, 3, 2, 3, 0, 3],
    [0, 2, 1, 0, 1, 0, 2, 0],
    [0, 0, 0, 1, 0, 1, 0, 0],
  ]
    .flatMap((row, j) =>
      row.map((hp, i) => ({ x: 3 + i * 75, y: 54 + j * 43, hp })),
    )
    .filter((b) => b.hp);
  const bonuses = [
    { x: 112, y: 73 },
    { x: 488, y: 116 },
    { x: 262, y: 159 },
  ];
  let balls: Ball[] = [];
  let angle = 0,
    remaining = 0,
    cooldown = 0,
    ammo = 4,
    shots = 3,
    score = 0,
    elapsed = 0,
    lastHit = -1;
  const idle = () => !balls.length && !remaining;
  const ready = () => shots > 0 && idle();
  function aim(x: number, y: number) {
    if (ready()) angle = Math.atan2(x - 300, Math.max(50, floor - y));
  }
  function fire() {
    if (!ready()) return;
    shots--;
    remaining = ammo;
    cooldown = 0;
    void bgmLibrary.playSoundEffect("brickLaunch").catch(console.error);
  }
  function step(dt: number) {
    elapsed += dt;
    if (remaining && cooldown <= 0) {
      balls.push({
        x: 300,
        y: floor,
        vx: 440 * Math.sin(angle),
        vy: -440 * Math.cos(angle),
      });
      remaining--;
      cooldown = 0.065;
    }
    cooldown -= dt;
    for (const ball of balls) {
      const oldY = ball.y;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < 6 || ball.x > 594) {
        ball.vx *= -1;
        ball.x = Math.max(6, Math.min(594, ball.x));
      }
      if (ball.y < 52) {
        ball.y = 52;
        ball.vy = Math.abs(ball.vy);
      }
      for (const bonus of bonuses) {
        if (Math.hypot(ball.x - bonus.x, ball.y - bonus.y) < 20) {
          bonus.y = -100;
          ammo++;
          remaining++;
          void bgmLibrary.playSoundEffect("brickBonus").catch(console.error);
        }
      }
      for (const b of bricks) {
        if (
          !b.hp ||
          ball.x < b.x - 6 ||
          ball.x > b.x + 75 ||
          ball.y < b.y - 6 ||
          ball.y > b.y + 45
        )
          continue;
        if (oldY >= b.y + 45 || oldY <= b.y - 6) {
          ball.vy *= -1;
          ball.y = oldY;
        } else {
          ball.x -= ball.vx * dt;
          ball.vx *= -1;
        }
        b.hp--;
        if (!b.hp) score++;
        if (!b.hp || elapsed - lastHit > 0.07) {
          lastHit = elapsed;
          void bgmLibrary
            .playSoundEffect(b.hp ? "brickBounce" : "brickBreak")
            .catch(console.error);
        }
        if (score === goal) return MICROGAME_CLEAR_EVENT;
        break;
      }
    }
    balls = balls.filter((b) => b.y <= floor);
    if (shots === 0 && idle()) return MICROGAME_FAILURE_EVENT;
  }
  function draw(c: CanvasRenderingContext2D) {
    function circle(x: number, y: number, r: number, color: string) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#f7f7f7";
    c.fillRect(0, 0, 600, 420);
    c.fillStyle = "#171c26";
    c.fillRect(0, 42, 600, 4);
    c.fillRect(0, 398, 600, 4);
    c.font = "bold 21px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("남은 발사 " + shots + "회", 84, 23);
    c.fillText(score + " / " + goal, 300, 23);
    c.fillText("× " + ammo, 553, 23);
    circle(519, 22, 7, "#368de7");
    for (const b of bricks) {
      if (!b.hp) continue;
      c.fillStyle = "#0002";
      c.fillRect(b.x + 3, b.y + 4, 69, 39);
      c.fillStyle = colors[b.hp - 1];
      c.fillRect(b.x, b.y, 69, 39);
      c.fillStyle = "#fff";
      c.fillText(String(b.hp), b.x + 34, b.y + 21);
    }
    for (const b of bonuses) {
      circle(b.x, b.y, 14, "#23c957");
      circle(b.x, b.y, 11, "white");
      circle(b.x, b.y, 8, "#23c957");
    }
    if (ready()) {
      for (let d = 18; d < 172; d += 15) {
        const length = d + ((elapsed * 35) % 15);
        circle(
          300 + length * Math.sin(angle),
          floor - length * Math.cos(angle),
          3,
          "#72afe7",
        );
      }
      circle(300, floor, 8, "#368de7");
    }
    for (const b of balls) {
      circle(b.x + 2, b.y + 3, 6, "#0002");
      circle(b.x, b.y, 6, "#368de7");
    }
  }
  return { aim, fire, step, draw };
}

export function useSwipeBrickBreakGame(
  beatDurationMs: number,
  isActive: boolean,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    const game = createRound();
    let pointer: number | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const rect = canvas.getBoundingClientRect();
      game.aim(
        ((e.clientX - rect.left) * 600) / rect.width,
        ((e.clientY - rect.top) * 420) / rect.height,
      );
    };
    const down = (e: PointerEvent) => {
      if (!isActive || pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      move(e);
    };
    const cancel = () => {
      pointer = null;
    };
    const up = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      move(e);
      cancel();
      game.fire();
    };
    let last = gameClock.now(),
      id = 0;
    const tick = (now: number) => {
      const elapsed = (now - last) / beatDurationMs;
      last = now;
      if (isActive) {
        const steps = Math.ceil(elapsed * 240);
        for (let i = 0; i < steps; i++) {
          const result = game.step(elapsed / steps);
          if (result) {
            game.draw(c);
            window.dispatchEvent(new Event(result));
            return;
          }
        }
      }
      game.draw(c);
      id = gameClock.requestAnimationFrame(tick);
    };
    id = gameClock.requestAnimationFrame(tick);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancel);
    return () => {
      gameClock.cancelAnimationFrame(id);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
    };
  }, [beatDurationMs, isActive]);
  return ref;
}
