# HABIT27

A responsive 2027 habit tracker built with React, Vite, Tailwind CSS, Recharts, and Lucide React. The app starts with sample January data and saves habits, daily check-ins, monthly goals, vision board items, and settings in browser localStorage.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with:

```sh
npm run build
npm run preview
```

## Email accounts and private cloud sync

When Supabase is configured, HABIT27 opens on the email and password screen. Create an account or sign in to use the tracker. Each account's data is stored in Supabase under its own user ID; Row Level Security limits database access to the signed-in user. No administrator sharing or reports are used. The account page is also available at `/account`.

The tracker remains local-first. Existing `habit27:v1` localStorage data is kept. When a user signs in for the first time, HABIT27 uploads that local snapshot if the account has no cloud snapshot. If the account already has cloud data, HABIT27 loads it and saves a per-account local backup. Switching accounts does not mix or upload one account's data into another account.

## Supabase setup

1. Create a Supabase project and open **SQL Editor**.
2. Run [`supabase/schema.sql`](supabase/schema.sql). It creates the private tracker table, enables RLS, and limits authenticated database access to each user's own row. When run on an existing HABIT27 project, it removes the unused administrator-sharing columns while keeping tracker data and profile values.
3. In Supabase **Authentication → URL Configuration**, add your deployed site URL and the local URL (for example `http://localhost:5173`) to the allowed redirect URLs.
4. Set the two public browser variables below in `.env` locally and in Netlify for production. They are safe to use in the browser because RLS protects user data.

## Environment variables

Copy `.env.example` to `.env` for local development. Configure these in Netlify's site environment variables for production:

| Variable | Used by | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser build | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser build | Supabase publishable/anon key; RLS protects data |

Never put a Supabase secret or service-role key in a `VITE_*` variable or committed file.

## Netlify deployment

Deploy this repository to Netlify. `netlify.toml` sets the Vite build and SPA fallback for `/account`. The old `/admin` path redirects to the dashboard. After changing `VITE_*` variables in Netlify, publish a fresh deploy because Vite reads them at build time.

With Supabase configured, users sign in before opening the dashboard. First sign-in keeps and syncs that device's existing tracker data to the new account. Without Supabase environment values, HABIT27 continues in local-only mode.
