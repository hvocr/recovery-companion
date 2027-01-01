# Plan: Patient Recovery PWA

**Location:** `.kilo/plans/1797921323473-patient-recovery-pwa.md`
**Goal:** Mobile-first PWA helping recovering patients log daily status, verify against an optimal recovery plan (digital twin), and view a simple recovery dashboard. Local-first with Firebase auth/sync, near-zero custom API.

---

## Resolved decisions

| Decision | Chosen | Rationale |
|---|---|---|
| Frontend | React + TypeScript + Vite | Mobile-friendly, large PWA/voice/scanning ecosystem |
| Local storage | Dexie.js (IndexedDB) | Offline-first, works without network |
| Backend / auth / sync | Firebase (Auth + Firestore offline persistence + Hosting) | BaaS = minimal custom backend code, built-in offline sync, free tier |
| Voice logging | Web Speech API (browser-native) + manual text fallback | Free, no API key, multilingual (browser/OS dependent); fallback covers iOS Safari |
| Scanning | ZXing barcode scanning (local) | Free, scans medicine/packaged-food barcodes; no vision API |
| Optimal status source | AI-generated plan (OpenAI, gpt-4o-mini) at onboarding only | Generates target values/plan once; daily twin check is deterministic comparison (no daily API cost) |
| Auth model | Firebase Auth accounts + cloud sync | Per user request; enables backup/multi-device/caregiver later |
| Deployment | Firebase Hosting (PWA) | Static hosting, service worker, HTTPS |
| Digital twin cadence | Run on app open / day change (not a cron) | Avoids scheduled-function cost; compares latest daily log vs optimal plan, flags mismatches |

## Data model (Firestore)

- `users/{uid}` — Firebase Auth user
- `profiles/{uid}` — patient profile (name, condition, start date, onboarding answers)
- `optimalPlans/{uid}` — AI-generated target plan: per-metric target ranges (steps, med adherence %, pain/symptom range, meals/day, etc.) + `generatedAt`
- `dailyLogs/{uid}/{date}` — one doc per day: health score, med adherence, feelings/symptoms, voice transcript, scan refs, `loggedAt`
- `scanLogs/{uid}/{scanId}` — barcode scans: type (food/medicine), barcode, product name, `scannedAt`
- `flags/{uid}/{flagId}` — twin mismatch flags: date, metric, actual vs target, severity, `acknowledged`

## Failure modes & mitigations

- Web Speech API unsupported/blocked (esp. iOS Safari) → fall back to manual text input; never block logging.
- Firestore offline-write conflicts → last-write-wins by `loggedAt`/`updatedAt` timestamps; surface sync status in UI.
- LLM API unavailable/rate-limited at onboarding → allow manual target-plan entry as fallback; mark plan as "pending AI."
- Camera/barcode permission denied → allow manual entry of medicine/food name.

## Rollout / migration

- v1: single patient per account, local-first PWA, Firebase sync, AI plan at onboarding, deterministic twin check on app open.
- v2 (out of scope): caregiver/clinician role, Firebase scheduled function for daily twin check, push notifications, food image recognition (vision API).

## Ordered implementation tasks

1. Scaffold repo: React + TS + Vite, Firebase SDK, Dexie.js, ESLint/Prettier, Tailwind CSS (mobile-first).
2. Firebase config + Auth (email/password) + protected routes.
3. Patient onboarding: profile + condition/goals → write `profiles/{uid}`.
4. Daily logging form: health, med adherence, feelings/symptoms; voice input via Web Speech API with text fallback; write `dailyLogs`.
5. Barcode scanner (ZXing) for food/medicine → `scanLogs`, link to daily log.
6. Optimal plan generation: call OpenAI once at onboarding/plan-update → store `optimalPlans/{uid}`; allow manual override.
7. Digital twin: on app open / day change, compare latest `dailyLogs` vs `optimalPlans`, write `flags` for mismatches.
8. Dashboard: recovery trend charts, adherence %, flag list, progress vs plan.
9. PWA: `manifest.json`, service worker (Workbox/Vite PWA plugin), offline caching, install prompt; deploy to Firebase Hosting.
10. Tests (Vitest + React Testing Library) for twin logic, logging, scanning; manual device testing for voice/scanning/PWA install.

## Validation plan

- PWA installs and runs offline on Android + iOS; service worker caches shell.
- Voice logging transcribes in ≥2 languages; text fallback works when mic denied.
- Barcode scan of a medicine/food package creates a `scanLog` and attaches to today's daily log.
- When a daily log deviates from the optimal plan (e.g., med adherence below target), a `flag` is created and shown on the dashboard.
- Dashboard renders adherence %, symptom trend, and open flags.
- `npm run lint` and `npm run typecheck` (tsc --noEmit) pass.

## Open questions (confirm before implementation)

1. **LLM provider:** default OpenAI `gpt-4o-mini` — confirm or swap (Gemini/Claude). API key stored in Firebase Hosting env / runtime config, never committed.
2. **Daily twin trigger:** app-open/day-change (chosen, zero cost) vs Firebase scheduled function (reliable daily but adds backend) — proceeding with app-open.
3. **Condition templates:** ship a small built-in set (post-surgery, cardiac, general) or fully manual targets — proceeding with manual targets + optional template stub.

---

## UI Redesign Iteration: Material Design 3 (MUI)

**User feedback:** Current UI reads as generic. Target: a polished, "Google-style" (Material Design 3 / Material You) look.

### Decisions (resolved)

| Decision | Chosen | Rationale |
|---|---|---|
| Design system | MUI v6 (`@mui/material` + `@mui/icons-material` + `@emotion/react` + `@emotion/styled`) | Canonical React implementation of Material Design; polished, accessible, mobile-first |
| Theme default | Follow system preference (`prefers-color-scheme`), with manual toggle persisted in localStorage | Respects OS setting; user override available in Settings |
| Theme palette | Light + dark, seeded from brand teal `#0e7490`. Primary: `#006874`, onPrimary: `#ffffff`, primaryContainer: `#97f0ff`, onPrimaryContainer: `#001f24`. Secondary: `#4a6267`, tertiary: `#525e7f`. Error: `#ba1a1a`. Surface: `#fafdfd` (light) / `#191c1d` (dark). | Google-standard M3 color system |
| Seed color | Teal `#0e7490` (keep current brand) | User chose to keep existing teal brand |
| Shape | M3 rounded corners: small 8px, medium 12px, large 16px, extra-large 28px | Material 3 shape tokens |
| Elevation | M3 elevation levels 0-5 with tonal surface overlays in dark mode | Material 3 elevation |
| Typography | Roboto (MUI default) with M3 type scale (display, headline, title, body, label) | Google-standard font |
| Layout styling | Drop Tailwind in redesigned pages; use MUI `Box`/`Stack`/`Grid`/`Container` + `sx`. Keep Tailwind only if a page is not yet redesigned. | Single source of truth, no style conflicts |
| Charts | Keep Recharts, restyle with M3 palette tokens and MUI `Paper` wrappers | Already integrated; avoid rework |
| Icons | `@mui/icons-material` (replace lucide-react in redesigned pages) | Consistent with MUI |
| Layout shell | MUI `AppBar` (top, optional) + `BottomNavigation` (mobile, fixed) + `Container` | Material-standard mobile shell |

### M3 specifics

- **Shape tokens**: small 8px (chips, small buttons), medium 12px (cards, text fields), large 16px (dialogs, sheets), extra-large 28px (FABs).
- **Elevation**: use MUI `Paper` elevation 0-3; tonal surface overlays in dark mode via `surfaceContainer` colors.
- **Typography scale**: display (57/45/36), headline (32/28/24), title (22/16/14), body (16/14/12), label (14/12/11) — MUI default Roboto matches.
- **Motion**: MUI default transitions (200ms standard, 300ms emphasized) — no custom animation library needed.
- **Component mapping**:
  - Login: `Card` + `TextField` (email/password) + `Button` (contained, primary) + `Typography`.
  - Onboarding: `Card` + `TextField` + `DatePicker` (or native date input) + `Button`.
  - Dashboard: `AppBar` (title) + `Grid` of `Card` stat tiles + `Paper` chart containers + `List`/`ListItem` for flags and recent days + `BottomNavigation`.
  - LogEntry: `Card` + `Slider` (health, pain, mood) + `TextField` (number) + `Select` (mood) + `Button` (voice) + `TextareaAutosize`.
  - Scanner: `Card` + `Box` (video) + `Button` + `LinearProgress` (identifying).
  - Settings: `Card` + `Switch` (reminder toggle) + `TextField` (hour/minute) + `Snackbar` (status).
- **Theme toggle**: `IconButton` in AppBar with sun/moon icon; persist choice in localStorage; default to `prefers-color-scheme`.

### Tasks

1. Install `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`.
2. Create `src/theme.ts`: M3 theme with `createTheme`, `colorSchemes` (light/dark), seed color `#0e7490`, typography, shape, component overrides (Button, Card, TextField rounding). Export `ThemeProvider` wrapper.
3. Wrap app in `ThemeProvider` + `CssBaseline` in `main.tsx`.
4. Create `src/components/ui.tsx` MUI wrappers (or remove; use MUI directly). Recommended: remove custom wrappers, use MUI components directly with `sx` for one-offs.
5. Redesign pages in order: Login → Onboarding → Dashboard → LogEntry → Scanner → Settings. Each: MUI `Paper`/`Card`, `TextField`, `Button`, `Select`, `Slider`, `AppBar`/`BottomNavigation`, `CircularProgress` for loading, `Snackbar`/`Alert` for errors.
6. Restyle Recharts: pass M3 color tokens to `stroke`/`fill`, wrap in MUI `Paper` with padding.
7. Update `manifest.webmanifest` theme_color to M3 primary.
8. Remove Tailwind from `vite.config.ts` and `index.css` (or keep minimal reset). Drop `tailwindcss`/`@tailwindcss/vite` deps.
9. Code-split heavy pages with `React.lazy` + `Suspense` to offset MUI bundle size.
10. Typecheck + build + visual check on mobile viewport.

### Risks

- Bundle size grows significantly (MUI + Emotion + icons). Mitigate with tree-shaken named imports and `React.lazy` code-splitting.
- Style conflicts if Tailwind remains. Mitigate by removing Tailwind entirely once all pages redesigned.
- Dark/light persistence: store in localStorage, read on init, respect `prefers-color-scheme` as default.

### Validation

- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- No Tailwind utility classes remain in redesigned pages.
- Dark/light toggle works and persists across reloads.
- Mobile viewport (≤480px): bottom nav fixed, charts responsive, no horizontal scroll.
- Lighthouse PWA score ≥90.
