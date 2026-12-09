# HEROINE-EV — Phase 20: Vehicle Data Verification

All product facts are sourced exclusively from `src/data/vehicles.ts` and `src/data/ecosystem.ts`:

- **Pulse S (`pulse-s`):** `₹1,39,900` (`139900`), `165 km`, `105 km/h`, `2.9s`, `3.94 kWh Dual Removable`, 3 finishes (`cyber-quartz`, `stealth-obsidian`, `neon-voltage`).
- **Apex GT (`apex-gt`):** `₹1,59,900` (`159900`), `210 km`, `115 km/h`, `3.1s`, `5.91 kWh Tri-Modular Pack`, 3 finishes (`midnight-core`, `titanium-slate`, `hyper-crimson`).
- **Veloce Urban (`veloce-urban`):** `₹1,19,900` (`119900`), `125 km`, `90 km/h`, `3.4s`, `2.95 kWh Quick-Release Pack`, 3 finishes (`pure-polar`, `graphite-smoke`, `volt-emerald`).
- **No Fabricated Pricing or Stock:** Accessories (`priceInr: 0`, `"Price to be announced"`) trigger `quotationRequired: true` in `buildConfigurationSummary()`. Vehicle stock availability is marked `stockVerified: false` until studio confirmation.
