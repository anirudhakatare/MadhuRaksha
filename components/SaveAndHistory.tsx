"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, supabaseReady } from "@/lib/supabase/client";
import TrendChart from "@/components/TrendChart";
import type { Inputs } from "@/lib/model";

type Row = { id: string; created_at: string; risk_pct: number; inputs: Inputs & { bmi?: number } };

export default function SaveAndHistory({ inputs, pct, bmi }: { inputs: Inputs; pct: number; bmi: number }) {
  const supabase = useMemo(() => (supabaseReady ? createClient() : null), []);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("risk_results").select("id, created_at, risk_pct, inputs")
      .order("created_at", { ascending: false }).limit(20);
    if (error) setMsg({ t: "err", s: "Could not load history: " + error.message });
    else setRows((data as Row[]) ?? []);
  }, [supabase]);

  useEffect(() => { load(); }, [load]);
  if (!supabase) return null;

  async function save() {
    setBusy(true); setMsg(null);
    const { error } = await supabase!.from("risk_results").insert({ inputs: { ...inputs, bmi }, risk_pct: pct });
    setBusy(false);
    if (error) return setMsg({ t: "err", s: "Could not save: " + error.message });
    setMsg({ t: "ok", s: "Saved to your account." });
    load();
  }

  async function remove(id: string) {
    const { error } = await supabase!.from("risk_results").delete().eq("id", id);
    if (error) return setMsg({ t: "err", s: "Could not delete: " + error.message });
    setRows(r => r.filter(x => x.id !== id));
  }

  return (
    <div className="sim hist">
      <h3 className="sech">Save and history</h3>
      <p className="note" style={{ marginTop: 0 }}>Save today&apos;s result to your account to see how it changes over time. Only you can see your saved results.</p>
      <button className="btn" type="button" onClick={save} disabled={busy}>{busy ? "Saving..." : `Save this result (${pct}%)`}</button>
      {msg && <p className={"msg " + msg.t} role="status" style={{ marginTop: 10 }}>{msg.s}</p>}

      <TrendChart rows={rows} />

      {rows.length > 0 && <ul className="histlist">
        {rows.map(r => (
          <li key={r.id}>
            <div>
              <b>{r.risk_pct}%</b>
              <span className="hmeta">{new Date(r.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              <span className="hmeta">Glucose {r.inputs.glucose} · BMI {r.inputs.bmi ?? "-"} · Age {r.inputs.age}</span>
            </div>
            <button type="button" className="hdel" onClick={() => remove(r.id)} aria-label="Delete this saved result">Delete</button>
          </li>
        ))}
      </ul>}
      {rows.length === 0 && <p className="note">No saved results yet.</p>}
    </div>
  );
}
