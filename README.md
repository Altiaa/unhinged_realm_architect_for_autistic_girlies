# unhinged-realm-architect-for-autistic-girlies-by-Daisy

> Part of **Daisy_Logs.zip** (`daisy-logs.zip`) — Built by Daisy

**Topics:** `daisy-logs`, `by-daisy`, `worldbuilding`, `cartography`, `offline-first`, `pwa`

## Overview
**Unhinged Realm Architect For Autistic Girlies** is a **100% offline-first**, Tolkien-inspired collaborative turn-based worldbuilding and multi-world cartography chronicle game runnable on **Windows, macOS, Android, and Web (PWA)**.

- **WoW-Style Multi-World Atlas:** `Cosmos → World → Continent → Region → Local` (new maps default to `"Unknown"`), clickable map portals, and smooth infinite zoom (`0.05×`–`64×`) over endless procedural parchment.
- **Tolkien Cartography:** Import a base map or draw from scratch, import second drawings as reusable custom stamps or placed map layers, stamp **28 crisp vector Tolkien ink features**, draw rivers/roads/coastlines/freehand ink, tag **8 terrain types**, paint **Kingdom / Religion / Language influence overlays** (core wash + **45° diagonal contested stripes**), mark **stippled dotted Danger Zones**, and measure with **multiple unitless or Kingdom-colored Distance Grids**.
- **10-Year Chronicle Logs & Time-Travel:** Every sealed turn advances `+10` base years (auto-aging living Heroes), dynamically translated by any active Kingdom, Religion, or Language calendar filter. Click any past turn to rewind the map into Read-Only Historical Mode.
- **Daisy's Reserved Dark Green:** `#1A472A` (`>9:1` contrast on `#F3E7CC` parchment) is reserved and unlocked with PIN `6969`. Other player colors are freely selectable and auto-guarded for readable contrast (`>=5.5:1`).
- **Padlock ("Cadenas") Offline Sync & Hot-Seat:** Seal your turn to lock your device and export a lightweight, deduplicated `.chronicle` ZIP carrying a SHA-256 unlock code. Import your friend's sealed `.chronicle` to unlock your next turn — or play **Hot-Seat / Couch Co-op** on one device.
- **Turn Rule Modes:** Switch freely between `Advisory Pips`, `Hard Block` (1 new entry per category per turn + 1 structural update per existing faction), and `Influence Points` (budgeted weighted costs) — any rule change automatically warns the next player.
- **20 Bundled Woodcut Hero Portraits:** Completely offline vector medallions (or upload custom drawings).

## Downloads
- **`universal.zip`** — Contains the offline web/PWA build bundle together with launch instructions.
- **Per-OS builds** — Download the flat `.zip`/installer matching your machine next to `universal.zip`.

## How to Run / Build
```powershell
npm install
npm run dev              # Local development server
npm test                 # Run Vitest unit & edge-case suite
npm run typecheck        # TypeScript check
npm run build            # Offline production build (dist/)
npm run ship-for-release -- --target=web   # Full audit + release packaging
```

See [docs/RELEASE_ONLINE_BLUEPRINT.md](docs/RELEASE_ONLINE_BLUEPRINT.md) for enabling the build-gated final **Online + Google Account (`daisy-logs.zip`)** release.

---
Made by **Daisy** • https://daisy-logs.zip
