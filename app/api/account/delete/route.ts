import { NextResponse } from "next/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

// Deletes the logged-in user's files, then the account itself.
// Saved results, the profile and document records are removed automatically with the account.
export async function POST(req: Request) {
  // 1. Only accept requests that come from this same website.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return fail(403, "Request not allowed.");

  // 2. The user must have typed the confirmation word.
  const body = await req.json().catch(() => null);
  if (body?.confirm !== "DELETE") return fail(400, "Confirmation missing.");

  // 3. Who is asking? Taken from the login cookie, never from the request body.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail(401, "Please log in again.");

  // 4. Server-only admin connection.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return fail(500, "Account deletion is not set up on this server yet.");
  const admin = createAdmin(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // 5. Remove every file in the user's folder first. If this fails, stop before deleting the account.
  for (let round = 0; round < 50; round++) {
    const { data, error } = await admin.storage.from("reports").list(user.id, { limit: 100 });
    if (error) return fail(500, "Could not list your files: " + error.message);
    if (!data || data.length === 0) break;
    const { error: rmErr } = await admin.storage.from("reports").remove(data.map(f => `${user.id}/${f.name}`));
    if (rmErr) return fail(500, "Could not delete your files: " + rmErr.message);
  }

  // 6. Delete the account. Database rows linked to it are removed by the database itself.
  const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
  if (delErr) return fail(500, "Could not delete the account: " + delErr.message);

  try { await supabase.auth.signOut(); } catch {}
  return NextResponse.json({ ok: true });
}
