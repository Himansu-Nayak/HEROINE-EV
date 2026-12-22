export interface PublicDealerLocationCandidate {
  name?: string | null;
  city?: string | null;
  address?: string | null;
  active?: boolean;
}

const ODISHA_CITIES_AND_DISTRICTS = new Set([
  'angul', 'anugul', 'balangir', 'bolangir', 'balasore', 'baleshwar', 'baleswar',
  'bargarh', 'baripada', 'bhadrak', 'bhawanipatna', 'bhubaneswar', 'boudh', 'brahmapur',
  'berhampur', 'chhatrapur', 'cuttack', 'deogarh', 'debagarh', 'dhenkanal',
  'gajapati', 'ganjam', 'jagatsinghpur', 'jajpur', 'jeypore', 'jharsuguda',
  'kalahandi', 'kandhamal', 'kendrapara', 'kendujhar', 'keonjhar', 'khordha', 'khurda',
  'konark', 'koraput', 'malkangiri', 'mayurbhanj', 'nabarangpur', 'nayagarh',
  'nuapada', 'paradip', 'paradeep', 'paralakhemundi', 'phulbani', 'puri',
  'rayagada', 'rourkela', 'sambalpur', 'sonepur', 'subarnapur', 'sundargarh',
  'talcher',
]);

const DISALLOWED_MARKERS = [
  '(demo location)',
  'bangalore',
  'bengaluru',
  'indiranagar',
  'koramangala',
  'karnataka',
  'delhi',
  'new delhi',
  'connaught place',
  'mumbai',
  'bandra',
  'maharashtra',
  'pune',
  'hyderabad',
  'telangana',
  'chennai',
  'tamil nadu',
  'kolkata',
  'west bengal',
  'gurugram',
  'gurgaon',
  'noida',
  'haryana',
  'uttar pradesh',
];

function hasDisallowedMarker(value: string): boolean {
  const norm = value.toLowerCase();
  return DISALLOWED_MARKERS.some((marker) => norm.includes(marker));
}

export function isVerifiedPublicOdishaDealer(dealer: PublicDealerLocationCandidate | null | undefined): boolean {
  if (!dealer || dealer.active === false) return false;
  const name = (dealer.name || '').trim();
  const city = (dealer.city || '').trim();
  const address = (dealer.address || '').trim();
  if (!name || !city || !address) return false;
  if (hasDisallowedMarker(name) || hasDisallowedMarker(city) || hasDisallowedMarker(address)) {
    return false;
  }
  return ODISHA_CITIES_AND_DISTRICTS.has(city.toLowerCase());
}
