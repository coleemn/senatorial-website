export const DEFAULT_COUNTY = "Murang'a";

// All 47 official counties of Kenya (alphabetical)
export const KENYA_COUNTIES = [
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Garissa',
  'Homa Bay',
  'Isiolo',
  'Kajiado',
  'Kakamega',
  'Kericho',
  'Kiambu',
  'Kilifi',
  'Kirinyaga',
  'Kisii',
  'Kisumu',
  'Kitui',
  'Kwale',
  'Laikipia',
  'Lamu',
  'Machakos',
  'Makueni',
  'Mandera',
  'Marsabit',
  'Meru',
  'Migori',
  'Mombasa',
  "Murang'a",
  'Nairobi',
  'Nakuru',
  'Nandi',
  'Narok',
  'Nyamira',
  'Nyandarua',
  'Nyeri',
  'Samburu',
  'Siaya',
  'Taita-Taveta',
  'Tana River',
  'Tharaka-Nithi',
  'Trans Nzoia',
  'Turkana',
  'Uasin Gishu',
  'Vihiga',
  'Wajir',
  'West Pokot',
];

export const VOLUNTEER_INTERESTS = [
  'Community Outreach',
  'Event Organisation',
  'Digital Marketing and Social Media',
  'Community Mobilisation',
  'Campaign Coordination',
  'Administrative Support',
  'Other',
];

export const VOLUNTEER_AVAILABILITY = ['Weekdays', 'Weekends', 'Flexible'];

export const VOLUNTEER_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'approved', label: 'Approved' },
  { value: 'declined', label: 'Declined' },
];

export function normalizeClientWhatsApp(raw) {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  let digits = cleaned.replace(/^\+/, '');
  if (/^0[17]\d{8}$/.test(digits)) {
    digits = `254${digits.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(digits)) {
    digits = `254${digits}`;
  }
  if (!/^254[17]\d{8}$/.test(digits)) return null;
  return `+${digits}`;
}

export function isValidClientEmail(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}
