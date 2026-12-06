import { scanToken, TokenNotFoundError } from "@/lib/rug";
import { ACTION_HEADERS, json } from "@/lib/actions";
import { appOrigin } from "@/lib/origin";
import { isMint } from "@/lib/format";
import { jupQuote, jupSwapTx } from "@/lib/jupiter";
import { SOL_MINT, tokenWithPools } from "@/lib/cg";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const AMOUNTS = [0.1, 0.5, 1];

export async function OPTIONS() {
  return new Response(null, { headers: ACTION_HEADERS });
}

// GET: the Blink card. Shows the live rug check and buy buttons that are only offered when the token is not dangerous.
export async function GET(req: Request, ctx: { params: Promise<{ mint: string }> }) {
  const { mint } = await ctx.params;
  if (!isMint(mint)) return json({ message: "Not a Solana mint." }, 400);
  const origin = appOrigin(req);
  try {
    const r = await scanToken(mint);
    const tag = r.verdict === "ok" ? "LOOKS OK" : r.verdict === "caution" ? "CAUTION" : "DANGER";
    const top = r.checks.filter((c) => c.status === "fail" || c.status === "warn").slice(0, 3).map((c) => `${c.label}: ${c.detail}`);
    const description = [`Safety score ${r.score}/100. ${r.headline}`, ...top, "Score by Rug Check Blink from CoinGecko onchain data."].join(" ");
    const base = {
      type: "action",
      icon: `${origin}/api/og/${mint}?s=sq`,
      title: `Rug check ${r.symbol}: ${tag} (${r.score}/100)`,
      description,
    };
    if (r.verdict === "danger") {
      return json({ ...base, label: "Blocked", disabled: true, error: { message: "This token failed the safety check, so buying is turned off." } });
    }
    return json({
      ...base,
      label: "Buy",
      links: {
        actions: [
          ...AMOUNTS.map((a) => ({ type: "transaction", label: `Buy ${a} SOL`, href: `${origin}/api/actions/check/${mint}?amount=${a}` })),
          { type: "transaction", label: "Buy", href: `${origin}/api/actions/check/${mint}?amount={amount}`, parameters: [{ name: "amount", label: "SOL amount", type: "number", min: 0.001, max: 50, required: true }] },
        ],
      },
    });
  } catch (e: any) {
    if (e instanceof TokenNotFoundError) {
      return json({ type: "action", icon: `${origin}/api/og/${mint}?s=sq`, title: "Token not found", description: "CoinGecko has no data for this mint yet. Check the address and try again. Nothing here is a verdict on the token.", label: "Not found", disabled: true, error: { message: "CoinGecko has no data for this token." } });
    }
    return json({ type: "action", icon: `${origin}/api/og/${mint}?s=sq`, title: "Rug check unavailable", description: String(e?.message || e).slice(0, 200), label: "Unavailable", disabled: true, error: { message: "Could not read CoinGecko data." } });
  }
}

// POST: builds the swap. The check runs again on live data first. Dangerous tokens are refused.
export async function POST(req: Request, ctx: { params: Promise<{ mint: string }> }) {
  const { mint } = await ctx.params;
  if (!isMint(mint)) return json({ message: "Not a Solana mint." }, 400);
  const body = (await req.json().catch(() => null)) ?? {};
  const account = String(body.account || "");
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(account)) return json({ message: "Missing wallet account." }, 400);
  const amount = Number(new URL(req.url).searchParams.get("amount"));
  if (!(amount >= 0.001 && amount <= 50)) return json({ message: "Amount must be between 0.001 and 50 SOL." }, 400);
  try {
    const r = await scanToken(mint);
    if (r.verdict === "danger") return json({ message: `Blocked. ${r.headline}` }, 400);
    const m = await tokenWithPools(mint).catch(() => null);
    void m;
    const quote = await jupQuote({ inputMint: SOL_MINT, outputMint: mint, amount: String(Math.round(amount * 1e9)), slippageBps: r.verdict === "caution" ? 100 : 50 });
    const transaction = await jupSwapTx(quote, account);
    return json({ type: "transaction", transaction, message: `Buying ${r.symbol} with ${amount} SOL. Safety score ${r.score}/100.` });
  } catch (e: any) {
    return json({ message: String(e?.message || e).slice(0, 200) }, 400);
  }
}
