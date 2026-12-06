"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { LinkBox } from "@/components/Scan";
import { useAddress, useToast } from "@/components/AppShell";
import { loadScans } from "@/lib/store";

const BONK = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

export function BlinksView({ host }: { host: string }) {
  const address = useAddress();
  const toast = useToast();
  const [mint, setMint] = useState(BONK);
  const [sym, setSym] = useState("BONK");
  useEffect(() => { const s = loadScans(address)[0]; if (s) { setMint(s.mint); setSym(s.symbol); } }, [address]);
  const share = `${host}/s/${mint}`;
  return (
    <div className="page">
      <span className="serial">BLINKS / SOLANA ACTIONS</span>
      <h1 className="chapter" style={{ marginTop: 10 }}>How the Blink works.</h1>
      <div className="twocol" style={{ marginTop: 32 }}>
        <div className="stack">
          <p className="line42" style={{ fontSize: 28 }}>A Blink is a link that turns into a card with buttons.</p>
          <p className="body" style={{ margin: 0 }}>Wallets and sites that support Solana Actions open the link as a card. Each link here runs a live rug check and offers buy buttons only when the token is not dangerous.</p>
          <div className="steps"><div className="on"><b>1 Scan</b>Pick a token.</div><div className="on"><b>2 Share</b>Copy the link.</div><div className="on"><b>3 Buy</b>Wallet signs.</div></div>
          <p className="body" style={{ margin: 0, fontSize: 12 }}>To get the card inside X, the domain must be registered with the Blinks registry. Until then, any Actions aware wallet or the dial.to preview opens the link.</p>
          <div className="row2">
            <button className="ctl ctl-lg" onClick={() => { navigator.clipboard.writeText(share); toast("Link copied"); }}>Copy link</button>
            <a className="ctl ctl-lg ctl-ghost" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${sym} rug check. Check it before you buy:`)}&url=${encodeURIComponent(share)}`}>Share on X</a>
          </div>
        </div>
        <div className="stack">
          <span className="serial">PREVIEW / {sym}</span>
          <div className="mount"><img src={`/api/og/${mint}?s=sq`} alt={`Blink card preview for ${sym}`} /></div>
        </div>
      </div>
      <div className="stack" style={{ marginTop: 32, maxWidth: 760 }}>
        <span className="serial">ENDPOINTS</span>
        <LinkBox label="actions.json" value={`${host}/actions.json`} />
        <LinkBox label="Action for a token (example)" value={`solana-action:${host}/api/actions/check/${mint}`} />
        <LinkBox label="Score card image" value={`${host}/api/og/${mint}`} />
        <p className="body" style={{ margin: 0, fontSize: 12 }}>GET returns the card. POST with the wallet account returns an unsigned Jupiter swap transaction. CORS is open so any wallet can call it.</p>
      </div>
    </div>
  );
}
