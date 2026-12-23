const BOSS_INTERVAL = 12;
const SPEED_UP_INTERVAL = 4;

export function isBossMicrogameRound(roundNumber: number) {
  return roundNumber > 0 && roundNumber % BOSS_INTERVAL === 0;
}

export function getRoundTransition(roundNumber: number) {
  if (isBossMicrogameRound(roundNumber + 1)) return "bossStage";
  if (
    !isBossMicrogameRound(roundNumber) &&
    roundNumber % SPEED_UP_INTERVAL === 0
  ) {
    return "speedUp";
  }
  return "instruction";
}

export function getRoundSpeedLevel(roundNumber: number) {
  const baseLevel = Math.floor((roundNumber - 1) / BOSS_INTERVAL);
  if (isBossMicrogameRound(roundNumber)) return baseLevel;

  const offset = (roundNumber - 1) % BOSS_INTERVAL;
  return baseLevel + Math.floor(offset / SPEED_UP_INTERVAL);
}
