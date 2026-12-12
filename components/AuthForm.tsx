"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient, supabaseReady } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const signup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "err" | "ok"; s: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!supabaseReady) return setMsg({ t: "err", s: "Supabase keys are missing. Add them to .env.local (see README)." });
    if (signup && password.length < 8) return setMsg({ t: "err", s: "Password must be at least 8 characters." });
    if (signup && !consent) return setMsg({ t: "err", s: "Please accept the privacy note to create an account." });
    setBusy(true);
    const supabase = createClient();
    if (signup) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name }, emailRedirectTo: location.origin + "/auth/callback" },
      });
      setBusy(false);
      if (error) return setMsg({ t: "err", s: error.message });
      if (data.session) { router.replace("/"); router.refresh(); }
      else setMsg({ t: "ok", s: "Account created. Check your email and tap the confirmation link, then log in." });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ t: "err", s: error.message });
      router.replace("/"); router.refresh();
    }
  }

  return (
    <div className="authwrap">
      <form className="card authcard" onSubmit={submit}>
        <div className="brand" style={{ marginBottom: 14 }}>
          <div className="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0014 0C19 10 12 2.5 12 2.5z" /><path d="M9.5 14.5l1.8 1.8 3.4-3.6" /></svg></div>
          <div><h1>MadhuRaksha</h1><p>Know your risk. Protect your future.</p></div>
        </div>
        <h2 className="sec">{signup ? "Create your account" : "Welcome back"}</h2>
        <p className="sub">{signup ? "Save your reports and track your risk over time." : "Log in to see your saved reports."}</p>

        {signup && <div className="field"><div className="lab"><label htmlFor="name">Full name</label></div>
          <input className="txt" id="name" type="text" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} /></div>}
        <div className="field"><div className="lab"><label htmlFor="email">Email</label></div>
          <input className="txt" id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="field"><div className="lab"><label htmlFor="pw">Password</label></div>
          <input className="txt" id="pw" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} value={password} onChange={e => setPassword(e.target.value)} /></div>

        {signup && <label className="consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
          <span>I have read the <Link href="/privacy" target="_blank">privacy note</Link> and understand my health details and uploaded reports will be stored in my account. This is a research prototype, not medical advice.</span></label>}

        {msg && <p className={"msg " + msg.t} role="alert">{msg.s}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : signup ? "Sign up" : "Log in"}</button>
        <p className="note" style={{ textAlign: "center", marginTop: 14 }}>
          {signup ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
