// Turns a raw database error into one plain-language fix.
export function hintFor(message: string, code?: string): string {
  const m = message.toLowerCase();
  if (code === "42P01" || m.includes("does not exist") || m.includes("schema cache") || m.includes("could not find the"))
    return "This part of the database is missing. Run supabase/all.sql in Supabase > SQL Editor.";
  if (m.includes("permission denied") || code === "42501")
    return "Permissions are missing. Run supabase/all.sql again in Supabase > SQL Editor.";
  if (m.includes("jwt") || m.includes("not authenticated") || m.includes("auth session"))
    return "Your login has expired. Log out and log in again.";
  if (m.includes("bucket") && m.includes("not found"))
    return "The private file bucket is missing. Run supabase/all.sql in Supabase > SQL Editor.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "The app could not reach Supabase. Check your internet connection and the URL in .env.local.";
  return "Copy this message and send it to whoever is helping you.";
}
