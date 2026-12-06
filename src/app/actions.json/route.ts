import { ACTION_HEADERS } from "@/lib/actions";

export const dynamic = "force-static";

// Tells wallets and X which links on this site are Solana Actions.
export function GET() {
  return new Response(JSON.stringify({ rules: [{ pathPattern: "/s/*", apiPath: "/api/actions/check/*" }, { pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }] }), { headers: ACTION_HEADERS });
}
export function OPTIONS() {
  return new Response(null, { headers: ACTION_HEADERS });
}
