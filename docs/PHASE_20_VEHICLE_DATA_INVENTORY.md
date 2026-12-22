# HEROINE-EV — Phase 20: Vehicle Data Inventory

All product facts come exclusively from `src/data/vehicles.ts` and `src/data/ecosystem.ts` (zero invented prices, specs, or stock counts):

## 1. Verified Vehicle Models (`src/data/vehicles.ts`)
| ID | Name | Verified Ex-Showroom | Indicative EMI | Battery | Range (IDC) | Peak Power / Torque | Finishes (Verified) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `pulse-s` | Pulse S | `₹1,39,900` (`139900`) | `₹3,990/mo` | `3.94 kWh Dual Removable` | `165 km` | `11.5 kW Mid-Drive` / `148 Nm @ Wheel` | `cyber-quartz`, `stealth-obsidian`, `neon-voltage` |
| `apex-gt` | Apex GT | `₹1,59,900` (`159900`) | `₹4,590/mo` | `5.91 kWh Tri-Modular Pack` | `210 km` | `13.2 kW Liquid-Cooled` / `162 Nm @ Wheel` | `midnight-core`, `titanium-slate`, `hyper-crimson` |
| `veloce-urban` | Veloce Urban | `₹1,19,900` (`119900`) | `₹3,390/mo` | `2.95 kWh Quick-Release Pack` | `125 km` | `8.5 kW Hub-Integrated` / `112 Nm @ Wheel` | `pure-polar`, `graphite-smoke`, `volt-emerald` |

## 2. Accessories (`src/data/ecosystem.ts`) — Incomplete Pricing & Compatibility Status
- `home-dock-pro` (`Home Dock Pro Wallbox`): `priceInr: 0` (`Price to be announced`), compatibility unconfirmed beyond Pulse S / Universal.
- `carbon-modular-helmet` (`Carbon-Fiber Modular Helmet`): `priceInr: 0` (`Price to be announced`).
- `touring-top-box` (`All-Weather Touring Top Box`): `priceInr: 0` (`Price to be announced`).
- `smart-nfc-key-fob` (`Smart NFC Key Fob`): `priceInr: 0` (`Price to be announced`).
- `ergonomic-gel-seat` (`Ergonomic Gel Seat`): `priceInr: 0` (`Price to be announced`).

**Data Integrity Rule:** Because accessory prices are `0` (`Price to be announced`) and compatibility is unconfirmed per trim, the configurator MUST clearly display `Quotation Required` when any accessory is attached, and MUST NEVER fabricate accessory INR amounts or stock counts.
