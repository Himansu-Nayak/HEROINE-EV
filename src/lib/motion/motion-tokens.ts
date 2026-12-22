export type KmlFamily =
  | 'ignition'
  | 'torque'
  | 'energy-flow'
  | 'trajectory'
  | 'precision'
  | 'regeneration'
  | 'telemetry';

export interface KmlFamilySpec {
  id: KmlFamily;
  label: string;
  purpose: string;
  durationMs: number;
  easing: string;
  reducedAlternative: string;
}

export const KML_FAMILIES: Record<KmlFamily, KmlFamilySpec> = {
  ignition: {
    id: 'ignition',
    label: 'Ignition',
    purpose: 'Introduce the HEROINE-EV brand and activate key experiences.',
    durationMs: 680,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    reducedAlternative: 'Immediate crisp render with static hairline telemetry accent.',
  },
  torque: {
    id: 'torque',
    label: 'Torque',
    purpose: 'Communicate electric power, acceleration, and chassis responsiveness.',
    durationMs: 280,
    easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
    reducedAlternative: 'Instant state swap with crisp border focus.',
  },
  'energy-flow': {
    id: 'energy-flow',
    label: 'Energy Flow',
    purpose: 'Visualize battery architecture, conduction, and Odisha charging discovery.',
    durationMs: 1400,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    reducedAlternative: 'Static illuminated SVG circuit pathway.',
  },
  trajectory: {
    id: 'trajectory',
    label: 'Trajectory',
    purpose: 'Guide scroll storytelling, navigation menus, and route orientation.',
    durationMs: 240,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    reducedAlternative: 'Static scroll rail and immediate menu open/close.',
  },
  precision: {
    id: 'precision',
    label: 'Precision',
    purpose: 'Demonstrate mechanical alignment and engineering tolerances.',
    durationMs: 320,
    easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
    reducedAlternative: 'Immediate aligned geometric frame.',
  },
  regeneration: {
    id: 'regeneration',
    label: 'Regeneration',
    purpose: 'Express braking recovery and progressive return to a stable state.',
    durationMs: 300,
    easing: 'cubic-bezier(0.32, 0, 0.15, 1)',
    reducedAlternative: 'Instant settle to origin state.',
  },
  telemetry: {
    id: 'telemetry',
    label: 'Telemetry',
    purpose: 'Connect UI motion to genuine application metrics and states.',
    durationMs: 220,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    reducedAlternative: 'Immediate numeric update with static status indicator.',
  },
};
