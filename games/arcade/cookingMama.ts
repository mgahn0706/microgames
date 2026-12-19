import {
  disc,
  sound,
  type Context,
  type Point,
  type Round,
  type Win,
} from "./shared";

function load(name: string) {
  const image = new Image();
  image.src = "/games/cooking-mama/images/" + name;
  return image;
}

const toppings = [
  {
    name: "새우튀김",
    file: "menu_101c.NCER_1.png",
    x: 71,
    y: 52,
    w: 114,
    h: 87,
  },
  {
    name: "달걀프라이",
    file: "menu_390c.NCER_1.png",
    x: 83,
    y: 67,
    w: 84,
    h: 63,
  },
  {
    name: "생선구이",
    file: "menu_450c.NCER_1.png",
    x: 168,
    y: 100,
    w: 189,
    h: 46,
  },
] as const;
const trayX = 851;
const trayY = (index: number) => 102 + index * 168;
const plate = { x: 480, y: 278 };
function overPlate(point: Point) {
  return Math.hypot(point.x - plate.x, point.y - plate.y) < 185;
}
function card(c: Context, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, 28);
  c.fillStyle = "#fffff4";
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = "#bb5649";
  c.stroke();
  c.beginPath();
  c.roundRect(x + 7, y + 7, w - 14, h - 14, 22);
  c.lineWidth = 2;
  c.strokeStyle = "#ffcc85";
  c.stroke();
}
export function createCookingMama(win: Win): Round {
  const mama = load("DS _ DSi - Cooking Mama - Miscellaneous - Mama.png");
  const rice = load("menu_023b.NCGR.png");
  const items = toppings.map((t) => ({ ...t, image: load(t.file) }));
  const order = Math.floor(Math.random() * items.length);
  let drag: { index: number; point: Point } | null = null;
  let time = 0,
    wrongUntil = 0,
    served: number | null = null;

  function food(
    c: Context,
    index: number,
    x: number,
    y: number,
    width: number,
  ) {
    const item = items[index];
    if (!item.image.naturalWidth) return;
    const height = (width * item.h) / item.w;
    c.drawImage(
      item.image,
      item.x,
      item.y,
      item.w,
      item.h,
      x - width / 2,
      y - height / 2,
      width,
      height,
    );
  }
  return {
    grab(point) {
      const index = items.findIndex(
        (_, i) =>
          Math.abs(point.x - trayX) <= 94 && Math.abs(point.y - trayY(i)) <= 77,
      );
      if (index < 0 || served !== null) return false;
      drag = { point, index };
      wrongUntil = 0;
      return true;
    },
    stroke(_, point) {
      if (drag) drag.point = point;
    },
    drop(point) {
      const selected = drag?.index;
      drag = null;
      if (!point || selected === undefined || !overPlate(point)) return;
      if (selected !== order) {
        wrongUntil = time + 0.85;
        sound("mamaWrong");
        return;
      }
      served = time;
      sound("mamaSuccess");
      win();
    },
    step(dt) {
      time += dt;
    },
    draw(c) {
      c.imageSmoothingEnabled = false;
      c.fillStyle = "#ffb6bf";
      c.fillRect(0, 0, 960, 540);
      c.fillStyle = "#ffffff42";
      for (let x = 0; x < 960; x += 68) c.fillRect(x, 0, 34, 540);
      for (let y = 0; y < 540; y += 68) c.fillRect(0, y, 960, 34);
      // Center the original table setting between the order and ingredients.
      if (rice.naturalWidth)
        c.drawImage(rice, 0, 0, 256, 192, 224, 78, 512, 384);
      if (drag) {
        c.beginPath();
        c.arc(plate.x, plate.y, 163, 0, Math.PI * 2);
        c.strokeStyle = overPlate(drag.point) ? "#5abe79" : "#fff9d4";
        c.lineWidth = 7;
        c.setLineDash([14, 10]);
        c.stroke();
        c.setLineDash([]);
      }
      const wrong = wrongUntil > time;
      const age = served === null ? 0 : time - served;
      const shake = wrong ? 6 * Math.sin(time * 40) : 0;
      c.save();
      c.translate(shake, 0);
      card(c, 16, 167, 190, 153);
      c.fillStyle = "#bb5649";
      c.beginPath();
      c.moveTo(84, 322);
      c.lineTo(103, 341);
      c.lineTo(122, 322);
      c.fill();
      c.fillStyle = "#fffff4";
      c.beginPath();
      c.moveTo(85, 314);
      c.lineTo(103, 334);
      c.lineTo(121, 314);
      c.fill();
      food(c, order, 111, 224, order === 2 ? 145 : 99);
      c.fillStyle = wrong ? "#b52026" : "#74352b";
      c.font = "900 25px system-ui";
      c.textAlign = "center";
      c.fillText(served !== null ? "잘했어요!" : items[order].name, 111, 297);
      const bounce =
        served !== null
          ? Math.abs(Math.sin(age * 7)) * 18 * Math.max(0, 1 - age)
          : Math.sin(time * 3) * 3;
      if (mama.naturalWidth) {
        if (served !== null) {
          c.drawImage(mama, 643, 189, 112, 156, 41, 341 - bounce, 140, 195);
        } else if (wrong) {
          c.drawImage(mama, 132, 351, 112, 154, 41, 341, 140, 193);
        } else {
          c.drawImage(mama, 7, 351, 112, 154, 41, 341 - bounce, 140, 193);
        }
      }
      c.restore();
      items.forEach((_, i) => {
        const y = trayY(i);
        card(c, trayX - 90, y - 73, 180, 146);
        if (served !== null && order === i) return;
        c.globalAlpha = drag?.index === i ? 0.22 : 1;
        food(c, i, trayX, y, i === 2 ? 156 : 140);
        c.globalAlpha = 1;
      });
      if (served !== null) {
        const scale = 1 + 0.22 * Math.sin(age * 10) * Math.max(0, 1 - age);
        food(c, order, plate.x, plate.y, (order === 2 ? 252 : 205) * scale);
        if (age < 1) {
          c.globalAlpha = 1 - age;
          for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI) / 6;
            const r = 118 + age * 90;
            disc(
              c,
              plate.x + r * Math.cos(angle),
              plate.y + r * Math.sin(angle),
              9,
              i % 2 ? "#ffe451" : "#fff",
            );
          }
        }
      } else if (drag) {
        food(
          c,
          drag.index,
          drag.point.x,
          drag.point.y - 16,
          drag.index === 2 ? 198 : 156,
        );
      }
    },
  };
}
