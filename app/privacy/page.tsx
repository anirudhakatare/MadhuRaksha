import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata = { title: "Privacy - MadhuRaksha" };

const UPDATED = "December 2026";

export default function Privacy() {
  return (
    <div className="wrap">
      <section className="card prose" style={{ maxWidth: 760, margin: "0 auto" }}>
        <p className="note" style={{ marginTop: 0 }}><Link href="/">Back to MadhuRaksha</Link></p>
        <h2 className="sec">Privacy note</h2>
        <p className="sub">Last updated {UPDATED}</p>

        <p>MadhuRaksha is a research prototype made for a college project. It is not a medical device and cannot diagnose diabetes. This note explains, in plain words, what the app stores and who can see it.</p>

        <h2>What we store, and only if you create an account</h2>
        <ul>
          <li>Your name, email address and a scrambled (hashed) version of your password.</li>
          <li>Results you choose to save: the numbers you entered (such as age, height, weight, glucose, blood pressure) and the risk percentage shown.</li>
          <li>Reports you choose to upload (PDF or image files) and basic details about them, such as file name, size and upload time.</li>
          <li>If you click Make searchable on a report, the text read from it is stored too, so you can search it later. Deleting the document removes that text.</li>
        </ul>
        <p>Using the calculator alone does not need an account. The score is calculated inside your own browser. Nothing is saved unless you click Save or upload a file.</p>

        <h2>Who can see your data</h2>
        <ul>
          <li>You can see your own saved results and files when logged in. Other users cannot see them. Database rules enforce this.</li>
          <li>The person who runs this app can technically access the database as an administrator. Your data is not read, sold or shared for advertising.</li>
          <li>The app runs on services from other companies: Supabase stores accounts, results and files (its database for this app is hosted in the Tokyo, Japan region), and Vercel delivers the website. Your data passes through them to work.</li>
        </ul>

        <h2>Keeping and deleting your data</h2>
        <ul>
          <li>Your data stays until you delete it. You can delete any saved result and any uploaded file yourself inside the app.</li>
          <li>You can download a copy of your data, or delete your whole account and everything linked to it, on the <Link href="/account">Account page</Link>. You can also email {CONTACT_EMAIL}.</li>
        </ul>

        <h2>Your choices</h2>
        <ul>
          <li>Upload only documents you are comfortable storing. Avoid files that contain other people&apos;s details.</li>
          <li>Use a strong password you do not use elsewhere.</li>
          <li>This prototype is for learning and awareness. Please talk to a doctor about any health decision.</li>
        </ul>

        <h2>Questions</h2>
        <p>Write to {CONTACT_EMAIL}.</p>
      </section>
    </div>
  );
}
