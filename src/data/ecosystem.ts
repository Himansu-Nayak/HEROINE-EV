import type {
  AccessoryItem,
  CareerRole,
  ExperienceStudio,
  NewsArticle,
  ServiceCentre,
  ChargingNetworkHub,
} from '@/types';

export const ACCESSORIES: AccessoryItem[] = [
  {
    id: 'home-dock-pro',
    name: 'Home Dock Pro Wallbox',
    category: 'charging',
    priceInr: 0,
    priceFormatted: 'Price to be announced',
    badge: 'CHARGING HARDWARE // 01',
    compatibility: 'Pulse S / Universal — Compatibility to be confirmed',
    image: '/images/bespoke/asset_battery_cutaway.png',
    alt: 'HEROINE Home Dock Pro Wallbox with brushed aluminum modular battery dock',
    description:
      'High-efficiency wall-mounted charging dock designed for home telemetry sync and rapid top-up (final specifications to be confirmed).',
    specs: ['3.3 kW Dual Output', '15A Domestic Compatible', 'IP65 Rated Enclosure', 'OTA Telemetry Sync'],
  },
  {
    id: 'carbon-modular-helmet',
    name: 'Carbon-Fiber Modular Helmet',
    category: 'safety',
    priceInr: 0,
    priceFormatted: 'Price to be announced',
    badge: 'HEAD PROTECTION // 02',
    compatibility: 'Pulse S / Universal — Compatibility to be confirmed',
    image: '/images/stitch/17-matte-carbon-fiber-modular-motorcycl-4ce17a1b.jpg',
    alt: 'Matte carbon-fiber modular motorcycle helmet with emerald green telemetry accent',
    description:
      'Aerodynamic carbon-composite shell with anti-fog dark visor and optional NFC swap-station authentication.',
    specs: ['Carbon Composite Shell', 'ECE 22.06 Target Spec', 'NFC Auth Ready', 'Quick-Release Visor'],
  },
  {
    id: 'touring-top-box',
    name: 'All-Weather Touring Top Box',
    category: 'touring',
    priceInr: 0,
    priceFormatted: 'Price to be announced',
    badge: 'CARGO SYSTEM // 03',
    compatibility: 'Pulse S / Universal — Compatibility to be confirmed',
    image: '/images/stitch/18-aerodynamic-all-weather-touring-top--bc2cf150.jpg',
    alt: 'Aerodynamic all-weather touring top box in dark anodized aluminum',
    description:
      'Anodized aluminum and matte composite rear luggage module with integrated LED brake light strip.',
    specs: ['36L Modular Capacity', 'IP67 Weather Seal', 'Quick-Lock Rail Mount', 'Integrated LED Tail Strip'],
  },
  {
    id: 'smart-nfc-key-fob',
    name: 'Smart NFC Key Fob',
    category: 'connectivity',
    priceInr: 0,
    priceFormatted: 'Price to be announced',
    badge: 'ACCESS CONTROL // 04',
    compatibility: 'Pulse S / Universal — Compatibility to be confirmed',
    image: '/images/stitch/19-minimalist-futuristic-smart-nfc-key--9cc2de63.jpg',
    alt: 'Minimalist gunmetal titanium Smart NFC Key Fob with status LED',
    description:
      'Machined gunmetal titanium proximity fob with dual-color telemetry LED and encrypted NFC pairing.',
    specs: ['ED25519 Encrypted NFC', '1.5m Auto-Unlock', 'IP68 Sealed Titanium', 'CR2032 Multi-Year Cell'],
  },
  {
    id: 'ergonomic-gel-seat',
    name: 'Ergonomic Gel Seat',
    category: 'ergonomics',
    priceInr: 0,
    priceFormatted: 'Price to be announced',
    badge: 'ERGONOMICS // 05',
    compatibility: 'Pulse S / Universal — Compatibility to be confirmed',
    image: '/images/stitch/20-ergonomic-performance-motorcycle-gel-0e63ed81.jpg',
    alt: 'Ergonomic performance gel seat upholstered in perforated matte black technical suede',
    description:
      'Sculpted dual-density technical suede saddle engineered for long-distance electric touring comfort.',
    specs: ['Multi-Density Gel Core', 'Breathable Micro-Suede', 'Contrast Telemetry Stitch', 'Bolt-On Chassis Fit'],
  },
];

/**
 * No physical HEROINE-EV experience studio in Odisha has been verified with a
 * documentary address, phone number, or operational hours. This list therefore
 * stays empty rather than showing fabricated demo studios. Test-ride requests
 * continue to flow through the live API and owner enquiry desk.
 */
export const EXPERIENCE_STUDIOS: ExperienceStudio[] = [];

/**
 * No HEROINE-EV-owned or partner charging hub with verified coordinates,
 * live bay availability, or verified status exists in the repository.
 * Discovery is rendered honestly from district-level data instead.
 */
export const CHARGING_NETWORK_HUBS: ChargingNetworkHub[] = [];

/**
 * No verified physical service centre exists yet. A single enquiry desk entry
 * keeps service-request forms functional while making verification status explicit.
 */
export const SERVICE_CENTRES: ServiceCentre[] = [
  {
    id: 'odisha-service-desk',
    name: 'Odisha Service Enquiry Desk (Centre Assignment Pending)',
    city: 'Bhubaneswar',
    address:
      'No verified physical service-centre address yet. Requests are logged centrally and assigned once a verified centre is confirmed.',
    bayCount: 0,
    mobileVanAvailable: false,
    rating: 'Not rated — verification pending',
    nextSlot: 'Confirmed after enquiry',
    isDemoLocation: false,
  },
];

export const NEWSROOM_ARTICLES: NewsArticle[] = [
  {
    id: 'odisha-network-discovery',
    slug: 'odisha-network-discovery-launch',
    category: 'INFRASTRUCTURE',
    date: 'DEC 19, 2026',
    readTime: '3 MIN READ',
    title: 'HEROINE-EV Opens Odisha-Wide Network Discovery Across All 30 Districts.',
    excerpt:
      'A transparent, source-qualified discovery experience covering all 30 districts of Odisha — with clearly separated reported statewide stations, verified HEROINE-EV categories, and honest missing-data states. Live station pins and uptime are shown only after verification.',
    image: '/images/stitch/56-background-image-63a1a198.jpg',
    featured: true,
  },
  {
    id: 'odisha-charging-data-notes',
    slug: 'odisha-charging-data-verification-notes',
    category: 'CORPORATE',
    date: 'DEC 16, 2026',
    readTime: '5 MIN READ',
    title: 'How We Read Odisha’s Reported EV Charging Numbers: Source and Verification Notes.',
    excerpt:
      'Odisha’s 606 installed public EV charging stations (165 fast, 441 slow) are a PIB-reported statewide figure dated 16 December 2025. That number does not prove live uptime, per-district counts, or HEROINE-EV affiliation. Here is the verification standard we apply before showing any pin.',
    image: '/images/stitch/59-background-image-1945bfd3.jpg',
  },
  {
    id: 'pulse-s-owner-handbook',
    slug: 'pulse-s-owner-handbook-battery-care',
    category: 'ENGINEERING',
    date: 'DEC 10, 2026',
    readTime: '4 MIN READ',
    title: 'Pulse S Owner Handbook: Swappable Pack Care and Monsoon Checks.',
    excerpt:
      'Practical guidance for the dual HyperDrive™ removable packs, home docking, and pre-monsoon inspection points, aligned with the published vehicle specifications and warranty workflow.',
    image: '/images/stitch/57-background-image-e46a4932.jpg',
  },
  {
    id: 'heroine-os-roadmap-notes',
    slug: 'heroine-os-roadmap-notes',
    category: 'TELEMETRY',
    date: 'DEC 02, 2026',
    readTime: '3 MIN READ',
    title: 'HEROINE OS Roadmap Notes: Connected Features and Service Workflows.',
    excerpt:
      'An overview of the documented connected-vehicle roadmap — phone-as-key NFC, proximity alerts, and OTA calibration — with current feature availability subject to vehicle delivery and owner confirmation.',
    image: '/images/stitch/58-background-image-87dfcb52.jpg',
  },
];

export const CAREER_ROLES: CareerRole[] = [
  {
    id: 'embedded-odisha',
    title: 'Embedded Systems Engineer — Vehicle Control Stack',
    department: 'HEROINE OS & Firmware',
    location: 'Bhubaneswar, Odisha / Hybrid',
    type: 'Full-time',
    level: 'Mid–Senior',
    summary:
      'Work on low-latency vehicle control and connected telemetry services for the HEROINE-EV platform (Rust, C++20, Yocto Linux).',
  },
  {
    id: 'bms-odisha',
    title: 'Battery Management & Thermal Systems Engineer',
    department: 'Powertrain & Battery',
    location: 'Bhubaneswar, Odisha / Hybrid',
    type: 'Full-time',
    level: 'Senior / Staff',
    summary:
      'Support modular pack electro-thermal modelling, BMS cell-balancing evaluation, and structural pack validation.',
  },
  {
    id: 'design-odisha',
    title: 'Industrial & CMF Designer — Chassis Systems',
    department: 'Industrial Design',
    location: 'Odisha / Hybrid',
    type: 'Full-time Hybrid',
    level: 'Mid–Lead',
    summary:
      'Shape bodywork, cockpit switchgear, and instrumentation language for upcoming HEROINE-EV vehicles.',
  },
  {
    id: 'network-ops-odisha',
    title: 'Charging Network Operations Associate — Odisha',
    department: 'Charging Network Ops',
    location: 'Bhubaneswar, Odisha',
    type: 'Full-time',
    level: 'Associate',
    summary:
      'Coordinate station data verification, partner documentation, and field checks across Odisha’s 30 districts as the network is verified and onboarded.',
  },
];

export const ACADEMY_GLOSSARY = [
  {
    term: 'IDC Range vs. Real-World',
    code: 'METRIC_01',
    definition:
      'IDC (Indian Driving Cycle) is a standardized laboratory efficiency figure (165 km on Pulse S). Real-world range varies with rider weight, terrain, weather, and riding style; independent owner testing is recommended.',
  },
  {
    term: 'Battery Management System (BMS)',
    code: 'SYS_02',
    definition:
      'Electronics inside each removable pack that monitor cell voltage and temperature, balance cells, and isolate faults to help protect pack life and safety.',
  },
  {
    term: 'Regenerative Braking (Regen)',
    code: 'KINETIC_03',
    definition:
      'Recovers kinetic energy during deceleration and feeds it back into the battery, reducing brake wear and improving efficiency.',
  },
  {
    term: 'IP67 Ingress Protection',
    code: 'SHIELD_04',
    definition:
      'Dust-tight protection and short-duration water immersion resistance (up to 1 meter for 30 minutes) under the IP67 standard; always follow owner-manual care instructions.',
  },
  {
    term: 'Swappable Battery Pack',
    code: 'PACK_05',
    definition:
      'A removable pack design that allows charging away from the vehicle. Swap-station access and bay availability are shown only when verified; no live swap network is currently claimed in Odisha.',
  },
  {
    term: 'CAN-FD Vehicle Bus',
    code: 'BUS_06',
    definition:
      'High-speed Controller Area Network Flexible Data-Rate wiring that connects the motor controller, BMS, braking systems, and connected vehicle display.',
  },
];
