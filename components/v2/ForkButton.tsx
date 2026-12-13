"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ForkButton({ slug, label = "Fork it into your lab →" }: { slug: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="v2-btn v2-btn-primary v2-btn-block"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            const res = await fetch("/api/v2/fork", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slug }),
            });
            const data = (await res.json()) as { href?: string; error?: string };
            if (!res.ok || !data.href) throw new Error(data.error ?? "Couldn't fork this one.");
            router.push(data.href);
          } catch (e) {
            setErr((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening your lab…" : label}
      </button>
      {err && <p role="alert" className="mt-2 text-sm font-semibold" style={{ color: "var(--bad)" }}>{err}</p>}
    </div>
  );
}
