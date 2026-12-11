# MadhuRaksha (Next.js PWA)

Step 1 of the app: the original calculator ported to Next.js, installable on phones.

## Run
    npm install
    npm run dev        # http://localhost:3000
    npm run build && npm start   # production mode (enables the service worker)

## Deploy
Push to GitHub, import the repo in Vercel, Framework Preset: Next.js. No settings needed.

## Structure
- `lib/model.ts` model, risk and advice logic (same as before)
- `components/Calculator.tsx` the UI
- `public/manifest.webmanifest`, `public/sw.js`, `public/icons/` PWA install support
- `training/` retrain script. After retraining, paste the new numbers into `M` in `lib/model.ts`

Research prototype for a college project. Not a medical device.

## Step 2: Login and sign-up (Supabase)
1. Create a free project at supabase.com (Dashboard > New project).
2. Project Settings > API: copy the **Project URL** and the **anon public** key.
3. Copy `.env.example` to `.env.local` and paste both values. Never use the `service_role` key in this app.
4. Supabase > Authentication > URL Configuration: set **Site URL** to `http://localhost:3000` for now, and add `http://localhost:3000/**` and your Vercel URL with `/**` under **Redirect URLs**.
5. `npm run dev`, open the site, sign up, confirm the email, log in.
6. On Vercel: Project Settings > Environment Variables, add the same two values, then redeploy. Update Site URL to your Vercel URL.

Pages: `/login`, `/signup`. Everything else needs a logged-in user (see `middleware.ts`).
