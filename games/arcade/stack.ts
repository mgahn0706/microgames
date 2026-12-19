import {
  disc,
  progress,
  sound,
  type Context,
  type Round,
  type Win,
} from "./shared";

type Block = { x: number; z: number; w: number; d: number; level: number };
const colors = [
  "#5397dc",
  "#52b9dc",
  "#56d5cf",
  "#86e6bb",
  "#f8de87",
  "#ffb783",
  "#ff8d96",
  "#f580bf",
];
// The perfect sample is in C. Match each floor's regular landing note.
const notes = [
  { track: "stackNote1", semitones: 0 },
  { track: "stackNote2", semitones: 2 },
  { track: "stackNote3", semitones: 4 },
  { track: "stackNote4", semitones: 5 },
] as const;

function block(c: Context, b: Block, camera: number, flash = 0) {
  const x = 480 + b.x - b.z,
    y = 370 + camera - b.level * 34 + (b.x + b.z) * 0.43;
  c.save();
  c.translate(x, y);
  c.transform(1, 0.43, -1, 0.43, 0, 0);
  c.fillStyle = colors[b.level];
  c.fillRect(0, 0, b.w, b.d);
  c.fillStyle = `rgba(255,255,255,${flash})`;
  c.fillRect(0, 0, b.w, b.d);
  c.restore();
  for (const side of [0, 1]) {
    c.save();
    c.translate(x + (side ? b.w : -b.d), y + (side ? b.w : b.d) * 0.43);
    c.transform(side ? -1 : 1, 0.43, 0, 1, 0, 0);
    const width = side ? b.d : b.w;
    c.fillStyle = colors[b.level];
    c.fillRect(0, -0.5, width, 35);
    c.fillStyle = side ? "#16164158" : "#23124129";
    c.fillRect(0, 0, width, 34);
    c.fillStyle = "#ffffff47";
    c.fillRect(0, 0, width, 2);
    c.restore();
  }
}

export function createStack(win: Win): Round {
  const tower: Block[] = Array.from({ length: 4 }, (_, level) => ({
    x: -82,
    z: -82,
    w: 164,
    d: 164,
    level,
  }));
  let time = 0,
    age = 0,
    camera = 0,
    perfect = false;
  const scraps: { block: Block; age: number; drift: number }[] = [];
  const moving = () => {
    const top = tower[tower.length - 1];
    const axis = tower.length % 2 ? "z" : "x";
    // Shorter travel preserves the timing window when the tower narrows.
    const reach = (axis === "x" ? top.w : top.d) * 1.25;
    const offset =
      (tower.length % 2 ? 1 : -1) * reach * Math.cos((age * Math.PI) / 2);
    return { ...top, [axis]: top[axis] + offset, level: tower.length };
  };
  return {
    place() {
      const b = moving(),
        top = tower[tower.length - 1];
      const axis = tower.length % 2 ? "z" : "x";
      const size = axis === "x" ? "w" : "d";
      const delta = b[axis] - top[axis];
      const drift = Math.sign(delta) * (axis === "x" ? 1 : -1);
      if (Math.abs(delta) >= 19 && top[size] - Math.abs(delta) < 24) {
        scraps.push({ block: b, age: 0, drift });
        age = 0;
        perfect = false;
        return;
      }
      perfect = Math.abs(delta) < 19;
      if (perfect) b[axis] = top[axis];
      else {
        const cut = { ...b, [size]: Math.abs(delta) };
        if (delta > 0) cut[axis] = top[axis] + top[size];
        scraps.push({ block: cut, age: 0, drift });
        b[axis] = Math.max(top[axis], b[axis]);
        b[size] -= Math.abs(delta);
      }
      tower.push(b);
      const note = notes[tower.length - 5];
      if (perfect) sound("stackPerfect", note.semitones);
      else sound(note.track);
      age = 0;
      if (tower.length === 8) win();
    },
    step(dt) {
      time += dt;
      age += dt;
      camera += ((tower.length - 4) * 29 - camera) * (1 - Math.exp(-dt * 7));
      for (let i = scraps.length - 1; i >= 0; i--) {
        scraps[i].age += dt;
        if (scraps[i].age > 1.45) scraps.splice(i, 1);
      }
    },
    draw(c) {
      const sky = c.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, "#222751");
      sky.addColorStop(0.62, "#665ea0");
      sky.addColorStop(1, "#eea09d");
      c.fillStyle = sky;
      c.fillRect(0, 0, 960, 540);
      for (let i = 0; i < 65; i++)
        disc(
          c,
          (i * 337) % 960,
          ((i * 197) % 480) + 3 * Math.sin(time + i),
          1 + (i % 3) * 0.5,
          "#ffffff59",
        );
      c.save();
      c.translate(480, 445 + camera);
      c.scale(1, 0.32);
      disc(c, 0, 0, 218, "#271d5029");
      c.restore();
      tower.forEach((b, i) =>
        block(
          c,
          b,
          camera,
          i === tower.length - 1 && perfect ? Math.max(0, 0.9 - age * 1.7) : 0,
        ),
      );
      for (const piece of scraps) {
        c.save();
        c.translate(
          480 + piece.drift * piece.age * 115,
          300 + piece.age ** 2 * 370,
        );
        c.rotate(piece.drift * piece.age * 0.7);
        c.translate(-480, -300);
        block(c, piece.block, camera);
        c.restore();
      }
      if (tower.length < 8) block(c, moving(), camera);
      if (perfect && age < 1) {
        c.globalAlpha = Math.min(1, (1 - age) * 2);
        c.textAlign = "center";
        c.fillStyle = "#fff2a8";
        c.font = "900 28px system-ui";
        c.fillText("PERFECT", 480, 146 - age * 36);
        c.globalAlpha = 1;
      }
      progress(c, 4, tower.length - 4);
    },
  };
}
