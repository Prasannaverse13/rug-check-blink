import { headers } from "next/headers";
import { BlinksView } from "@/components/BlinksView";
import { publicOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export default async function Page() {
  const host = publicOrigin(await headers());
  return <BlinksView host={host} />;
}
