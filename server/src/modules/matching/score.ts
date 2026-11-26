import type { Profile } from '../../generated/prisma/client.js';

/**
 * ─────────────── The FlatFit compatibility score ───────────────
 *
 * PURE functions: no database, no HTTP, same input → same output.
 * That makes them easy to unit-test and easy to explain in an interview.
 *
 * Score = sum of five FLATS sub-scores, weighted by how much each one
 * tends to cause fights in shared flats:
 *
 *   F  Food        20   (veg/non-veg kitchens are a real dealbreaker in India)
 *   L  Lights out  25   (sleep clashes affect every single night)
 *   A  Air         15   (smoking + drinking)
 *   T  Tidiness    25   (dishes + how cleaning is shared; the classic fight)
 *   S  Social      15   (guests + pets)
 *                 ───
 *                 100
 */

export type Lifestyle = Pick<
  Profile,
  'food' | 'sleep' | 'smoking' | 'drinking' | 'dishes' | 'cleaning' | 'guests' | 'pets'
>;

export type FlatsKey = 'food' | 'lights' | 'air' | 'tidiness' | 'social';

/** One line of the explanation, e.g. { dimension: 'lights', score: 25, max: 25, reason: 'Both asleep before 11 pm' } */
export type ScoreLine = {
  dimension: FlatsKey;
  score: number;
  max: number;
  reason: string;
  fits: boolean;
};

export const WEIGHTS: Record<FlatsKey, number> = {
  food: 20,
  lights: 25,
  air: 15,
  tidiness: 25,
  social: 15,
};

const FOOD_RANK = { VEG: 0, EGG: 1, NON_VEG: 2 } as const;
const FOOD_TEXT = { VEG: 'vegetarian only', EGG: 'veg + eggs', NON_VEG: 'anything goes' } as const;
const SLEEP_RANK = { EARLY: 0, LATE: 1, VERY_LATE: 2 } as const;
const SLEEP_TEXT = {
  EARLY: 'before 11 pm',
  LATE: '11 pm to 1 am',
  VERY_LATE: 'after 1 am',
  SHIFTS: 'shift-based',
} as const;
const SMOKE_RANK = { NEVER: 0, OUTSIDE: 1, ANYWHERE: 2 } as const;
const DRINK_RANK = { NEVER: 0, SOMETIMES: 1, FINE: 2 } as const;
const DISHES_TEXT = [
  '',
  'right after eating',
  'the same night',
  'the next day',
  'when the plates run out',
];
const GUESTS_TEXT = ['', 'rarely', 'once or twice a month', 'most weekends', 'all the time'];

const line = (dimension: FlatsKey, score: number, reason: string, fitsAt: number): ScoreLine => ({
  dimension,
  score: Math.round(score),
  max: WEIGHTS[dimension],
  reason,
  fits: score >= fitsAt,
});

export function scoreFood(a: Lifestyle, b: Lifestyle): ScoreLine {
  const gap = Math.abs(FOOD_RANK[a.food] - FOOD_RANK[b.food]);
  if (gap === 0) return line('food', 20, `Same kitchen rules: ${FOOD_TEXT[a.food]}`, 12);
  if (gap === 1)
    return line('food', 12, `Close on food: ${FOOD_TEXT[a.food]} and ${FOOD_TEXT[b.food]}`, 12);
  return line('food', 0, 'Kitchen rules clash: vegetarian only and anything goes', 12);
}

export function scoreLights(a: Lifestyle, b: Lifestyle): ScoreLine {
  if (a.sleep === 'SHIFTS' || b.sleep === 'SHIFTS') {
    return a.sleep === b.sleep
      ? line('lights', 18, 'Both work shifts, so you know how odd hours feel', 15)
      : line('lights', 10, 'One of you works shifts, so quiet hours need planning', 15);
  }
  const gap = Math.abs(SLEEP_RANK[a.sleep] - SLEEP_RANK[b.sleep]);
  const score = [25, 15, 4][gap]!;
  const reason =
    gap === 0
      ? `Both asleep ${SLEEP_TEXT[a.sleep]}`
      : `Sleep times differ: ${SLEEP_TEXT[a.sleep]} and ${SLEEP_TEXT[b.sleep]}`;
  return line('lights', score, reason, 15);
}

export function scoreAir(a: Lifestyle, b: Lifestyle): ScoreLine {
  const smokeGap = Math.abs(SMOKE_RANK[a.smoking] - SMOKE_RANK[b.smoking]);
  const drinkGap = Math.abs(DRINK_RANK[a.drinking] - DRINK_RANK[b.drinking]);
  const score = [10, 5, 0][smokeGap]! + [5, 3, 0][drinkGap]!;
  const reason =
    smokeGap === 0 && a.smoking === 'NEVER'
      ? 'Smoke-free flat for both of you'
      : smokeGap === 0
        ? 'Same view on smoking'
        : 'Different views on smoking in the flat';
  return line('air', score, drinkGap === 2 ? `${reason}, and on drinking` : reason, 10);
}

export function scoreTidiness(a: Lifestyle, b: Lifestyle): ScoreLine {
  const gap = Math.abs(a.dishes - b.dishes); // 0..3
  const score = 20 * (1 - gap / 3) + (a.cleaning === b.cleaning ? 5 : 2);
  const reason =
    gap === 0
      ? `Both do dishes ${DISHES_TEXT[a.dishes]}`
      : `Dishes: ${DISHES_TEXT[a.dishes]} vs ${DISHES_TEXT[b.dishes]}`;
  return line('tidiness', score, reason, 15);
}

export function scoreSocial(a: Lifestyle, b: Lifestyle): ScoreLine {
  const gap = Math.abs(a.guests - b.guests); // 0..3
  const petClash =
    (a.pets === 'HAVE' && (b.pets === 'ALLERGIC' || b.pets === 'PREFER_NOT')) ||
    (b.pets === 'HAVE' && (a.pets === 'ALLERGIC' || a.pets === 'PREFER_NOT'));
  const score = 10 * (1 - gap / 3) + (petClash ? 0 : 5);
  const reason = petClash
    ? 'One of you has a pet the other would rather avoid'
    : gap === 0
      ? `Guests over ${GUESTS_TEXT[a.guests]} for both of you`
      : `Guests: ${GUESTS_TEXT[a.guests]} vs ${GUESTS_TEXT[b.guests]}`;
  return line('social', score, reason, 9);
}

/** The full score: 0–100 plus a line per FLATS dimension explaining it. */
export function computeScore(a: Lifestyle, b: Lifestyle) {
  const breakdown = [
    scoreFood(a, b),
    scoreLights(a, b),
    scoreAir(a, b),
    scoreTidiness(a, b),
    scoreSocial(a, b),
  ];
  const score = breakdown.reduce((sum, l) => sum + l.score, 0);
  return { score, breakdown };
}
