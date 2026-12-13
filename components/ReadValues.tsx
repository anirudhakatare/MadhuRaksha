"use client";
import { useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractValues, type Extracted } from "@/lib/extract";
import { readText } from "@/lib/readFile";
import { FAMILY, risk } from "@/lib/model";
import { chunkText } from "@/lib/chunk";

type Doc = { id: string; file_name: string; storage_path: string; mime_type: string | null };
const num = (s: string) => (s.trim() === "" ? NaN : parseFloat(s));

export default function ReadValues({ doc, supabase, onClose, onSaved }: {
  doc: Doc; supabase: SupabaseClient; onClose: () => void; onSaved: () => void;
}) {
  const [status, setStatus] = useState("Downloading your file...");
  const [working, setWorking] = useState(true);
  const [text, setText] = useState("");
  const [found, setFound] = useState<Extracted | null>(null);
  const [error, setError] = useState("");
  const [age, setAge] = useState(""); const [glucose, setGlucose] = useState(""); const [bmi, setBmi] = useState("");
  const [family, setFamily] = useState("None");
  const [saving, setSaving] = useState(false);
  const [idxBusy, setIdxBusy] = useState(false);
  const [idxMsg, setIdxMsg] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error: e1 } = await supabase.storage.from("reports").createSignedUrl(doc.storage_path, 120);
        if (e1 || !data) throw new Error(e1?.message ?? "Could not open the file.");
        const blob = await (await fetch(data.signedUrl)).blob();
        const t = await readText(blob, doc.mime_type ?? blob.type, s => alive && setStatus(s));
        if (!alive) return;
        const f = extractValues(t);
        setText(t); setFound(f);
        if (f.age) setAge(String(f.age.value));
        if (f.glucose) setGlucose(String(f.glucose.value));
        if (f.bmi) setBmi(String(f.bmi.value));
      } catch (e) {
        if (alive) setError((e as Error).message + " You can still type the values below.");
      } finally {
        if (alive) setWorking(false);
      }
    })();
    return () => { alive = false; };
  }, [doc, supabase]);

  const a = num(age), g = num(glucose), b = num(bmi);
  const valid = a >= 18 && a <= 100 && g >= 40 && g <= 400 && b >= 12 && b <= 60;
  const pct = useMemo(() => (valid ? Math.round(risk(g, b, a, FAMILY[family]) * 100) : null), [valid, a, g, b, family]);


  async function makeSearchable() {
    setIdxBusy(true); setIdxMsg("");
    const parts = chunkText(text);
    if (parts.length === 0) { setIdxBusy(false); return setIdxMsg("No text was found in this file, so there is nothing to search."); }
    const del = await supabase.from("document_chunks").delete().eq("document_id", doc.id);   // replace older passages
    if (del.error) { setIdxBusy(false); return setIdxMsg("Could not prepare search: " + del.error.message); }
    for (let i = 0; i < parts.length; i += 50) {
      const rows = parts.slice(i, i + 50).map((content, j) => ({ document_id: doc.id, chunk_index: i + j, content }));
      const r = await supabase.from("document_chunks").insert(rows);
      if (r.error) { setIdxBusy(false); return setIdxMsg("Could not save the text: " + r.error.message); }
    }
    setIdxBusy(false);
    setIdxMsg(`Done. ${parts.length} passage${parts.length === 1 ? "" : "s"} can now be searched.`);
  }

  async function save() {
    if (pct == null) return;
    setSaving(true); setError("");
    const values = { age: a, glucose: g, bmi: b, family };
    const r = await supabase.from("risk_results").insert({ inputs: { ...values, source: "document", document_id: doc.id }, risk_pct: pct });
    if (r.error) { setSaving(false); return setError("Could not save: " + r.error.message); }
    await supabase.from("documents").update({ status: "read", extracted: values }).eq("id", doc.id); // best effort
    setSaving(false); onSaved();
  }

  return (
    <div className="sim hist" style={{ marginBottom: 14 }}>
      <h3 className="sech">Read values from {doc.file_name}</h3>
      {working && <p className="note" role="status">{status} The first scan can take a little while.</p>}
      {error && <p className="msg err" role="alert">{error}</p>}

      {!working && <>
        <p className="note" style={{ marginTop: 0 }}>Check every number against your report. Reading text from files can make mistakes.</p>
        {found?.warnings.map(w => <p key={w} className="msg err">{w}</p>)}
        <div className="rvgrid">
          <div><div className="lab"><label htmlFor="rv-age">Age (years)</label></div>
            <input className="txt" id="rv-age" inputMode="numeric" value={age} onChange={e => setAge(e.target.value)} />
            {found?.age && <span className="hmeta">Found: {found.age.label}</span>}</div>
          <div><div className="lab"><label htmlFor="rv-g">Glucose (mg/dL)</label></div>
            <input className="txt" id="rv-g" inputMode="decimal" value={glucose} onChange={e => setGlucose(e.target.value)} />
            {found?.glucose && <span className="hmeta">Found: {found.glucose.label}</span>}</div>
          <div><div className="lab"><label htmlFor="rv-b">BMI</label></div>
            <input className="txt" id="rv-b" inputMode="decimal" value={bmi} onChange={e => setBmi(e.target.value)} />
            {found?.bmi && <span className="hmeta">Found: {found.bmi.label}</span>}</div>
          <div><div className="lab"><label htmlFor="rv-f">Family history of diabetes</label></div>
            <select className="txt" id="rv-f" value={family} onChange={e => setFamily(e.target.value)}>
              {Object.keys(FAMILY).map(k => <option key={k}>{k}</option>)}
            </select></div>
        </div>
        {found && !found.glucose && !found.age && !found.bmi && <p className="note">No values were found automatically. Please type them in from your report.</p>}

        {pct != null
          ? <p className="rvscore"><b>{pct}%</b> estimated risk. This is a similarity score from a small research model, not a diagnosis.</p>
          : <p className="note">Enter age (18 to 100), glucose (40 to 400) and BMI (12 to 60) to see the score.</p>}
        {valid && (a < 21 || a > 81) && <p className="note">The model was trained on people aged 21 to 81, so this score is less reliable.</p>}

        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button className="btn" type="button" style={{ marginTop: 0 }} onClick={save} disabled={pct == null || saving}>{saving ? "Saving..." : "Save this result"}</button>
          <button className="hdel" type="button" onClick={onClose}>Close</button>
        </div>
        {text && <div style={{ marginTop: 14 }}>
          <p className="note" style={{ marginTop: 0 }}>Want to search this report later? <b>Make searchable</b> stores the text read from it in your private account. You can remove it by deleting the document.</p>
          <button className="hdel" type="button" onClick={makeSearchable} disabled={idxBusy}>{idxBusy ? "Saving text..." : "Make searchable"}</button>
          {idxMsg && <p className="note" role="status">{idxMsg}</p>}
        </div>}
        {text && <details style={{ marginTop: 12 }}><summary className="note">Text found in the file</summary><pre className="rvtext">{text.slice(0, 3000)}</pre></details>}
      </>}
      {working && <button className="hdel" type="button" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>}
    </div>
  );
}
