# MadhuRaksha

Diabetes risk awareness app (research prototype for a college project, not a medical device).
Next.js 15 + React 19 + TypeScript, Supabase (login, database, private file storage), hosted on Vercel, installable on phones (PWA).

## What it does
- Risk calculator (logistic regression, runs in the browser)
- Sign up / log in, protected pages
- Save results, history list, trend chart
- Upload reports (PDF or image) to a private bucket, open and delete them
- Read values (age, glucose, BMI) from a report in the browser, confirm them, score them
- Make a report searchable and search inside your reports (keyword search)
- Account page: download all your data, delete your account
- Privacy note, install banner for phones

## First-time setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in all three values (Supabase > Project Settings > API Keys):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key)
   - `SUPABASE_SERVICE_ROLE_KEY` (secret key, server only, used by "Delete my account")
3. Supabase > SQL Editor > New query: paste all of `supabase/all.sql` and Run. Safe to run again.
4. Supabase > Authentication > URL Configuration: Site URL = your main address; add `http://localhost:3000/**` and `https://YOUR-APP.vercel.app/**` to Redirect URLs.
5. Edit `lib/site.ts`: set `CONTACT_EMAIL`.
6. `npm run dev` and open http://localhost:3000

## Vercel
Framework Preset **Next.js**. Environment Variables: the two `NEXT_PUBLIC_` values and `SUPABASE_SERVICE_ROLE_KEY` (never public). Production branch: `main`.

## Something not working?
Open **/status** (link on the Account page). It tests the keys, login, every table, the search function, file storage and the server key, and says what to fix.

## Test checklist
1. Sign up, log in, log out.
2. Move sliders, Save this result twice: history and trend chart appear.
3. My documents: upload a file, Open, Delete.
4. Read values on a text PDF, fix numbers, Save this result.
5. Make searchable, then search a word from the report.
6. Account: Download my data. With a throwaway account only: Delete my account.

## Before inviting real users
- Turn **Confirm email** ON (Supabase > Authentication > Sign In / Providers > Email).
- Set `CONTACT_EMAIL`; have someone knowledgeable review `app/privacy/page.tsx` against Indian data-protection rules.
- Never commit `.env.local`. Never expose the secret key. Rotate it if it leaks.
- Run `npm audit` now and then; avoid `npm audit fix --force`.

## Structure
- `app/` pages and routes (`login`, `signup`, `documents`, `account`, `privacy`, `api/account/delete`, `auth/callback`)
- `components/` screens and widgets
- `lib/model.ts` risk model and advice; `lib/extract.ts` finds values in report text; `lib/chunk.ts` splits text for search; `lib/readFile.ts` PDF and OCR reading
- `middleware.ts` sends logged-out visitors to /login
- `supabase/all.sql` database setup (tables, row-level security, storage rules, search function)
- `training/` Python script and data used to build the model. After retraining, paste the new numbers into `M` in `lib/model.ts`

## Security design in one paragraph
Every table has Row Level Security, so a user can only read or change rows where `user_id` equals their own id. Files live in `reports/<user id>/` and storage rules enforce the same. The browser only holds the publishable key. Only the account-deletion route uses the secret key, on the server, after checking the login cookie and the request origin.

## Next ideas
Meaning-based search with embeddings (pgvector), a Python service for better OCR, notifications to log glucose, Play Store wrapper (Capacitor).
