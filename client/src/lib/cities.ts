/** Shared city constants (kept out of CityPicker.tsx so React Fast Refresh works). */

// Old or common names people still search for
export const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bombay: 'Mumbai',
  calcutta: 'Kolkata',
  madras: 'Chennai',
  mysore: 'Mysuru',
  mangalore: 'Mangaluru',
  hubli: 'Hubballi',
  gurugram: 'Gurgaon',
  trivandrum: 'Thiruvananthapuram',
  kochi: 'Cochin',
  vizag: 'Visakhapatnam',
  banaras: 'Varanasi',
  poona: 'Pune',
  belgaum: 'Belagavi',
  gulbarga: 'Kalaburgi',
  shivamogga: 'Shimoga',
  baroda: 'Vadodara',
  pondicherry: 'Puducherry',
};

export const POPULAR_CITIES = [
  'Bengaluru, Karnataka',
  'Mumbai, Maharashtra',
  'Pune, Maharashtra',
  'Hyderabad, Telangana',
  'New Delhi, Delhi',
  'Chennai, Tamil Nadu',
  'Kolkata, West Bengal',
  'Gurgaon, Haryana',
];
