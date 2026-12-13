"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, supabaseReady } from "@/lib/supabase/client";

export default function AccountPanel() {
  const router = useRouter();
  const supabase = useMemo(() => (supabaseReady ? createClient() : null), []);
  const [email, setEmail] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);

  useEffect(() => { supabase?.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? "")); }, [supabase]);
  if (!supabase) return <p className="note">Supabase keys are missing. Add them to .env.local (see README).</p>;

  async function download() {
    setMsg(null);
    const [p, r, d, c] = await Promise.all([
      supabase!.from("profiles").select("full_name, created_at"),
      supabase!.from("risk_results").select("created_at, risk_pct, inputs").order("created_at"),
      supabase!.from("documents").select("file_name, mime_type, size_bytes, status, extracted, created_at").order("created_at"),
      supabase!.from("document_chunks").select("document_id, chunk_index, content").order("document_id").order("chunk_index"),
    ]);
    const err = p.error || r.error || d.error || c.error;
    if (err) return setMsg({ t: "err", s: "Could not collect your data: " + err.message });
    const copy = { exported_at: new Date().toISOString(), email, profile: p.data?.[0] ?? null, saved_results: r.data, documents: d.data, searchable_text: c.data,
      note: "Uploaded files themselves are not inside this file. Open or download them from My documents." };
    const url = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "madhuraksha-my-data.json"; a.click();
    URL.revokeObjectURL(url);
    setMsg({ t: "ok", s: "Your data was downloaded." });
  }

  async function remove() {
    if (word !== "DELETE") return;
    if (!window.confirm("This permanently deletes your account, saved results and uploaded files. It cannot be undone. Continue?")) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: word }) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); return setMsg({ t: "err", s: out.error ?? "Something went wrong." }); }
    await supabase!.auth.signOut().catch(() => {});
    router.replace("/login"); router.refresh();
  }

  return (
    <div>
      <h2 className="sec">Your account</h2>
      <p className="sub">{email ? <>Logged in as <b>{email}</b></> : "Loading..."}</p>

      <h3 className="sech">Download your data</h3>
      <p className="note" style={{ marginTop: 0 }}>Get a copy of your profile, saved results and document list as a file.</p>
      <button className="btn" type="button" onClick={download}>Download my data</button>

      <h3 className="sech" style={{ marginTop: 28 }}>Delete your account</h3>
      <p className="note" style={{ marginTop: 0 }}>This permanently removes your account, every saved result and every uploaded file. It cannot be undone. Download your data first if you want a copy.</p>
      <div className="lab"><label htmlFor="del">Type DELETE to confirm</label></div>
      <input className="txt" id="del" autoComplete="off" value={word} onChange={e => setWord(e.target.value)} />
      <button className="btn danger" type="button" onClick={remove} disabled={word !== "DELETE" || busy}>{busy ? "Deleting..." : "Delete my account"}</button>

      {msg && <p className={"msg " + msg.t} role="status" style={{ marginTop: 12 }}>{msg.s}</p>}
    </div>
  );
}
