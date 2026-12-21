# Final Online Release Blueprint — `daisy-logs.zip` Account & Friends Integration

> **Offline Guarantee:** In all standard offline builds (`VITE_ENABLE_ONLINE_RELEASE` unset or `false`), `src/platform/onlineAdapter.ts` returns `null` and is dead-code eliminated. Zero network endpoints exist in offline builds, and `scripts/offline-audit.mjs` enforces `connect-src 'none'`.

This document defines the exact steps to activate the **Ready-to-Ship Online Edition** when running:

```powershell
npm run ship-for-release -- --target=online
```

---

## 1. Shared Account System with `daisy-logs.zip`
The online version shares the **exact same user accounts** as the **`daisy-logs.zip` website** (`GIT_daisy_logs_website`):
- **Sign in with Google** (OAuth 2.0 / OpenID Connect) linked to the player's `daisy-logs.zip` account.
- **Create Account** (email + unique `@handle`) persisted in the same auth database.
- **Daisy Verified Flag:** Only Daisy's authenticated `daisy-logs.zip` account (or entering PIN `6969` locally) unlocks the reserved Dark Green (`#1A472A`) chronicle ink color.

## 2. Environment Variables (Online Release Build Only)
| Variable | Purpose |
|---|---|
| `VITE_ENABLE_ONLINE_RELEASE=true` | Enables `OnlineReleaseAdapter` and switches CSP `connect-src` to `https://daisy-logs.zip` |
| `VITE_DAISY_API_BASE` | Base API URL (`https://daisy-logs.zip/api/realm-architect`) |
| `GOOGLE_OAUTH_CLIENT_ID` | Shared OAuth Client ID from `daisy-logs.zip` |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token for sealed `.chronicle` turn bundles |

## 3. Turn-Based Cloud API Contract
1. `POST /api/realm-architect/auth/google` — Exchange Google ID token for `daisy-logs.zip` session JWT.
2. `POST /api/realm-architect/auth/register` — Create a new `daisy-logs.zip` account with unique `@handle`.
3. `GET /api/realm-architect/friends` / `POST /api/realm-architect/friends/request` — Manage friends list by `@handle` or invite code.
4. `POST /api/realm-architect/chronicles/:id/seal` — Upload the exact same lightweight `.chronicle` ZIP bundle produced by `exportChronicleBundle()` (including SHA-256 `unlockCode` & hash chain) and notify the recipient friend's inbox.
5. `GET /api/realm-architect/chronicles/:id/latest` — Fetch the friend's sealed `.chronicle` bundle directly into `inspectAndImportChronicle()` to break the seal and unlock the next turn.

## 4. Packaging & Native Store Targets
- **Web (Online):** Deploy `dist/` to `daisy-logs.zip` with relaxed CSP allowing `connect-src 'self' https://daisy-logs.zip`.
- **PC & Mac (Electron):** Run `electron-builder` on Windows (`.exe` / portable `dir`) and macOS (`.dmg`) — `.chronicle` file associations are pre-configured in `package.json` and `electron/main.cjs`.
- **Android (Capacitor 7):** Install `@capacitor/core` + `@capacitor/android`, run `npx cap sync android`, add an `ACTION_VIEW` intent filter for `*.chronicle` inside `AndroidManifest.xml`, and build APK/AAB in Android Studio.
