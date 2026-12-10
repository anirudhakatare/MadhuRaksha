import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Email confirmation links land here, then the user is signed in and sent to the app.
export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + "/");
  }
  return NextResponse.redirect(origin + "/login?error=confirm");
}
