"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, supabaseReady } from "@/lib/supabase/client";
import { hintFor } from "@/lib/statusHints";

type Result = { name: string; ok: boolean; detail: string; fix?: string };
type DbErr = { message: string; code?: string } | null;

export default function StatusCheck() {
  const supabase = useMemo(() => (supabaseReady ? createClient() : null), []);
  const [rows, setRows] = useState<Result[]>([]);
  const [running, setRunning] = useState(true);

  const run = useCallback(async () => {
    setRunning(true);
    const out: Result[] = [];
    const add = (name: string, ok: boolean, detail: string, fix?: string) => out.push({ name, ok, detail, fix });
    const fromErr = (name: string, e: DbErr, okDetail: string) =>
      e ? add(name, false, e.message, hintFor(e.message, e.code)) : add(name, true, okDetail);

    let host = "";
    try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host; } catch {}
    add("Supabase keys in the app", supabaseReady, supabaseReady ? `Connected project: ${host}` : "Missing.",
      supabaseReady ? undefined : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (or Vercel), then restart or redeploy.");

    if (supabase) {
      const { data: u, error: ue } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (ue || !uid) add("You are logged in", false, ue?.message ?? "No session.", "Log out and log in again.");
      else add("You are logged in", true, u.user?.email ?? "");

      const count = async (table: string) => supabase.from(table).select("id", { count: "exact", head: true });
      const p = await supabase.from("profiles").select("id", { count: "exact", head: true });
      if (p.error) fromErr("Profile table", p.error, "");
      else add("Profile table", (p.count ?? 0) >= 1, `${p.count ?? 0} profile row(s) visible to you`,
        (p.count ?? 0) >= 1 ? undefined : "Your account has no profile row. Run supabase/all.sql once; it creates missing ones.");

      const r = await count("risk_results");   fromErr("Saved results table", r.error, `${r.count ?? 0} saved result(s)`);
      const d = await count("documents");      fromErr("Documents table", d.error, `${d.count ?? 0} document(s)`);
      const c = await supabase.from("document_chunks").select("id", { count: "exact", head: true });
      fromErr("Searchable text table", c.error, `${c.count ?? 0} searchable passage(s)`);

      const s = await supabase.rpc("search_my_chunks", { q: "test", max_results: 1 });
      fromErr("Search function", s.error, "Works");

      if (uid) {
        const f = await supabase.storage.from("reports").list(uid, { limit: 1 });
        fromErr("Private file storage", f.error, "The reports bucket is reachable");
      }
    }

    try {
      const j = await (await fetch("/api/status")).json();
      add("Account deletion key (server)", !!j.serviceKeyConfigured, j.serviceKeyConfigured ? "Configured" : "Not set",
        j.serviceKeyConfigured ? undefined : "Only needed for Delete my account. Add SUPABASE_SERVICE_ROLE_KEY to .env.local or Vercel (never public).");
    } catch { add("Account deletion key (server)", false, "Could not ask the server.", "Check that the app is running."); }

    setRows(out); setRunning(false);
  }, [supabase]);

  useEffect(() => { run(); }, [run]);

  const failed = rows.filter(r => !r.ok).length;
  return (
    <div>
      <h2 className="sec">Setup check</h2>
      <p className="sub">Tests each part of your setup and tells you what to fix. It shows no secret values.</p>
      <button className="btn" type="button" onClick={run} disabled={running}>{running ? "Checking..." : "Run checks again"}</button>

      {!running && <p className={"msg " + (failed ? "err" : "ok")} role="status" style={{ marginTop: 12 }}>
        {failed ? `${failed} thing${failed === 1 ? "" : "s"} need attention.` : "Everything looks good."}</p>}

      <ul className="histlist">
        {rows.map(r => (
          <li key={r.name} style={{ display: "block" }}>
            <b style={{ fontSize: 14, color: r.ok ? "var(--accent)" : "#B91C1C" }}>{r.ok ? "OK" : "Needs attention"}</b>
            <span style={{ marginLeft: 8, fontSize: 14, color: "var(--text)" }}>{r.name}</span>
            <span className="hmeta">{r.detail}</span>
            {r.fix && <span className="hmeta" style={{ color: "var(--text)" }}>Fix: {r.fix}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
