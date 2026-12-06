"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { TokenSearch, type Found } from "@/components/TokenSearch";
import { useAddress, useToast } from "@/components/AppShell";
import { VerdictDisk } from "@/components/VerdictDisk";
import { look, type Verdict } from "@/components/verdict";
import { api } from "@/lib/tx";
import { usd, isMint } from "@/lib/format";
import { pushScan } from "@/lib/store";

type Check = { id: string; label: string; status: "pass" | "warn" | "fail" | "info"; detail: string; points: number };
type Report = { mint: string; name: string; symbol: string; image: string | null; priceUsd: number | null; liquidityUsd: number | null; marketCapUsd: number | null; score: number; verdict: Verdict; headline: string; checks: Check[]; gaps: string[] };
type Links = { share: string; action: string; blink: string; solanaAction: string };

export function LinkBox({ label, value }: { label: string; value: string }) {
  const toast = useToast();
  return (
    <div>
      <div className="serial" style={{ marginBottom: 6 }}>{label}</div>
      <div className="linkbox"><code>{value}</code><button className="ctl ctl-lg" onClick={() => { navigator.clipboard.writeText(value); toast("Copied"); }}>Copy</button></div>
    </div>
  );
}

export function Scan() {
  const address = useAddress();
  const rm = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState<{ report: Report; links: Links } | null>(null);
  const [done, setDone] = useState(0);
  const [scene, setScene] = useState(false);
  const [serial, setSerial] = useState(42);

  async function scan(mint: string) {
    setBusy(true); setErr(""); setData(null); setDone(0); setScene(false);
    try {
      const d = await api<{ report: Report; links: Links }>(`/api/rug/scan?mint=${mint}`);
      setData(d);
      setSerial((s) => s + 1);
      pushScan(address, { mint, symbol: d.report.symbol, name: d.report.name, image: d.report.image, score: d.report.score, verdict: d.report.verdict, at: Date.now() });
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  const pick = (t: Found) => scan(t.mint);

  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("mint");
    if (m && isMint(m)) scan(m);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const r = data?.report;
  // Check rows tick in one by one, 120ms apart. DANGER takes over the page once they are all in.
  useEffect(() => {
    if (!r) return;
    if (rm) { setDone(r.checks.length); return; }
    let i = 0;
    const iv = setInterval(() => { i += 1; setDone(i); if (i >= r.checks.length) clearInterval(iv); }, 120);
    return () => clearInterval(iv);
  }, [r, rm]);
  useEffect(() => {
    if (r?.verdict === "danger" && done >= r.checks.length) { const t = setTimeout(() => setScene(true), 300); return () => clearTimeout(t); }
  }, [r, done]);

  const pad = (n: number) => String(n).padStart(4, "0");
  const L = r ? look(r.verdict, r.score) : null;

  return (
    <div className="page">
      <div className="win" style={{ margin: "0 auto" }}>
        <div className="win-bar"><div className="lights" aria-hidden><i /><i /><i /></div><div className="t">rug-check.exe</div></div>
        <div className="win-body">
          <div className={r || busy ? "" : "win-center"} style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: r || busy ? "flex-start" : "center", textAlign: r || busy ? "left" : "center", flex: r || busy ? "none" : 1, justifyContent: "center" }}>
            <span className="serial">{`SCAN ${pad(serial)} / SOLANA`}</span>
            <h1 className="line42">Paste a mint. <span className="graphite">We check it.</span></h1>
            <TokenSearch onPick={pick} autoFocus busy={busy} />
          </div>

          {err && <div className="notice" role="alert">{err}</div>}

          {busy && !r && (
            <div className="spec" aria-busy="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="crow"><div><div className="sk" style={{ width: `${40 + i * 8}%` }} /></div><span className="st wait">CHECKING...</span><span className="dotc info" /></div>
              ))}
            </div>
          )}

          {r && L && (
            <div className="result">
              <VerdictDisk key={r.mint + serial} verdict={r.verdict} score={r.score} />
              <div className="stack">
                <div className="spec">
                  <div className="spec-head">
                    {r.image ? <img className="tkimg" src={r.image} alt="" width={36} height={36} style={{ width: 36, height: 36 }} /> : <span className="tkimg tkph" style={{ width: 36, height: 36 }}>{r.symbol.slice(0, 3)}</span>}
                    <div style={{ minWidth: 0 }}>
                      <div className="h28" style={{ fontSize: 22 }}>{r.name} <span className="graphite">{r.symbol}</span></div>
                      <div className="serial">{usd(r.priceUsd)} · LIQ {usd(r.liquidityUsd, { compact: true })} · {L.word}</div>
                    </div>
                  </div>
                  <p className="body" style={{ margin: "0 0 4px" }}>{r.headline}</p>
                  {r.checks.map((c, i) => {
                    const ready = i < done;
                    return (
                      <div key={c.id} className="crow">
                        <div><div className="lb">{c.label}</div>{ready && <div className="mv">{c.detail}</div>}</div>
                        <span className={"st" + (ready ? "" : " wait")}>{ready ? (c.points ? `-${c.points} DONE` : "DONE") : "CHECKING..."}</span>
                        <span className={"dotc " + (ready ? c.status : "info")} aria-label={ready ? c.status : "checking"} />
                      </div>
                    );
                  })}
                </div>
                {r.gaps.length > 0 && <div className="notice">Missing data: {r.gaps.join(" | ")}</div>}
                <div className="attr">Data from <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>. The score is Rug Check Blink's own calculation. It is not a CoinGecko metric and not financial advice.</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {data && (
        <div className="twocol" style={{ maxWidth: 1000, margin: "24px auto 0" }}>
          <div className="stack">
            <span className="serial">SHARE AS A BLINK</span>
            <h2 className="h28">One link. Anyone can open it.</h2>
            <LinkBox label="Share page" value={data.links.share} />
            <LinkBox label="Action URL (for wallets)" value={data.links.solanaAction} />
            <div className="row2">
              <a className="ctl ctl-lg" href={data.links.blink} target="_blank" rel="noreferrer">Open Blink preview</a>
              <a className="ctl ctl-lg ctl-ghost" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${data.report.symbol} rug check: ${data.report.score}/100 (${look(data.report.verdict, data.report.score).word}). Check it before you buy:`)}&url=${encodeURIComponent(data.links.share)}`}>Post on X</a>
            </div>
            <p className="body" style={{ margin: 0 }}>Buying inside the Blink turns off by itself when the token is dangerous. The server checks live data again before it builds the transaction.</p>
          </div>
          <div className="mount"><img src={`/api/og/${data.report.mint}?s=sq`} alt="Score card" /></div>
        </div>
      )}

      {scene && r && <DangerScene r={r} onClose={() => setScene(false)} serial={pad(serial)} />}
    </div>
  );
}

function DangerScene({ r, onClose, serial }: { r: Report; onClose: () => void; serial: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="scene" role="alertdialog" aria-modal="true" aria-label="Danger. Do not ape this.">
      <div className="row">
        <span className="serial">{`SCAN ${serial} / SOLANA / ${r.symbol}`}</span>
        <button className="ctl ctl-lg" onClick={onClose} autoFocus>Back to the check (Esc)</button>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
        <p className="big">Do not<br />ape this.</p>
        <VerdictDisk verdict="danger" score={r.score} size={144} />
      </div>
      <p className="mono" style={{ margin: 0, fontSize: 12 }}>{r.headline}</p>
    </div>
  );
}
