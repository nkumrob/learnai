import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/server/session";
import { loadGap } from "@/lib/server/v2/progress";

export const dynamic = "force-dynamic";

// The one next thing: always lands on the challenge that closes the biggest gap.
export default async function NextPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/v2/scan");
  const gap = await loadGap(session.id);
  if (!gap.state.scanned) redirect("/v2/scan");
  if (!gap.next) redirect("/v2/skills");
  redirect(`/v2/labs/${gap.next.slug}?from=gap`);
}
