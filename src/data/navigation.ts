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
  { id: 'dealers', label: 'Dealer Locator', href: '/dealers', hasMegaMenu: false },
] as const;

export const MEGA_MENUS = {
  vehicles: {
    eyebrow: 'Model Portfolio 2025',
    quickLinks: [
      { label: 'Explore All Vehicles', href: '/vehicles' },
      { label: 'Pricing & EMI', href: '/pricing' },
      { label: 'Accessories', href: '/accessories' },
      { label: 'Compare Vehicles', href: '/vehicles/compare', highlight: true },
    ],
    cards: [
      {
        title: 'Pulse S',
        stat: '165 KM',
        statAccent: 'text-primary',
        description: 'Flagship Supersport with dual HyperDrive™ power bays & 2.9s sprint.',
        href: '/vehicles/pulse-s',
        image: '/images/bespoke/asset_pulse_s_studio.png',
      },
      {
        title: 'Apex GT',
        stat: '210 KM',
        statAccent: 'text-secondary',
        description: 'Grand Tourer with tri-modular battery support and aerodynamic windshield.',
        href: '/vehicles?model=apex-gt',
        image: '/images/stitch/03-futuristic-black-and-crimson-electri-25a5e882.jpg',
      },
      {
        title: 'Veloce Urban',
        stat: '125 KM',
        statAccent: 'text-pure-white',
        description: 'Featherweight agile city commuter with single-handed quick-release cell.',
        href: '/vehicles?model=veloce-urban',
        image: '/images/stitch/04-minimalist-aerodynamic-hyper-scooter-3e97e253.jpg',
      },
    ],
  },
  technology: {
    eyebrow: 'Synapse Architecture & Powertrain',
    links: [
      {
        label: 'HEROINE OS 4.0 & Mobile App',
        href: '/technology',
        description: '5G eSIM telemetry, Phone-as-Key NFC, Guardian Fencing & OTA tuning.',
      },
      {
        label: 'HyperDrive™ Dual-Core Battery',
        href: '/vehicles/pulse-s#hyperdrive',
        description: 'IP67 aircraft-grade aluminum 8.2 kg swappable cells with Neural BMS.',
      },
      {
        label: 'EV Knowledge Centre & Academy',
        href: '/academy',
        description: 'Deep-dive battery whitepapers, glossary matrix, and engineering FAQs.',
      },
    ],
  },
  charging: {
    eyebrow: 'Decentralized Power Ecosystem',
    links: [
      {
        label: 'Charging Overview',
        href: '/charging',
        description: 'Home Dock Pro 65-min fast dock + 90-second SuperGrid™ automated swap.',
      },
      {
        label: 'SuperGrid™ Station Locator',
        href: '/charging/locator',
        description: 'Interactive hub map with live demo bay availability & 120kW nodes.',
      },
      {
        label: 'Charging & Energy ROI Calculator',
        href: '/charging/calculator',
        description: 'Compare annual ICE fuel burnout vs. off-peak HEROINE electricity.',
      },
      {
        label: 'EV Knowledge Academy',
        href: '/academy',
        description: 'Thermal management, cell chemistry & grid compatibility guides.',
      },
    ],
  },
  experience: {
    eyebrow: 'Test Rides & Flagship Studios',
    links: [
      {
        label: 'Test Ride Experience',
        href: '/test-ride',
        description: 'Discover the 45-minute sensory audit across our flagship chassis.',
      },
      {
        label: 'Book Test Ride Wizard',
        href: '/test-ride/book',
        description: 'Select model, studio or doorstep concierge, and preferred time slot.',
      },
      {
        label: 'Manage Test Ride & Digital Pass',
        href: '/test-ride/pass',
        description: 'View QR boarding pass, reschedule slots, or review trial gear.',
      },
      {
        label: 'Experience Studios & Dealer Map',
        href: '/dealers',
        description: 'Locate flagship showrooms including Indiranagar Studio.',
      },
      {
        label: 'Indiranagar Flagship Profile',
        href: '/dealers/indiranagar',
        description: 'Live studio fleet, swap bays, lounge amenities, and direct booking.',
      },
    ],
  },
  ownership: {
    eyebrow: 'After-Sales Care & Telemetry Portal',
    links: [
      {
        label: 'Ownership Hub',
        href: '/ownership',
        description: 'Complete care ecosystem, maintenance tiers, and owner resources.',
      },
      {
        label: 'Book Service & Maintenance',
        href: '/ownership/service/book',
        description: '6-step workshop or doorstep mobile service van scheduling.',
      },
      {
        label: 'Service Centre Locator',
        href: '/ownership/service-centres',
        description: 'Find authorized hyper-service bays across major corridors.',
      },
      {
        label: 'Warranty & Claims Portal',
        href: '/ownership/warranty',
        description: 'Track coverage terms and file an 8-step diagnostic claim.',
      },
      {
        label: '24/7 Roadside Assistance',
        href: '/ownership/roadside',
        description: 'High-contrast emergency SOS dispatch & mobile battery van.',
      },
      {
        label: 'Support Centre & Manuals',
        href: '/ownership/support',
        description: 'Owner guides, digital resource library & feedback hub.',
      },
    ],
  },
};

export const FOOTER_COLUMNS = [
  {
    title: 'Lineup',
    links: [
      { label: 'Pulse S', href: '/vehicles/pulse-s' },
      { label: 'Apex GT', href: '/vehicles?model=apex-gt' },
      { label: 'Veloce Urban', href: '/vehicles?model=veloce-urban' },
      { label: 'Compare Lineup', href: '/vehicles/compare' },
      { label: 'Pricing & EMI', href: '/pricing' },
      { label: 'Accessories', href: '/accessories' },
    ],
  },
  {
    title: 'Charging',
    links: [
      { label: 'SuperGrid Network', href: '/charging' },
      { label: 'Station Locator', href: '/charging/locator' },
      { label: 'Home Dock Pro', href: '/charging#home-dock' },
      { label: 'Energy Efficiency', href: '/charging/calculator' },
      { label: 'EV Academy', href: '/academy' },
    ],
  },
  {
    title: 'Technology & OS',
    links: [
      { label: 'HEROINE OS 4.0', href: '/technology' },
      { label: 'OTA Updates', href: '/technology#ota' },
      { label: 'Smart Key & NFC', href: '/technology#nfc' },
      { label: 'Aura Owner Portal', href: '/account' },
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
      { label: 'Service Centers', href: '/ownership/service-centres' },
      { label: 'Support Centre', href: '/ownership/support' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About HEROINE', href: '/about' },
      { label: 'Sustainability', href: '/about/sustainability' },
      { label: 'Newsroom', href: '/newsroom' },
      { label: 'Careers', href: '/careers' },
      { label: 'Investor Relations', href: '/about/investors' },
      { label: 'Flagship Menu Tour', href: '/menu' },
    ],
  },
];

export const SEARCH_INDEX: SearchIndexItem[] = [
  { title: 'HEROINE Pulse S — Flagship Supersport', category: 'Vehicle', href: '/vehicles/pulse-s', keywords: 'pulse s 165 km 2.9s 105 kmh hyperdrive' },
  { title: 'HEROINE Apex GT — Long-Range Touring', category: 'Vehicle', href: '/vehicles?model=apex-gt', keywords: 'apex gt 210 km touring windshield' },
  { title: 'HEROINE Veloce Urban — City Lightweight', category: 'Vehicle', href: '/vehicles?model=veloce-urban', keywords: 'veloce urban 125 km commuter lightweight' },
  { title: 'Compare Models Matrix', category: 'Comparison', href: '/vehicles/compare', keywords: 'compare specs side by side' },
  { title: 'Pricing, Subsidies & EMI Calculator', category: 'Finance', href: '/pricing', keywords: 'price emi loan subsidy offer' },
  { title: 'Accessories & Home Dock Pro', category: 'Accessories', href: '/accessories', keywords: 'helmet wallbox top box key fob gel seat' },
  { title: 'Book Priority Test Ride', category: 'Test Ride', href: '/test-ride/book', keywords: 'test ride book slot doorstep studio' },
  { title: 'Manage Test Ride & Digital Pass', category: 'Test Ride', href: '/test-ride/pass', keywords: 'pass qr reschedule cancel' },
  { title: 'Dealership & Experience Studio Locator', category: 'Dealers', href: '/dealers', keywords: 'dealer showroom studio indiranagar bengaluru' },
  { title: 'Indiranagar Flagship Studio', category: 'Dealers', href: '/dealers/indiranagar', keywords: 'indiranagar 100ft road flagship' },
  { title: 'SuperGrid™ Charging Ecosystem', category: 'Charging', href: '/charging', keywords: 'supergrid 90 second swap home dock pro' },
  { title: 'SuperGrid™ Station Locator Map', category: 'Charging', href: '/charging/locator', keywords: 'station map swap hub koramangala whitefield' },
  { title: 'EV Energy & Fuel Savings Calculator', category: 'Calculator', href: '/charging/calculator', keywords: 'savings petrol roi calculator co2' },
  { title: 'EV Knowledge Centre & Academy', category: 'Academy', href: '/academy', keywords: 'glossary whitepaper battery education' },
  { title: 'HEROINE OS 4.0 Connected Tech', category: 'Technology', href: '/technology', keywords: 'os 4.0 app nfc geofencing ota telemetry' },
  { title: 'Ownership & After-Sales Hub', category: 'Ownership', href: '/ownership', keywords: 'ownership care maintenance' },
  { title: 'Service & Maintenance Booking', category: 'Ownership', href: '/ownership/service/book', keywords: 'book service mobile van maintenance' },
  { title: 'Service Centre Locator', category: 'Ownership', href: '/ownership/service-centres', keywords: 'service center bay' },
  { title: 'Warranty & Claims Portal', category: 'Ownership', href: '/ownership/warranty', keywords: 'warranty claim battery coverage' },
  { title: '24/7 Roadside Assistance (SOS)', category: 'Emergency', href: '/ownership/roadside', keywords: 'roadside sos emergency breakdown gps' },
  { title: 'Owner Support & Manuals', category: 'Support', href: '/ownership/support', keywords: 'support manual complaint feedback faq' },
  { title: 'Aura Portal — Owner Telemetry Dashboard', category: 'Account', href: '/account', keywords: 'account dashboard aura portal telemetry' },
  { title: 'Digital Garage — Fleet Command', category: 'Account', href: '/account/garage', keywords: 'garage fleet vin shortlist' },
  { title: 'Reserve Your HEROINE-EV', category: 'Reserve', href: '/reserve', keywords: 'reserve order deposit configure' },
  { title: 'About HEROINE-EV & Leadership', category: 'Company', href: '/about', keywords: 'about vision leadership roadmap' },
  { title: 'Official Newsroom & Dispatches', category: 'Newsroom', href: '/newsroom', keywords: 'news press media kit' },
  { title: 'Careers & Engineering Roles', category: 'Careers', href: '/careers', keywords: 'careers jobs hiring firmware powertrain' },
];
