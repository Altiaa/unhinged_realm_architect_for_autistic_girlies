# AGENT_README — Unhinged Realm Architect For Autistic Girlies

## Basic Idea
100% offline-first, Tolkien-inspired collaborative turn-based worldbuilding and multi-world cartography chronicle game. Each turn represents 10 base years, with custom kingdom/religion/language calendars, WoW-style nested worlds, 28 vector Tolkien ink stamps, 20 woodcut Hero portraits, Daisy's PIN-protected Dark Green (`#1A472A`, PIN `6969`), and padlock ("cadenas") `.chronicle` file handoff.

## 6-Question Intake Spec
1. **Target Platforms:** Windows, macOS, Android, and Web (Installable Offline PWA; Electron & Capacitor wrappers built via `npm run ship-for-release`).
2. **Connectivity / Hosting:** 100% Offline core (`connect-src 'none'`, IndexedDB + Service Worker). Ready-to-ship Online version (Google Account / Create Account linked with `daisy-logs.zip` + Friends + turn-based cloud handoff) is strictly build-gated behind `VITE_ENABLE_ONLINE_RELEASE=true`.
3. **Distribution / Packaging:** Local folder-wrapped `.zip` in `EXPORT\Chall_DEC\LOCAL_Unhinged_Realm_Architect_For_Autistic_Girlies\<version>\` + Windows `.lnk` shortcut in `EXPORT\Chall_DEC\RELEASE\` + flat `universal.zip` and per-OS builds on GitHub Releases.
4. **Tech Stack, Plugins & Commands:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3, Zustand 5, HTML5 2D Canvas, `fflate` (ZIP), `idb` (IndexedDB), `lucide-react`, `vite-plugin-pwa`, Vitest 3, plus Electron & Capacitor templates. Key commands: `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`, `npm run ship-for-release`.
5. **GitHub Release Goal & Public Name (`-by-Daisy`):** `ALPHA.0.1.0` — Repo `https://github.com/Altiaa/unhinged_realm_architect_for_autistic_girlies` (branding: `unhinged-realm-architect-for-autistic-girlies-by-Daisy`).
6. **Repository Mode (`GIT_` vs `LOCAL_`):** `LOCAL_` folder (`LOCAL_Unhinged_Realm_Architect_For_Autistic_Girlies`, never rename again) linked to GitHub repo `Altiaa/unhinged_realm_architect_for_autistic_girlies`.

## Memory References & Notes
- Master workspace: `C:\Users\laft0\Desktop\Daisy_Logs_MAIN\`
- Naming rule: Never use any 3-letter joke abbreviation anywhere in code, UI, filenames, repos, or docs.
- Online release blueprint: `docs/RELEASE_ONLINE_BLUEPRINT.md`

## Plan Immutability Rule
- `PLAN\PLAN_V1\PLAN.txt` and `PLAN\PLAN_V2\PLAN.txt` are **NEVER edited** once finalized (no OS `+R` lock — enforced strictly by rule).
- Amendments go into `PLAN\PLAN_V<N>\PLAN_notes.txt`.
- When `PLAN_notes.txt` exceeds **40 lines**, OR when starting a new release after a running/working build, ask Daisy for a 1-4 sentence Global Goal and create `PLAN_V<N+1>\PLAN.txt` + `PLAN_notes.txt`.
