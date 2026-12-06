import { requireSession } from "@/lib/session";
import { scanToken, TokenNotFoundError } from "@/lib/rug";
import { isMint } from "@/lib/format";
import { appOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const s = await requireSession();
  if (s instanceof Response) return s;
  const mint = new URL(req.url).searchParams.get("mint") || "";
  if (!isMint(mint)) return Response.json({ error: "Send a valid Solana mint." }, { status: 400 });
  try {
    const report = await scanToken(mint);
    const origin = appOrigin(req);
    const actionUrl = `${origin}/api/actions/check/${mint}`;
    return Response.json({
      report,
      links: {
        share: `${origin}/s/${mint}`,
        action: actionUrl,
        blink: `https://dial.to/?action=${encodeURIComponent("solana-action:" + actionUrl)}`,
        solanaAction: `solana-action:${actionUrl}`,
      },
    });
  } catch (e: any) {
    if (e instanceof TokenNotFoundError) return Response.json({ error: e.message, notFound: true }, { status: 404 });
    return Response.json({ error: String(e?.message || e) }, { status: 502 });
  }
}
