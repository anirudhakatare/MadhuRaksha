import { NextResponse } from "next/server";

// Tells the Setup check page whether the server-only key exists. It never returns the key itself.
export async function GET() {
  return NextResponse.json({ serviceKeyConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) });
}
