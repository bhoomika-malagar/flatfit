import { z } from 'zod';
import { cloudinaryImageUrl } from '../uploads/cloudinary.js';
import { indianCity, noContactInfo, upcomingDate } from '../../utils/validation.js';

/**
 * Everything the onboarding quiz + profile form send.
 * z.enum values must match the Prisma enums in schema.prisma.
 */
const base = z.object({
  age: z.coerce.number().int().min(18, 'You need to be 18 or older').max(99),
  gender: z.enum(['WOMAN', 'MAN', 'NON_BINARY']),
  occupation: z.string().trim().min(2, 'Tell people what you do').max(80),
  bio: noContactInfo(z.string().trim().max(500, 'Keep it under 500 characters')).default(''),
  city: indianCity,
  areas: z.array(z.string().trim().min(2).max(40)).max(5, 'Pick up to 5 areas').default([]),
  budgetMin: z.coerce.number().int().min(1000).max(200000),
  budgetMax: z.coerce.number().int().min(1000).max(200000),
  moveInDate: upcomingDate,
  genderPreference: z.enum(['SAME', 'ANY']).default('ANY'),
  stayLength: z.enum(['SHORT', 'MEDIUM', 'LONG', 'VERY_LONG', 'FLEXIBLE']).default('FLEXIBLE'),
  photoUrl: cloudinaryImageUrl.nullable().optional(), // null removes the photo

  food: z.enum(['VEG', 'EGG', 'NON_VEG']),
  cooking: z.enum(['OFTEN', 'SOMETIMES', 'RARELY']),
  sleep: z.enum(['EARLY', 'LATE', 'VERY_LATE', 'SHIFTS']),
  wfh: z.enum(['OFTEN', 'SOMETIMES', 'RARELY']),
  smoking: z.enum(['NEVER', 'OUTSIDE', 'ANYWHERE']),
  drinking: z.enum(['NEVER', 'SOMETIMES', 'FINE']),
  dishes: z.coerce.number().int().min(1).max(4),
  cleaning: z.enum(['CHART', 'MAID', 'AD_HOC']),
  guests: z.coerce.number().int().min(1).max(4),
  pets: z.enum(['HAVE', 'OK', 'PREFER_NOT', 'ALLERGIC']),
});

const budgetOrder = (v: { budgetMin?: number; budgetMax?: number }) =>
  v.budgetMin === undefined || v.budgetMax === undefined || v.budgetMin <= v.budgetMax;
const budgetError = { message: 'Minimum budget must be less than maximum', path: ['budgetMax'] };

/** PUT /profiles/me: the full profile (create or replace) */
export const upsertProfileSchema = base.refine(budgetOrder, budgetError);

/** PATCH /profiles/me: any subset of fields */
export const updateProfileSchema = base.partial().refine(budgetOrder, budgetError);

export type UpsertProfileInput = z.infer<typeof upsertProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
