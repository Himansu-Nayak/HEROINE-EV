# HEROINE-EV — Phase 19: Product Data & Specification Audit

## 1. Price Reconciliation (`OWNER DECISION REQUIRED`)

| Model | Backend `V3` Migration (`base_price_inr`) | Frontend `src/data/vehicles.ts` | PPTX Source (`INVENTORY.md`) | Status |
| --- | --- | --- | --- | --- |
| **HEROINE Pulse S** | `139900` (`₹1,39,900`) | `139900` (`₹1,39,900`) | No pricing in PPTX assets | **MATCHED** |
| **HEROINE Apex GT** | `159900` (`₹1,59,900`) | `159900` (`₹1,59,900`) | No pricing in PPTX assets | **MATCHED** |
| **HEROINE Veloce Urban** | `114900` (`₹1,14,900`) | `119900` (`₹1,19,900`) | No pricing in PPTX assets | **OWNER DECISION REQUIRED** |

> **Rule Applied:** No authoritative business price sheet exists in repo or PPTX to override either value; price was **not** silently modified. Owner must confirm whether `Veloce Urban` is `₹1,14,900` or `₹1,19,900` so frontend catalog, Schema.org `Product` JSON-LD, EMI calculator, and `V3`/backend match.

## 2. Three-Model Specification Audit

| Spec | Pulse S | Apex GT | Veloce Urban | Classification |
| --- | --- | --- | --- | --- |
| IDC Range | `165 km` | `210 km` | `125 km` | Verified across `V3` & `vehicles.ts` |
| Top Speed | `105 km/h` | `115 km/h` | `90 km/h` | Verified across `V3` & `vehicles.ts` |
| 0–40 km/h | `2.9s` | `3.1s` | `3.4s` | Verified across `V3` & `vehicles.ts` |
| Battery | `3.94 kWh Dual Removable` | `5.91 kWh Tri-Modular` | `2.95 kWh Quick-Release` | Frontend catalog (`vehicles.ts`) |
| Peak Power | `11.5 kW` | `13.2 kW` | `8.5 kW` | Frontend catalog (`vehicles.ts`) |
| Kerb Weight | `108 kg` (`8.2 kg` per cell) | `126 kg` | `96 kg` | Frontend catalog (`vehicles.ts`) |
| Drive Modes | Eco, Dynamic, Ludicrous | Grand Tour, Dynamic, Sport+, Hill Hold + Cruise | City Eco, Urban Flow, Sprint, Park Assist | Frontend catalog (`vehicles.ts`) |
| Technology Claims | HyperDrive™ dual cells, HEROINE OS 4.0, SuperGrid™ 90s swap | Tri-modular HyperDrive™, Cruise Control | Quick-release apartment charging, Park Assist | Brand architecture / positioning |
