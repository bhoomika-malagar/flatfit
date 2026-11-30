import type { FlatsKey } from './flats';

/** Mirrors PublicProfile from the server (GET /api/profiles/...). */
export type Profile = {
  userId: string;
  name: string;
  isVerified: boolean;
  intent: 'NEED_ROOM' | 'HAVE_ROOM';
  age: number;
  gender: 'WOMAN' | 'MAN' | 'NON_BINARY';
  occupation: string;
  bio: string;
  city: string;
  areas: string[];
  budgetMin: number;
  budgetMax: number;
  moveInDate: string;
  genderPreference: 'SAME' | 'ANY';
  stayLength: StayLength;
  photoUrl: string | null;
  /** Last time they used the app (for "Active today") */
  lastActiveAt?: string;
  food: 'VEG' | 'EGG' | 'NON_VEG';
  cooking: Frequency;
  sleep: 'EARLY' | 'LATE' | 'VERY_LATE' | 'SHIFTS';
  wfh: Frequency;
  smoking: 'NEVER' | 'OUTSIDE' | 'ANYWHERE';
  drinking: 'NEVER' | 'SOMETIMES' | 'FINE';
  dishes: number;
  cleaning: 'CHART' | 'MAID' | 'AD_HOC';
  guests: number;
  pets: 'HAVE' | 'OK' | 'PREFER_NOT' | 'ALLERGIC';
};
type Frequency = 'OFTEN' | 'SOMETIMES' | 'RARELY';
export type StayLength = 'SHORT' | 'MEDIUM' | 'LONG' | 'VERY_LONG' | 'FLEXIBLE';

/** Short labels for chips: "Staying 1–2 years" */
export const STAY_CHIP: Record<StayLength, string> = {
  SHORT: 'Staying under 6 months',
  MEDIUM: 'Staying 6–12 months',
  LONG: 'Staying 1–2 years',
  VERY_LONG: 'Staying 2+ years',
  FLEXIBLE: 'Stay length flexible',
};

/** The fields the quiz/profile form sends (everything except server-added ones). */
export type ProfileInput = Omit<
  Profile,
  'userId' | 'name' | 'isVerified' | 'intent' | 'photoUrl' | 'lastActiveAt'
> & {
  photoUrl?: string | null;
};

type Option = { value: string | number; label: string };

/**
 * One list of quiz questions, used by the quiz AND to label answers on profile pages.
 * `field` is the database column the answer is saved to.
 */
export type QuizQuestion = {
  field: keyof ProfileInput | 'budget';
  dimension: FlatsKey | 'basics';
  prompt: string;
  help?: string;
  options: Option[];
};

export const BUDGETS = [
  { value: 'b1', label: 'Under ₹6,000', min: 3000, max: 6000 },
  { value: 'b2', label: '₹6,000–9,000', min: 6000, max: 9000 },
  { value: 'b3', label: '₹9,000–12,000', min: 9000, max: 12000 },
  { value: 'b4', label: '₹12,000+', min: 12000, max: 20000 },
];

/** "Mysuru, Karnataka" → "Mysuru" (for headings where the state is noise) */
export const shortCity = (city: string) => city.split(',')[0]!.trim();

export const QUESTIONS: QuizQuestion[] = [
  {
    field: 'gender',
    dimension: 'basics',
    prompt: 'How do you identify?',
    help: 'Used only to respect everyone’s flatmate preferences.',
    options: [
      { value: 'WOMAN', label: 'Woman' },
      { value: 'MAN', label: 'Man' },
      { value: 'NON_BINARY', label: 'Non-binary' },
    ],
  },
  {
    field: 'genderPreference',
    dimension: 'basics',
    prompt: 'Who would you like to live with?',
    options: [
      { value: 'SAME', label: 'Only people of my gender' },
      { value: 'ANY', label: 'Anyone' },
    ],
  },
  {
    field: 'city',
    dimension: 'basics',
    prompt: 'Which city are you moving in?',
    help: 'Any city or town in India. You’ll only see people and rooms there.',
    options: [], // a searchable city picker instead of buttons (see OnboardingPage)
  },
  {
    field: 'budget',
    dimension: 'basics',
    prompt: 'What can you spend on rent each month?',
    help: 'Your share only, not the whole flat.',
    options: BUDGETS,
  },
  {
    field: 'stayLength',
    dimension: 'basics',
    prompt: 'How long do you want to stay?',
    help: 'You’ll only see people whose plans are close to yours, so nobody is left looking again in three months.',
    options: [
      { value: 'SHORT', label: 'Less than 6 months' },
      { value: 'MEDIUM', label: '6 months to a year' },
      { value: 'LONG', label: '1 to 2 years' },
      { value: 'VERY_LONG', label: 'More than 2 years' },
      { value: 'FLEXIBLE', label: 'Not sure yet' },
    ],
  },
  {
    field: 'food',
    dimension: 'food',
    prompt: 'What can be cooked in your kitchen?',
    options: [
      { value: 'VEG', label: 'Vegetarian only' },
      { value: 'EGG', label: 'Veg, and eggs are fine' },
      { value: 'NON_VEG', label: 'Anything goes' },
    ],
  },
  {
    field: 'cooking',
    dimension: 'food',
    prompt: 'How often do you cook?',
    options: [
      { value: 'OFTEN', label: 'Most days' },
      { value: 'SOMETIMES', label: 'A few times a week' },
      { value: 'RARELY', label: 'Almost never, Swiggy is my kitchen' },
    ],
  },
  {
    field: 'sleep',
    dimension: 'lights',
    prompt: 'When do you usually fall asleep on weeknights?',
    options: [
      { value: 'EARLY', label: 'Before 11 pm' },
      { value: 'LATE', label: '11 pm to 1 am' },
      { value: 'VERY_LATE', label: 'After 1 am' },
      { value: 'SHIFTS', label: 'Depends on my shift' },
    ],
  },
  {
    field: 'wfh',
    dimension: 'lights',
    prompt: 'Do you work or study from home?',
    options: [
      { value: 'OFTEN', label: 'Every day' },
      { value: 'SOMETIMES', label: 'A few days a week' },
      { value: 'RARELY', label: 'Rarely' },
    ],
  },
  {
    field: 'smoking',
    dimension: 'air',
    prompt: 'Smoking in the flat?',
    options: [
      { value: 'NEVER', label: 'Never' },
      { value: 'OUTSIDE', label: 'Balcony only' },
      { value: 'ANYWHERE', label: 'I don’t mind' },
    ],
  },
  {
    field: 'drinking',
    dimension: 'air',
    prompt: 'Drinking at home?',
    options: [
      { value: 'NEVER', label: 'Not at all' },
      { value: 'SOMETIMES', label: 'Occasionally is fine' },
      { value: 'FINE', label: 'No problem' },
    ],
  },
  {
    field: 'dishes',
    dimension: 'tidiness',
    prompt: 'When do dirty dishes get washed?',
    options: [
      { value: 1, label: 'Right after eating' },
      { value: 2, label: 'The same night' },
      { value: 3, label: 'Next day' },
      { value: 4, label: 'When we run out of plates' },
    ],
  },
  {
    field: 'cleaning',
    dimension: 'tidiness',
    prompt: 'How should cleaning be split?',
    options: [
      { value: 'CHART', label: 'A fixed weekly chart' },
      { value: 'MAID', label: 'Hire a maid and split it' },
      { value: 'AD_HOC', label: 'Whoever notices, cleans' },
    ],
  },
  {
    field: 'guests',
    dimension: 'social',
    prompt: 'How often do friends come over?',
    options: [
      { value: 1, label: 'Rarely' },
      { value: 2, label: 'Once or twice a month' },
      { value: 3, label: 'Most weekends' },
      { value: 4, label: 'Our place is the hangout' },
    ],
  },
  {
    field: 'pets',
    dimension: 'social',
    prompt: 'Pets?',
    options: [
      { value: 'HAVE', label: 'I have one' },
      { value: 'OK', label: 'Happy to live with one' },
      { value: 'PREFER_NOT', label: 'Prefer no pets' },
      { value: 'ALLERGIC', label: 'Allergic' },
    ],
  },
];

/** "EGG" → "Veg, and eggs are fine" (for profile pages) */
export function answerLabel(field: keyof ProfileInput, value: unknown) {
  const q = QUESTIONS.find((q) => q.field === field);
  return q?.options.find((o) => o.value === value)?.label ?? String(value);
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

/** Stable pastel colour per person, so the same user always has the same avatar colour. */
const AVATAR_COLORS = [
  'var(--color-blush)',
  'var(--color-mint)',
  'var(--color-sky)',
  'var(--color-butter)',
];
export function colorFor(id: string) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
}
