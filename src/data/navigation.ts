export interface MegaMenuLink {
  label: string;
  href: string;
  description?: string;
  badge?: string;
}

export interface SearchIndexItem {
  title: string;
  category: string;
  href: string;
  keywords: string;
}

export const HEADER_NAV_ITEMS = [
  { id: 'vehicles', label: 'Vehicles', href: '/vehicles', hasMegaMenu: true },
  { id: 'technology', label: 'Technology', href: '/technology', hasMegaMenu: true },
  { id: 'charging', label: 'Charging', href: '/charging', hasMegaMenu: true },
  { id: 'experience', label: 'Experience', href: '/test-ride', hasMegaMenu: true },
  { id: 'ownership', label: 'Ownership', href: '/ownership', hasMegaMenu: true },
  { id: 'savings', label: 'Savings Calculator', href: '/charging/calculator', hasMegaMenu: false },
  { id: 'dealers', label: 'Odisha Network', href: '/dealers', hasMegaMenu: false },
] as const;

export const MEGA_MENUS = {
  vehicles: {
    eyebrow: 'Odisha-Ready Electric Lineup',
    quickLinks: [
      { label: 'Configure Studio', href: '/vehicles/configure', highlight: true },
      { label: 'Explore All Vehicles', href: '/vehicles' },
      { label: 'Pricing & EMI', href: '/pricing' },
      { label: 'Accessories', href: '/accessories' },
      { label: 'Compare Vehicles', href: '/vehicles/compare' },
    ],
    cards: [
      {
        title: 'Pulse S',
        stat: '165 KM',
        statAccent: 'text-primary',
        description: 'Flagship electric scooter with dual swappable HyperDrive™ power bays.',
        href: '/vehicles/pulse-s',
        image: '/assets/products/scooter-white-original.png',
      },
      {
        title: 'Apex GT',
        stat: '210 KM',
        statAccent: 'text-secondary',
        description: 'Long-distance tourer with tri-modular battery support and touring windshield.',
        href: '/vehicles/apex-gt',
        image: '/assets/products/scooter-black-rapid-original.png',
      },
      {
        title: 'Veloce Urban',
        stat: '125 KM',
        statAccent: 'text-pure-white',
        description: 'Lightweight city commuter with single-handed quick-release cell.',
        href: '/vehicles/veloce-urban',
        image: '/assets/products/scooter-white-green-original.png',
      },
    ],
  },
  technology: {
    eyebrow: 'Connected Technology & Powertrain',
    links: [
      {
        label: 'HEROINE OS & Mobile App',
        href: '/technology',
        description: 'Connected telemetry, phone-as-key NFC, guardian fencing & OTA tuning.',
      },
      {
        label: 'HyperDrive™ Swappable Battery',
        href: '/vehicles/pulse-s#hyperdrive',
        description: 'Removable packs with BMS monitoring and home docking support.',
      },
      {
        label: 'EV Knowledge Centre & Academy',
        href: '/academy',
        description: 'Owner-friendly battery guides, glossary, and engineering FAQs.',
      },
    ],
  },
  charging: {
    eyebrow: 'Odisha Charging Discovery',
    links: [
      {
        label: 'Charging Overview',
        href: '/charging',
        description: 'Home charging, swappable packs, and Odisha network discovery.',
      },
      {
        label: 'Odisha EV Charging Discovery',
        href: '/charging/locator',
        description: 'District-level discovery with sourced statewide reporting and honest verification states.',
      },
      {
        label: 'Charging & Energy ROI Calculator',
        href: '/charging/calculator',
        description: 'Compare annual petrol running costs with electric running estimates.',
      },
      {
        label: '30-District Coverage Matrix',
        href: '/charging/coverage',
        description: 'Digital service coverage across all 30 districts of Odisha.',
      },
    ],
  },
  experience: {
    eyebrow: 'Test Rides & Odisha Engagement',
    links: [
      {
        label: 'Test Ride Experience',
        href: '/test-ride',
        description: 'Explore the HEROINE-EV trial experience and how booking works in Odisha.',
      },
      {
        label: 'Book a Test Ride',
        href: '/test-ride/book',
        description: 'Select model, experience mode, city, and preferred time slot.',
      },
      {
        label: 'Manage Test Ride & Digital Pass',
        href: '/test-ride/pass',
        description: 'View your boarding pass or review a submitted test-ride request.',
      },
      {
        label: 'Odisha Network Registry',
        href: '/dealers',
        description: 'Verified network directory and honest verification-pending states.',
      },
      {
        label: 'EV Knowledge Academy',
        href: '/academy',
        description: 'Battery care, charging basics, and owner education.',
      },
    ],
  },
  ownership: {
    eyebrow: 'After-Sales Care & Owner Support',
    links: [
      {
        label: 'Ownership Hub',
        href: '/ownership',
        description: 'Care ecosystem, maintenance guidance, and owner resources.',
      },
      {
        label: 'Book Service & Maintenance',
        href: '/ownership/service/book',
        description: 'Submit a service request for central Odisha coordination.',
      },
      {
        label: 'Service Centre Locator',
        href: '/ownership/service-centres',
        description: 'Service network status across Odisha — verified centres shown when confirmed.',
      },
      {
        label: 'Warranty & Claims Portal',
        href: '/ownership/warranty',
        description: 'Review coverage notes and submit a warranty claim.',
      },
      {
        label: 'Roadside Assistance Request',
        href: '/ownership/roadside',
        description: 'Emergency request workflow for breakdown support.',
      },
      {
        label: 'Support Centre & Manuals',
        href: '/ownership/support',
        description: 'Owner guides, digital resources, and enquiry submissions.',
      },
    ],
  },
};

export const FOOTER_COLUMNS = [
  {
    title: 'Lineup',
    links: [
      { label: 'Pulse S', href: '/vehicles/pulse-s' },
      { label: 'Apex GT', href: '/vehicles/apex-gt' },
      { label: 'Veloce Urban', href: '/vehicles/veloce-urban' },
      { label: 'Compare Lineup', href: '/vehicles/compare' },
      { label: 'Pricing & EMI', href: '/pricing' },
      { label: 'Accessories', href: '/accessories' },
    ],
  },
  {
    title: 'Charging',
    links: [
      { label: 'Charging Overview', href: '/charging' },
      { label: 'Odisha Charging Discovery', href: '/charging/locator' },
      { label: '30-District Coverage', href: '/charging/coverage' },
      { label: 'Energy Savings Calculator', href: '/charging/calculator' },
      { label: 'EV Academy', href: '/academy' },
    ],
  },
  {
    title: 'Technology & OS',
    links: [
      { label: 'HEROINE OS', href: '/technology' },
      { label: 'Connected Features', href: '/technology#ota' },
      { label: 'Smart Key & NFC', href: '/technology#nfc' },
      { label: 'Owner Portal', href: '/account' },
      { label: 'Digital Garage', href: '/account/garage' },
    ],
  },
  {
    title: 'Ownership',
    links: [
      { label: 'Ownership Hub', href: '/ownership' },
      { label: 'Warranty Coverage', href: '/ownership/warranty' },
      { label: 'Roadside Assistance', href: '/ownership/roadside' },
      { label: 'Book Service', href: '/ownership/service/book' },
      { label: 'Service Centres', href: '/ownership/service-centres' },
      { label: 'Support Centre', href: '/ownership/support' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About HEROINE-EV', href: '/about' },
      { label: 'Sustainability', href: '/about/sustainability' },
      { label: 'Newsroom', href: '/newsroom' },
      { label: 'Careers in Odisha', href: '/careers' },
      { label: 'Investor Relations', href: '/about/investors' },
      { label: 'Odisha Network Registry', href: '/dealers' },
    ],
  },
];

export const SEARCH_INDEX: SearchIndexItem[] = [
  { title: 'Odisha. Powered by Electric. — HEROINE-EV', category: 'Home', href: '/', keywords: 'odisha powered by electric 400+ stations network bhubaneswar cuttack rourkela' },
  { title: 'HEROINE Pulse S — Flagship Electric Scooter', category: 'Vehicle', href: '/vehicles/pulse-s', keywords: 'pulse s 165 km hyperdrive scooter odisha' },
  { title: 'HEROINE Apex GT — Long-Range Touring', category: 'Vehicle', href: '/vehicles/apex-gt', keywords: 'apex gt 210 km touring windshield odisha' },
  { title: 'HEROINE Veloce Urban — City Lightweight', category: 'Vehicle', href: '/vehicles/veloce-urban', keywords: 'veloce urban 125 km commuter odisha' },
  { title: 'Compare Models Matrix', category: 'Comparison', href: '/vehicles/compare', keywords: 'compare specs side by side' },
  { title: 'Pricing, Subsidies & EMI Calculator', category: 'Finance', href: '/pricing', keywords: 'price emi loan subsidy odisha' },
  { title: 'Accessories & Home Dock Pro', category: 'Accessories', href: '/accessories', keywords: 'helmet wallbox top box key fob gel seat' },
  { title: 'Book Priority Test Ride', category: 'Test Ride', href: '/test-ride/book', keywords: 'test ride book slot doorstep odisha' },
  { title: 'Manage Test Ride & Digital Pass', category: 'Test Ride', href: '/test-ride/pass', keywords: 'pass qr reschedule cancel' },
  { title: 'Odisha Network Registry', category: 'Network', href: '/dealers', keywords: 'odisha network dealer studio verification pending' },
  { title: 'Odisha EV Charging Discovery', category: 'Charging', href: '/charging/locator', keywords: 'odisha charging stations discovery pib 606 districts' },
  { title: '30-District Charging & Service Coverage', category: 'Charging', href: '/charging/coverage', keywords: 'odisha 30 districts coverage bhubaneswar cuttack puri' },
  { title: 'Charging & Fuel Savings Calculator', category: 'Calculator', href: '/charging/calculator', keywords: 'savings petrol roi calculator ev odisha' },
  { title: 'EV Knowledge Centre & Academy', category: 'Academy', href: '/academy', keywords: 'glossary battery education ev care' },
  { title: 'HEROINE OS Connected Tech', category: 'Technology', href: '/technology', keywords: 'os app nfc geofencing ota telemetry' },
  { title: 'Ownership & After-Sales Hub', category: 'Ownership', href: '/ownership', keywords: 'ownership care maintenance odisha' },
  { title: 'Service & Maintenance Booking', category: 'Ownership', href: '/ownership/service/book', keywords: 'book service maintenance odisha' },
  { title: 'Service Centre Locator', category: 'Ownership', href: '/ownership/service-centres', keywords: 'service center verification pending odisha' },
  { title: 'Warranty & Claims Portal', category: 'Ownership', href: '/ownership/warranty', keywords: 'warranty claim battery coverage' },
  { title: 'Roadside Assistance Request', category: 'Emergency', href: '/ownership/roadside', keywords: 'roadside sos emergency breakdown odisha' },
  { title: 'Owner Support & Manuals', category: 'Support', href: '/ownership/support', keywords: 'support manual complaint feedback faq' },
  { title: 'Owner Portal — Telemetry Dashboard', category: 'Account', href: '/account', keywords: 'account dashboard portal telemetry' },
  { title: 'Digital Garage — Fleet Command', category: 'Account', href: '/account/garage', keywords: 'garage fleet vin shortlist' },
  { title: 'Reserve Your HEROINE-EV', category: 'Reserve', href: '/reserve', keywords: 'reserve order deposit configure odisha' },
  { title: 'About HEROINE-EV & Odisha Vision', category: 'Company', href: '/about', keywords: 'about odisha vision roadmap' },
  { title: 'Official Newsroom & Dispatches', category: 'Newsroom', href: '/newsroom', keywords: 'news press media updates' },
  { title: 'Careers in Odisha', category: 'Careers', href: '/careers', keywords: 'careers jobs hiring odisha bhubaneswar' },
];
