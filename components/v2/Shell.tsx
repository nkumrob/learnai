import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DesignSwitch } from "./DesignSwitch";
import { NavLinks, TabLinks } from "./NavLinks";

export function V2Header({ design }: { design: "pop" | "clay" }) {
  return (
    <>
      <Link
        href="/partners"
        className="block px-4 py-2 text-center text-[13px] font-medium"
        style={{ background: "var(--ink)", color: "var(--bg)" }}
      >
        Training a team or a school? <span className="underline underline-offset-2 opacity-80">Partner with LearnAI →</span>
      </Link>
      <header className="v2-wrap flex items-center justify-between gap-3 py-4">
        <Link href="/v2" className="flex items-center gap-2.5" aria-label="LearnAI Labs home">
          <span
            className="grid h-8 w-8 place-items-center rounded-[10px]"
            style={{ background: "var(--ink)" }}
          >
            <svg width="16" height="10" viewBox="0 0 18 12" aria-hidden>
              <circle cx="4" cy="6" r="3" fill="var(--bg)" />
              <circle cx="14" cy="6" r="3" fill="var(--accent-ink)" />
            </svg>
          </span>
          <span className="v2-display text-xl">LearnAI</span>
          <span className="v2-kicker hidden sm:inline">Labs</span>
        </Link>
        <NavLinks />
        <div className="flex items-center gap-2">
          <DesignSwitch initial={design} />
          <ThemeToggle />
        </div>
      </header>
    </>
  );
}

export function V2TabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md lg:hidden"
      style={{
        background: "var(--surface)",
        border: "var(--bw) solid var(--line)",
        boxShadow: "var(--shadow-lg)",
        borderRadius: "999px",
      }}
    >
      <TabLinks />
    </nav>
  );
}
