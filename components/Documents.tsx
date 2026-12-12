"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import ReadValues from "@/components/ReadValues";
import { createClient, supabaseReady } from "@/lib/supabase/client";

type Doc = { id: string; file_name: string; storage_path: string; mime_type: string | null; size_bytes: number | null; status: string; created_at: string };

const MAX = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const kb = (n: number | null) => (n == null ? "" : n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

export default function Documents() {
  const supabase = useMemo(() => (supabaseReady ? createClient() : null), []);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState<Doc | null>(null);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("documents")
      .select("id, file_name, storage_path, mime_type, size_bytes, status, created_at")
      .order("created_at", { ascending: false });
    if (error) setMsg({ t: "err", s: "Could not load documents: " + error.message });
    else setDocs((data as Doc[]) ?? []);
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  if (!supabase) return <p className="note">Supabase keys are missing. Add them to .env.local (see README).</p>;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg(null);
    const ext = TYPES[file.type];
    if (!ext) return setMsg({ t: "err", s: "Please choose a PDF, JPG, PNG or WebP file." });
    if (file.size > MAX) return setMsg({ t: "err", s: "That file is larger than 10 MB." });

    setBusy(true);
    const { data: u } = await supabase!.auth.getUser();
    if (!u.user) { setBusy(false); return setMsg({ t: "err", s: "Please log in again." }); }
    const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;

    const up = await supabase!.storage.from("reports").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { setBusy(false); return setMsg({ t: "err", s: "Upload failed: " + up.error.message }); }

    const ins = await supabase!.from("documents").insert({ file_name: file.name, storage_path: path, mime_type: file.type, size_bytes: file.size });
    if (ins.error) {
      await supabase!.storage.from("reports").remove([path]);      // do not leave an orphan file
      setBusy(false);
      return setMsg({ t: "err", s: "Could not save the record: " + ins.error.message });
    }
    setBusy(false);
    setMsg({ t: "ok", s: "Uploaded and saved to your account." });
    load();
  }

  async function open(d: Doc) {
    const { data, error } = await supabase!.storage.from("reports").createSignedUrl(d.storage_path, 60);
    if (error || !data) return setMsg({ t: "err", s: "Could not open the file: " + (error?.message ?? "unknown error") });
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function remove(d: Doc) {
    if (!window.confirm(`Delete "${d.file_name}"? This cannot be undone.`)) return;
    const rm = await supabase!.storage.from("reports").remove([d.storage_path]);
    if (rm.error) return setMsg({ t: "err", s: "Could not delete the file: " + rm.error.message });
    const del = await supabase!.from("documents").delete().eq("id", d.id);
    if (del.error) return setMsg({ t: "err", s: "Could not delete the record: " + del.error.message });
    setDocs(x => x.filter(y => y.id !== d.id));
  }

  return (
    <div>
      <h2 className="sec">My documents</h2>
      <p className="sub">Upload lab reports as PDF or a clear photo. Files are private to your account. Maximum 10 MB each.</p>

      <input id="file" type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} />
      <label htmlFor="file" className="btn filebtn" aria-disabled={busy}>{busy ? "Uploading..." : "Choose a file to upload"}</label>
      {msg && <p className={"msg " + msg.t} role="status" style={{ marginTop: 10 }}>{msg.s}</p>}

      {reading && <div style={{ marginTop: 14 }}><ReadValues key={reading.id} doc={reading} supabase={supabase!} onClose={() => setReading(null)} onSaved={() => { setReading(null); setMsg({ t: "ok", s: "Result saved. See it under Save and history on the calculator page." }); load(); }} /></div>}

      {docs.length > 0 ? <ul className="histlist">
        {docs.map(d => (
          <li key={d.id}>
            <div style={{ minWidth: 0 }}>
              <b className="fname">{d.file_name}</b>
              <span className="hmeta">{kb(d.size_bytes)} · {new Date(d.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {d.status}</span>
            </div>
            <div className="hbtns">
              <button type="button" className="hdel" onClick={() => setReading(d)}>Read values</button>
              <button type="button" className="hdel" onClick={() => open(d)}>Open</button>
              <button type="button" className="hdel" onClick={() => remove(d)} aria-label={"Delete " + d.file_name}>Delete</button>
            </div>
          </li>
        ))}
      </ul> : <p className="note">No documents yet.</p>}
    </div>
  );
}
