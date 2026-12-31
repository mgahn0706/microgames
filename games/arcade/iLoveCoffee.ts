import { MICROGAME_FAILURE_EVENT } from "@/hooks/useMicrogameInput";
import { sound, type Round, type Win } from "./shared";

function image(name: string) {
  const asset = new Image();
  asset.src = `/games/i-love-coffee/${name}.png`;
  return asset;
}

export function createILoveCoffee(win: Win): Round {
  const background = image("background");
  const dial = image("dial");
  const needle = image("needle");
  let elapsed = 0;
  const low = 40 + Math.floor(Math.random() * 6) * 10;
  const high = low + 10;
  let phase: "ready" | "heating" | "stopped" = "ready";
  let temperature = 20;
  const inRange = () => temperature >= low && temperature <= high;

  return {
    step(dt) {
      if (phase !== "heating") return;
      elapsed += dt;
      // Three beats per sweep, with the return pass offering another chance.
      temperature = 110 - Math.abs(90 - ((elapsed * 30) % 180));
    },
    place() {
      if (phase === "stopped") return;
      if (phase === "ready") {
        phase = "heating";
        sound("coffeeSteam");
        return;
      }
      phase = "stopped";
      if (inRange()) win();
      else window.dispatchEvent(new Event(MICROGAME_FAILURE_EVENT));
    },
    draw(c) {
      if (background.naturalWidth) c.drawImage(background, 0, -18, 960, 576);
      for (let i = 0; i < 4 && phase === "heating"; i++) {
        const steam = (elapsed * 0.65 + i / 4) % 1;
        c.fillStyle = `rgba(255,255,255,${0.65 * (1 - steam)})`;
        c.beginPath();
        c.ellipse(
          302 + 28 * Math.sin(i * 3 + steam * 5),
          275 - steam * 135,
          12 + steam * 18,
          16 + steam * 18,
          0,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.translate(664, 290);
      if (dial.naturalWidth) c.drawImage(dial, -200, -200, 400, 400);
      c.save();
      c.beginPath();
      c.arc(
        0,
        0,
        182,
        ((low - 100) * Math.PI) / 60,
        ((high - 100) * Math.PI) / 60,
      );
      c.strokeStyle = "#fff";
      c.lineWidth = 12;
      c.stroke();
      c.strokeStyle = "#168348";
      c.lineWidth = 7;
      c.stroke();
      // The supplied dial has 70°C at twelve o'clock and 3° per degree.
      c.rotate(((temperature - 70) * Math.PI) / 60);
      if (needle.naturalWidth) c.drawImage(needle, -200, -200, 400, 400);
      c.restore();
      c.fillStyle = inRange()
        ? "#276b42"
        : phase === "stopped"
          ? "#a72720"
          : "#563120";
      c.beginPath();
      c.roundRect(-102, -256, 204, 48, 24);
      c.fill();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#fff4ca";
      c.font = "bold 26px sans-serif";
      c.fillText(`${low} ~ ${high}°C`, 0, -231);
      if (phase === "ready") {
        c.fillStyle = "#563120";
        c.font = "bold 20px sans-serif";
        c.fillText("SPACE 시작", 0, 113);
      }
      if (phase === "stopped") {
        c.fillStyle = inRange() ? "#276b42" : "#a72720";
        c.fillText(temperature.toFixed(1) + "°C", 0, 125);
      }
    },
  };
}
