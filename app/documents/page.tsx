import Link from "next/link";
import Documents from "@/components/Documents";
import SearchReports from "@/components/SearchReports";
import LogoutButton from "@/components/LogoutButton";

export const metadata = { title: "My documents - MadhuRaksha" };

export default function DocumentsPage() {
  return (
    <div className="wrap">
      <header>
        <div className="brand">
          <div className="logo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0014 0C19 10 12 2.5 12 2.5z" /><path d="M9.5 14.5l1.8 1.8 3.4-3.6" /></svg></div>
          <div><h1>MadhuRaksha</h1><p>Know your risk. Protect your future.</p></div>
        </div>
        <div className="hr">
          <Link href="/" className="switch navlink">Calculator</Link>
          <LogoutButton />
        </div>
      </header>
      <section className="card" style={{ maxWidth: 720 }}>
        <Documents />
        <SearchReports />
      </section>
    </div>
  );
}
