import Link from "next/link";
import type { Published } from "@/lib/server/v2/db";
import { LENS_BY_ID } from "@/lib/v2/moves";
import { findChallenge, LAB_INFO } from "@/lib/v2/challenges";
import type { LensId } from "@/lib/v2/types";

export function GalleryCard({ item }: { item: Published }) {
  const challenge = findChallenge(item.challenge);
  const lab = challenge ? LAB_INFO[challenge.lab] : null;
  const lens = item.lens && item.lens in LENS_BY_ID ? LENS_BY_ID[item.lens as LensId] : null;
  return (
    <article className="v2-card v2-press relative flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {lab && <span className="v2-tag" style={{ ["--fill" as string]: lab.color }}>{lab.name}</span>}
        {lens && <span className="v2-tag" style={{ ["--fill" as string]: lens.color }}>{lens.name}</span>}
      </div>
      <h2 className="v2-h3">
        <Link href={`/v2/gallery/${item.slug}`} className="after:absolute after:inset-0 hover:underline">{item.title}</Link>
      </h2>
      <p className="v2-muted line-clamp-3 text-[15px] font-semibold">{item.summary}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-2">
        <div className="flex gap-5">
          <Stat n={item.score} label="score" />
          <Stat n={item.forks} label={item.forks === 1 ? "fork" : "forks"} />
        </div>
        {item.author && <span className="v2-small v2-muted truncate">by {item.author}</span>}
      </div>
    </article>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="v2-display text-3xl">{n}</div>
      <div className="v2-small v2-muted">{label}</div>
    </div>
  );
}

