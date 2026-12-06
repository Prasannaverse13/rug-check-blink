// Rug Check: Rug Check Blink's own safety score from CoinGecko onchain data. Not a CoinGecko metric.
import "server-only";
import { tokenInfo, tokenWithPools, topHolders, n, CgError } from "@/lib/cg";

/** Thrown when CoinGecko has no record of the mint (404). Callers show a friendly message instead of an error. */
export class TokenNotFoundError extends Error {
  constructor(public mint: string) {
    super("CoinGecko has no data for this token. Check the mint address, or try a token with a pool on Solana.");
    this.name = "TokenNotFoundError";
  }
}

export type Check = { id: string; label: string; status: "pass" | "warn" | "fail" | "info"; detail: string; points: number };
export type RugReport = {
  mint: string;
  name: string;
  symbol: string;
  image: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  marketCapUsd: number | null;
  score: number;
  verdict: "ok" | "caution" | "danger";
  headline: string;
  checks: Check[];
  gaps: string[];
  at: number;
};

const usd = (v: number | null) => (v === null ? "n/a" : "$" + Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(v));

export async function scanToken(mint: string): Promise<RugReport> {
  const gaps: string[] = [];
  let notFound = 0;
  const safe = async <T,>(label: string, fn: () => Promise<T>): Promise<T | null> => {
    try { return await fn(); } catch (e: any) { if (e instanceof CgError && e.status === 404) notFound++; gaps.push(`${label}: ${String(e?.message || e).slice(0, 120)}`); return null; }
  };
  const [info, market, holders] = await Promise.all([
    safe("token info", () => tokenInfo(mint)),
    safe("token market", () => tokenWithPools(mint)),
    safe("top holders", () => topHolders(mint, 10)),
  ]);
  if (!info && !market && notFound > 0) throw new TokenNotFoundError(mint);
  if (!info && !market) throw new Error(gaps[0] || "CoinGecko has no data for this token.");

  const checks: Check[] = [];
  let score = 100;
  const add = (c: Omit<Check, "points"> & { points?: number }) => { const p = c.points ?? 0; score -= p; checks.push({ ...c, points: p }); };

  if (info) {
    add(info.mintAuthority === null
      ? { id: "mint", label: "Mint authority", status: "info", detail: "Not reported by CoinGecko." }
      : info.mintAuthority === "yes"
      ? { id: "mint", label: "Mint authority", status: "fail", detail: "Still active. The owner can create more tokens and dilute you.", points: 20 }
      : { id: "mint", label: "Mint authority", status: "pass", detail: "Revoked. Supply cannot be increased." });
    add(info.freezeAuthority === null
      ? { id: "freeze", label: "Freeze authority", status: "info", detail: "Not reported by CoinGecko." }
      : info.freezeAuthority === "yes"
      ? { id: "freeze", label: "Freeze authority", status: "fail", detail: "Still active. The owner can freeze your tokens.", points: 15 }
      : { id: "freeze", label: "Freeze authority", status: "pass", detail: "Revoked. Your tokens cannot be frozen." });
    if (info.isHoneypot === "yes")
      add({ id: "honeypot", label: "Honeypot flag", status: "fail", detail: `CoinGecko reports: ${info.isHoneypot}.`, points: 45 });
    if (info.gtScore !== null)
      add(info.gtScore >= 70 ? { id: "gt", label: "GT Score (CoinGecko)", status: "pass", detail: `${info.gtScore.toFixed(0)} out of 100.` }
        : info.gtScore >= 40 ? { id: "gt", label: "GT Score (CoinGecko)", status: "warn", detail: `${info.gtScore.toFixed(0)} out of 100. Mixed signals.`, points: 8 }
        : { id: "gt", label: "GT Score (CoinGecko)", status: "fail", detail: `${info.gtScore.toFixed(0)} out of 100. Weak signals.`, points: 15 });
    else add({ id: "gt", label: "GT Score (CoinGecko)", status: "info", detail: "No score yet for this token.", points: 4 });
    if (info.top10Pct !== null)
      add(info.top10Pct > 60 ? { id: "top10", label: "Top 10 holders", status: "fail", detail: `Own ${info.top10Pct.toFixed(0)}% of supply.`, points: 15 }
        : info.top10Pct > 35 ? { id: "top10", label: "Top 10 holders", status: "warn", detail: `Own ${info.top10Pct.toFixed(0)}% of supply.`, points: 6 }
        : { id: "top10", label: "Top 10 holders", status: "pass", detail: `Own ${info.top10Pct.toFixed(0)}% of supply.` });
    if (info.devHoldingPct !== null && info.devHoldingPct > 10)
      add({ id: "dev", label: "Developer holding", status: info.devHoldingPct > 25 ? "fail" : "warn", detail: `Dev wallet holds ${info.devHoldingPct.toFixed(1)}%.`, points: info.devHoldingPct > 25 ? 12 : 6 });
    if (info.holdersCount !== null)
      add(info.holdersCount < 200 ? { id: "holders", label: "Holder count", status: "warn", detail: `Only ${info.holdersCount} holders.`, points: 6 } : { id: "holders", label: "Holder count", status: "pass", detail: `${Intl.NumberFormat("en-US").format(info.holdersCount)} holders.` });
  }
  const liq = market?.reserveUsd ?? null;
  if (liq !== null)
    add(liq < 10_000 ? { id: "liq", label: "Liquidity", status: "fail", detail: `${usd(liq)} in pools. Exits will be costly.`, points: 20 }
      : liq < 100_000 ? { id: "liq", label: "Liquidity", status: "warn", detail: `${usd(liq)} in pools. Small trades only.`, points: 8 }
      : { id: "liq", label: "Liquidity", status: "pass", detail: `${usd(liq)} in pools.` });
  else add({ id: "liq", label: "Liquidity", status: "info", detail: "No pool data returned.", points: 10 });
  const tp = market?.pools?.[0];
  if (tp?.createdAt) {
    const days = (Date.now() - new Date(tp.createdAt).getTime()) / 86400000;
    add(days < 2 ? { id: "age", label: "Pool age", status: "warn", detail: `Top pool is ${days < 1 ? "under a day" : Math.round(days) + " days"} old.`, points: 8 } : { id: "age", label: "Pool age", status: "pass", detail: `Top pool is ${Math.round(days)} days old.` });
  }
  if (tp && tp.buys24h !== null && tp.sells24h !== null && tp.buys24h + tp.sells24h > 40) {
    const ratio = tp.sells24h === 0 ? Infinity : tp.buys24h / tp.sells24h;
    if (ratio > 6) add({ id: "flow", label: "Buy and sell balance", status: "warn", detail: `${tp.buys24h} buys vs ${tp.sells24h} sells in 24h. Few people are selling, which can mean sells are blocked.`, points: 8 });
  }
  if (holders?.[0]?.pct && holders[0].pct > 25 && !/raydium|orca|meteora|pump|lp|pool/i.test(holders[0].label || ""))
    add({ id: "whale", label: "Largest holder", status: "warn", detail: `One wallet holds ${holders[0].pct.toFixed(0)}%.`, points: 6 });

  score = Math.max(0, Math.min(100, Math.round(score)));
  const honey = checks.some((c) => c.id === "honeypot");
  const verdict: RugReport["verdict"] = honey || score < 50 ? "danger" : score < 75 ? "caution" : "ok";
  const fails = checks.filter((c) => c.status === "fail").length;
  const headline = verdict === "danger" ? `${fails} serious red flag${fails === 1 ? "" : "s"}. Do not buy.` : verdict === "caution" ? "Some warning signs. Small amounts only." : "No major red flags in the data we can read.";
  return {
    mint,
    name: info?.name || market?.name || "Unknown",
    symbol: info?.symbol || market?.symbol || "?",
    image: info?.image || market?.image || null,
    priceUsd: market?.priceUsd ?? null,
    liquidityUsd: liq,
    marketCapUsd: n(market?.marketCapUsd),
    score,
    verdict,
    headline,
    checks,
    gaps,
    at: Date.now(),
  };
}
