# Plot

A minimal habit tracker built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase.

## Project structure

```text
plot-habit-tracker/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                 # Authenticated Today / Garden dashboard
│   ├── login/page.tsx
│   └── signup/page.tsx
├── components/
│   └── PlantSvg.tsx             # Four geometric plants, four growth stages
├── lib/
│   ├── streaks.ts               # Pure calendar-date streak helpers
│   └── supabase/
│       ├── client.ts
│       └── server.ts
├── supabase/schema.sql
├── middleware.ts                # Session refresh + route protection
├── .env.local.example
├── package.json
└── tsconfig.json
```

## Local setup

1. Install Node.js 20.9+ and create a project at [Supabase](https://supabase.com/).
2. In the Supabase SQL Editor, run the complete contents of `supabase/schema.sql`.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to Redirect URLs. For production, add your Vercel domain too.
4. Copy `.env.local.example` to `.env.local` and fill in the project URL and anon/publishable key from **Project Settings → API**. Never put a service-role key in a browser environment variable.
5. Install and run:

   ```bash
   npm install
   npm run dev
   ```

6. Open `http://localhost:3000`, create an account, and start planting habits.

## Vercel deployment

1. Push this folder to a Git repository and import it into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables for Preview and Production.
3. Add the deployed Vercel URL to Supabase Authentication → URL Configuration → Redirect URLs, and set the production Site URL.
4. Deploy. The `npm run build` script is used automatically by Vercel.

## Notes on dates and streaks

- The dashboard creates `YYYY-MM-DD` using the browser's local year, month, and day. It does not use `toISOString()` for completion dates.
- `calculateStreaks()` compares date-only strings and performs calendar arithmetic at UTC noon to avoid daylight-saving boundary issues.
- A streak anchors on today when today is complete; otherwise it anchors on yesterday. Longest streak is calculated across the complete history.
- The client optimistically changes the check-in, then persists the log, reloads that habit's date history, recalculates the stats, and writes the summary columns. RLS ensures that all reads and writes remain scoped to the signed-in user.

## Production hardening

The included client-side reconciliation is suitable for a small single-user habit tracker and keeps all data protected by RLS. For high-concurrency deployments, move the log toggle and streak recalculation into a single Postgres RPC/transaction so simultaneous requests cannot race while updating the summary columns. Also configure Supabase email confirmation, SMTP, rate limits, and production redirect URLs before public launch.
