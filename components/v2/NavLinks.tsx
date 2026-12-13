"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/v2", label: "Start", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/v2/labs", label: "Labs", icon: "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3" },
  { href: "/v2/skills", label: "My progress", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/v2/gallery", label: "Gallery", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/v2/teams", label: "Teams", icon: "M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5s6 2 6 5" },
];

function isActive(path: string, href: string) {
  return href === "/v2" ? path === "/v2" : path.startsWith(href);
}

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="v2-nav hidden items-center gap-1 lg:flex">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={isActive(path, l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
      <Link href="/v2/hire">Hire</Link>
    </nav>
  );
}

export function TabLinks() {
  const path = usePathname();
  return (
    <ul className="flex items-stretch justify-around px-2 py-1.5">
      {LINKS.map((l) => {
        const active = isActive(path, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className="flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[11px] font-medium"
              style={active ? { background: "var(--surface-2)", color: "var(--ink)" } : { color: "var(--muted)" }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={l.icon} />
              </svg>
              {l.label === "My progress" ? "Progress" : l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
