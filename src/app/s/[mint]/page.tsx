import type { Metadata } from "next";
import Link from "next/link";
import { isMint } from "@/lib/format";
import { scanToken } from "@/lib/rug";
import { VerdictDisk } from "@/components/VerdictDisk";
import { look } from "@/components/verdict";
import { Brand, Footer } from "@/components/AppShell";
import { APP } from "@/app.config";

export const dynamic = "force-dynamic";

// Public share page for a scan. Anyone can read the card. Scanning and buying need a wallet sign in.
export async function generateMetadata({ params }: { params: Promise<{ mint: string }> }): Promise<Metadata> {
  const { mint } = await params;
  return { title: `Rug check ${mint.slice(0, 4)}… | ${APP.name}`, openGraph: { images: [`/api/og/${mint}`] }, twitter: { card: "summary_large_image", images: [`/api/og/${mint}`] } };
}

export default async function Page({ params }: { params: Promise<{ mint: string }> }) {
  const { mint } = await params;
  const r = isMint(mint) ? await scanToken(mint).catch(() => null) : null;
  const L = r ? look(r.verdict, r.score) : null;
  return (
    <>
      <header className="bar"><Brand /></header>
      <div className="page" style={{ paddingTop: 8 }}>
        <div className="win" style={{ minHeight: 0 }}>
          <div className="win-bar"><div className="lights" aria-hidden><i /><i /><i /></div><div className="t">rug-check.exe</div></div>
          <div className="win-body">
            {!r || !L ? <div className="empty">CoinGecko has no data for this token yet. Check the mint address and try again.</div> : (
              <>
                <span className="serial">SHARED SCAN / SOLANA / {r.symbol}</span>
                <div className="result">
                  <VerdictDisk verdict={r.verdict} score={r.score} />
                  <div className="stack">
                    <h1 className="line42">{r.name} <span className="graphite">{r.symbol}</span></h1>
                    <p className="body" style={{ margin: 0, fontSize: 16 }}>{L.word}. {r.headline}</p>
                    {r.checks.filter((c) => c.status !== "pass").length > 0 && (
                      <div className="spec">
                        {r.checks.filter((c) => c.status !== "pass").map((c) => (
                          <div key={c.id} className="crow"><div><div className="lb">{c.label}</div><div className="mv">{c.detail}</div></div><span className="st">DONE</span><span className={"dotc " + c.status} /></div>
                        ))}
                      </div>
                    )}
                    <div className="row2"><Link className="ctl ctl-lg" href={`/dashboard`}>Check another</Link></div>
                    <div className="attr">Data from <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>. The score is computed by {APP.name}, not by CoinGecko.</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
