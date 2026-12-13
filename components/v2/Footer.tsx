import Link from "next/link";

export function V2Footer() {
  return (
    <footer className="v2-band">
      <div className="v2-wrap grid gap-8 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <p className="v2-display text-3xl md:text-4xl">
            Stop watching. <span className="v2-accent-text">Start using.</span>
          </p>
          <p className="v2-muted mt-3 max-w-sm text-sm font-semibold">Free for everyone. Practise on your own work, get coached, prove it.</p>
        </div>
        <FooterCol title="Practise" links={[["Bring a task", "/v2"], ["All labs", "/v2/labs"], ["My progress", "/v2/skills"], ["Gallery", "/v2/gallery"]]} />
        <FooterCol title="For teams" links={[["Team AI audit", "/v2/teams"], ["Hire with a challenge", "/v2/hire"], ["Partner with us", "/partners"]]} />
        <FooterCol title="The course" links={[["5 levels, 50 lessons", "/"], ["Find your level", "/placement"], ["Verify a certificate", "/v2/verify"]]} />
      </div>
      <div className="v2-wrap flex flex-col justify-between gap-2 border-t py-5 text-sm font-semibold sm:flex-row" style={{ borderColor: "color-mix(in srgb, currentColor 18%, transparent)" }}>
        <span className="v2-muted">© {new Date().getFullYear()} LearnAI. Free and open to everyone.</span>
        <span className="v2-muted">
          Built with passion by{" "}
          <a href="https://www.linkedin.com/in/appiahrobert/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "inherit" }}>
            Robert Appiah
          </a>
        </span>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="v2-kicker v2-accent-text mb-3">{title}</div>
      <ul className="space-y-2 text-sm font-semibold">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:underline">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
