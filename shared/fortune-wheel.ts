export const FORTUNE_WHEEL_FRANC_TO_PHP_RATE = 10;

export const FORTUNE_WHEEL_FRANC_PRIZES = [
  0.5,
  1,
  2,
  5,
  10,
  20,
  50,
  100,
  500,
] as const;

export const FORTUNE_WHEEL_PRIZES = FORTUNE_WHEEL_FRANC_PRIZES.map(
  (amount) => amount * FORTUNE_WHEEL_FRANC_TO_PHP_RATE,
);

export const FORTUNE_WHEEL_DRAW_PRIZES = FORTUNE_WHEEL_PRIZES
  .slice(0, 4)
  .map((amount) => amount);

const FORTUNE_WHEEL_DRAW_WEIGHTS = [45, 30, 20, 5] as const;
export const FORTUNE_WHEEL_LOSS_CHANCE_PERCENT = 20;

export type FortuneWheelOutcome =
  | { won: true; prizeIndex: number }
  | { won: false; lossBoundaryIndex: number };

export function selectFortuneWheelOutcome(
  lossRoll: number,
  prizeRoll: number,
  lossBoundaryRoll: number,
): FortuneWheelOutcome {
  if (!Number.isInteger(lossRoll) || lossRoll < 0 || lossRoll >= 100) {
    throw new RangeError("Invalid wheel draw.");
  }
  if (
    !Number.isInteger(lossBoundaryRoll) ||
    lossBoundaryRoll < 0 ||
    lossBoundaryRoll >= FORTUNE_WHEEL_PRIZES.length
  ) {
    throw new RangeError("Invalid wheel divider.");
  }
  if (lossRoll < FORTUNE_WHEEL_LOSS_CHANCE_PERCENT) {
    return { won: false, lossBoundaryIndex: lossBoundaryRoll };
  }
  return {
    won: true,
    prizeIndex: selectFortuneWheelPrizeIndex(prizeRoll),
  };
}

export function selectFortuneWheelPrizeIndex(randomRoll: number): number {
  const totalWeight = FORTUNE_WHEEL_DRAW_WEIGHTS.reduce((total, weight) => total + weight, 0);
  if (!Number.isInteger(randomRoll) || randomRoll < 0 || randomRoll >= totalWeight) {
    throw new RangeError("Invalid wheel draw.");
  }

  let weightLimit = 0;
  for (let index = 0; index < FORTUNE_WHEEL_DRAW_WEIGHTS.length; index += 1) {
    weightLimit += FORTUNE_WHEEL_DRAW_WEIGHTS[index];
    if (randomRoll < weightLimit) return index;
  }

  throw new RangeError("Invalid wheel draw.");
}

export function getFortuneWheelRotationDegrees(
  prizeIndex: number,
  fullTurns = 5,
): number {
  if (
    !Number.isInteger(prizeIndex) ||
    prizeIndex < 0 ||
    prizeIndex >= FORTUNE_WHEEL_PRIZES.length
  ) {
    throw new RangeError("Invalid wheel prize index.");
  }

  const turns = Math.max(1, Math.floor(fullTurns));
  const degreesPerSegment = 360 / FORTUNE_WHEEL_PRIZES.length;
  const segmentCenter = (prizeIndex * degreesPerSegment) + (degreesPerSegment / 2);
  const alignment = (360 - segmentCenter) % 360;
  return turns * 360 + alignment;
}

export function getFortuneWheelLossRotationDegrees(
  boundaryIndex: number,
  fullTurns = 5,
): number {
  if (
    !Number.isInteger(boundaryIndex) ||
    boundaryIndex < 0 ||
    boundaryIndex >= FORTUNE_WHEEL_PRIZES.length
  ) {
    throw new RangeError("Invalid wheel divider index.");
  }

  const turns = Math.max(1, Math.floor(fullTurns));
  const degreesPerSegment = 360 / FORTUNE_WHEEL_PRIZES.length;
  const boundaryAngle = boundaryIndex * degreesPerSegment;
  const alignment = (360 - boundaryAngle) % 360;
  return turns * 360 + alignment;
}
