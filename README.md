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

## Step 3 part 1: saved results (database)
1. Supabase > SQL Editor > New query. Paste all of `supabase/schema.sql` and click Run. It is safe to run twice.
2. Supabase > Table Editor: you should now see `profiles` and `risk_results`, each with RLS enabled.
3. Run the app, log in, click **Save this result**. The row appears in `risk_results`, and in the History list under the calculator.

## Step 3 part 2: private document uploads
1. Supabase > SQL Editor > New query: paste all of `supabase/documents.sql` and Run (safe to run twice).
2. Supabase > Storage: a private bucket named `reports` should now exist.
3. In the app, open **My documents**, upload a PDF or image, then Open and Delete it.
Files are stored at `<user id>/<random id>.<ext>`; storage rules only let a user touch their own folder.

## Step 4a: read values from a document
1. `npm install` (new packages: pdfjs-dist, tesseract.js).
2. Supabase > SQL Editor: run `supabase/step4.sql`.
3. My documents > **Read values** on a file. Check the numbers, then **Save this result**.
Text is read inside the browser (PDF text directly, scans and photos with OCR). Values are always confirmed by the user.

## Step 5a: trend chart + install banner
- Save two or more results: a line chart of your risk over time appears under **Save and history**.
- On a phone browser, an **Install MadhuRaksha** banner appears (Android: Install button; iPhone: Share, then Add to Home Screen). "Not now" hides it for good on that device.
No new packages and no new SQL.

## Step 5b: Account page (download and delete data)
1. Edit `lib/site.ts` and set `CONTACT_EMAIL`.
2. Supabase > Project Settings > API Keys: copy the **secret** key (service_role). Put it in `.env.local` as `SUPABASE_SERVICE_ROLE_KEY=...` and in Vercel > Environment Variables (same name, NOT public). Never commit it.
3. Open **/account**: Download my data, or type DELETE to remove the account, its results and files.

## Step 6a: search your reports
1. Supabase > SQL Editor: run `supabase/step6.sql` (after documents.sql and step4.sql).
2. My documents > **Read values** > **Make searchable** stores the report's text as short passages in your account.
3. Use **Search your reports** on the same page. Matching is by words (word forms match, so "test" finds "tests").
Meaning-based (embedding) search is the planned next step; the table can get an embedding column later.
