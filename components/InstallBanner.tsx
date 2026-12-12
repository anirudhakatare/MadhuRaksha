"use client";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "mr-install-dismissed";

export default function InstallBanner() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try { if (localStorage.getItem(KEY)) return; } catch {}
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
    if (installed) return;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) { setIos(true); setHidden(false); }

    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); setHidden(false); };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (hidden || (!evt && !ios)) return null;

  const close = () => { setHidden(true); try { localStorage.setItem(KEY, "1"); } catch {} };
  const install = async () => { if (!evt) return; await evt.prompt(); await evt.userChoice; setEvt(null); setHidden(true); };

  return (
    <div className="installbar" role="region" aria-label="Install the app">
      <div>
        <b>Install MadhuRaksha on your phone</b>
        <span className="hmeta">{evt ? "Opens full screen like a normal app, with its own icon." : "Tap the Share button, then Add to Home Screen."}</span>
      </div>
      <div className="hbtns">
        {evt && <button type="button" className="hdel" onClick={install}>Install</button>}
        <button type="button" className="hdel" onClick={close} aria-label="Hide this message">Not now</button>
      </div>
    </div>
  );
}
