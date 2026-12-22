/**
 * Centralized, source-qualified Odisha electric mobility network data.
 *
 * IMPORTANT TRUTH RULES:
 * - The 606 installed public charging stations (165 fast + 441 slow) are a
 *   Government of India / Press Information Bureau report for Odisha dated
 *   16 December 2025 (PRID=2204635). They are NOT a HEROINE-EV asset list and
 *   do NOT prove live uptime, connector availability, or per-district counts.
 * - HEROINE-EV owned / operated / partner / planned / under-development station
 *   counts remain 0 VERIFIED until documentary evidence (site lease/ownership,
 *   OCPP/telemetry integration, partner agreement) is attached by the owner.
 * - No coordinates, addresses, ratings, live bay counts, or "stations today"
 *   figures may be rendered unless they exist in this verified model.
 */

export type VerifiedNetworkCategory =
  | 'HEROINE_EV_OWNED'
  | 'HEROINE_EV_OPERATED'
  | 'PARTNER_LISTED'
  | 'PLANNED'
  | 'UNDER_DEVELOPMENT'
  | 'INDEPENDENT_REPORTED'
  | 'UNVERIFIED';

export interface OdishaNetworkClaim {
  id: string;
  headline: string;
  scope: string;
  qualifier: string;
  sourceLabel: string;
  sourceUrl: string;
  reportedDate: string;
}

export const ODISHA_NETWORK_BRAND = {
  stateLine: 'ODISHA. POWERED BY ELECTRIC.',
  networkLine: '400+ EV Stations. One Growing Electric Mobility Network.',
  supportLine:
    'Statewide digital discovery and owner support across all 30 districts of Odisha.',
  companyLegalLine: 'Kampa Infra and Renewable Energy Developer Private Limited',
} as const;

export const ODISHA_VERIFIED_NETWORK = {
  /** Reported statewide installations (PIB 16 Dec 2025) — independent of HEROINE-EV. */
  reportedStatewideInstalledStations: 606,
  reportedFastChargers: 165,
  reportedSlowChargers: 441,
  reportedDate: '2025-12-16',
  reportedSourceTitle: 'Government of India — Press Information Bureau (PIB), PRID=2204635',
  reportedSourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204635',
  stateMappingReference: 'https://odishatransport.gov.in/evmapping',

  /** HEROINE-EV verified category counts. ALL remain 0 until documentary proof exists. */
  heroineEvOwnedVerified: 0,
  heroineEvOperatedVerified: 0,
  partnerStationsVerified: 0,
  plannedStationsVerified: 0,
  underDevelopmentStationsVerified: 0,
  heroineEvOwnedUnverified: 0,

  /** Independent reported stations are not HEROINE-EV stations. */
  independentReportedStations: 606,

  /** Coverage */
  districtsTotal: 30,
  districtsWithDigitalServiceCoverage: 30,
  districtsWithVerifiedPhysicalPresence: 0,
  districtsWithVerifiedCoordinates: 0,

  /** Verification metadata */
  dataModelVersion: 'phase49.0',
  verificationStatus: 'SOURCE_CITED_PENDING_LIVE_RECHECK',
  verifiedAt: '2026-12-19',
  liveOcppTelemetryIntegrated: false,
  coordinatesVerified: false,
} as const;

export const ODISHA_NETWORK_CLAIMS: OdishaNetworkClaim[] = [
  {
    id: 'statewide-reported-400plus',
    headline: '400+ EV Charging Stations Reported Across Odisha',
    scope:
      'Statewide reported public EV charging installations across Odisha (606 installed stations reported: 165 fast + 441 slow).',
    qualifier:
      'Reported by Government of India PIB (PRID=2204635, 16 Dec 2025). Includes independently reported stations; not all are owned, operated, or affiliated with HEROINE-EV. Live uptime and connector status are not verified.',
    sourceLabel: 'PIB PRID=2204635 (16 Dec 2025)',
    sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204635',
    reportedDate: '2025-12-16',
  },
];

export const ODISHA_NETWORK_DISCLOSURE =
  'Network transparency: 606 installed EV charging stations (165 fast, 441 slow) were reported statewide in Odisha by PIB (PRID=2204635, 16 Dec 2025). HEROINE-EV does not claim ownership or operation of independently reported stations. HEROINE-EV owned/partner/planned station counts are 0 verified pending documentary and OCPP telemetry confirmation.';

export const ODISHA_NETWORK_CATEGORY_LABELS: Record<VerifiedNetworkCategory, string> = {
  HEROINE_EV_OWNED: 'HEROINE-EV Owned (Verified)',
  HEROINE_EV_OPERATED: 'HEROINE-EV Operated (Verified)',
  PARTNER_LISTED: 'Partner Listed (Verified)',
  PLANNED: 'Planned (Verified)',
  UNDER_DEVELOPMENT: 'Under Development (Verified)',
  INDEPENDENT_REPORTED: 'Independently Reported',
  UNVERIFIED: 'Unverified',
};

export const ODISHA_NETWORK_CATEGORY_COUNTS: Array<{
  category: VerifiedNetworkCategory;
  count: number;
  status: string;
}> = [
  {
    category: 'HEROINE_EV_OWNED',
    count: ODISHA_VERIFIED_NETWORK.heroineEvOwnedVerified,
    status: 'Documentary proof pending',
  },
  {
    category: 'HEROINE_EV_OPERATED',
    count: ODISHA_VERIFIED_NETWORK.heroineEvOperatedVerified,
    status: 'OCPP live telemetry pending',
  },
  {
    category: 'PARTNER_LISTED',
    count: ODISHA_VERIFIED_NETWORK.partnerStationsVerified,
    status: 'Partner agreements pending',
  },
  {
    category: 'PLANNED',
    count: ODISHA_VERIFIED_NETWORK.plannedStationsVerified,
    status: 'No verified planned sites',
  },
  {
    category: 'UNDER_DEVELOPMENT',
    count: ODISHA_VERIFIED_NETWORK.underDevelopmentStationsVerified,
    status: 'No verified active builds',
  },
  {
    category: 'INDEPENDENT_REPORTED',
    count: ODISHA_VERIFIED_NETWORK.independentReportedStations,
    status: 'PIB statewide report, 16 Dec 2025',
  },
];

export function formatVerifiedCount(count: number): string {
  return new Intl.NumberFormat('en-IN').format(count);
}
