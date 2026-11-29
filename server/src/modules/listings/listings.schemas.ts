import { z } from 'zod';
import { cloudinaryImageUrl } from '../uploads/cloudinary.js';
import { indianCity, noContactInfo, upcomingDate } from '../../utils/validation.js';

const listingBase = z.object({
  type: z.enum(['HAVE_ROOM', 'NEED_ROOM']).default('HAVE_ROOM'),
  title: z.string().trim().min(8, 'Give the room a clear title (8+ characters)').max(100),
  description: noContactInfo(
    z.string().trim().min(20, 'Describe the room in at least 20 characters').max(2000),
  ),
  city: indianCity,
  locality: z.string().trim().min(2, 'Which area is it in?').max(60),
  rent: z.coerce.number().int().min(1000, 'Rent looks too low').max(200000),
  deposit: z.coerce.number().int().min(0).max(1000000).default(0),
  bhk: z.enum(['1RK', '1BHK', '2BHK', '3BHK', '4BHK']),
  furnishing: z.enum(['FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']),
  amenities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  photos: z.array(cloudinaryImageUrl).max(6, 'Up to 6 photos').default([]),
  availableFrom: upcomingDate,

  // Location (Stage 8). Exact values are only shown to the owner and their matches.
  addressLine: z.string().trim().max(200).nullable().optional(),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a 6-digit pincode')
    .nullable()
    .optional(),
  // Roughly India's bounding box, so a wrong pin (or a made-up one) is caught
  latitude: z.number().min(6).max(38).nullable().optional(),
  longitude: z.number().min(68).max(98).nullable().optional(),
});

export const createListingSchema = listingBase;

/** PATCH also lets the owner change the status (mark as filled / archive). */
export const updateListingSchema = listingBase
  .partial()
  .extend({ status: z.enum(['ACTIVE', 'FILLED', 'ARCHIVED']).optional() });

/**
 * Query string for GET /listings, e.g.
 *   ?city=Hubli&type=HAVE_ROOM&maxRent=10000&sort=rent_asc&page=2
 * Everything in a URL is a string, so numbers are coerced.
 */
export const listingQuerySchema = z.object({
  city: z.string().trim().optional(),
  type: z.enum(['HAVE_ROOM', 'NEED_ROOM']).optional(),
  bhk: z.enum(['1RK', '1BHK', '2BHK', '3BHK', '4BHK']).optional(),
  minRent: z.coerce.number().int().min(0).optional(),
  maxRent: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['newest', 'rent_asc', 'rent_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  verifiedOnly: z.enum(['true', 'false']).default('false'),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type ListingQuery = z.infer<typeof listingQuerySchema>;
