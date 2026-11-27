/**
 * Demo data: realistic people and rooms in Hubli, plus a demo login.
 *
 *   npm run db:seed -w server
 *
 * Safe to run again: it deletes the previous demo accounts (emails ending
 * in @flatfit.demo) and recreates them. Real accounts are never touched.
 *
 * Demo login → demo@flatfit.demo / flatmate123
 * Riya and Ananya have already liked the demo account, so liking them back on
 * Discover creates a match straight away. The demo account is already matched
 * with Meera, with a short chat and a meet-up request waiting.
 *
 * Admin login → admin@flatfit.demo / flatmate123
 * Has two open reports and two ID verification requests waiting in the Admin panel.
 */
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { computeScore } from '../src/modules/matching/score.js';

const PASSWORD = 'flatmate123';
const DOMAIN = '@flatfit.demo';
const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

type Person = {
  key: string;
  name: string;
  intent?: 'NEED_ROOM' | 'HAVE_ROOM';
  verified?: boolean;
  profile: Omit<Prisma.ProfileCreateWithoutUserInput, 'city'>;
};

const lifestyle = {
  food: 'EGG',
  cooking: 'SOMETIMES',
  sleep: 'EARLY',
  wfh: 'RARELY',
  smoking: 'NEVER',
  drinking: 'NEVER',
  dishes: 2,
  cleaning: 'CHART',
  guests: 1,
  pets: 'OK',
} as const;

const woman = { gender: 'WOMAN', genderPreference: 'SAME' } as const;

const people: Person[] = [
  {
    key: 'demo',
    name: 'Aditi Rao',
    verified: true,
    profile: {
      ...woman,
      ...lifestyle,
      age: 22,
      occupation: 'CS student, KLE Tech',
      bio: 'Final-year CSE. Gym at 7, chai at 8, quiet on weekdays and a movie on Fridays.',
      areas: ['Vidyanagar', 'Gokul Road'],
      budgetMin: 7000,
      budgetMax: 10000,
      moveInDate: days(35),
    },
  },
  {
    key: 'riya',
    name: 'Riya Kulkarni',
    intent: 'HAVE_ROOM',
    verified: true,
    profile: {
      ...woman,
      ...lifestyle,
      food: 'EGG',
      wfh: 'SOMETIMES',
      guests: 3,
      pets: 'HAVE',
      age: 24,
      occupation: 'UX designer at a fintech startup',
      bio: 'WFH three days a week. I cook dal-rice most nights and I will share. My cat Biscuit is very polite.',
      areas: ['Vidyanagar'],
      budgetMin: 9000,
      budgetMax: 11000,
      moveInDate: days(30),
    },
  },
  {
    key: 'ananya',
    name: 'Ananya Desai',
    verified: true,
    profile: {
      ...woman,
      ...lifestyle,
      food: 'VEG',
      dishes: 1,
      age: 22,
      occupation: 'MBA student',
      bio: 'Looking for someone to rent a 2BHK with near BVB. Morning person, big on plants, not big on noise.',
      areas: ['Gokul Road'],
      budgetMin: 7000,
      budgetMax: 9000,
      moveInDate: days(25),
    },
  },
  {
    key: 'meera',
    name: 'Meera Patil',
    intent: 'HAVE_ROOM',
    verified: true,
    profile: {
      ...woman,
      ...lifestyle,
      sleep: 'SHIFTS',
      age: 25,
      occupation: 'Doctor, PG resident at KIMS',
      bio: 'Long hospital shifts, so I want a calm flat close to KIMS and a flatmate who is fine with odd hours.',
      areas: ['Vidyanagar'],
      budgetMin: 9000,
      budgetMax: 12000,
      moveInDate: days(50),
    },
  },
  {
    key: 'sneha',
    name: 'Sneha Joshi',
    intent: 'HAVE_ROOM',
    profile: {
      ...woman,
      ...lifestyle,
      food: 'NON_VEG',
      sleep: 'VERY_LATE',
      wfh: 'OFTEN',
      dishes: 2,
      age: 23,
      occupation: 'Software engineer, night support',
      bio: 'Night-shift support for a US client, so I sleep late and work late. Very clean, very quiet.',
      areas: ['Deshpande Nagar'],
      budgetMin: 8000,
      budgetMax: 12000,
      moveInDate: days(40),
    },
  },
  {
    key: 'kavya',
    name: 'Kavya Hegde',
    profile: {
      ...woman,
      ...lifestyle,
      sleep: 'LATE',
      guests: 2,
      drinking: 'SOMETIMES',
      cleaning: 'MAID',
      age: 23,
      occupation: 'Data analyst',
      bio: 'New in Hubli for work. Into badminton and long walks, happy to split a cook.',
      areas: ['Keshwapur'],
      budgetMin: 6000,
      budgetMax: 9000,
      moveInDate: days(20),
    },
  },
  {
    key: 'pooja',
    name: 'Pooja Shetty',
    profile: {
      ...woman,
      ...lifestyle,
      food: 'NON_VEG',
      sleep: 'LATE',
      dishes: 3,
      guests: 3,
      cleaning: 'AD_HOC',
      drinking: 'FINE',
      age: 26,
      occupation: 'Marketing manager',
      bio: 'Weekend host, weekday hermit. I make a great fish curry.',
      areas: ['Gokul Road'],
      budgetMin: 8000,
      budgetMax: 11000,
      moveInDate: days(45),
    },
  },
  {
    key: 'karthik',
    name: 'Karthik Naik',
    intent: 'HAVE_ROOM',
    profile: {
      ...lifestyle,
      gender: 'MAN',
      genderPreference: 'SAME',
      food: 'NON_VEG',
      sleep: 'LATE',
      age: 24,
      occupation: 'Backend developer',
      bio: 'Two of us in a 3BHK near Unkal Lake, one room free. Cricket on Sundays.',
      areas: ['Unkal'],
      budgetMin: 7000,
      budgetMax: 10000,
      moveInDate: days(30),
    },
  },
  {
    key: 'rahul',
    name: 'Rahul Bhat',
    profile: {
      ...lifestyle,
      gender: 'MAN',
      genderPreference: 'ANY',
      sleep: 'LATE',
      age: 23,
      occupation: 'Mechanical engineer',
      bio: 'Quiet, tidy, cooks on weekends. Fine with any flatmate who keeps the kitchen clean.',
      areas: ['Vidyanagar'],
      budgetMin: 7000,
      budgetMax: 10000,
      moveInDate: days(30),
    },
  },
];

const listings: (Omit<Prisma.ListingCreateWithoutOwnerInput, 'city'> & { owner: string })[] = [
  {
    owner: 'riya',
    title: 'Sunny room in a 2BHK near Vidyanagar circle',
    description:
      'Second bedroom with its own balcony, morning light and a wardrobe. Ten minutes walk to the bus stand, five to the vegetable market. One cat (Biscuit) lives here.',
    locality: 'Vidyanagar',
    rent: 9500,
    deposit: 30000,
    bhk: '2BHK',
    furnishing: 'SEMI_FURNISHED',
    amenities: ['Wi-Fi', 'Washing machine', 'Balcony', 'Geyser', 'Cook'],
    availableFrom: days(30),
    isBoosted: true,
  },
  {
    owner: 'meera',
    title: 'Quiet furnished room close to KIMS',
    description:
      'Fully furnished room with attached bathroom on the 4th floor. Building has a lift and a guard. I work long hospital shifts, so the flat is usually calm.',
    locality: 'Vidyanagar',
    rent: 10500,
    deposit: 40000,
    bhk: '2BHK',
    furnishing: 'FURNISHED',
    amenities: ['Wi-Fi', 'Fridge', 'Lift', 'Power backup', 'Attached bathroom'],
    availableFrom: days(50),
  },
  {
    owner: 'sneha',
    title: 'Large room with a work desk, Deshpande Nagar',
    description:
      'Bright room with a big desk, good for WFH. Shared kitchen. I work nights, so mornings are all yours.',
    locality: 'Deshpande Nagar',
    rent: 8000,
    deposit: 25000,
    bhk: '2BHK',
    furnishing: 'SEMI_FURNISHED',
    amenities: ['Wi-Fi', 'Geyser'],
    availableFrom: days(40),
  },
  {
    owner: 'ananya',
    type: 'NEED_ROOM',
    title: 'Looking for a flatmate to rent a 2BHK near BVB',
    description:
      'Looking for one more person to rent a 2BHK together, around ₹8,000 each. Vegetarian kitchen preferred, early mornings, lots of plants.',
    locality: 'Gokul Road',
    rent: 8000,
    deposit: 0,
    bhk: '2BHK',
    furnishing: 'SEMI_FURNISHED',
    amenities: ['Kitchen'],
    availableFrom: days(25),
  },
  {
    owner: 'karthik',
    title: 'Room free in a 3BHK near Unkal Lake',
    description:
      'Spacious room in a 3BHK shared with two working professionals. Lake walks in the evening, maid comes daily.',
    locality: 'Unkal',
    rent: 7500,
    deposit: 20000,
    bhk: '3BHK',
    furnishing: 'FURNISHED',
    amenities: ['Wi-Fi', 'Washing machine', 'Parking', 'Fridge'],
    availableFrom: days(30),
  },
  {
    owner: 'rahul',
    title: '1BHK to share near Vidyanagar, budget friendly',
    description:
      'Simple 1BHK with a separate hall that works as a second room. Good water supply, close to the bus stop.',
    locality: 'Vidyanagar',
    rent: 6500,
    deposit: 15000,
    bhk: '1BHK',
    furnishing: 'UNFURNISHED',
    amenities: ['Geyser'],
    availableFrom: days(30),
  },
];

async function main() {
  const removed = await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const ids: Record<string, string> = {};

  for (const p of people) {
    const user = await prisma.user.create({
      data: {
        email: `${p.key}${DOMAIN}`,
        name: p.name,
        passwordHash,
        intent: p.intent ?? 'NEED_ROOM',
        isVerified: p.verified ?? false,
        profile: { create: { ...p.profile, city: 'Hubli' } },
      },
    });
    ids[p.key] = user.id;
  }

  for (const { owner, ...l } of listings) {
    await prisma.listing.create({ data: { ...l, city: 'Hubli', ownerId: ids[owner]! } });
  }

  // These people already liked the demo account → liking them back is an instant match
  for (const key of ['riya', 'ananya', 'meera']) {
    await prisma.swipe.create({
      data: { fromUserId: ids[key]!, toUserId: ids.demo!, action: 'LIKE' },
    });
  }

  // The demo account already matched with Meera, so Chats isn't empty
  await prisma.swipe.create({
    data: { fromUserId: ids.demo!, toUserId: ids.meera!, action: 'LIKE' },
  });
  const [demoProfile, meeraProfile] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: ids.demo! } }),
    prisma.profile.findUniqueOrThrow({ where: { userId: ids.meera! } }),
  ]);
  const { score, breakdown } = computeScore(demoProfile, meeraProfile);
  const [userAId, userBId] = [ids.demo!, ids.meera!].sort() as [string, string];
  const match = await prisma.match.create({
    data: { userAId, userBId, score, breakdown: breakdown as unknown as Prisma.InputJsonValue },
  });

  const minutesAgo = (n: number) => new Date(Date.now() - n * 60 * 1000);
  const chat: [string, string, number][] = [
    ['meera', 'Hi Aditi! FlatFit says we fit well, except my shift timings 😅', 95],
    ['demo', 'Hi Meera! Shifts are fine, I sleep early and I am a deep sleeper.', 90],
    ['meera', 'Perfect. The room is close to KIMS, ten minutes from the bus stand.', 88],
    ['demo', 'Sounds great. Is the room furnished?', 60],
    ['meera', 'Fully furnished, attached bathroom too. Want to come see it this weekend?', 12],
  ];
  for (const [from, body, ago] of chat) {
    await prisma.message.create({
      data: { matchId: match.id, senderId: ids[from]!, body, createdAt: minutesAgo(ago) },
    });
  }
  await prisma.meetupRequest.create({
    data: {
      matchId: match.id,
      proposedById: ids.meera!,
      place: 'Café Coffee Day, Vidyanagar',
      startsAt: days(3),
    },
  });

  // ── Admin account + things waiting for review ──
  const adminUser = await prisma.user.create({
    data: {
      email: `admin${DOMAIN}`,
      name: 'FlatFit Admin',
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
    },
  });
  await prisma.report.createMany({
    data: [
      {
        reporterId: ids.ananya!,
        targetUserId: ids.pooja!,
        reason: 'SCAM',
        details: 'Asked me to send a ₹5,000 "token amount" on UPI before showing the flat.',
      },
      {
        reporterId: ids.kavya!,
        targetUserId: ids.rahul!,
        reason: 'FAKE_PROFILE',
        details: 'Photos look like they are from a stock website.',
      },
    ],
  });
  // Stand-in document images (Cloudinary's public demo sample), since the seed can't upload
  const sampleDoc = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
  await prisma.verification.createMany({
    data: [
      { userId: ids.sneha!, docType: 'EMPLOYEE_ID', docPhotoUrl: sampleDoc },
      { userId: ids.kavya!, docType: 'COLLEGE_ID', docPhotoUrl: sampleDoc },
    ],
  });

  console.log(`Removed ${removed.count} old demo accounts.`);
  console.log(`Created ${people.length} people and ${listings.length} rooms in Hubli.`);
  console.log(`Demo login: demo${DOMAIN} / ${PASSWORD}`);
  console.log(`Admin login: ${adminUser.email} / ${PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
