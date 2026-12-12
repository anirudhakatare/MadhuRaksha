import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/login", "/signup", "/auth", "/privacy"];

export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();           // Supabase not configured yet

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();   // refreshes the session cookie
  const isPublic = PUBLIC.some(p => req.nextUrl.pathname.startsWith(p));

  if (!user && !isPublic) { const u = req.nextUrl.clone(); u.pathname = "/login"; return NextResponse.redirect(u); }
  if (user && (req.nextUrl.pathname === "/login" || req.nextUrl.pathname === "/signup")) {
    const u = req.nextUrl.clone(); u.pathname = "/"; return NextResponse.redirect(u);
  }
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|icons/|manifest.webmanifest|sw.js|favicon.ico).*)"] };
