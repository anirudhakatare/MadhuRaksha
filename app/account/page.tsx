import Link from "next/link";
import AccountPanel from "@/components/AccountPanel";
import LogoutButton from "@/components/LogoutButton";

export const metadata = { title: "Account - MadhuRaksha" };

export default function AccountPage() {
  return (
    <div className="wrap">
      <header>
        <div className="brand">
          <div className="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0014 0C19 10 12 2.5 12 2.5z" /><path d="M9.5 14.5l1.8 1.8 3.4-3.6" /></svg></div>
          <div><h1>MadhuRaksha</h1><p>Know your risk. Protect your future.</p></div>
        </div>
        <div className="hr">
          <Link href="/" className="switch navlink">Calculator</Link>
          <Link href="/documents" className="switch navlink">My documents</Link>
          <LogoutButton />
        </div>
      </header>
      <section className="card" style={{ maxWidth: 560 }}>
        <AccountPanel />
        <p className="note" style={{ marginTop: 22 }}><Link href="/privacy">Privacy note</Link> · <Link href="/status">Setup check</Link></p>
      </section>
    </div>
  );
}
