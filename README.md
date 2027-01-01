# Plot — your quiet life OS

Plot is a light-first personal life OS built with Next.js App Router, TypeScript, Tailwind CSS v4 and Supabase. It gathers habits, time, goals, money, vision and routines onto one calm, editorial bento surface. Warm Linen & Sage is the default palette; Deep Moss & Espresso, Clay & Sand, Mist & Slate and Matcha Paper are one click away.

## The eight rooms

| Section | What lives there |
| --- | --- |
| **Day** | Greeting (inline-editable display name) and week strip, seven monthly KPIs, focus card, water/mood/energy/supplement trackers, hourly plan timeline, tasks with filters, and a three-prompt daily reflection. |
| **Habits** | Canvas koi pond, quick-add habit with a gooey plus reveal, streak cards with check-draw, pause/resume, favourite stars, free rest passes, 7-day matrix and a 365-day pixel year. |
| **Calendar** | Month grid with highlights, a countdown side panel, selected-day detail, add-event form and completion toggles. |
| **Timer** | Pomodoro focus, countdown, stopwatch and workout intervals sharing one clock; floating drawer, immersive fullscreen, Web Audio completion sounds and Orbit Clock/Week charts. |
| **Goals** | Three overview rings, hover-fanning goal stack, milestone checklists, urgency in copy (not alarm colour), filters, favourites and completion confetti. |
| **Money** | Income/spent/net KPIs with month deltas, editable monthly budget with invalid-input shake, quick-add ledger, six-month net savings chart, category breakdown and searchable entries with undo. |
| **Vision** | Masonry vision board with 3D tilt, image fallback tints, quote cards, category filters and add/remove cards. |
| **Routines** | Self-care rituals with weekday scheduling, supplement adherence, weight trend chart, personal records and step add/remove. |

A floating pill navigation with a measured sliding indicator connects every room. The Theme Studio (palette button in the nav) persists `plot-theme-v2` locally, supports a dark room and six custom colour overrides.

## Quick start

1. Install Node.js 20.9+.
2. Install dependencies and start the dev server:

   ```bash
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000/?preview=1` for the **local preview** — no Supabase project or account required. Sample data is editable and saved in this browser's `localStorage`. Every other route starts empty: real accounts (and the no-Supabase local mode on `/`) never see sample tasks, habits, money, goals or greetings.
4. To use cloud sync, create a Supabase project and continue below.

## Supabase setup

1. In the Supabase SQL Editor, run the complete contents of `supabase/schema.sql` (fresh project) **or** run `supabase/migrations/20261231_plot_upgrade.sql` on an existing Plot project. The migration is idempotent and adds:
   - `rest_passes`, `daily_checkins` (unique per user and date) and `planner_events`
   - `plot_workspaces` — a JSONB workspace document per user
   - indexes and owner-only row-level security policies for every table
2. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to Redirect URLs. Add your production Vercel URL too.
3. Copy `.env.local.example` to `.env.local` and paste the project URL and anon/publishable key from **Project Settings → API**. Use the base project URL (`https://<ref>.supabase.co`) — **not** the `/rest/v1/` endpoint. Never expose a service-role key in a browser variable.
4. Restart `npm run dev` and open `http://localhost:3000`.

### How persistence works

- `habits` and `habit_logs` keep the original Supabase queries and optimistic toggle behaviour. Streak maths still runs on local-calendar `YYYY-MM-DD` strings.
- `plot_workspaces` stores tasks, time blocks, goals, transactions, budget, finance history, routines, routine logs, weights, PRs, timer settings, vision cards, habit metadata, monthly stats and daily trackers.
- If `plot_workspaces` has not been migrated yet, Plot automatically keeps the workspace in `localStorage` under the signed-in user's id.
- If `rest_passes`, `daily_checkins` or `planner_events` are missing, those features fall back to per-user local storage instead of failing. Rest passes and planner events sync to Supabase as soon as the tables exist; daily check-ins are mirrored to `daily_checkins` when available and always live in the workspace document.
- When Supabase environment variables are missing, `/` runs in local mode automatically with a blank workspace kept in this browser (under its own `local` storage key, separate from preview). When they are present, unauthenticated visitors are redirected to `/login`, except for the explicit `/?preview=1` preview route, which is the only place sample data appears.
- Older builds autosaved preview rows into some accounts. On load, Plot strips known sample ids (fixed `task-1`, `tx-3`, `r-morning-s1`, `blk-<date>-…` ids) from saved workspaces and keeps everything a user actually created; the signed-in name comes from Supabase auth metadata or the email prefix, never from sample data.
- **Display name** — click the name in the Day greeting (or use **Theme Studio → Profile · Display name**) to set how Plot addresses you. It is saved as `profile.name` with `profile.nameIsCustom: true` inside the workspace (`plot_workspaces` in the cloud, `localStorage` in local/preview mode) and mirrored to Supabase auth `user_metadata.display_name` when signed in. Greeting precedence: saved custom name → auth `display_name` / `full_name` → tidied email prefix → no name (`Good morning.`). Saving an empty name is remembered and drops the name from the greeting.

## Scripts

```bash
npm run dev        # local development server
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm run start      # serve the production build
```

## Project map

```text
app/
  layout.tsx, globals.css       design tokens, theme bootstrap, metadata
  opengraph-image.tsx           generated 1200×630 OG preview
  page.tsx                      thin entry rendering PlotApp
  login/page.tsx, signup/page.tsx
components/
  PlotApp.tsx                   shell, tab routing and workspace handlers
  plot/                         boot, core Supabase state and workspace store hooks
  FloatingNav.tsx               floating pill nav with sliding indicator
  ThemeStudio.tsx               profile display name, palettes, dark room, custom colours
  KoiPondBanner.tsx             canvas koi pond
  AuthShell.tsx                 shared sign-in/sign-up layout
  ui.tsx, interactions.tsx      shared UI and micro-interaction primitives
  icons.tsx                     inline SVG icon set and morphing icons
  views/                        Day, Habits, Calendar, Timer, Goals, Money, Vision, Routines
lib/
  types.ts, dates.ts, defaults.ts, demo-core.ts
  theme.ts, workspace.ts, display-name.ts, habit-stats.ts, insights.ts
  day-ops.ts, goal-ops.ts, money-ops.ts, routine-ops.ts
  streaks.ts, supabase/client.ts, supabase/server.ts
supabase/
  schema.sql
  migrations/20261231_plot_upgrade.sql
```

## Design and interaction notes

- **No extra dependencies**: icons, canvas pond, charts, tilt, confetti, toasts and timer sounds are all implemented with React, CSS, SVG, Canvas and Web Audio.
- **Tokens first**: colours, shadows and motion live in `app/globals.css`; palettes switch through `html[data-palette]` and the `dark` class. No pure `#ffffff` or `#000000` is used.
- **Motion**: animations favour `transform` and `opacity`, with `prefers-reduced-motion` support. Interaction feedback stays under 300 ms; celebratory moments run slightly longer.
- **Accessibility**: visible `:focus-visible` rings, labelled icon buttons, semantic tables/lists, `aria-live` status messages and keyboard-dismissable overlays.
- **Dates**: completion dates and daily state use local-calendar date strings, never UTC slices.

## Vercel deployment

1. Push the project to a Git repository and import it into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and optionally `NEXT_PUBLIC_SITE_URL` for Preview and Production.
3. Add the Vercel domain to Supabase Authentication → URL Configuration (Site URL and Redirect URLs).
4. Deploy. Vercel runs `npm run build` automatically.

For high-concurrency multi-device editing, the workspace document is last-write-wins; a Postgres RPC or realtime channel would be the next step. For a personal single-user life OS, the debounced document save plus local cache is intentionally simple.
