"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { useWallet } from "./WalletProvider";
import { MetaMaskFox } from "./SignIn";
import { APP } from "@/app.config";
import { shortAddr } from "@/lib/format";

type Toast = { id: number; text: string; err?: boolean };
const ToastCtx = createContext<(text: string, err?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

const SessionCtx = createContext<string>("");
/** The signed in wallet address (from the server session). */
export const useAddress = () => useContext(SessionCtx);

export function Brand() {
  return (
    <Link href="/" className="brand">
      <b>{APP.mark}</b>
      {APP.name}
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <span>{APP.name} · {APP.track} · Long Tail hackathon</span>
      <span>Data from <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a></span>
    </footer>
  );
}

export function AppShell({ address, children }: { address: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const w = useWallet();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [leaving, setLeaving] = useState(false);

  const toast = useCallback((text: string, err?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, err }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  // No automatic wallet popup here. Pages call w.connect(true) only when a signature is needed.

  async function disconnect() {
    setLeaving(true);
    await w.disconnect();
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const mismatch = w.address && w.address !== address;

  return (
    <SessionCtx.Provider value={address}>
      <ToastCtx.Provider value={toast}>
        <header className="bar">
          <Brand />
          <nav className="nav" aria-label="Main">
            {APP.nav.map((n) => (
              <Link key={n.href} href={n.href} className={"ctl navc" + (pathname === n.href ? " active" : "")} aria-current={pathname === n.href ? "page" : undefined}>{n.label}</Link>
            ))}
          </nav>
          <div className="right">
            <span className="wallet" title={address}>
              <MetaMaskFox size={13} />
              {shortAddr(address)}
              <i className={w.address ? "on" : ""} title={w.address ? "MetaMask connected" : "MetaMask not connected in this tab"} />
            </span>
            <button className="btn-disc" onClick={disconnect} disabled={leaving}>{leaving ? "Leaving…" : "Disconnect wallet"}</button>
          </div>
        </header>
        {mismatch && (
          <div className="page" style={{ paddingBottom: 0, paddingTop: 0 }}>
            <div className="notice">MetaMask switched to {shortAddr(w.address!)}. You are signed in as {shortAddr(address)}. Disconnect and sign in again to use the new account.</div>
          </div>
        )}
        <main>{children}</main>
        <Footer />
        <div className="toast-wrap" role="status" aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={`toast ${t.err ? "err" : ""}`}>{t.text}</div>)}
        </div>
      </ToastCtx.Provider>
    </SessionCtx.Provider>
  );
}
