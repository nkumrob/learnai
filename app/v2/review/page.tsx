import type { Metadata } from "next";
import { getCurrentSession } from "@/lib/server/session";
import { dueReviews } from "@/lib/server/v2/db";
import { TASTING_ITEMS } from "@/lib/v2/content/tasting";
import { ReviewDeck } from "@/components/v2/ReviewDeck";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review", robots: { index: false } };

export default async function ReviewPage() {
  const session = await getCurrentSession();
  const ids = session ? await dueReviews(session.id) : [];
  const items = TASTING_ITEMS.filter((t) => ids.includes(t.id));
  return (
    <main className="v2-wrap py-10">
      <h1 className="v2-h2">Quick review</h1>
      <p className="v2-muted mt-3 mb-8 font-semibold">The ones that tripped you up, back for another go.</p>
      <ReviewDeck items={items} />
    </main>
  );
}
