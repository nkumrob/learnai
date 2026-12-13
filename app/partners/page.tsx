import type { Metadata } from "next";
import { absoluteUrl, SITE_NAME } from "@/lib/core/site";
import { PartnerForm } from "@/components/PartnerForm";

const url = absoluteUrl("/partners");

export const metadata: Metadata = {
  title: `Partner with ${SITE_NAME}`,
  description: `Companies, schools and organizations can partner with ${SITE_NAME} or bring practical AI training to their teams. Tell us what you have in mind.`,
  alternates: { canonical: url },
  openGraph: {
    title: `Partner with ${SITE_NAME}`,
    description: `Partner with ${SITE_NAME} or bring practical AI training to your organization.`,
    url,
    type: "website",
  },
};

const WAYS = [
  {
    title: "Partner with us",
    detail:
      "Companies, schools, nonprofits and community groups working on AI skills. Let's see what we can build together.",
  },
  {
    title: "Train your organization",
    detail:
      "Bring LearnAI's hands-on lessons and verifiable certificates to your staff, students or members.",
  },
];

export default function PartnersPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <p className="eyebrow text-ink-3">Partners</p>
      <h1 className="mt-2 font-display text-4xl font-medium tracking-tight">
        Work with {SITE_NAME}
      </h1>
      <p className="mt-3 text-lg text-ink-2">
        Interested in partnering with us, or in AI training for your
        organization? Send us a note and we&apos;ll get back to you.
      </p>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {WAYS.map((w) => (
          <li key={w.title} className="rounded-[var(--r-lg)] border border-line bg-surface p-5">
            <h2 className="font-medium tracking-tight">{w.title}</h2>
            <p className="mt-1 text-sm text-ink-2">{w.detail}</p>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <PartnerForm />
      </section>
    </div>
  );
}
