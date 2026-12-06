"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/tx";
import { isMint, num } from "@/lib/format";

export type Found = { mint: string; symbol: string; name: string; image: string | null; liquidityUsd: number | null };

/** Mint input with a Scan button. Also searches by name or symbol and lets you pick a result. */
export function TokenSearch({ onPick, placeholder = "Paste a mint address", autoFocus, busy: scanning }: { onPick: (t: Found) => void; placeholder?: string; autoFocus?: boolean; busy?: boolean }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Found[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const seq = useRef(0);

  useEffect(() => {
    if (q.trim().length < 2 || isMint(q)) { setRows([]); setErr(""); return; }
    const id = ++seq.current;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await api<{ results: Found[]; error?: string }>(`/api/tokens/search?q=${encodeURIComponent(q.trim())}`);
        if (id === seq.current) { setRows(r.results || []); setErr(r.error || ""); }
      } catch (e: any) {
        if (id === seq.current) setErr(e.message);
      } finally {
        if (id === seq.current) setBusy(false);
      }
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  const go = () => {
    const v = q.trim();
    if (isMint(v)) { onPick({ mint: v, symbol: "", name: "", image: null, liquidityUsd: null }); setRows([]); }
    else if (rows[0]) { onPick(rows[0]); setQ(""); setRows([]); }
  };

  return (
    <div className="stack" style={{ width: "100%", gap: 8 }}>
      <div className="field">
        <input className="input" autoFocus={autoFocus} aria-label="Token mint, name or symbol" placeholder={placeholder} value={q} spellCheck={false} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} />
        <button className="ctl ctl-lg" onClick={go} disabled={scanning || busy || !(isMint(q) || rows.length)}>{scanning ? "Scanning…" : "Scan"}</button>
      </div>
      <div className="serial" style={{ textAlign: "left" }}>{busy ? "SEARCHING..." : "PASTE A MINT, OR TYPE A NAME AND PICK A RESULT"}</div>
      {err && <div className="notice">{err}</div>}
      {rows.length > 0 && (
        <div className="picker">
          {rows.map((t) => (
            <button key={t.mint} onClick={() => { onPick(t); setQ(""); setRows([]); }}>
              {t.image ? <img className="tkimg" src={t.image} alt="" width={28} height={28} /> : <span className="tkimg tkph">{t.symbol?.slice(0, 3)}</span>}
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 500 }}>{t.symbol}</b> <span className="graphite">{t.name}</span></span>
              <span className="serial">{t.liquidityUsd ? `$${num(t.liquidityUsd)} LIQ` : ""}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
