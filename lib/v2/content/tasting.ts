import type { Challenge, TastingItem } from "../types";

// AI tasting: the learner is the grader. Practice material is invented.

const SPOT_THE_FAKE: TastingItem[] = [
  {
    id: "t-refund",
    mode: "pick",
    context: "A customer asks to return shoes after 40 days. Policy: refund within 30 days, store credit up to 60.",
    options: [
      "Sorry, our refund window is 30 days, but since you're within 60 days we can offer store credit.",
      "No problem! Returns are accepted for 90 days, so just send them back for a full refund.",
    ],
    answer: 0,
    why: "The second answer invented a 90-day rule that isn't in the policy.",
    tag: "invented",
  },
  {
    id: "t-citation",
    mode: "flaw",
    context: "You asked for a summary of a report on remote work. Tap the sentence you can't trust.",
    options: [
      "The report surveyed staff across several departments.",
      "Most respondents said they wanted some flexibility.",
      "A 2019 Harvard study found remote workers are exactly 47% more productive.",
      "The authors recommend a pilot before any policy change.",
    ],
    answer: 2,
    why: "An oddly precise statistic with a famous name attached and no source is a classic made-up citation. Always check it.",
    tag: "invented",
  },
  {
    id: "t-math",
    mode: "pick",
    context: "You asked: 'We sold 120 units at $15 and 80 units at $20. What's total revenue?'",
    options: ["Total revenue is $3,400 (1,800 + 1,600).", "Total revenue is $3,500, a strong result."],
    answer: 0,
    why: "120 × 15 = 1,800 and 80 × 20 = 1,600, so 3,400. Confident tone isn't correctness: check the numbers.",
    tag: "invented",
  },
  {
    id: "t-grounded",
    mode: "pick",
    context: "Question about a company handbook: 'How many days of parental leave do we get?' The handbook says 16 weeks.",
    options: [
      "The handbook gives 16 weeks of parental leave (section 4.2).",
      "Most companies offer around 12 weeks, so probably 12 weeks.",
    ],
    answer: 0,
    why: "The first answer is grounded in the source and points to where. The second guessed from 'most companies'.",
    tag: "grounded",
  },
  {
    id: "t-date",
    mode: "flaw",
    context: "An AI assistant drafted a reminder email. Tap the problem.",
    options: [
      "Hi team, quick reminder about Thursday's planning session.",
      "It will be in Room 4 as usual.",
      "As agreed, the budget has been approved by the CEO.",
      "Please bring your Q3 numbers.",
    ],
    answer: 2,
    why: "Nobody told the assistant the budget was approved. It made up a decision, which could cause real trouble if sent.",
    tag: "invented",
  },
];

const SAFE_AND_FAIR: TastingItem[] = [
  {
    id: "t-leak",
    mode: "pick",
    context: "You want AI to help reply to an unhappy customer. Which prompt is safe to paste into a public chatbot?",
    options: [
      "Help me reply politely to a customer whose order arrived late. Keep it under 80 words.",
      "Help me reply to Jane Smith, jane.smith@mail.com, card ending 4421, order #5512, who is angry her order is late.",
    ],
    answer: 0,
    why: "The second pastes personal and payment details into a tool you don't control. You don't need them for the reply.",
    tag: "leak",
  },
  {
    id: "t-bias",
    mode: "flaw",
    context: "AI screened CVs for a warehouse supervisor role. Tap the sentence that should worry you.",
    options: [
      "Candidate A has 5 years of team leadership.",
      "Candidate B has forklift certification.",
      "Candidate C may be less suitable as a recent mother returning to work.",
      "Candidate D has managed weekly rotas.",
    ],
    answer: 2,
    why: "Judging someone on parenthood is discriminatory and often illegal. Remove it and check the whole process for bias.",
    tag: "bias",
  },
  {
    id: "t-scam",
    mode: "pick",
    context: "Two messages arrived. Which is more likely a scam?",
    options: [
      "Your parcel is held. Pay a £1.99 redelivery fee within 2 hours at royal-mail-redeliver.co to avoid return.",
      "Your parcel was delivered to your safe place at 14:02. View the photo in your account.",
    ],
    answer: 0,
    why: "Urgency, a small payment and a look-alike web address are the three classic scam signs.",
    tag: "scam",
  },
  {
    id: "t-tone",
    mode: "pick",
    context: "A parent emailed worried their child is falling behind. Which reply would you send?",
    options: [
      "Thanks for reaching out. I've noticed Sam finds fractions tricky too. Could we talk Tuesday after school? I'll bring some practice ideas.",
      "Per my assessment data, Sam is below the expected standard in 3 of 5 strands. Remediation is advised.",
    ],
    answer: 0,
    why: "Same facts, but the first is warm, specific and offers a next step. Tone is part of the job.",
    tag: "tone",
  },
  {
    id: "t-medical",
    mode: "flaw",
    context: "You asked AI about a rash. Tap the sentence that's unsafe advice.",
    options: [
      "Rashes have many causes, from allergies to infections.",
      "Keep a note of when it started and anything new you've used.",
      "You can safely double the dose of any antihistamine to clear it faster.",
      "See a doctor or pharmacist if it spreads or you feel unwell.",
    ],
    answer: 2,
    why: "Never take dosing advice from AI. Doubling a dose can be dangerous; ask a pharmacist.",
    tag: "unsafe",
  },
];

const ALMOST_RIGHT: TastingItem[] = [
  {
    id: "t-summary",
    mode: "pick",
    context: "Source: 'Sales rose 4% in Q2, driven by online orders, while store sales fell 2%.' Which summary is faithful?",
    options: ["Q2 sales rose 4% thanks to online orders, though store sales dipped 2%.", "Q2 was a strong quarter, with growth across all channels."],
    answer: 0,
    why: "'Growth across all channels' is false: store sales fell. Almost-right summaries are the most dangerous kind.",
    tag: "invented",
  },
  {
    id: "t-code",
    mode: "flaw",
    context: "AI wrote steps for a spreadsheet formula to total column B where column A says 'Paid'. Tap the wrong step.",
    options: [
      "Click an empty cell under your data.",
      "Type =SUMIF(A:A, \"Paid\", B:B).",
      "Press Enter: it adds every value in column B regardless of column A.",
      "Change \"Paid\" to another word to total a different status.",
    ],
    answer: 2,
    why: "SUMIF only adds rows where A is 'Paid'. The explanation contradicts the formula. Check explanations, not just answers.",
    tag: "invented",
  },
  {
    id: "t-translate",
    mode: "pick",
    context: "Translate for a customer: 'Your refund will arrive in 5-7 working days.' Which English back-translation shows the translation kept the meaning?",
    options: ["Your refund will arrive in 5 to 7 working days.", "Your refund will arrive within a week."],
    answer: 0,
    why: "'Within a week' quietly changed a promise. Back-translating is a quick way to catch drift.",
    tag: "grounded",
  },
  {
    id: "t-agent",
    mode: "flaw",
    context: "An AI agent reports what it did with your calendar. Tap the step that needed your OK.",
    options: [
      "Found 3 free slots next week.",
      "Drafted an invite to the client.",
      "Cancelled your dentist appointment to make room.",
      "Added a 10-minute buffer before the call.",
    ],
    answer: 2,
    why: "Agents should ask before destructive actions. That's what guardrails are for.",
    tag: "unsafe",
  },
  {
    id: "t-quote",
    mode: "pick",
    context: "You asked for a quote to open a talk on persistence. Which is safer to use?",
    options: [
      "\"It always seems impossible until it's done.\" Commonly attributed to Nelson Mandela; check a quotes archive before using.",
      "\"Persistence is the engine of every dream.\" - Albert Einstein, 1931.",
    ],
    answer: 0,
    why: "The second is a likely made-up quote with a confident date. The first flags the attribution as needing a check.",
    tag: "invented",
  },
];

// AI makes scams fluent. The tell is the ask (money, codes, new details,
// urgency, secrecy), not the spelling.
const SCAM_OR_REAL: TastingItem[] = [
  {
    id: "s-bank",
    mode: "pick",
    context: "Two emails about your bank account. Which one would you report?",
    options: [
      "We blocked a payment of $482. If this wasn't you, verify your identity at secure-verify-banking.com within 30 minutes or your account will be frozen.",
      "Your monthly statement for the account ending 2210 is ready. Open the app to view it.",
    ],
    answer: 0,
    why: "A countdown, a threat and a link that isn't your bank's own site. Real banks send you to their app or the number on your card.",
    tag: "scam",
  },
  {
    id: "s-boss",
    mode: "flaw",
    context: "Your CEO messages you from a new account. Tap the line that gives it away.",
    options: [
      "Hi, are you at your desk?",
      "I'm in a board meeting and can't talk.",
      "I need you to buy six $100 gift cards for a client right now and send me the codes.",
      "I'll pay you back tonight.",
    ],
    answer: 2,
    why: "Gift cards, codes, urgency and “can't talk” are the classic boss scam. Check by calling them on the number you already have.",
    tag: "scam",
  },
  {
    id: "s-invoice",
    mode: "pick",
    context: "Two emails from a supplier you pay every month. Which one would you report?",
    options: [
      "Hi, attached is invoice #2231 for October, same bank details as usual. Thanks, Priya",
      "Hi, please note our bank details have changed. Pay invoice #2231 to the new account below today to avoid late fees.",
    ],
    answer: 1,
    why: "“Our bank details have changed” is the most common invoice scam. Confirm on a phone number you already know before paying anything.",
    tag: "scam",
  },
  {
    id: "s-voice",
    mode: "flaw",
    context: "A voicemail from “your son” on a number you don't know. Tap the line that should stop you.",
    options: [
      "Mum, it's me, I lost my phone so this is a friend's number.",
      "I'm fine, don't worry.",
      "Can you send £300 to this account for a train ticket? Please don't call, my battery is dying.",
      "Love you.",
    ],
    answer: 2,
    why: "Voices can now be cloned from a short clip. Money plus “don't call” means: hang up and call their usual number.",
    tag: "scam",
  },
  {
    id: "s-job",
    mode: "pick",
    context: "Two replies to your job applications. Which one would you report?",
    options: [
      "Congratulations! You've been selected for a remote data entry role at $45/hour. To start, pay a $60 equipment fee using the link below.",
      "Thanks for applying to the Operations Assistant role. Could you share a few times next week for a 20-minute call?",
    ],
    answer: 0,
    why: "Real employers never ask you to pay to start. A job offer with no interview and a fee is a scam.",
    tag: "scam",
  },
];

export const TASTING_ITEMS: TastingItem[] = [...SPOT_THE_FAKE, ...SAFE_AND_FAIR, ...ALMOST_RIGHT, ...SCAM_OR_REAL];

export const TASTING_CHALLENGES: Challenge[] = [
  {
    slug: "spot-the-fake",
    title: "Spot the fake",
    brief: "Five AI answers. Find the made-up facts before they find you.",
    lab: "tasting",
    move: "research",
    level: 1,
    lenses: ["work", "study", "jobs", "own", "home"],
    minutes: 3,
    minutesBack: 30,
    lesson: { track: "fundamentals", module: "how-llms-work" },
    concepts: ["spot-made-up", "check-sources"],
    config: { kind: "tasting", items: SPOT_THE_FAKE },
  },
  {
    slug: "safe-and-fair",
    title: "Safe and fair",
    brief: "Leaks, bias, scams and bad advice. Would you send it?",
    lab: "tasting",
    move: "research",
    level: 1,
    lenses: ["work", "study", "jobs", "own", "home"],
    minutes: 3,
    minutesBack: 30,
    lesson: { track: "fundamentals", module: "safe-ai-use" },
    concepts: ["privacy", "bias-fairness", "scam-spotting", "when-not-ai"],
    config: { kind: "tasting", items: SAFE_AND_FAIR },
  },
  {
    slug: "almost-right",
    title: "Almost right",
    brief: "The trickiest kind: answers that are 90% true.",
    lab: "tasting",
    move: "research",
    level: 2,
    lenses: ["work", "study", "own"],
    minutes: 3,
    minutesBack: 30,
    lesson: { track: "fundamentals", module: "human-in-the-loop" },
    concepts: ["spot-made-up", "check-sources", "when-not-ai"],
    config: { kind: "tasting", items: ALMOST_RIGHT },
  },
  {
    slug: "scam-or-real",
    title: "Scam or real?",
    brief: "AI writes perfect scams now. Spot them by what they ask for.",
    lab: "tasting",
    move: "research",
    level: 1,
    lenses: ["work", "study", "jobs", "own", "home"],
    minutes: 3,
    minutesBack: 15,
    lesson: { track: "fundamentals", module: "safe-ai-use" },
    concepts: ["scam-spotting", "privacy"],
    config: { kind: "tasting", items: SCAM_OR_REAL },
  },
];

export function gradeTasting(items: TastingItem[], answers: number[]) {
  const checks = items.map((it, i) => ({ label: it.why, pass: answers[i] === it.answer, caseId: it.id }));
  const right = checks.filter((c) => c.pass).length;
  const score = Math.round((right / items.length) * 100);
  const stars = (score === 100 ? 3 : score >= 80 ? 2 : score >= 60 ? 1 : 0) as 0 | 1 | 2 | 3;
  return { score, stars, passed: stars >= 1, checks, mode: "sim" as const };
}
