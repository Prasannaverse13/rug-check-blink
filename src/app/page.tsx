import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { SignIn } from "@/components/SignIn";
import { Brand, Footer } from "@/components/AppShell";
import { APP } from "@/app.config";

export const dynamic = "force-dynamic";

// The only public page: sign in with MetaMask. Signed in users go straight to the dashboard.
export default async function Home() {
  const s = await getSession();
  if (s) redirect("/dashboard");
  return (
    <>
      <header className="bar">
        <Brand />
        <div className="right"><span className="serial">{APP.track}</span></div>
      </header>
      <div className="page" style={{ paddingTop: 0 }}>
        <SignIn />
        <div className="cards3">
          {APP.features.map((f, i) => (
            <div key={f.title} className="spec-card">
              <span className="serial">SPEC 00{i + 1} / SOLANA</span>
              <h2 className="h28">{f.title}</h2>
              <p className="body" style={{ margin: 0 }}>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
      <section className="lastshot">
        <span className="serial" style={{ color: "#9a9a98" }}>LAST SHOT / 0001</span>
        <p className="chapter" style={{ marginTop: 16 }}>Most tokens are fine.<br />Some are not.</p>
      </section>
      <Footer />
    </>
  );
}
