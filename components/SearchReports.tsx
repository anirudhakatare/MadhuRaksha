"use client";
import { useMemo, useState } from "react";
import { createClient, supabaseReady } from "@/lib/supabase/client";

type Hit = { chunk_id: string; document_id: string; file_name: string; chunk_index: number; content: string; rank: number };

// Wrap the searched words in <mark>, using React elements (never raw HTML).
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp("(" + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return <>{text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}</>;
}

export default function SearchReports() {
  const supabase = useMemo(() => (supabaseReady ? createClient() : null), []);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [asked, setAsked] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!supabase) return null;

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    setBusy(true); setErr("");
    const { data, error } = await supabase!.rpc("search_my_chunks", { q: term, max_results: 8 });
    setBusy(false);
    if (error) return setErr("Search failed: " + error.message);
    setAsked(term); setHits((data as Hit[]) ?? []);
  }

  const words = asked.toLowerCase().split(/\s+/).filter(w => w.length > 1 && !["and", "or", "the"].includes(w));

  return (
    <div style={{ marginTop: 28 }}>
      <h3 className="sech">Search your reports</h3>
      <p className="note" style={{ marginTop: 0 }}>Type a word or phrase, such as &quot;cholesterol&quot; or &quot;HbA1c&quot;. Only reports you made searchable are included.</p>
      <form onSubmit={search} style={{ display: "flex", gap: 8 }}>
        <input className="txt" aria-label="Search your reports" value={q} onChange={e => setQ(e.target.value)} placeholder="Search..." />
        <button className="hdel" type="submit" disabled={busy || !q.trim()}>{busy ? "..." : "Search"}</button>
      </form>
      {err && <p className="msg err" role="alert" style={{ marginTop: 10 }}>{err}</p>}

      {hits && hits.length === 0 && <p className="note">Nothing found for &quot;{asked}&quot;. If you have not yet clicked <b>Make searchable</b> on a report (inside Read values), do that first.</p>}
      {hits && hits.length > 0 && <ul className="histlist">
        {hits.map(h => (
          <li key={h.chunk_id} style={{ display: "block" }}>
            <span className="hmeta" style={{ marginTop: 0, marginBottom: 4 }}>{h.file_name} · passage {h.chunk_index + 1}</span>
            <div className="hit"><Highlight text={h.content} words={words} /></div>
          </li>
        ))}
      </ul>}
    </div>
  );
}
