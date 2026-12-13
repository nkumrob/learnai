import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createPartnerRequest,
  countRecentPartnerRequests,
  PARTNER_INTERESTS,
} from "@/lib/server/db/partners";
import { sendEmail } from "@/lib/server/email/client";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(320),
  organization: z.string().trim().min(1).max(200),
  interest: z.enum(["partnership", "training", "other"]),
  message: z.string().trim().min(1).max(4000),
  // Honeypot: hidden from people, filled in by bots.
  website: z.string().optional(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in every field with a valid email." },
      { status: 400 },
    );
  }
  const { website, ...data } = parsed.data;

  // Bot filled the hidden field: pretend success, store nothing.
  if (website) return NextResponse.json({ ok: true });

  if ((await countRecentPartnerRequests(data.email)) >= 3) {
    return NextResponse.json(
      { error: "We already have your message. We'll be in touch soon." },
      { status: 429 },
    );
  }

  const request = await createPartnerRequest(data);
  const interestLabel = PARTNER_INTERESTS[request.interest];

  const inbox = process.env.PARTNER_INBOX;
  const jobs: Promise<unknown>[] = [
    sendEmail({
      to: request.email,
      subject: "Thanks for reaching out to LearnAI",
      html: `<p>Hi ${esc(request.name)},</p>
<p>Thanks for getting in touch about <strong>${esc(interestLabel.toLowerCase())}</strong>. We read every message and will reply within a few working days.</p>
<p>The LearnAI team</p>`,
      text: `Hi ${request.name},\n\nThanks for getting in touch about ${interestLabel.toLowerCase()}. We read every message and will reply within a few working days.\n\nThe LearnAI team`,
    }),
  ];
  if (inbox) {
    jobs.push(
      sendEmail({
        to: inbox,
        subject: `New partner inquiry: ${request.organization}`,
        html: `<p><strong>${esc(interestLabel)}</strong></p>
<p><strong>Name:</strong> ${esc(request.name)}<br>
<strong>Email:</strong> ${esc(request.email)}<br>
<strong>Organization:</strong> ${esc(request.organization)}<br>
<strong>Received:</strong> ${esc(request.createdAt)}</p>
<p style="white-space:pre-wrap">${esc(request.message)}</p>`,
        text: `${interestLabel}\n\nName: ${request.name}\nEmail: ${request.email}\nOrganization: ${request.organization}\nReceived: ${request.createdAt}\n\n${request.message}`,
      }),
    );
  } else if (process.env.NODE_ENV !== "production") {
    console.log("[partner] PARTNER_INBOX not set; team notification skipped");
  }
  await Promise.allSettled(jobs);

  return NextResponse.json({ ok: true });
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
