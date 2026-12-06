"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import bs58 from "bs58";
import { useWallet } from "./WalletProvider";
import { buildSiwsMessage } from "@/lib/siws";
import { APP } from "@/app.config";

type Step = "idle" | "connect" | "sign" | "verify" | "done";

export function MetaMaskFox({ size = 40 }: { size?: number }) {
  // Official MetaMask fox (public/metamask-fox.png, 171x148). The PNG has a black background,
  // so it sits on a dark rounded tile with clear space. Aspect ratio is kept (height:auto).
  const pad = Math.max(1, Math.round(size * 0.1));
  return (
    <span
      style={{
        display: "inline-grid",
        placeItems: "center",
        flex: "none",
        width: size,
        height: size,
        padding: pad,
        boxSizing: "border-box",
        background: "#000",
        borderRadius: Math.round(size * 0.24),
        lineHeight: 0,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/metamask-fox.png" alt="MetaMask" width={171} height={148} style={{ width: "100%", height: "auto", display: "block" }} />
    </span>
  );
}

export function SignIn() {
  const w = useWallet();
  const rm = !!useReducedMotion();
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setError(null);
    try {
      setStep("connect");
      const acct = await w.connectAccount(false);
      setStep("sign");
      const nonceRes = await fetch("/api/auth/nonce", { cache: "no-store" });
      const { nonce, issuedAt } = await nonceRes.json();
      const message = buildSiwsMessage({
        domain: window.location.host,
        address: acct.address,
        statement: `Sign in to ${APP.name}. This request will not trigger a transaction or cost any fees.`,
        uri: window.location.origin,
        nonce,
        issuedAt,
        chainId: "mainnet",
      });
      const sig = await w.signMessage(new TextEncoder().encode(message), acct);
      setStep("verify");
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, signature: bs58.encode(sig), address: acct.address, wallet: "MetaMask" }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || "Sign in failed");
      setStep("done");
      router.replace("/dashboard");
      router.refresh();
    } catch (e: any) {
      const msg = String(e?.message || e);
      setError(/reject|denied|cancel/i.test(msg) ? "You cancelled the request in MetaMask." : msg);
      setStep("idle");
    }
  }

  const busy = step !== "idle";
  const stepIndex = { idle: 0, connect: 1, sign: 2, verify: 3, done: 3 }[step];

  const full = APP.headline.join(" ");
  const [open, setOpen] = useState(rm);
  const [n, setN] = useState(rm ? full.length : 0);
  useEffect(() => {
    if (!open || rm) return;
    const iv = setInterval(() => setN((x) => { if (x >= full.length) { clearInterval(iv); return x; } return x + 1; }), 30);
    return () => clearInterval(iv);
  }, [open, rm, full.length]);
  const typed = full.slice(0, n);
  const split = APP.headline[0].length;

  return (
    <motion.div
      className="win"
      initial={rm ? { opacity: 0 } : { scaleX: 0.004, scaleY: 0.006 }}
      animate={rm ? { opacity: 1 } : { scaleY: [0.006, 1, 1], scaleX: [0.004, 0.004, 1] }}
      transition={rm ? { duration: 0.01 } : { duration: 0.56, ease: "linear", times: [0, 0.45, 1] }}
      onAnimationComplete={() => setOpen(true)}
    >
      <div className="win-bar" style={{ opacity: open ? 1 : 0 }}>
        <div className="lights" aria-hidden><i /><i /><i /></div>
        <div className="t">rug-check.exe</div>
      </div>
      <div className="win-body win-center" style={{ opacity: open ? 1 : 0 }}>
        <span className="serial">SCAN 0001 / SOLANA</span>
        <h1 className="line42" style={{ minHeight: 88 }} aria-label={full}>
          <span aria-hidden>
            {typed.slice(0, split)}
            {typed.length > split && <><br /><span className="graphite">{typed.slice(split + 1)}</span></>}
            {n < full.length && <span className="caret" />}
          </span>
        </h1>
        <p className="body" style={{ maxWidth: 520, margin: 0 }}>{APP.tagline}</p>
        <button className="wallet-btn" onClick={signIn} disabled={busy || !w.ready}>
          <MetaMaskFox size={30} />
          <span style={{ flex: 1 }}>
            <b style={{ fontWeight: 500, textTransform: "uppercase", fontSize: 12 }}>Connect with MetaMask</b>
            <br />
            <span style={{ fontSize: 12, opacity: 0.75 }}>
              {!w.ready
                ? "Loading MetaMask Connect…"
                : step === "connect"
                ? "Approve the connection in MetaMask"
                : step === "sign"
                ? "Sign the message in MetaMask. No fees."
                : step === "verify"
                ? "Checking your signature…"
                : "Extension on desktop, or scan with MetaMask mobile"}
            </span>
          </span>
          {busy ? <span className="serial" style={{ color: "inherit" }}>WAIT</span> : <span aria-hidden>→</span>}
        </button>
        {w.initError && <p className="notice" style={{ margin: 0 }}>{w.initError}</p>}
        {error && <p className="notice" style={{ margin: 0 }} role="alert">{error}</p>}
        <div className="steps" style={{ maxWidth: 440 }}>
          <div className={stepIndex >= 1 ? "on" : ""}><b>1 Connect</b>Pick account</div>
          <div className={stepIndex >= 2 ? "on" : ""}><b>2 Sign</b>Prove it</div>
          <div className={stepIndex >= 3 ? "on" : ""}><b>3 Enter</b>Scan</div>
        </div>
        <p className="body" style={{ margin: 0, fontSize: 12 }}>MetaMask is the only sign in. No email, no password. <a href="https://metamask.io/download" target="_blank" rel="noreferrer">Get MetaMask</a></p>
      </div>
    </motion.div>
  );
}
