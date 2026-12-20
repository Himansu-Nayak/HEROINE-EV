import type { Metadata } from 'next';
import { VEHICLES } from '@/data/vehicles';
import { VehicleModelDetailClient } from '@/components/vehicles/VehicleModelDetailClient';

export const metadata: Metadata = {
  title: 'HEROINE Apex GT — Long-Range Touring Electric Scooter',
  description:
    'Discover the HEROINE Apex GT: 210 km IDC range, 5.91 kWh tri-modular HyperDrive™ pack, 13.2 kW liquid-cooled motor, and 115 km/h top velocity.',
  alternates: {
    canonical: '/vehicles/apex-gt',
  },
};

const apexGt = VEHICLES.find((v) => v.slug === 'apex-gt') || VEHICLES[1];

const MODES = [
  {
    name: 'Grand Tour',
    range: '210 km',
    topSpeed: '80 km/h',
    accel: '3.9s',
    desc: 'Calibrated for intercity highway cruising with steady-state thermal efficiency and cruise control.',
  },
  {
    name: 'Dynamic',
    range: '170 km',
    topSpeed: '100 km/h',
    accel: '3.4s',
    desc: 'Balanced torque curve and regenerative deceleration for high-speed ring-road commutes.',
  },
  {
    name: 'Sport+',
    range: '135 km',
    topSpeed: '115 km/h',
    accel: '3.1s',
    desc: 'Unlocks full 13.2 kW liquid-cooled discharge and 162 Nm wheel torque for rapid overtakes.',
  },
];

const TECH_SPECS = [
  { label: 'Certified Range (IDC)', value: '210 km (Grand Tour profile)' },
  { label: '0–40 km/h Sprint', value: '3.1 seconds' },
  { label: 'True Top Velocity', value: '115 km/h' },
  { label: 'Battery Architecture', value: '5.91 kWh Tri-Modular HyperDrive™ Pack' },
  { label: 'Peak Motor Output', value: '13.2 kW Liquid-Cooled PMSM / 162 Nm @ Wheel' },
  { label: 'Fast Charging', value: '75 min (0–80% Fast Dock)' },
  { label: 'Kerb Weight', value: '126 kg (incl. tri-pack)' },
  { label: 'Drive Assistance', value: 'Grand Tour, Dynamic, Sport+, Hill Hold + Cruise' },
];

const FAQS = [
  {
    q: 'How does the 5.91 kWh Tri-Modular battery pack work?',
    a: 'Apex GT is designed around three modular HyperDrive™ cells that balance discharge for a published 210 km IDC range. Packs can be charged via the compatible fast dock or removed individually for indoor charging.',
  },
  {
    q: 'Is Apex GT suitable for highway and intercity riding?',
    a: 'Yes. With a 115 km/h top velocity, liquid-cooled 13.2 kW powertrain, touring windshield ergonomics, and built-in cruise control, Apex GT is engineered for sustained long-distance cruising.',
  },
  {
    q: 'Does reserving Apex GT online charge a booking fee?',
    a: 'No. Reservations place a non-payment allocation hold (HELD) with your preferred delivery city; final allocation is confirmed by our studio team.',
  },
];

export default function ApexGtDetailPage() {
  return (
    <VehicleModelDetailClient
      vehicle={apexGt}
      eyebrow="Long-Range Touring // MY 2025"
      heroSubtitle="Extended endurance grand-touring scooter with 5.91 kWh tri-modular HyperDrive™ capacity, 115 km/h velocity, and 210 km IDC range."
      philosophyTitle="Built For Distance Without Compromise"
      philosophyBody="Apex GT pairs a liquid-cooled 13.2 kW motor with three modular battery bays and an aerodynamic touring profile, eliminating range anxiety on intercity corridors."
      modes={MODES}
      techSpecs={TECH_SPECS}
      faqs={FAQS}
    />
  );
}
