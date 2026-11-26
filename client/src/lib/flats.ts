/**
 * The five FLATS lifestyle dimensions.
 * One source of truth for names and colours, used by the quiz,
 * score bars, chips and the landing page.
 */
export type FlatsKey = 'food' | 'lights' | 'air' | 'tidiness' | 'social';

export const FLATS: Record<FlatsKey, { letter: string; name: string; color: string; ink: string }> =
  {
    food: { letter: 'F', name: 'Food', color: 'var(--color-mint)', ink: 'var(--color-ink)' },
    lights: {
      letter: 'L',
      name: 'Lights out',
      color: 'var(--color-cobalt)',
      ink: 'var(--color-paper)',
    },
    air: { letter: 'A', name: 'Air', color: 'var(--color-sky)', ink: 'var(--color-ink)' },
    tidiness: {
      letter: 'T',
      name: 'Tidiness',
      color: 'var(--color-butter)',
      ink: 'var(--color-ink)',
    },
    social: { letter: 'S', name: 'Social', color: 'var(--color-blush)', ink: 'var(--color-ink)' },
  };

export const FLATS_ORDER: FlatsKey[] = ['food', 'lights', 'air', 'tidiness', 'social'];

/** One line of the explainable score, the same shape the Stage 4 API returns. */
export type ScoreLine = {
  dimension: FlatsKey;
  score: number;
  max: number;
  reason: string;
  fits: boolean;
};
