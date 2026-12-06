"use client";
export type Scan = { mint: string; symbol: string; name: string; image: string | null; score: number; verdict: "ok" | "caution" | "danger"; at: number };
const key = (a: string) => `rb:history:${a}`;
export function loadScans(address: string): Scan[] { try { return JSON.parse(localStorage.getItem(key(address)) || "[]"); } catch { return []; } }
export function pushScan(address: string, s: Scan) {
  try { localStorage.setItem(key(address), JSON.stringify([s, ...loadScans(address).filter((x) => x.mint !== s.mint)].slice(0, 60))); } catch {}
}
export function clearScans(address: string) { try { localStorage.removeItem(key(address)); } catch {} }
