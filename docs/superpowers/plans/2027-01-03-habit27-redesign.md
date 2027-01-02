# HABIT27 Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign HABIT27 into a calmer, more readable, mobile-first 2027 habit tracker across 5 gated phases while preserving every existing feature, illustration, theme, auth/sync flow, and `habit27:v1` user data.

**Architecture:** We work on a new Git branch (`redesign/habit27-v2`) starting from a clean baseline screenshot capture of all 9 views at 1440px and 390px across all 3 themes (`light`, `dark`, `spiderman`). We keep custom CSS in `src/styles.css` (and module stylesheets `journal.css`, `planner.css`, `skeletons.css`, plus `redesign.css` consolidated into the design system layer), layer a 3-tier token system (primitive → semantic → component), lazy-load page chunks via `React.lazy` + `Suspense`, and add subtle, reduced-motion-safe motion and Lenis smooth scroll strictly on long scroll views (never inside modals or the habit grid).

**Tech Stack:** React 19, Vite 7, custom CSS (`src/styles.css` + CSS variables), Lucide React, Recharts, Supabase JS (`@supabase/supabase-js`), PWA / Service Worker, Netlify Functions (`netlify/functions/push-send.js`), optional `lenis` (vetted via `securecoder:scan_dependencies` before install).

**Spec:** User prompt (2027-01-03) — Requirements 1–8, Keep constraints, Plugin assignments, 5 gated phases.

---

## Global Constraints

- **Typography floors:** Body text `>= 14px`; labels, eyebrows, badges, and table headers `>= 12px` across all views and themes.
- **Touch target floors:** Interactive buttons, tabs, nav items, and toggles `>= 44px` on mobile (`<= 768px`); month habit grid cells `>= 32px`.
- **Mobile bottom bar:** Exactly 5 items: `Home`, `Habits`, `Journal`, `Money`, `More` (`More` opens a bottom sheet containing `Library`, `Sleep`, `Planner`, `Statistics`, `Year`, `Settings`).
- **Mobile dashboard order:** On mobile (`<= 768px`), show **Today's habits** first as a simple tick list, ahead of the hero/overview/aquarium/grid.
- **URL hash routing:** Keep `window.location.hash` in sync with active view so refresh and browser back/forward always work (`#dashboard`, `#habits`, `#journal`, `#money`, `#library`, `#sleep`, `#planner`, `#statistics`, `#year`).
- **Current month default in 2027:** Open on `new Date().getMonth()` when `new Date().getFullYear() === 2027` (otherwise January = `0`).
- **Clean new-user defaults:** New users start empty — no `"Ajay Hiremath"`, no pre-seeded personal goals, no sample books (`defaultBooks`), no personal Java vision board entries, and no pre-seeded sample habits. Existing `habit27:v1` localStorage and Supabase data are **never** reset or overwritten.
- **Lazy-loaded pages:** `SleepTracker.jsx`, `MoneyTracker.jsx`, `Journal.jsx`, `LifePlanner.jsx` (and heavy non-dashboard views if split) are loaded with `React.lazy` + `Suspense` using `SectionSkeleton`.
- **Keep intact:** Hero scene, water aquarium, bookshelf, sleep room, journal cover; all features; all 3 themes (`light`, `dark`, `spiderman`); login, Supabase sync, notifications; all existing `habit27:v1` data.
- **Smooth scroll rule:** `lenis` only on long pages, **never** inside modals or the habit grid, and **disabled** when `prefers-reduced-motion: reduce`.
- **No Tailwind takeover / no Astryx replacement:** Rewrite any `21st` ideas in custom CSS; use `astryx` solely as a reference for hover/focus/empty/error states.
- **Git & PR policy:** Work on a new branch (`redesign/habit27-v2`). Do not merge the final PR.
- **Phase gate:** After **each** phase, run `npm run build`, test at `1440px` and `390px` in all 3 themes (`light`, `dark`, `spiderman`), show screenshots, and **wait for user OK** before starting the next phase.

## Plugin Assignment Map

| Plugin | Role in this Plan |
|---|---|
| `superpowers` | Plan (`writing-plans`), execute, debug (`systematic-debugging`), verify (`verification-before-completion`) at every phase gate (not GSD). |
| `ui-ux-pro-max` | Primary design system: color contrast (WCAG AA), font pairing, spacing scale, typography floors, 3-theme tokens. |
| `apple-design` | Mobile bottom bar (`Home`, `Habits`, `Journal`, `Money`, `More`), slide-up sheet, 44px touch targets, clear tap/focus feedback, safe-area insets. |
| `astryx` | Reference for hover, focus-visible, empty, loading, and error states (applied in custom CSS; styles not replaced). |
| `21st` | Component inspiration for Today tick list, stat cards, and sheets (rewritten in custom CSS). |
| `aas-web-app` | React architecture, lazy-loading/code-splitting, Core Web Vitals, SEO/meta tags, accessibility audit (`ui-a11y`, `ui-states`). |
| `hairline` | Minimal isometric line illustrations for empty screens (habits, library, sleep logs, money, planner, journal, vision board). |
| `motion-skills` | Animation principles for small, purposeful UI motion (check-ins, drawer/sheet, page reveal, counters) respecting reduced motion. |
| `lenis` | Smooth scrolling on long pages only, excluded from modals and habit grid, disabled under `prefers-reduced-motion`. |
| `securecoder` | Dependency check (`scan_dependencies` before adding `lenis`), security review of login (`AccountPage.jsx`), sync (`CloudSyncBridge.jsx`, `supabase.js`), and `netlify/functions/push-send.js`. |
| `qodo` | Final code review (`qodo-review`) on the branch diff; fix all real issues found. |
| `github` | Open the final pull request via `gh` CLI (do not merge). |

*Note: If any plugin needs login, API key, or fails to run, report it to the user and continue.*

## Review Focus

1. **Existing `habit27:v1` user upgrades onto empty-default code:** Existing localStorage or Supabase records with habits, books, goals, and display name must load verbatim without any field being wiped or defaulted to empty arrays (`normalizeData` preserves all existing keys).
2. **New user with zero habits, zero books, zero goals:** No division-by-zero (`NaN%`), no broken streaks, no blank white screen — every view renders a calm Hairline empty state with a single clear primary action.
3. **URL hash navigation edge cases:** Unknown/invalid hash (`#nope`) falls back to `#dashboard`; pressing browser Back/Forward switches views cleanly without creating duplicate history entries; initial load on `#journal` or `#money` renders directly without flashing Dashboard.
4. **Month default across year boundaries:** During 2027, initial `month` equals `new Date().getMonth()` (e.g., Jan 2027 → `0`, Jul 2027 → `6`); outside 2027 it safely falls back to `0` without out-of-range indexing. Also `monthCoverage` must not hardcode `Math.max(21, recorded)` for January when a user is new and has no records yet.
5. **Uncommitted working tree files (`src/main.jsx`, `src/redesign.css`, `dist/`):** Before modifying anything, inspect and preserve/stash/branch safely so no user edits are silently discarded.

---

## Pre-Phase Baseline (Before Any Changes)

- [ ] **Step 1: Check uncommitted files & create branch `redesign/habit27-v2`**
  - Inspect `src/redesign.css` and `git diff src/main.jsx` with the user (confirm whether to carry `src/redesign.css` into the branch or start fresh from `main`).
  - Run `git checkout -b redesign/habit27-v2`.
- [ ] **Step 2: Capture baseline screenshots of all 9 views**
  - Start Vite dev/preview server (`npm run dev` or `npm run preview`).
  - Using the `browser` subagent, screenshot all 9 views (`dashboard`, `library`, `sleep`, `money`, `journal`, `planner`, `habits`, `statistics`, `year`) at **1440px** and **390px** across all 3 themes (`light`, `dark`, `spiderman`).
  - Save screenshots to `.screenshots/baseline/` (add `.screenshots/` to `.gitignore` so artifacts don't bloat git) and present summary before Phase 1.

---

## Phase 1: Core Fixes — Hash Sync, 2027 Current Month, Clean Empty Defaults

**Items covered:** #5, #6, #7.
**Plugins:** `superpowers`, `hairline` (initial minimal empty-state plan for zero-data new users).

### Task 1.1: URL hash synchronization (`src/App.jsx`)

**Files:**
- Modify: `src/App.jsx` (`App` component, lines ~2744–2770)

**Interfaces:**
- Produces: `navigateView(nextView: string, options?: { replace?: boolean })` helper that validates against `navItems`, updates React state, and syncs `window.location.hash = '#' + nextView`.

- [ ] On mount, keep initial view derived from `window.location.hash.replace('#', '')`, falling back to `'dashboard'` if invalid (and normalizing invalid hash with `history.replaceState`).
- [ ] Subscribe to `window.addEventListener('hashchange', ...)` so browser Back/Forward updates `view`.
- [ ] When `setView` (or Service Worker `NAVIGATE_VIEW`) changes `view`, update `window.location.hash` only when it differs (avoiding duplicate history entries).
- [ ] Verify: Refreshing `#journal`, `#money`, `#habits` preserves the view; clicking Back/Forward navigates accurately.

### Task 1.2: Open on current month during 2027 (`src/App.jsx`, `src/data.js`)

**Files:**
- Modify: `src/App.jsx` (lines ~45–49, ~2750)
- Modify: `src/data.js` (`monthlyStats`, `getStreak` default `month`/`day` params)

- [ ] Change `const [month, setMonth] = useState(0)` to:
  ```js
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return now.getFullYear() === 2027 ? now.getMonth() : 0
  })
  ```
- [ ] Update `monthCoverage(data, month)` and `monthlyStats(data, year, month)` so they don't force `Math.max(21, recorded)` when there are no seeded records (use current day when `year === 2027 && month === today.getMonth()`, else recorded day or full month length — preventing artificial `0%` denominators for brand-new users).
- [ ] Update `getStreak(data, habitId, year, month, day)` calls to pass the real `today` date when in 2027.

### Task 1.3: Clean empty defaults for new users (`src/data.js`, `src/cloud/CloudSyncBridge.jsx`)

**Files:**
- Modify: `src/data.js` (`defaults`, `normalizeData`, `freshDemoData`)
- Audit: `src/cloud/CloudSyncBridge.jsx` (verify new account initialization does not inject personal defaults)

- [ ] In `defaults`:
  - `habits: []` (was `defaultHabits`)
  - `goals: {}` (was `'2027-01'` with 4 personal goals)
  - `settings.displayName: ''` (was `'Ajay Hiremath'`), `settings.workspaceName: 'My workspace'`
  - `visionBoard: []` (was 6 personal cards)
  - `books: []` (was `defaultBooks`)
- [ ] Keep `defaultHabits` and `defaultBooks` available only if explicitly triggered (e.g., optional future template), OR remove personal Java references completely.
- [ ] In `normalizeData(parsed)`:
  - Preserve **every** existing array/object from `parsed` verbatim.
  - Only fall back to empty defaults (`[]`, `{}`, `''`) when a key is genuinely missing (`undefined`/invalid).
  - Never overwrite or reset `localStorage['habit27:v1']`.
- [ ] Add defensive UI fallback for empty `displayName` in `Sidebar` avatar (`'H'` or user icon instead of broken empty char, label `'Welcome'`).

### Task 1.4: Phase 1 Verification & Gate

- [ ] Test both states: (a) existing `habit27:v1` payload preserved completely; (b) brand-new empty `localStorage` shows zero personal name, zero goals, zero sample books, zero habits, and zero `NaN` values.
- [ ] Run `npm run build` — verify clean build with 0 errors.
- [ ] Capture screenshots at `1440px` and `390px` in `light`, `dark`, `spiderman`.
- [ ] **Pause and wait for user OK before starting Phase 2.**

---

## Phase 2: Design System, Mobile Menu, and Dashboard

**Items covered:** #1, #2, #3, #4.
**Plugins:** `ui-ux-pro-max`, `apple-design`, `astryx`, `21st`, `hairline`, `superpowers`.

### Task 2.1: Consolidate 3-layer Design System tokens & typography floors

**Files:**
- Modify: `src/styles.css` (and reconcile with `src/redesign.css` so there are no conflicting overrides)
- Modify: `index.html` (ensure clean Google Fonts loading for UI + serif pairing chosen with `ui-ux-pro-max`, keep existing journal fonts)

- [ ] Apply `ui-ux-pro-max` palette/contrast/spacing guidance across all 3 themes (`light`, `dark`, `spiderman`):
  - Semantic tokens: `--bg`, `--surface`, `--surface-elev`, `--surface-sunk`, `--border`, `--border-strong`, `--text`, `--text-2`, `--text-muted`, `--accent`, `--accent-hover`, `--accent-soft`, `--accent-ring`, `--shadow-*`.
  - Verify WCAG AA contrast (`>= 4.5:1` body text, `>= 3:1` UI controls/icons) in all 3 themes.
- [ ] Enforce typography floor across the base stylesheet:
  - Body text, inputs, paragraphs, list items, buttons: `>= 14px`.
  - Labels, eyebrows, badges, metadata, table headers, nav counts: `>= 12px`.
  - Zero remaining `7px–11px` functional text in `src/styles.css`, `src/journal.css`, `src/planner.css`, `src/skeletons.css`.
- [ ] Apply `astryx` state discipline (rewritten in custom CSS):
  - Consistent `:hover`, `:focus-visible` (clear focus ring using `--accent-ring`), `:active` press scale, disabled state, empty state, and error state tokens.

### Task 2.2: Mobile bottom bar & `More` sheet (`apple-design`)

**Files:**
- Modify: `src/App.jsx` (`MobileNav` + new `MobileMoreSheet` component)
- Modify: `src/styles.css` (mobile nav & sheet styles, `env(safe-area-inset-bottom)`)

- [ ] Replace the 9-button horizontal `MobileNav` with a fixed bottom tab bar of exactly 5 items:
  1. `Home` (`dashboard`)
  2. `Habits` (`habits`)
  3. `Journal` (`journal`)
  4. `Money` (`money`)
  5. `More` (opens slide-up sheet)
- [ ] Every tab item has touch target `>= 44px × 44px`, icon + `>= 12px` label, active indicator, and safe-area bottom padding.
- [ ] `More` slide-up sheet (accessible dialog with Escape/backdrop close, swipe-friendly spacing, `>= 48px` rows):
  - `Library`, `Sleep Tracker`, `Life Planner`, `Statistics`, `Year overview`, `Settings`.
- [ ] Add bottom padding on `.page-content` at mobile breakpoints so footer/actions are never hidden behind the bottom bar.

### Task 2.3: Dashboard redesign & mobile-first Today tick list

**Files:**
- Modify: `src/App.jsx` (`Dashboard`, new `TodayTickList` component, `EmptyIllustration` wrapper)
- Modify: `src/styles.css`

- [ ] Consult `21st` for layout/polish ideas on a calm Today checklist and summary strip; implement strictly in custom CSS.
- [ ] On mobile (`<= 768px`), render **Today's habits** tick list **first** at the top of the dashboard:
  - Date header + progress ring/bar (e.g., `3 of 6 done today`).
  - Each row `>= 48px` tall with `>= 44px` tap target checkbox, habit color dot, name (`>= 14px`), streak badge (`>= 12px`), and subtle check animation.
- [ ] Keep **hero scene** and **water aquarium** intact and polished on desktop and below Today's list on mobile.
- [ ] Ensure habit month grid cells are `>= 32px × 32px` on mobile with smooth horizontal scroll (and excluded from Lenis).
- [ ] Add a `hairline` isometric SVG empty state component (`src/EmptyState.jsx`) for empty habits/goals on Dashboard.

### Task 2.4: Phase 2 Verification & Gate

- [ ] Verify computed font sizes (`>= 14px` body, `>= 12px` labels), touch targets (`>= 44px` mobile controls, `>= 32px` grid cells).
- [ ] Run `npm run build`.
- [ ] Capture screenshots of Dashboard + Mobile bottom bar + `More` sheet at `1440px` and `390px` in all 3 themes.
- [ ] **Pause and wait for user OK before starting Phase 3.**

---

## Phase 3: Library, Sleep, Money, and Journal

**Items covered:** Typography/touch floors, `astryx` states, `hairline` empty states, `21st` polish ideas in custom CSS — keeping bookshelf, sleep room, and journal cover intact.
**Plugins:** `ui-ux-pro-max`, `apple-design`, `astryx`, `21st`, `hairline`, `superpowers`.

### Task 3.1: Library (`src/App.jsx` `LibraryPage`, `BookModal`, `BookDetailModal`)
- [ ] Keep the illustrated **bookshelf** intact.
- [ ] Upgrade book cards, reading progress controls, filters, and modals to `>= 14px` body / `>= 12px` labels and `>= 44px` mobile touch targets.
- [ ] Add `hairline` empty-shelf illustration with `+ Add your first book` action when `books.length === 0`.

### Task 3.2: Sleep Tracker (`src/SleepTracker.jsx`, `src/SleepRoom.jsx`)
- [ ] Keep the interactive **sleep room** intact.
- [ ] Ensure sleep log cards, room controls, bedtime/wake pickers, and SleepModal meet `>= 14px` / `>= 12px` typography and `>= 44px` touch targets.
- [ ] Add `hairline` empty state when `sleepLogs.length === 0`.
- [ ] Polish focus/hover/error states and contrast across all 3 themes.

### Task 3.3: Money Tracker (`src/MoneyTracker.jsx`)
- [ ] Upgrade summary cards, transaction list, budgets, savings goals, loans, and recurring items to the v2 design system tokens (`>= 14px` / `>= 12px`, `>= 44px` tap targets).
- [ ] Ensure responsive mobile layouts (no horizontal overflow at `390px`).
- [ ] Add `hairline` empty states for zero transactions, zero goals, and zero loans.

### Task 3.4: Journal (`src/Journal.jsx`, `src/journal.css`)
- [ ] Keep the **journal cover** intact.
- [ ] Enforce `>= 14px` body / `>= 12px` labels on UI chrome (toolbar, sidebar, calendar, sticky notes, PIN lock) without breaking handwritten entry fonts.
- [ ] Ensure `>= 44px` touch targets on mobile toolbar/actions and clean 3-theme contrast.
- [ ] Add `hairline` empty state for no entries / no notes.

### Task 3.5: Phase 3 Verification & Gate
- [ ] Run `npm run build`.
- [ ] Screenshot Library, Sleep, Money, Journal at `1440px` and `390px` in all 3 themes.
- [ ] **Pause and wait for user OK before starting Phase 4.**

---

## Phase 4: Planner, Habits, Statistics, and Year Overview

**Items covered:** Typography/touch floors, `>= 32px` grid cells, `astryx` states, `hairline` empty states, responsive charts.
**Plugins:** `ui-ux-pro-max`, `apple-design`, `astryx`, `21st`, `hairline`, `superpowers`.

### Task 4.1: Life Planner (`src/LifePlanner.jsx`, `src/planner.css`)
- [ ] Enforce `>= 14px` body / `>= 12px` labels, `>= 44px` mobile controls, and clean calendar/agenda readability at `390px`.
- [ ] Add `hairline` empty state for empty day/events.

### Task 4.2: My Habits (`src/App.jsx` `HabitsPage`, `HabitModal`)
- [ ] Upgrade habit cards, reorder/move controls, streak recovery banner, and `HabitModal` to `>= 14px` / `>= 12px` and `>= 44px` touch targets (keyboard & touch friendly reorder controls).
- [ ] Add `hairline` empty state when `habits.length === 0`.

### Task 4.3: Statistics (`src/App.jsx` `StatisticsPage`)
- [ ] Raise all chart labels, axis ticks, tooltips, performance list rows, and insight card copy to `>= 12px` (`>= 14px` body).
- [ ] Verify Recharts responsiveness at `390px` and legibility in `light`, `dark`, and `spiderman`.
- [ ] Handle empty data gracefully with a `hairline` empty state instead of blank charts.

### Task 4.4: Year Overview (`src/App.jsx` `YearOverview`)
- [ ] Improve heatmap legibility, tooltip contrast, legend labels (`>= 12px`), and mobile horizontal scrolling without breaking touch targets.
- [ ] Handle empty year gracefully with calm empty copy.

### Task 4.5: Phase 4 Verification & Gate
- [ ] Run `npm run build`.
- [ ] Screenshot Planner, Habits, Statistics, Year Overview at `1440px` and `390px` in all 3 themes.
- [ ] **Pause and wait for user OK before starting Phase 5.**

---

## Phase 5: Lazy Loading, Motion, Lenis, Speed, Security, Code Review, and PR

**Items covered:** #8 + performance, motion, security, code review, PR.
**Plugins:** `aas-web-app`, `motion-skills`, `lenis`, `securecoder`, `qodo`, `github`, `superpowers`.

### Task 5.1: Lazy-load each page (`aas-web-app`)
**Files:**
- Modify: `src/App.jsx` (and optionally split `LibraryPage`, `StatisticsPage`, `YearOverview` if it materially reduces initial bundle)

- [ ] Replace eager imports of `SleepTrackerPage`, `MoneyTrackerPage`, `JournalPage`, `LifePlannerPage` with `React.lazy(() => import(...))`.
- [ ] Wrap each lazy view in `<Suspense fallback={<SectionSkeleton view={view} />}>`.
- [ ] Export `SleepModal` separately or lazy-load when `modal?.type === 'sleep'` so `SleepTracker.jsx` is not pulled into the initial bundle.
- [ ] Verify separate JS chunks in `npm run build` output.

### Task 5.2: Motion & Lenis smooth scroll (`motion-skills`, `lenis`)
**Files:**
- Modify: `package.json` (only after `securecoder:scan_dependencies` approves `lenis`)
- Create: `src/useLenis.js`
- Modify: `src/App.jsx`, `src/styles.css`

- [ ] Run `securecoder:scan_dependencies` for `lenis` **before** installing.
- [ ] Implement `useLenis(enabled)` hook:
  - Initializes Lenis on long scrollable views only (e.g., `dashboard`, `library`, `sleep`, `money`, `statistics`, `year`).
  - Automatically skips/pauses when a modal/sheet is open.
  - Marks habit grid scroll containers and horizontal scrollers with `data-lenis-prevent`.
  - Completely disabled when `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is true.
- [ ] Apply `motion-skills` timing/easing polish (subtle spring/out curves on habit check-in, `More` sheet slide-up, page reveal, modal open/close) with full `@media (prefers-reduced-motion: reduce)` override.

### Task 5.3: Speed, Accessibility & SEO check (`aas-web-app`)
- [ ] Check `index.html` meta tags, Open Graph title/description, `theme-color` per theme, favicon/manifest consistency, and font loading (`display=swap`).
- [ ] Run accessibility spot-check across keyboard navigation, focus traps in modals/sheets, `aria-label`s, heading hierarchy, and contrast.
- [ ] Confirm initial JS bundle reduction from `npm run build` chunk report.

### Task 5.4: Security check (`securecoder`)
- [ ] Run security scan / manual audit on:
  - Login & session handling (`src/cloud/AccountPage.jsx`, `src/main.jsx`)
  - Cloud sync & localStorage merge (`src/cloud/CloudSyncBridge.jsx`, `src/cloud/supabase.js`)
  - Netlify function (`netlify/functions/push-send.js`)
  - Any new dependencies (`lenis`)
- [ ] Fix any real findings and document in a brief security summary.

### Task 5.5: Code review (`qodo`) & final verification (`superpowers`)
- [ ] Run `qodo-review` on the full branch diff against `main`.
- [ ] Fix all real bugs/issues surfaced by Qodo.
- [ ] Run final `npm run build` + test at `1440px` and `390px` in all 3 themes.
- [ ] Capture final screenshots and **wait for user OK**.

### Task 5.6: Open Pull Request (`github`)
- [ ] Commit all clean changes on `redesign/habit27-v2` (exclude `.screenshots/`).
- [ ] Push branch and open a Pull Request against `main` via `gh pr create` with before/after summary, build stats, and phase checklist.
- [ ] **Do NOT merge the PR.**
