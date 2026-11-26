import { describe, expect, it } from 'vitest';
import {
  computeScore,
  scoreFood,
  scoreLights,
  type Lifestyle,
} from '../src/modules/matching/score.js';

/**
 * UNIT tests: the scoring functions are pure, so no database or server is needed.
 * They run in milliseconds.
 */
const base: Lifestyle = {
  food: 'VEG',
  sleep: 'EARLY',
  smoking: 'NEVER',
  drinking: 'NEVER',
  dishes: 2,
  cleaning: 'CHART',
  guests: 1,
  pets: 'OK',
};

describe('computeScore', () => {
  it('gives identical lifestyles 100', () => {
    expect(computeScore(base, base).score).toBe(100);
  });

  it('is symmetric: score(a, b) === score(b, a)', () => {
    const other: Lifestyle = {
      ...base,
      food: 'NON_VEG',
      sleep: 'VERY_LATE',
      dishes: 4,
      guests: 3,
      pets: 'HAVE',
    };
    expect(computeScore(base, other).score).toBe(computeScore(other, base).score);
  });

  it('stays within 0–100 for opposite lifestyles', () => {
    const opposite: Lifestyle = {
      food: 'NON_VEG',
      sleep: 'VERY_LATE',
      smoking: 'ANYWHERE',
      drinking: 'FINE',
      dishes: 4,
      cleaning: 'AD_HOC',
      guests: 4,
      pets: 'HAVE',
    };
    const { score } = computeScore({ ...base, pets: 'ALLERGIC', dishes: 1 }, opposite);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThan(15);
  });

  it('explains every FLATS dimension, and each line stays within its max', () => {
    const { breakdown } = computeScore(base, { ...base, sleep: 'LATE' });
    expect(breakdown.map((l) => l.dimension)).toEqual([
      'food',
      'lights',
      'air',
      'tidiness',
      'social',
    ]);
    for (const l of breakdown) {
      expect(l.score).toBeLessThanOrEqual(l.max);
      expect(l.reason.length).toBeGreaterThan(5);
    }
  });
});

describe('individual dimensions', () => {
  it('treats veg vs non-veg as a clash, and veg vs eggs as close', () => {
    expect(scoreFood(base, { ...base, food: 'NON_VEG' })).toMatchObject({ score: 0, fits: false });
    expect(scoreFood(base, { ...base, food: 'EGG' })).toMatchObject({ score: 12, fits: true });
  });

  it('penalises sleep schedules more the further apart they are', () => {
    const same = scoreLights(base, base).score;
    const oneApart = scoreLights(base, { ...base, sleep: 'LATE' }).score;
    const twoApart = scoreLights(base, { ...base, sleep: 'VERY_LATE' }).score;
    expect(same).toBeGreaterThan(oneApart);
    expect(oneApart).toBeGreaterThan(twoApart);
  });
});
