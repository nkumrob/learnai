import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DesignSwitch } from "./DesignSwitch";
import { NavLinks, TabLinks } from "./NavLinks";

export function V2Header({ design }: { design: "pop" | "clay" }) {
  return (
    <>
      <Link
        href="/partners"
        className="block px-4 py-2.5 text-center text-sm font-bold"
        style={{ background: "var(--c-yellow)", color: "var(--on-color)", borderBottom: "var(--bw) solid var(--line)" }}
      >
        Training a team or a school? <span className="underline">Partner with LearnAI →</span>
      </Link>
      <header className="v2-wrap flex items-center justify-between gap-3 py-4">
        <Link href="/v2" className="flex items-center gap-2.5" aria-label="LearnAI Labs home">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl"
            style={{ background: "var(--c-blue)", border: "var(--bw) solid var(--line)", boxShadow: "var(--shadow-sm)" }}
          >
            <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden>
              <circle cx="4" cy="6" r="3" fill="var(--on-color)" />
              <circle cx="14" cy="6" r="3" fill="var(--on-color)" />
            </svg>
          </span>
          <span className="v2-display text-2xl">LearnAI</span>
          <span className="v2-tag hidden sm:inline-flex" style={{ ["--fill" as string]: "var(--c-yellow)" }}>Labs</span>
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
        boxShadow: "var(--shadow)",
        borderRadius: "999px",
      }}
    >
      <TabLinks />
    </nav>
  );
}
