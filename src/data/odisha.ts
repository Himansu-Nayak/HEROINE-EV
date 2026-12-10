export type ServiceCoverageStatus =
  | 'DIGITAL_SERVICE_AVAILABLE'
  | 'AUTHORIZED_DEALER_AVAILABLE'
  | 'VERIFIED_SERVICE_CENTRE_AVAILABLE'
  | 'MOBILE_SERVICE_AVAILABLE'
  | 'COMING_SOON'
  | 'SERVICE_COVERAGE_UNVERIFIED';

export interface OdishaDistrictRecord {
  id: string;
  name: string;
  odiaName: string;
  region: 'Central' | 'Coastal' | 'Northern' | 'Southern' | 'Western';
  primaryCity: string;
  pinPrefixes: string[];
  digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE';
  physicalCoverageStatus: ServiceCoverageStatus;
  digitalServices: string[];
}

export const ODISHA_DISTRICTS: OdishaDistrictRecord[] = [
  { id: 'angul', name: 'Angul', odiaName: 'ଅନୁଗୋଳ', region: 'Central', primaryCity: 'Angul / Talcher', pinPrefixes: ['759'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'boudh', name: 'Boudh', odiaName: 'ବୌଦ୍ଧ', region: 'Central', primaryCity: 'Boudh', pinPrefixes: ['762'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'balangir', name: 'Balangir', odiaName: 'ବଲାଙ୍ଗୀର', region: 'Western', primaryCity: 'Balangir', pinPrefixes: ['767'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'bargarh', name: 'Bargarh', odiaName: 'ବରଗଡ଼', region: 'Western', primaryCity: 'Bargarh', pinPrefixes: ['768'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'balasore', name: 'Balasore', odiaName: 'ବାଲେଶ୍ୱର', region: 'Northern', primaryCity: 'Balasore', pinPrefixes: ['756'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'bhadrak', name: 'Bhadrak', odiaName: 'ଭଦ୍ରକ', region: 'Coastal', primaryCity: 'Bhadrak', pinPrefixes: ['756'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'cuttack', name: 'Cuttack', odiaName: 'କଟକ', region: 'Coastal', primaryCity: 'Cuttack', pinPrefixes: ['753', '754'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'deogarh', name: 'Deogarh', odiaName: 'ଦେବଗଡ଼', region: 'Northern', primaryCity: 'Deogarh', pinPrefixes: ['768'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'dhenkanal', name: 'Dhenkanal', odiaName: 'ଢେଙ୍କାନାଳ', region: 'Central', primaryCity: 'Dhenkanal', pinPrefixes: ['759'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'ganjam', name: 'Ganjam', odiaName: 'ଗଞ୍ଜାମ', region: 'Southern', primaryCity: 'Berhampur', pinPrefixes: ['760', '761'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'gajapati', name: 'Gajapati', odiaName: 'ଗଜପତି', region: 'Southern', primaryCity: 'Paralakhemundi', pinPrefixes: ['761'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'jharsuguda', name: 'Jharsuguda', odiaName: 'ଝାରସୁଗୁଡ଼ା', region: 'Western', primaryCity: 'Jharsuguda', pinPrefixes: ['768'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'jajpur', name: 'Jajpur', odiaName: 'ଯାଜପୁର', region: 'Coastal', primaryCity: 'Jajpur Road', pinPrefixes: ['755'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'jagatsinghpur', name: 'Jagatsinghpur', odiaName: 'ଜଗତସିଂହପୁର', region: 'Coastal', primaryCity: 'Paradip / Jagatsinghpur', pinPrefixes: ['754'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'khordha', name: 'Khordha', odiaName: 'ଖୋର୍ଦ୍ଧା', region: 'Coastal', primaryCity: 'Bhubaneswar', pinPrefixes: ['751', '752'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'keonjhar', name: 'Keonjhar', odiaName: 'କେନ୍ଦୁଝର', region: 'Northern', primaryCity: 'Keonjhar', pinPrefixes: ['758'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'kalahandi', name: 'Kalahandi', odiaName: 'କଳାହାଣ୍ଡି', region: 'Southern', primaryCity: 'Bhawanipatna', pinPrefixes: ['766'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'kandhamal', name: 'Kandhamal', odiaName: 'କନ୍ଧମାଳ', region: 'Southern', primaryCity: 'Phulbani', pinPrefixes: ['762'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'koraput', name: 'Koraput', odiaName: 'କୋରାପୁଟ', region: 'Southern', primaryCity: 'Koraput / Jeypore', pinPrefixes: ['764'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'kendrapara', name: 'Kendrapara', odiaName: 'କେନ୍ଦ୍ରାପଡ଼ା', region: 'Coastal', primaryCity: 'Kendrapara', pinPrefixes: ['754'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'malkangiri', name: 'Malkangiri', odiaName: 'ମାଲକାନଗିରି', region: 'Southern', primaryCity: 'Malkangiri', pinPrefixes: ['764'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'mayurbhanj', name: 'Mayurbhanj', odiaName: 'ମୟୂରଭଞ୍ଜ', region: 'Northern', primaryCity: 'Baripada', pinPrefixes: ['757'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'nabarangpur', name: 'Nabarangpur', odiaName: 'ନବରଙ୍ଗପୁର', region: 'Southern', primaryCity: 'Nabarangpur', pinPrefixes: ['764'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'nuapada', name: 'Nuapada', odiaName: 'ନୂଆପଡ଼ା', region: 'Western', primaryCity: 'Nuapada', pinPrefixes: ['766'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'nayagarh', name: 'Nayagarh', odiaName: 'ନୟାଗଡ଼', region: 'Central', primaryCity: 'Nayagarh', pinPrefixes: ['752'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'puri', name: 'Puri', odiaName: 'ପୁରୀ', region: 'Coastal', primaryCity: 'Puri / Konark', pinPrefixes: ['752'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'rayagada', name: 'Rayagada', odiaName: 'ରାୟଗଡ଼ା', region: 'Southern', primaryCity: 'Rayagada', pinPrefixes: ['765'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'sambalpur', name: 'Sambalpur', odiaName: 'ସମ୍ବଲପୁର', region: 'Western', primaryCity: 'Sambalpur', pinPrefixes: ['768'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'subarnapur', name: 'Subarnapur', odiaName: 'ସୁବର୍ଣ୍ଣପୁର', region: 'Western', primaryCity: 'Sonepur', pinPrefixes: ['767'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'SERVICE_COVERAGE_UNVERIFIED', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
  { id: 'sundargarh', name: 'Sundargarh', odiaName: 'ସୁନ୍ଦରଗଡ଼', region: 'Northern', primaryCity: 'Rourkela / Sundargarh', pinPrefixes: ['769', '770'], digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE', physicalCoverageStatus: 'COMING_SOON', digitalServices: ['Enquiry', 'Reservation Hold', 'Service Queue', 'Warranty Support'] },
];

export const ODISHA_CHARGING_SUMMARY = {
  totalInstalledStations: 606,
  fastChargers: 165,
  slowChargers: 441,
  sourceTitle: 'Government of India — Press Information Bureau (PIB)',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204635',
  stateMappingUrl: 'https://odishatransport.gov.in/evmapping',
  reportedDate: '2025-12-16',
  methodologyNote:
    'Reported 5-year cumulative EV charging station installations in Odisha as of 16 December 2025 (165 fast + 441 slow). Installation count does not guarantee real-time live uptime; live OCPP telemetry integration is pending.',
};

export type ChargingStationStatus =
  | 'OPERATIONAL'
  | 'PLANNED'
  | 'TEMPORARILY_UNAVAILABLE'
  | 'UNVERIFIED'
  | 'DECOMMISSIONED';

export interface OdishaChargingDirectoryEntry {
  id: string;
  name: string;
  districtId: string;
  districtName: string;
  city: string;
  pinCode: string;
  chargerCategory: 'fast' | 'slow' | 'hybrid';
  connectorSummary: string;
  operator: string;
  status: ChargingStationStatus;
  lastVerifiedAt: string;
  sourceRef: string;
}

export const ODISHA_CHARGING_DIRECTORY: OdishaChargingDirectoryEntry[] = [
  {
    id: 'od-khordha-bbsr-01',
    name: 'Bhubaneswar EV Corridor Node (Khordha)',
    districtId: 'khordha',
    districtName: 'Khordha',
    city: 'Bhubaneswar',
    pinCode: '751001',
    chargerCategory: 'fast',
    connectorSummary: 'Connector availability verified via Odisha Transport EV Mapping',
    operator: 'Odisha Public EV Grid',
    status: 'UNVERIFIED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
  {
    id: 'od-cuttack-01',
    name: 'Cuttack Civic Charging Corridor',
    districtId: 'cuttack',
    districtName: 'Cuttack',
    city: 'Cuttack',
    pinCode: '753001',
    chargerCategory: 'hybrid',
    connectorSummary: 'AC/DC public charging corridor (status unverified live)',
    operator: 'Odisha Public EV Grid',
    status: 'UNVERIFIED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
  {
    id: 'od-puri-01',
    name: 'Puri – Konark Coastal EV Corridor',
    districtId: 'puri',
    districtName: 'Puri',
    city: 'Puri',
    pinCode: '752001',
    chargerCategory: 'fast',
    connectorSummary: 'Coastal corridor charging discovery node',
    operator: 'Odisha Public EV Grid',
    status: 'PLANNED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
  {
    id: 'od-sundargarh-rkl-01',
    name: 'Rourkela Industrial EV Node (Sundargarh)',
    districtId: 'sundargarh',
    districtName: 'Sundargarh',
    city: 'Rourkela',
    pinCode: '769001',
    chargerCategory: 'fast',
    connectorSummary: 'Northern Odisha EV corridor node',
    operator: 'Odisha Public EV Grid',
    status: 'UNVERIFIED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
  {
    id: 'od-sambalpur-01',
    name: 'Sambalpur Western Corridor Hub',
    districtId: 'sambalpur',
    districtName: 'Sambalpur',
    city: 'Sambalpur',
    pinCode: '768001',
    chargerCategory: 'slow',
    connectorSummary: 'Western Odisha public charging node',
    operator: 'Odisha Public EV Grid',
    status: 'UNVERIFIED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
  {
    id: 'od-ganjam-bpm-01',
    name: 'Berhampur Southern EV Node (Ganjam)',
    districtId: 'ganjam',
    districtName: 'Ganjam',
    city: 'Berhampur',
    pinCode: '760001',
    chargerCategory: 'hybrid',
    connectorSummary: 'Southern Odisha public charging node',
    operator: 'Odisha Public EV Grid',
    status: 'UNVERIFIED',
    lastVerifiedAt: '2025-12-16',
    sourceRef: 'odishatransport.gov.in/evmapping',
  },
];

export const ODISHA_PRIMARY_CITIES = [
  'Bhubaneswar · OD',
  'Cuttack · OD',
  'Rourkela · OD',
  'Sambalpur · OD',
  'Berhampur · OD',
  'Puri · OD',
  'Balasore · OD',
];
