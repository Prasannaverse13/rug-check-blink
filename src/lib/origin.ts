import "server-only";

const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:|\/|$)/i.test(u);
const clean = (u: string) => u.trim().replace(/\/$/, "");

/**
 * Public base URL used in Blink, share and Action links. APP_URL wins.
 * In production a link never falls back to localhost: if APP_URL is missing or points at localhost,
 * use the Vercel production domain, then the live app URL. The request host is only used in local dev.
 */
export function publicOrigin(h?: Headers): string {
  const env = process.env.APP_URL ? clean(process.env.APP_URL) : "";
  if (env && !isLocal(env)) return env;
  if (process.env.NODE_ENV === "production") {
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    return vercel ? `https://${clean(vercel)}` : "https://rug-check-blink.vercel.app";
  }
  if (env) return env;
  const host = h?.get("x-forwarded-host") || h?.get("host") || "localhost:3000";
  return `${h?.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

export function appOrigin(req: Request) {
  return publicOrigin(req.headers);
}
