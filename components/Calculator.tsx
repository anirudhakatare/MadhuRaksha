"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import InstallBanner from "@/components/InstallBanner";
import SaveAndHistory from "@/components/SaveAndHistory";
import LogoutButton from "@/components/LogoutButton";
import { compute, simulate, bmiOf, Inputs } from "@/lib/model";

const clamp = (v: string, lo: number, hi: number, d: number) => {
  const n = parseFloat(v);
  return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const pct = (v: number, lo: number, hi: number) => ({ ["--pct" as any]: ((v - lo) / (hi - lo)) * 100 + "%" });

function Seg({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="seg">
      {options.map(o => (
        <button key={o} type="button" className={o === value ? "on" : ""} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

export default function Calculator() {
  const [dark, setDark] = useState(false);
  const [sex, setSex] = useState("Female");
  const [diet, setDiet] = useState("Rice-heavy");
  const [family, setFamily] = useState("None");
  const [activity, setActivity] = useState("Low");
  const [age, setAge] = useState(45);
  const [waist, setWaist] = useState(34);
  const [glucose, setGlucose] = useState(130);
  const [height, setHeight] = useState("165");
  const [weight, setWeight] = useState("75");
  const [sbp, setSbp] = useState("125");
  const [dbp, setDbp] = useState("80");

  useEffect(() => { setDark(document.documentElement.getAttribute("data-theme") === "dark"); }, []);
  const toggleTheme = () => {
    const t = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("mr-theme", t); } catch {}
    setDark(!dark);
  };

  const inputs: Inputs = {
    sex, diet, family, activity, age, waist, glucose,
    height: clamp(height, 120, 220, 165), weight: clamp(weight, 30, 200, 75),
    sbp: clamp(sbp, 80, 220, 125), dbp: clamp(dbp, 40, 140, 80),
  };
  const bmi = bmiOf(inputs.height, inputs.weight);
  const res = useMemo(() => compute(inputs), [sex, diet, family, activity, age, waist, glucose, height, weight, sbp, dbp]);

  // What-if sliders start at the current values and reset when those change
  const [simG, setSimG] = useState(glucose);
  const [simB, setSimB] = useState(Math.min(45, Math.max(15, bmi)));
  useEffect(() => setSimG(glucose), [glucose]);
  useEffect(() => setSimB(Math.min(45, Math.max(15, bmi))), [bmi]);

  const tiers: [string, boolean][] = [["Lean", bmi < 23], ["Borderline", bmi >= 23 && bmi < 25], ["Elevated", bmi >= 25 && bmi < 30], ["Obese", bmi >= 30]];

  return (
    <div className="wrap">
      <header>
        <div className="brand">
          <div className="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0014 0C19 10 12 2.5 12 2.5z" /><path d="M9.5 14.5l1.8 1.8 3.4-3.6" /></svg></div>
          <div><h1>MadhuRaksha</h1><p>Know your risk. Protect your future.</p></div>
        </div>
        <div className="hr">
          <span className="pill"><span className="dot" style={{ background: "#FF9933" }} /><span className="dot" style={{ background: "#fff", border: "1px solid #CBD5E1" }} /><span className="dot" style={{ background: "#138808" }} />&nbsp;Made for India</span>
          <button className="switch" type="button" role="switch" aria-checked={dark} onClick={toggleTheme}><span className="sw" />Dark mode</button>
          <Link href="/documents" className="switch navlink">My documents</Link>
          <LogoutButton />
        </div>
      </header>

      <InstallBanner />

      <div className="layout">
        <section className="card" aria-label="Your health details">
          <h2 className="sec">Your health snapshot</h2>
          <p className="sub">Move the sliders. Results update instantly.</p>

          <div className="field"><div className="lab">Sex</div><Seg value={sex} options={["Female", "Male"]} onChange={setSex} /></div>

          <div className="field"><div className="lab"><label htmlFor="age">Age (years)</label><b>{age}</b></div>
            <input type="range" id="age" min={21} max={81} value={age} style={pct(age, 21, 81)} onChange={e => setAge(+e.target.value)} /></div>

          <div className="field"><div className="row2">
            <div><div className="lab"><label htmlFor="height">Height (cm)</label></div><input type="number" id="height" min={120} max={220} value={height} inputMode="numeric" onChange={e => setHeight(e.target.value)} /></div>
            <div><div className="lab"><label htmlFor="weight">Weight (kg)</label></div><input type="number" id="weight" min={30} max={200} value={weight} inputMode="numeric" onChange={e => setWeight(e.target.value)} /></div>
          </div>
            <div className="bmi">Your BMI: <b>{bmi.toFixed(1)}</b></div>
            <div className="chips">{tiers.map(t => <span key={t[0]} className={"chip" + (t[1] ? " on" : "")}>{t[0]}</span>)}</div>
            <p className="note">India-specific cut-offs: health risk starts at BMI 23, higher than the global 25.</p></div>

          <div className="field"><div className="lab"><label htmlFor="waist">Waist (inches)</label><b>{waist}</b></div>
            <input type="range" id="waist" min={24} max={60} value={waist} style={pct(waist, 24, 60)} onChange={e => setWaist(+e.target.value)} /></div>

          <div className="field"><div className="lab"><label htmlFor="glucose">Blood glucose, 2 hours after a glucose drink (mg/dL)</label><b>{glucose}</b></div>
            <input type="range" id="glucose" min={60} max={250} value={glucose} style={pct(glucose, 60, 250)} onChange={e => setGlucose(+e.target.value)} />
            <p className="note">The model learned from this kind of test (OGTT). A fasting value is lower, so it would under-estimate risk here.</p></div>

          <div className="field"><div className="row2">
            <div><div className="lab"><label htmlFor="sbp">BP upper / systolic</label></div><input type="number" id="sbp" min={80} max={220} value={sbp} inputMode="numeric" onChange={e => setSbp(e.target.value)} /></div>
            <div><div className="lab"><label htmlFor="dbp">BP lower / diastolic</label></div><input type="number" id="dbp" min={40} max={140} value={dbp} inputMode="numeric" onChange={e => setDbp(e.target.value)} /></div>
          </div></div>

          <div className="field"><div className="lab">Usual diet</div><Seg value={diet} options={["Rice-heavy", "Roti-based", "Millet-based", "Sweets often"]} onChange={setDiet} /></div>
          <div className="field"><div className="lab">Family history of diabetes</div><Seg value={family} options={["None", "One parent", "Sibling", "Both parents"]} onChange={setFamily} /></div>
          <div className="field"><div className="lab">Physical activity</div><Seg value={activity} options={["Low", "Medium", "High"]} onChange={setActivity} />
            <p className="note">Only glucose, BMI, age and family history change the score. Blood pressure, waist, diet and activity shape your advice, because the training data showed no reliable extra effect or did not include them.</p></div>
        </section>

        <section aria-live="polite">
          <div className="panel" dangerouslySetInnerHTML={{ __html: res.panelHtml }} />
          <div className="sim">
            <h3 className="sech">What if you improved?</h3>
            <div className="row2">
              <div><div className="lab"><label htmlFor="sg">Glucose</label><b>{simG}</b></div><input type="range" id="sg" min={60} max={250} value={simG} style={pct(simG, 60, 250)} onChange={e => setSimG(+e.target.value)} /></div>
              <div><div className="lab"><label htmlFor="sb">BMI</label><b>{simB.toFixed(1)}</b></div><input type="range" id="sb" min={15} max={45} step={0.5} value={simB} style={pct(simB, 15, 45)} onChange={e => setSimB(+e.target.value)} /></div>
            </div>
            <div className="simres" dangerouslySetInnerHTML={{ __html: simulate(inputs, res.p, res.pct, res.ped, simG, simB) }} />
          </div>
          <SaveAndHistory inputs={inputs} pct={res.pct} bmi={bmi} />
        </section>
      </div>

      <footer><b>Please read.</b> MadhuRaksha is a research prototype for a college project, not a medical device, and it cannot diagnose diabetes. Only a doctor can, using blood tests. The score comes from a small logistic model trained on the Pima Indians dataset (768 women aged 21 and above), so it may not fit every person or group in India. Glucose is the 2-hour test used in that dataset, and family history is turned into the dataset&apos;s pedigree score by an approximation. The score shows how similar people in that data fared today. It is not a 10-year forecast. The calculation runs in your browser. If you log in and choose to save a result or upload a report, it is stored in your private account. See the <Link href="/privacy">privacy note</Link>. You can download or delete your data on the <Link href="/account">account page</Link>.</footer>
    </div>
  );
}
