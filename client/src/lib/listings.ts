/** Mirrors the listing shape returned by /api/listings. */
export type Listing = {
  id: string;
  ownerId: string;
  type: 'HAVE_ROOM' | 'NEED_ROOM';
  title: string;
  description: string;
  city: string;
  locality: string;
  rent: number;
  deposit: number;
  bhk: Bhk;
  furnishing: 'FURNISHED' | 'SEMI_FURNISHED' | 'UNFURNISHED';
  amenities: string[];
  photos: string[];
  availableFrom: string;
  status: 'ACTIVE' | 'FILLED' | 'ARCHIVED';
  isBoosted: boolean;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    isVerified: boolean;
    profile: { age: number; occupation: string; photoUrl: string | null } | null;
  };
  /** Added in Stage 4: how well you'd fit with the owner */
  fit?: number | null;
  /** Street address: only shown to the owner and people they've matched with */
  addressLine: string | null;
  pincode: string | null;
  /** Exact for the owner and matches; rounded to about 1 km for everyone else */
  latitude: number | null;
  longitude: number | null;
  exactLocation?: boolean;
};

export type Bhk = '1RK' | '1BHK' | '2BHK' | '3BHK' | '4BHK';
export const BHKS: Bhk[] = ['1RK', '1BHK', '2BHK', '3BHK', '4BHK'];

export type ListingInput = Omit<
  Listing,
  'id' | 'ownerId' | 'status' | 'isBoosted' | 'createdAt' | 'owner' | 'fit' | 'exactLocation'
>;

export type ListingPage = {
  items: Listing[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const FURNISHING_LABEL: Record<Listing['furnishing'], string> = {
  FURNISHED: 'Furnished',
  SEMI_FURNISHED: 'Semi-furnished',
  UNFURNISHED: 'Unfurnished',
};

export const AMENITIES = [
  'Wi-Fi',
  'Washing machine',
  'Fridge',
  'Geyser',
  'Balcony',
  'Lift',
  'Power backup',
  'Parking',
  'Attached bathroom',
  'Cook',
];
