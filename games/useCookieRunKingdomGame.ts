"use client";

import { gameClock } from "@/lib/gameClock";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  MICROGAME_CLEAR_EVENT,
  MICROGAME_FAILURE_EVENT,
} from "@/hooks/useMicrogameInput";
import {
  bgmLibrary,
  type SoundEffectPlayback,
  type SoundEffectTrack,
} from "@/lib/bgmLibrary";

export type CookieRunKingdomSkill = Readonly<{
  id: string;
  key: 1 | 2 | 3 | 4 | 5;
  nameKo: string;
  portraitSrc: string;
  profileSrc: string;
  voice: SoundEffectTrack;
}>;

export const COOKIE_RUN_KINGDOM_SKILLS = [
  {
    id: "darkchoco",
    key: 1,
    nameKo: "다크초코 쿠키",
    portraitSrc: "/games/cookie-run-kingdom/images/cutin-darkchoco.webp",
    profileSrc: "/games/cookie-run-kingdom/images/skill-profile-darkchoco.png",
    voice: "kingdomDarkchoco",
  },
  {
    id: "espresso",
    key: 2,
    nameKo: "에스프레소맛 쿠키",
    portraitSrc: "/games/cookie-run-kingdom/images/cutin-espresso.webp",
    profileSrc: "/games/cookie-run-kingdom/images/skill-profile-espresso.png",
    voice: "kingdomEspresso",
  },
  {
    id: "licorice",
    key: 3,
    nameKo: "감초맛 쿠키",
    portraitSrc: "/games/cookie-run-kingdom/images/cutin-licorice.webp",
    profileSrc: "/games/cookie-run-kingdom/images/skill-profile-licorice.png",
    voice: "kingdomLicorice",
  },
  {
    id: "pomegranate",
    key: 4,
    nameKo: "석류맛 쿠키",
    portraitSrc: "/games/cookie-run-kingdom/images/cutin-pomegranate.webp",
    profileSrc:
      "/games/cookie-run-kingdom/images/skill-profile-pomegranate.png",
    voice: "kingdomPomegranate",
  },
  {
    id: "vampire",
    key: 5,
    nameKo: "뱀파이어맛 쿠키",
    portraitSrc: "/games/cookie-run-kingdom/images/cutin-vampire.webp",
    profileSrc: "/games/cookie-run-kingdom/images/skill-profile-vampire.png",
    voice: "kingdomVampire",
  },
] satisfies readonly CookieRunKingdomSkill[];

const FAILURE_DELAY_MS = 1950;
const WRONG_FEEDBACK_MS = 320;

function dispatchClear() {
  window.dispatchEvent(new CustomEvent(MICROGAME_CLEAR_EVENT));
}

function dispatchFailure() {
  window.dispatchEvent(new CustomEvent(MICROGAME_FAILURE_EVENT));
}

function getRandomTarget() {
  const target =
    COOKIE_RUN_KINGDOM_SKILLS[
      Math.floor(Math.random() * COOKIE_RUN_KINGDOM_SKILLS.length)
    ];

  if (!target) {
    throw new Error("CookieRun Kingdom requires at least one skill.");
  }

  return target;
}

function parseSkillKey(event: KeyboardEvent) {
  if (/^[1-5]$/.test(event.key)) {
    return Number(event.key) as CookieRunKingdomSkill["key"];
  }

  if (/^Numpad[1-5]$/.test(event.code)) {
    return Number(
      event.code.replace("Numpad", ""),
    ) as CookieRunKingdomSkill["key"];
  }

  return null;
}

function playSkillAudio(skill: CookieRunKingdomSkill) {
  return [
    bgmLibrary.playSoundEffect("kingdomSkill"),
    bgmLibrary.playSoundEffect(skill.voice),
  ].map((playback) =>
    playback.catch((error: unknown) => {
      console.error(error);
      return null;
    }),
  );
}

// Bake the glow, rays and rings once. Only the canvas transform and opacity animate.
function paintBurst(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d");
  if (!c) return;
  c.save();
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.translate(397, 210);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 209);
  glow.addColorStop(0, "#fffad3");
  glow.addColorStop(0.55, "#ffb957c0");
  glow.addColorStop(1, "#a445ff00");
  c.fillStyle = glow;
  c.fillRect(-210, -210, 420, 420);
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16);
    c.fillStyle = i % 2 ? "#fff4ae" : "#d36bff";
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 395, -0.037, 0.037);
    c.fill();
  }
  c.globalCompositeOperation = "destination-in";
  c.scale(1.85, 1);
  c.fillStyle = glow;
  c.fillRect(-220, -210, 440, 420);
  c.restore();
  for (const radius of [146, 185]) {
    c.strokeStyle = radius === 146 ? "#fff2a7" : "#d98cff";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(397, 210, radius, 0, 2 * Math.PI);
    c.stroke();
  }
}

export function useCookieRunKingdomGame(): Readonly<{
  activatedSkill: CookieRunKingdomSkill | null;
  burstRef: RefObject<HTMLCanvasElement | null>;
  targetSkill: CookieRunKingdomSkill;
  wrongKey: CookieRunKingdomSkill["key"] | null;
}> {
  const burstRef = useRef<HTMLCanvasElement>(null);
  const failureTimerRef = useRef<number | null>(null);
  const hasResolvedRef = useRef(false);
  const skillAudioRef = useRef<readonly Promise<SoundEffectPlayback | null>[]>(
    [],
  );
  const wrongFeedbackTimerRef = useRef<number | null>(null);
  const [activatedSkill, setActivatedSkill] =
    useState<CookieRunKingdomSkill | null>(null);
  const [targetSkill] = useState(getRandomTarget);
  const [wrongKey, setWrongKey] = useState<CookieRunKingdomSkill["key"] | null>(
    null,
  );

  useEffect(() => {
    if (burstRef.current) paintBurst(burstRef.current);
    // Practice rounds can mount without passing through the lobby preload.
    void bgmLibrary
      .preloadSoundEffects([
        "kingdomSkill",
        ...COOKIE_RUN_KINGDOM_SKILLS.map((skill) => skill.voice),
      ])
      .catch(console.error);
    const portraits = COOKIE_RUN_KINGDOM_SKILLS.map(({ portraitSrc }) => {
      const portrait = new Image();
      portrait.src = portraitSrc;
      return portrait;
    });
    for (const portrait of portraits) {
      void portrait.decode().catch((error: unknown) => {
        if (portrait.hasAttribute("src")) console.error(error);
      });
    }
    return () => {
      for (const portrait of portraits) portrait.removeAttribute("src");
    };
  }, []);

  const activateSkill = useCallback(
    (skillKey: CookieRunKingdomSkill["key"]) => {
      if (hasResolvedRef.current) {
        return;
      }

      if (skillKey !== targetSkill.key) {
        setWrongKey(skillKey);
        hasResolvedRef.current = true;

        if (wrongFeedbackTimerRef.current !== null) {
          gameClock.clearTimeout(wrongFeedbackTimerRef.current);
        }

        wrongFeedbackTimerRef.current = gameClock.setTimeout(() => {
          setWrongKey((currentKey) =>
            currentKey === skillKey ? null : currentKey,
          );
          wrongFeedbackTimerRef.current = null;
        }, WRONG_FEEDBACK_MS);

        const selectedSkill = COOKIE_RUN_KINGDOM_SKILLS.find(
          (skill) => skill.key === skillKey,
        );

        if (!selectedSkill) {
          throw new Error(`Missing CookieRun Kingdom skill: ${skillKey}`);
        }

        setActivatedSkill(selectedSkill);
        skillAudioRef.current = playSkillAudio(selectedSkill);
        failureTimerRef.current = gameClock.setTimeout(() => {
          dispatchFailure();
          failureTimerRef.current = null;
        }, FAILURE_DELAY_MS);
        return;
      }

      hasResolvedRef.current = true;
      setWrongKey(null);
      setActivatedSkill(targetSkill);
      skillAudioRef.current = playSkillAudio(targetSkill);
      dispatchClear();
    },
    [targetSkill],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const skillKey = parseSkillKey(event);

      if (!skillKey) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      activateSkill(skillKey);
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [activateSkill]);

  useEffect(
    () => () => {
      if (failureTimerRef.current !== null) {
        gameClock.clearTimeout(failureTimerRef.current);
      }

      if (wrongFeedbackTimerRef.current !== null) {
        gameClock.clearTimeout(wrongFeedbackTimerRef.current);
      }

      skillAudioRef.current.forEach((playback) => {
        void playback.then((audio) => audio?.stop());
      });
    },
    [],
  );

  return {
    activatedSkill,
    burstRef,
    targetSkill,
    wrongKey,
  };
}
