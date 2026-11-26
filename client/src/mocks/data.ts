import type { ScoreLine } from '@/lib/flats';

/**
 * Sample data for the frontend-first build.
 * Every shape here mirrors what the API will return, so each stage
 * only swaps `import { people } from '@/mocks/data'` for a TanStack Query hook.
 */

export type Person = {
  id: string;
  name: string;
  age: number;
  occupation: string;
  city: string;
  area: string;
  bio: string;
  budget: [number, number];
  moveIn: string;
  hasRoom: boolean;
  verified: boolean;
  color: string;
  tags: string[];
  score: number;
  breakdown: ScoreLine[];
};

export const me = {
  id: 'me',
  name: 'Bhoomika',
  age: 21,
  occupation: 'CS student, KLE Tech',
  city: 'Hubli',
  areas: ['Vidyanagar', 'Gokul Road'],
  bio: 'Final-year CSE. Early riser, gym at 7, chai at 8. I like a quiet flat on weekdays and a movie night on Fridays.',
  budget: [7000, 10000] as [number, number],
  moveIn: '1 January',
  verified: true,
  color: 'var(--color-butter)',
  prefs: {
    food: 'Vegetarian, eggs are fine',
    sleep: '11 pm to 6:30 am',
    smoking: 'Never',
    cleanliness: 4,
    guests: 2,
    pets: 'Happy to live with a cat',
  },
};

export const people: Person[] = [
  {
    id: 'riya',
    name: 'Riya',
    age: 24,
    occupation: 'UX designer',
    city: 'Hubli',
    area: 'Vidyanagar',
    bio: 'Designer at a fintech startup, WFH three days a week. I cook dal-rice most nights and I will share.',
    budget: [9000, 11000],
    moveIn: '1 January',
    hasRoom: true,
    verified: true,
    color: 'var(--color-blush)',
    tags: ['Has a 2BHK', 'Cat parent', 'WFH'],
    score: 87,
    breakdown: [
      {
        dimension: 'food',
        score: 20,
        max: 20,
        reason: 'Both vegetarian, eggs are fine',
        fits: true,
      },
      { dimension: 'lights', score: 22, max: 25, reason: 'Both asleep by 11:30 pm', fits: true },
      { dimension: 'air', score: 15, max: 15, reason: 'Neither of you smokes', fits: true },
      {
        dimension: 'tidiness',
        score: 25,
        max: 25,
        reason: 'Both do dishes the same night',
        fits: true,
      },
      {
        dimension: 'social',
        score: 5,
        max: 15,
        reason: 'Riya has friends over most Saturdays',
        fits: false,
      },
    ],
  },
  {
    id: 'ananya',
    name: 'Ananya',
    age: 22,
    occupation: 'MBA student',
    city: 'Hubli',
    area: 'Gokul Road',
    bio: 'Looking for someone to rent a 2BHK with near BVB. Morning person, big on plants, not big on noise.',
    budget: [7000, 9000],
    moveIn: '15 December',
    hasRoom: false,
    verified: true,
    color: 'var(--color-mint)',
    tags: ['Looking together', 'Plants', 'Early riser'],
    score: 92,
    breakdown: [
      { dimension: 'food', score: 20, max: 20, reason: 'Both vegetarian', fits: true },
      { dimension: 'lights', score: 25, max: 25, reason: 'Both asleep by 11 pm', fits: true },
      { dimension: 'air', score: 15, max: 15, reason: 'Neither of you smokes', fits: true },
      {
        dimension: 'tidiness',
        score: 19,
        max: 25,
        reason: 'You rate tidiness 4, Ananya 5',
        fits: true,
      },
      { dimension: 'social', score: 13, max: 15, reason: 'Both prefer a quiet home', fits: true },
    ],
  },
  {
    id: 'sneha',
    name: 'Sneha',
    age: 23,
    occupation: 'Software engineer',
    city: 'Hubli',
    area: 'Deshpande Nagar',
    bio: 'Night-shift support for a US client, so I sleep late and work late. Very clean, very quiet.',
    budget: [8000, 12000],
    moveIn: '1 January',
    hasRoom: true,
    verified: false,
    color: 'var(--color-sky)',
    tags: ['Has a 1RK + room', 'Night shift'],
    score: 64,
    breakdown: [
      {
        dimension: 'food',
        score: 12,
        max: 20,
        reason: 'Sneha cooks non-veg twice a week',
        fits: false,
      },
      {
        dimension: 'lights',
        score: 6,
        max: 25,
        reason: 'Sneha sleeps at 4 am, you at 11 pm',
        fits: false,
      },
      { dimension: 'air', score: 15, max: 15, reason: 'Neither of you smokes', fits: true },
      {
        dimension: 'tidiness',
        score: 25,
        max: 25,
        reason: 'Both rate tidiness 4 or above',
        fits: true,
      },
      {
        dimension: 'social',
        score: 6,
        max: 15,
        reason: 'Mostly fine: rare guests on both sides',
        fits: true,
      },
    ],
  },
  {
    id: 'meera',
    name: 'Meera',
    age: 25,
    occupation: 'Doctor (PG resident)',
    city: 'Hubli',
    area: 'Vidyanagar',
    bio: 'Resident at KIMS, long shifts. I want a calm flat close to the hospital and a flatmate who is fine with odd hours.',
    budget: [9000, 12000],
    moveIn: '1 February',
    hasRoom: true,
    verified: true,
    color: 'var(--color-paper-deep)',
    tags: ['Near KIMS', 'Odd hours', 'Has a 2BHK'],
    score: 78,
    breakdown: [
      { dimension: 'food', score: 16, max: 20, reason: 'Both mostly vegetarian', fits: true },
      {
        dimension: 'lights',
        score: 14,
        max: 25,
        reason: 'Meera sleeps after night shifts',
        fits: false,
      },
      { dimension: 'air', score: 15, max: 15, reason: 'Neither of you smokes', fits: true },
      { dimension: 'tidiness', score: 21, max: 25, reason: 'Both rate tidiness 4', fits: true },
      { dimension: 'social', score: 12, max: 15, reason: 'Both rarely have guests', fits: true },
    ],
  },
];

export type Listing = {
  id: string;
  title: string;
  ownerId: string;
  type: 'HAVE_ROOM' | 'NEED_ROOM';
  locality: string;
  city: string;
  rent: number;
  deposit: number;
  bhk: string;
  furnishing: 'Furnished' | 'Semi-furnished' | 'Unfurnished';
  availableFrom: string;
  amenities: string[];
  description: string;
  boosted: boolean;
  color: string;
};

export const listings: Listing[] = [
  {
    id: 'l1',
    title: 'Sunny room in a 2BHK near Vidyanagar circle',
    ownerId: 'riya',
    type: 'HAVE_ROOM',
    locality: 'Vidyanagar',
    city: 'Hubli',
    rent: 9500,
    deposit: 30000,
    bhk: '2BHK',
    furnishing: 'Semi-furnished',
    availableFrom: '1 January',
    amenities: ['Wi-Fi', 'Washing machine', 'Balcony', 'Geyser', 'Cook twice a week'],
    description:
      'Second bedroom with its own balcony, morning light and a wardrobe. Ten minutes walk to the bus stand, five to the vegetable market. One cat (Biscuit) lives here.',
    boosted: true,
    color: 'var(--color-blush)',
  },
  {
    id: 'l2',
    title: 'Room in a quiet 2BHK close to KIMS',
    ownerId: 'meera',
    type: 'HAVE_ROOM',
    locality: 'Vidyanagar',
    city: 'Hubli',
    rent: 10500,
    deposit: 40000,
    bhk: '2BHK',
    furnishing: 'Furnished',
    availableFrom: '1 February',
    amenities: ['Wi-Fi', 'Fridge', 'Lift', 'Power backup'],
    description:
      'Fully furnished room with attached bathroom on the 4th floor. Building has a lift and a guard. I work long hospital shifts, so the flat is usually quiet.',
    boosted: false,
    color: 'var(--color-mint)',
  },
  {
    id: 'l3',
    title: 'Large room with a work desk, Deshpande Nagar',
    ownerId: 'sneha',
    type: 'HAVE_ROOM',
    locality: 'Deshpande Nagar',
    city: 'Hubli',
    rent: 8000,
    deposit: 25000,
    bhk: '1RK + room',
    furnishing: 'Semi-furnished',
    availableFrom: '1 January',
    amenities: ['Wi-Fi', 'Work desk', 'Geyser'],
    description:
      'Bright room with a big desk, good for WFH. Shared kitchen. I work nights, so mornings are yours.',
    boosted: false,
    color: 'var(--color-sky)',
  },
  {
    id: 'l4',
    title: 'Two students looking for a 2BHK near BVB',
    ownerId: 'ananya',
    type: 'NEED_ROOM',
    locality: 'Gokul Road',
    city: 'Hubli',
    rent: 8000,
    deposit: 0,
    bhk: '2BHK',
    furnishing: 'Semi-furnished',
    availableFrom: '15 December',
    amenities: ['Near college', 'Kitchen'],
    description:
      'Looking for one more person to rent a 2BHK together, budget around ₹8,000 each. Vegetarian kitchen preferred.',
    boosted: false,
    color: 'var(--color-butter)',
  },
];

export type Message = { id: string; from: 'me' | string; body: string; time: string };

export type Conversation = {
  id: string;
  personId: string;
  unread: number;
  messages: Message[];
  meetup?: { place: string; when: string; status: 'PENDING' | 'ACCEPTED' };
};

export const conversations: Conversation[] = [
  {
    id: 'c1',
    personId: 'riya',
    unread: 2,
    messages: [
      { id: 'm1', from: 'riya', body: 'Hi! Saw we matched at 87% 😄', time: '10:02' },
      {
        id: 'm2',
        from: 'me',
        body: 'Hey Riya! Yes, the room looks lovely. Is the balcony shared?',
        time: '10:05',
      },
      {
        id: 'm3',
        from: 'riya',
        body: 'Nope, it is attached to your room. Biscuit might visit though.',
        time: '10:06',
      },
      {
        id: 'm4',
        from: 'me',
        body: 'Haha I am fine with that. FlatFit said you have friends over on Saturdays, how often is that?',
        time: '10:09',
      },
      {
        id: 'm5',
        from: 'riya',
        body: 'Maybe twice a month, and they leave by 11. Want to come see the flat this weekend?',
        time: '10:12',
      },
    ],
    meetup: {
      place: 'Café Coffee Day, Vidyanagar',
      when: 'Sat, 21 Nov, 5:00 pm',
      status: 'PENDING',
    },
  },
  {
    id: 'c2',
    personId: 'ananya',
    unread: 0,
    messages: [
      { id: 'm1', from: 'ananya', body: 'Hii, are you still looking near BVB?', time: 'Yesterday' },
      { id: 'm2', from: 'me', body: 'Yes! What is your budget like?', time: 'Yesterday' },
      {
        id: 'm3',
        from: 'ananya',
        body: 'Around 8k each. Shall we see flats together?',
        time: 'Yesterday',
      },
    ],
  },
];

export const adminQueue = {
  verifications: [
    { id: 'v1', name: 'Sneha', docType: 'College ID', submitted: '2 hours ago' },
    { id: 'v2', name: 'Karthik', docType: 'Employee ID', submitted: '5 hours ago' },
    { id: 'v3', name: 'Priyanka', docType: 'Aadhaar (masked)', submitted: 'Yesterday' },
  ],
  reports: [
    {
      id: 'r1',
      reporter: 'Ananya',
      target: 'Rahul',
      reason: 'Asked for deposit before meeting',
      status: 'OPEN',
    },
    {
      id: 'r2',
      reporter: 'Meera',
      target: 'Vikram',
      reason: 'Fake listing photos',
      status: 'OPEN',
    },
    { id: 'r3', reporter: 'Riya', target: 'Akash', reason: 'Rude messages', status: 'RESOLVED' },
  ],
  stats: { users: 1284, verified: 61, matchesThisWeek: 342, openReports: 2 },
};

export const getPerson = (id: string) => people.find((p) => p.id === id);
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
