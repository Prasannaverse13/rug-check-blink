import { ImageResponse } from "next/og";
import { scanToken } from "@/lib/rug";
import { isMint } from "@/lib/format";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LOOK = {
  ok: { bg: "#000000", fg: "#ffffff", word: "SAFE" },
  caution: { bg: "#fbff00", fg: "#050505", word: "CAUTION" },
  risky: { bg: "#ff6a00", fg: "#050505", word: "RISKY" },
  danger: { bg: "#c23e29", fg: "#ffffff", word: "DANGER" },
} as const;
const lookOf = (v: "ok" | "caution" | "danger", score: number) => (v === "caution" && score < 62 ? LOOK.risky : LOOK[v]);

export async function GET(req: Request, ctx: { params: Promise<{ mint: string }> }) {
  const { mint } = await ctx.params;
  const square = new URL(req.url).searchParams.get("s") === "sq";
  const w = square ? 600 : 1200, h = square ? 600 : 630;
  let r: Awaited<ReturnType<typeof scanToken>> | null = null;
  if (isMint(mint)) r = await scanToken(mint).catch(() => null);
  const L = r ? lookOf(r.verdict, r.score) : { bg: "#6d6d6c", fg: "#ffffff", word: "NO DATA" };
  const k = square ? 0.5 : 1;
  const disk = (square ? 220 : 330);
  return new ImageResponse(
    (
      <div style={{ width: w, height: h, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#e4e4e0", color: "#050505", padding: 48 * k + 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22 * k + 6, color: "#6d6d6c", letterSpacing: 1 }}>
          <span style={{ display: "flex", alignItems: "center" }}><span style={{ display: "flex", background: "#000", color: "#fff", padding: "4px 8px", marginRight: 12, borderRadius: 4 }}>RB</span>RUG CHECK BLINK</span>
          <span>{r ? r.symbol : "?"} / SOLANA</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 24 }}>
            <div style={{ display: "flex", fontSize: square ? 56 : 104, lineHeight: 0.95, letterSpacing: -4 * k - 1, fontWeight: 400 }}>{r ? r.name.slice(0, 18) : "Token not found"}</div>
            <div style={{ display: "flex", fontSize: square ? 22 : 30, color: "#6d6d6c", marginTop: 16 }}>{r ? r.headline.slice(0, 64) : "CoinGecko returned no data."}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: disk, height: disk, borderRadius: disk, background: L.bg, color: L.fg }}>
            <div style={{ display: "flex", fontSize: disk * 0.4, lineHeight: 1, letterSpacing: -3 }}>{r ? r.score : "--"}</div>
            <div style={{ display: "flex", fontSize: disk * 0.11, letterSpacing: 3, marginTop: 8 }}>{L.word}</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: square ? 16 : 22, color: "#6d6d6c" }}>Data: CoinGecko API. Score is Rug Check Blink's own calculation.</div>
      </div>
    ),
    { width: w, height: h, headers: { "cache-control": "public, max-age=60, s-maxage=60", "access-control-allow-origin": "*" } }
  );
}
