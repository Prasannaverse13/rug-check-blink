import { headers } from "next/headers";
import { BlinksView } from "@/components/BlinksView";

export const dynamic = "force-dynamic";

export default async function Page() {
  const h = await headers();
  const host = process.env.APP_URL?.replace(/\/$/, "") || `${(h.get("x-forwarded-proto") || (String(h.get("host")).startsWith("localhost") ? "http" : "https"))}://${h.get("x-forwarded-host") || h.get("host")}`;
  return <BlinksView host={host} />;
}
