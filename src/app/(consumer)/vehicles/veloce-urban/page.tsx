import type { Metadata } from 'next';
import { VEHICLES } from '@/data/vehicles';
import { VehicleModelDetailClient } from '@/components/vehicles/VehicleModelDetailClient';

export const metadata: Metadata = {
  title: 'HEROINE Veloce Urban — Featherweight City Electric Scooter',
  description:
    'Discover the HEROINE Veloce Urban: 96 kg featherweight chassis, 125 km IDC range, single-handed quick-release 2.95 kWh battery pack, and 55-minute fast charge.',
  alternates: {
    canonical: '/vehicles/veloce-urban',
  },
};

const veloceUrban = VEHICLES.find((v) => v.slug === 'veloce-urban') || VEHICLES[2];

const MODES = [
  {
    name: 'City Eco',
    range: '125 km',
    topSpeed: '58 km/h',
    accel: '4.4s',
    desc: 'Maximizes stop-and-go urban efficiency for dense city traffic.',
  },
  {
    name: 'Urban Flow',
    range: '105 km',
    topSpeed: '75 km/h',
    accel: '3.8s',
    desc: 'Smooth, predictable throttle response tuned for everyday neighborhood riding.',
  },
  {
    name: 'Sprint',
    range: '88 km',
    topSpeed: '90 km/h',
    accel: '3.4s',
    desc: 'Full 8.5 kW output for brisk arterial-road merges and flyovers.',
  },
];

const TECH_SPECS = [
  { label: 'Certified Range (IDC)', value: '125 km (City Eco profile)' },
  { label: '0–40 km/h Sprint', value: '3.4 seconds' },
  { label: 'True Top Velocity', value: '90 km/h' },
  { label: 'Battery Architecture', value: '2.95 kWh Single-Handed Quick-Release Pack' },
  { label: 'Peak Motor Output', value: '8.5 kW Hub-Integrated / 112 Nm @ Wheel' },
  { label: 'Home Dock Charging', value: '55 min (0–80% Home Dock)' },
  { label: 'Kerb Weight', value: '96 kg (featherweight chassis)' },
  { label: 'Urban Maneuvering', value: 'City Eco, Urban Flow, Sprint, Park Assist' },
];

const FAQS = [
  {
    q: 'Can I charge the Veloce Urban battery inside my apartment?',
    a: 'Yes. Veloce Urban uses a single-handed quick-release 2.95 kWh battery pack designed specifically for apartment dwellers without dedicated basement parking sockets.',
  },
  {
    q: 'How agile is Veloce Urban in tight city traffic?',
    a: 'At just 96 kg kerb weight with built-in Park Assist, Veloce Urban offers effortless low-speed balance and tight-lane agility.',
  },
  {
    q: 'What is the starting price and EMI estimate?',
    a: 'Veloce Urban starts at ₹1,19,900 (ex-showroom), with estimated financing from ₹3,390/mo via our financial partners.',
  },
];

export default function VeloceUrbanDetailPage() {
  return (
    <VehicleModelDetailClient
      vehicle={veloceUrban}
      eyebrow="City Lightweight // MY 2025"
      heroSubtitle="Ultra-compact 96 kg featherweight commuter with a single-handed quick-release 2.95 kWh cell and 125 km IDC range built for apartment living."
      philosophyTitle="Effortless Urban Agility"
      philosophyBody="Engineered for dense metropolitan streets and upstairs apartment charging, Veloce Urban strips away unnecessary mass while keeping 112 Nm of crisp electric torque."
      modes={MODES}
      techSpecs={TECH_SPECS}
      faqs={FAQS}
    />
  );
}
