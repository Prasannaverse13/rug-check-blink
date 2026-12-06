"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAddress } from "@/components/AppShell";
import { look } from "@/components/verdict";
import { clearScans, loadScans, type Scan } from "@/lib/store";
import { ago } from "@/lib/format";

export function History() {
  const address = useAddress();
  const [list, setList] = useState<Scan[]>([]);
  useEffect(() => setList(loadScans(address)), [address]);
  const pad = (n: number) => String(n).padStart(4, "0");
  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
        <div><span className="serial">HISTORY / {pad(list.length)} SPECIMENS</span><h1 className="chapter" style={{ marginTop: 10 }}>Your scans.</h1></div>
        {list.length > 0 && <button className="ctl ctl-lg ctl-ghost" onClick={() => { clearScans(address); setList([]); }}>Clear deck</button>}
      </div>
      {!list.length ? (
        <div className="empty" style={{ marginTop: 32 }}>No scans yet. Scan a token and it shows here. History stays in this browser.</div>
      ) : (
        <div className="deck">
          {list.map((s, i) => {
            const L = look(s.verdict, s.score);
            return (
              <Link key={s.mint} href={`/dashboard?mint=${s.mint}`} className="card" style={{ ["--tilt" as string]: i % 2 ? "2deg" : "-2deg" } as React.CSSProperties} aria-label={`${s.name}, ${L.word}, scan again`}>
                <div>
                  <div className="serial" style={{ marginBottom: 10 }}>SCAN {pad(list.length - i)} / SOLANA</div>
                  {s.image ? <img className="logo" src={s.image} alt="" /> : <span className="logo">{s.symbol.slice(0, 3)}</span>}
                  <div className="name">{s.name}</div>
                  <div className="serial" style={{ marginTop: 6 }}>{s.symbol} · {ago(s.at)}</div>
                </div>
                <div className="vd"><span className="vdot" style={{ background: L.bg }} />{L.word} · {s.score}/100</div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
