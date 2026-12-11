"use client";
import { useRouter } from "next/navigation";
import { createClient, supabaseReady } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  if (!supabaseReady) return null;
  return (
    <button className="switch" type="button" onClick={async () => { await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }}>
      Log out
    </button>
  );
}
