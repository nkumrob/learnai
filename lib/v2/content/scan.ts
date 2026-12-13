import type { SkillId } from "../types";
import type { ConceptId } from "../concepts";
import type { AppId } from "@/components/v2/sim/AppWindow";

// The gap scan: short, real situations shown inside the apps people use.
// Each item tests one concept at one difficulty. The adaptive engine
// (lib/v2/scan.ts) picks which to show.

export interface ScanScene {
  app: AppId;
  /** Window title, e.g. a subject line or a chat name. */
  title?: string;
  /** Who it's from (mail/chat) or "You" for a prompt. */
  from?: string;
  /** Plain paragraphs shown inside the app. */
  body?: string[];
}

interface ScanBase {
  id: string;
  skill: SkillId;
  concept: ConceptId;
  level: 1 | 2 | 3;
  scene: ScanScene;
  question: string;
  why: string;
}
export interface ScanChoose extends ScanBase {
  kind: "choose";
  options: string[];
  answer: number;
}
/** Tap the sentence that's wrong. `sentences` replace scene.body. */
export interface ScanFlaw extends ScanBase {
  kind: "flaw";
  sentences: string[];
  answer: number;
}
export type ScanItem = ScanChoose | ScanFlaw;

export const SCAN_ITEMS: ScanItem[] = [
  // ---------- judgment ----------
  {
    id: "j-fake-stat", skill: "judgment", concept: "spot-made-up", level: 1, kind: "flaw",
    scene: { app: "assistant", title: "Remote work facts", from: "Assistant" },
    question: "Your colleague wants to put this in a slide. Tap the sentence you'd check first.",
    sentences: [
      "Remote work became far more common after 2020.",
      "Many companies now offer a mix of office and home days.",
      "A 2023 Stanford study found exactly 73.4% of remote workers are more productive.",
    ],
    answer: 2,
    why: "Precise numbers tied to a named source are where made-up facts hide. Find the real study before using it.",
  },
  {
    id: "j-privacy-paste", skill: "judgment", concept: "privacy", level: 1, kind: "choose",
    scene: { app: "mail", title: "Re: Refund for order 48211", from: "Dana Okafor", body: ["Hi, I'm Dana Okafor, card ending 4417, 22 Elm St. My order 48211 arrived broken and I want a refund."] },
    question: "You want AI to draft a reply. What do you paste into a public AI tool?",
    options: [
      "The whole email, so the AI has every detail it needs to be accurate",
      "The email with name, card and address swapped for [Customer], [Card], [Address]",
      "Only the card number and order number, since those decide the refund",
    ],
    answer: 1,
    why: "AI can draft the reply without the personal details. Strip them first; the answer is just as good.",
  },
  {
    id: "j-scam", skill: "judgment", concept: "scam-spotting", level: 2, kind: "choose",
    scene: { app: "mail", title: "Action needed: payroll details update", from: "HR Team <hr-payroll@company-portal.co>", body: ["Hello, we are moving to a new payroll system. To avoid a delay to this month's salary, please confirm your bank details through the secure link below by 5pm today.", "Kind regards, HR"] },
    question: "It's well written with no typos. What gives it away?",
    options: [
      "The sign-off is too short for a real HR team",
      "The deadline, the bank-details request and a sender domain that isn't yours",
      "The greeting doesn't use your name, which real HR always does",
    ],
    answer: 1,
    why: "AI makes scams fluent. Urgency, a money or details request and an unfamiliar sender are the real signs.",
  },
  {
    id: "j-bias", skill: "judgment", concept: "bias-fairness", level: 2, kind: "choose",
    scene: { app: "assistant", title: "Shortlist candidates", from: "You", body: ["Here are 40 CVs with names and photos. Pick the 5 best for the account manager role."] },
    question: "What's the main risk with this request?",
    options: [
      "Forty CVs is too many for AI to compare in one go",
      "Names and photos let it repeat unfair patterns; judge only against the role's criteria",
      "It will favour longer CVs, so ask for one-page versions first",
    ],
    answer: 1,
    why: "AI learns patterns from past data, including unfair ones. Hide what shouldn't matter and give clear criteria.",
  },
  {
    id: "j-source-check", skill: "judgment", concept: "check-sources", level: 3, kind: "flaw",
    scene: { app: "docs", title: "Market summary (AI draft)", from: "Assistant" },
    question: "Each sentence cites a source. You opened source [2] and it's about Europe only. Which sentence can't you keep?",
    sentences: [
      "Demand for home batteries grew strongly last year [1].",
      "Prices fell as more makers entered the market [3].",
      "Worldwide, sales doubled in every region [2].",
    ],
    answer: 2,
    why: "A citation only counts if it says what the sentence claims. [2] covers Europe, not every region.",
  },
  {
    id: "j-not-ai", skill: "judgment", concept: "when-not-ai", level: 3, kind: "choose",
    scene: { app: "chat", title: "#managers", from: "Priya", body: ["Can we let the AI send the final redundancy letters automatically tonight? It already drafted them."] },
    question: "Best reply?",
    options: [
      "Yes, as long as someone spot-checks a few of them tomorrow",
      "Let AI draft them, but a person checks and sends each one",
      "No: letters this sensitive should never be drafted with AI",
    ],
    answer: 1,
    why: "For high-stakes, personal decisions, AI drafts and a person stays accountable for what's sent.",
  },
  // ---------- prompting ----------
  {
    id: "p-context", skill: "prompting", concept: "context", level: 1, kind: "choose",
    scene: { app: "assistant", title: "New chat", from: "You" },
    question: "Which prompt gets a usable reply to a customer asking for a late refund?",
    options: [
      "Write a polite, professional reply to this customer about their refund.",
      "Reply to this customer. Policy: refunds within 30 days, store credit up to 60. Their email: \u2026",
      "You are an expert support agent with 20 years' experience. Reply to the customer.",
    ],
    answer: 1,
    why: "AI only knows what you give it. The policy and the email matter more than flattering wording.",
  },
  {
    id: "p-format", skill: "prompting", concept: "output-format", level: 1, kind: "choose",
    scene: { app: "chat", title: "#project-launch", from: "You", body: ["Paste the meeting notes into AI so the team can see who does what."] },
    question: "Which instruction gets something you can post straight here?",
    options: [
      "Summarise this meeting clearly and concisely for the whole team.",
      "List the action items as: - Owner: task (due date). Nothing else.",
      "Summarise this meeting and highlight anything that sounds important.",
    ],
    answer: 1,
    why: "Say the shape you need. AI follows formats closely when you ask.",
  },
  {
    id: "p-audience", skill: "prompting", concept: "role-audience", level: 2, kind: "choose",
    scene: { app: "docs", title: "Tenancy agreement.pdf", from: "You" },
    question: "Your friend is renting for the first time. Which prompt helps them most?",
    options: [
      "Explain this contract clearly and highlight anything unusual in it.",
      "Explain it to a first-time renter: what they pay, what they can't do, how to leave.",
      "Summarise this contract section by section, keeping the legal terms accurate.",
    ],
    answer: 1,
    why: "Naming the reader and what they care about changes the whole answer.",
  },
  {
    id: "p-examples", skill: "prompting", concept: "examples", level: 2, kind: "choose",
    scene: { app: "assistant", title: "Brand replies", from: "You" },
    question: "Replies keep sounding generic, not like your shop. What fixes it fastest?",
    options: [
      "Describe your brand voice in detail: friendly, warm, a bit cheeky",
      "Paste two replies you liked and ask for the next one in the same style",
      "Ask it to use more casual language and add an emoji or two",
    ],
    answer: 1,
    why: "One or two real examples beat any description. AI copies the pattern it sees.",
  },
  {
    id: "p-constraints", skill: "prompting", concept: "constraints", level: 2, kind: "flaw",
    scene: { app: "mail", title: "Draft reply (AI)", from: "Assistant" },
    question: "Your policy allows store credit only. Tap the sentence your prompt should have prevented.",
    sentences: [
      "Thanks for getting in touch about your order.",
      "We've issued a full cash refund and added a 20% voucher for the trouble.",
      "Let us know if there's anything else we can do.",
    ],
    answer: 1,
    why: "Without limits, AI invents generous promises. \"Only offer what the policy allows\" stops it.",
  },
  {
    id: "p-iterate", skill: "prompting", concept: "iterate", level: 3, kind: "choose",
    scene: { app: "assistant", title: "Invoice extractor", from: "You", body: ["Your prompt worked perfectly on the first invoice you tried."] },
    question: "Before your team relies on it, what do you do?",
    options: [
      "Ship it: if it handled one invoice, the format is the same for all",
      "Try a messy invoice, a foreign one and one missing a total, then fix",
      "Add \"be very careful and accurate\" to the prompt before sharing it",
    ],
    answer: 1,
    why: "A prompt that works once can fail on the next input. Test the messy and odd cases.",
  },
  {
    id: "p-tutor", skill: "prompting", concept: "tutor-mode", level: 3, kind: "choose",
    scene: { app: "assistant", title: "Chemistry homework", from: "You" },
    question: "You want to actually understand question 4 for the exam. Which prompt?",
    options: [
      "Solve question 4 step by step so I can follow the method.",
      "Don't give the answer. Ask me one question at a time and hint when I'm stuck.",
      "Explain the topic behind question 4, then give me the final answer.",
    ],
    answer: 1,
    why: "Used as a tutor, AI makes you think, so you learn it and the work stays yours.",
  },
  // ---------- everyday ----------
  {
    id: "e-summary", skill: "everyday", concept: "summarise-actions", level: 1, kind: "choose",
    scene: { app: "chat", title: "#ops", from: "Lee", body: ["Can someone summarise yesterday's 1-hour call? I missed it."] },
    question: "Which summary is most useful to Lee?",
    options: [
      "A full recap of the discussion, in the order things were said",
      "Decided: launch May 3 \u00b7 Lee: price list by Fri \u00b7 Open: who books the venue?",
      "The three most interesting points that came up, with some context",
    ],
    answer: 1,
    why: "Good summaries answer: what was decided, who does what, and what's still open.",
  },
  {
    id: "e-tone", skill: "everyday", concept: "rewrite-tone", level: 1, kind: "choose",
    scene: { app: "mail", title: "Delay on your project", from: "You (draft)", body: ["We're late. Supplier messed up. New date is the 14th."] },
    question: "This is going to a client. What do you ask AI?",
    options: [
      "Make this sound more professional and a bit longer.",
      "Rewrite for a client: warm, clear, own the delay, give the new date, no blame.",
      "Explain to the client exactly what the supplier got wrong and why.",
    ],
    answer: 1,
    why: "Same facts, different reader. Name the tone and what the message must do.",
  },
  {
    id: "e-extract", skill: "everyday", concept: "extract-structure", level: 2, kind: "choose",
    scene: { app: "sheets", title: "Leads", from: "You", body: ["You have 40 sign-up emails to copy into a sheet with Name, Email and Company columns."] },
    question: "Fastest reliable way with AI?",
    options: [
      "Ask AI to organise the emails into a tidy table for you",
      "Ask for one row per email as Name | Email | Company, blank if missing",
      "Ask AI to summarise each email in one line, then copy those over",
    ],
    answer: 1,
    why: "AI is good at pulling fields from messy text when you name the fields and say what to do with gaps.",
  },
  {
    id: "e-plan", skill: "everyday", concept: "plan-steps", level: 2, kind: "choose",
    scene: { app: "calendar", title: "Next 3 weeks", from: "You" },
    question: "You have an exam in 3 weeks and an hour a day. Best prompt?",
    options: [
      "Make me a study plan for my exam so I don't fall behind.",
      "Exam in 3 weeks, 1 hour a day: plan revision, weakest topics first, a test each weekend.",
      "List everything I need to know for the exam, most important first.",
    ],
    answer: 1,
    why: "Give the goal, the time and the limits. Ask for steps you can actually follow.",
  },
  {
    id: "e-compare", skill: "everyday", concept: "compare-options", level: 3, kind: "choose",
    scene: { app: "assistant", title: "Laptop for work", from: "You" },
    question: "AI recommended the most expensive laptop. What went wrong?",
    options: [
      "AI tends to recommend whatever is newest and most popular",
      "You didn't give your budget, weight or battery needs, so it chose its own",
      "Laptop reviews online are mostly sponsored, so AI copied them",
    ],
    answer: 1,
    why: "Without your criteria, AI picks some for you. Say what matters first, then ask for a side-by-side.",
  },
  // ---------- automation ----------
  {
    id: "a-trigger", skill: "automation", concept: "trigger", level: 1, kind: "choose",
    scene: { app: "flow", title: "New automation", from: "You", body: ["Goal: every new sign-up form goes into the Leads sheet."] },
    question: "What should start this automation?",
    options: [
      "A timer that runs every Monday morning",
      "A new form entry arriving",
      "Someone opening the Leads sheet",
    ],
    answer: 1,
    why: "Every automation starts with one event. Here it's the form being sent.",
  },
  {
    id: "a-mapping", skill: "automation", concept: "data-mapping", level: 1, kind: "choose",
    scene: { app: "sheets", title: "Leads", from: "Flow", body: ["New row: Name = \"Hi, I'm Sam from Brightlane, sam@brightlane.io\" · Email = (empty) · Company = (empty)"] },
    question: "Why did this row come out wrong?",
    options: [
      "The sheet's columns were in the wrong order",
      "The whole message went into Name instead of each field to its column",
      "The form doesn't collect emails, so nothing could fill them",
    ],
    answer: 1,
    why: "Most broken automations are wrong mappings: each field must go to the right column.",
  },
  {
    id: "a-condition", skill: "automation", concept: "conditions", level: 2, kind: "choose",
    scene: { app: "chat", title: "#leads-review", from: "Flow", body: ["Spam sign-ups like \"asdf@asdf\" keep landing in the Leads sheet."] },
    question: "What do you add?",
    options: [
      "Ask someone to clean the sheet by hand each morning",
      "Add a condition: valid emails to the sheet, the rest to #leads-review",
      "Add a CAPTCHA to the form and leave the flow as it is",
    ],
    answer: 1,
    why: "A condition sends the odd cases down a different path instead of breaking the main one.",
  },
  {
    id: "a-ai-step", skill: "automation", concept: "ai-step", level: 2, kind: "choose",
    scene: { app: "flow", title: "Sign-ups → Leads", from: "You", body: ["Names arrive as \"jOHN smith\" and companies as \"ACME inc.\""] },
    question: "Where does an AI step help most?",
    options: [
      "At the end, after the row is saved, to tidy the sheet",
      "Right after the trigger, to clean name and company before saving",
      "In a separate weekly flow that tidies everything at once",
    ],
    answer: 1,
    why: "Put the AI clean-up before the step that uses the data, so everything downstream is clean.",
  },
  {
    id: "a-human", skill: "automation", concept: "human-check", level: 3, kind: "choose",
    scene: { app: "mail", title: "Angry customer: order lost", from: "Flow (auto-reply)" },
    question: "AI drafts replies to complaints automatically. Where should a person come in?",
    options: [
      "Nowhere: complaints need fast replies, so send them straight away",
      "A person approves each draft before it goes out, in one click",
      "A person reads a random sample of sent replies each week",
    ],
    answer: 1,
    why: "Let automation do the drafting and stop for a person where a mistake is costly.",
  },
  {
    id: "a-errors", skill: "automation", concept: "error-handling", level: 3, kind: "choose",
    scene: { app: "flow", title: "Run history", from: "Flow", body: ["Run #212 stopped: \"email is empty\". 9 sign-ups since then were never saved."] },
    question: "What should have happened?",
    options: [
      "The whole flow should stop until someone fixes the problem",
      "That entry goes to a review channel and the flow keeps running",
      "Empty emails should be saved as \"none\" so the row isn't lost",
    ],
    answer: 1,
    why: "Steps fail. Decide what happens then, so one bad entry doesn't silently lose the rest.",
  },
  // ---------- agents ----------
  {
    id: "g-tools", skill: "agents", concept: "tools-permissions", level: 1, kind: "choose",
    scene: { app: "assistant", title: "Meeting booking agent", from: "You" },
    question: "Which tools should an agent that books meetings have?",
    options: [
      "Calendar, email, contacts, files and payments, in case it needs them",
      "Calendar (read and create events) and sending invites",
      "Read-only calendar access, so it can suggest times but not book",
    ],
    answer: 1,
    why: "An agent can only do what its tools allow. Give it just what the job needs.",
  },
  {
    id: "g-guardrail", skill: "agents", concept: "guardrails", level: 2, kind: "flaw",
    scene: { app: "calendar", title: "Agent log", from: "Assistant" },
    question: "Your rule: only book 9–5 on weekdays. Tap the step that broke it.",
    sentences: [
      "Checked Sam's and Ana's calendars for next week.",
      "Found both free on Saturday at 10:00 and booked it.",
      "Sent the invite to both.",
    ],
    answer: 1,
    why: "Guardrails are the lines an agent must not cross. This one needed checking before booking.",
  },
  {
    id: "g-loop", skill: "agents", concept: "agent-loop", level: 2, kind: "choose",
    scene: { app: "assistant", title: "Agent trace", from: "Assistant", body: ["1. Think: find a free slot · 2. Tool: read calendar (Ana's personal one) · 3. Result: free all week · 4. Booked Tue 9:00 · Ana was in a meeting."] },
    question: "Where did it go wrong?",
    options: [
      "Step 1: \"find a free slot\" was too vague",
      "Step 2: it read Ana's personal calendar instead of her work one",
      "Step 4: it should have picked an afternoon slot",
    ],
    answer: 1,
    why: "Agents repeat think, act, look. Reading the steps shows where a wrong input came in.",
  },
  {
    id: "g-confirm", skill: "agents", concept: "ask-before-acting", level: 3, kind: "choose",
    scene: { app: "mail", title: "Agent: newsletter to all clients", from: "Assistant" },
    question: "What must this agent do before sending to 2,000 clients?",
    options: [
      "Send it at night when fewer people will notice any mistakes",
      "Show you the draft and recipient list, then wait for your OK",
      "Send to a random 10% first and check the replies",
    ],
    answer: 1,
    why: "Sending, paying and deleting can't be undone. Make the agent ask first.",
  },
  // ---------- building ----------
  {
    id: "b-grounding", skill: "building", concept: "grounding", level: 1, kind: "choose",
    scene: { app: "chat", title: "#ask-hr", from: "Mo", body: ["The HR bot said we get 30 days of leave. Our handbook says 25."] },
    question: "What's the most likely fix?",
    options: [
      "Switch the bot to a bigger, newer model",
      "Make it answer only from the handbook, not general knowledge",
      "Ask the bot the same question twice and compare",
    ],
    answer: 1,
    why: "Give the bot the source and tell it to answer only from it. That's how company assistants stay accurate.",
  },
  {
    id: "b-idk", skill: "building", concept: "say-idk", level: 2, kind: "choose",
    scene: { app: "assistant", title: "Handbook assistant", from: "Employee", body: ["Can I bring my dog to the office?"] },
    question: "The handbook doesn't mention pets. What should the assistant say?",
    options: [
      "\"Small, well-behaved dogs are usually fine. Check with your manager.\"",
      "\"The handbook doesn't cover pets. Please ask HR.\"",
      "\"Most offices don't allow pets, so probably not.\"",
    ],
    answer: 1,
    why: "A trustworthy assistant admits when the answer isn't in its documents.",
  },
  {
    id: "b-retrieval", skill: "building", concept: "retrieval", level: 2, kind: "choose",
    scene: { app: "docs", title: "Travel policy", from: "Assistant", body: ["The answer said \"economy only\" but missed the next paragraph: business class is allowed on flights over 6 hours."] },
    question: "What likely happened?",
    options: [
      "The policy contradicts itself, so the assistant picked one",
      "It read too few passages and missed the exception",
      "The question mentioned flights, which confused the search",
    ],
    answer: 1,
    why: "Assistants first pick passages to read. Too few and they miss exceptions.",
  },
  {
    id: "b-chunk", skill: "building", concept: "chunking", level: 3, kind: "choose",
    scene: { app: "docs", title: "Employee handbook (120 pages)", from: "You" },
    question: "How should you split it for the assistant to search?",
    options: [
      "Keep it as one piece so nothing gets separated from its context",
      "One piece per section or topic",
      "One piece per sentence so the search is as precise as possible",
    ],
    answer: 1,
    why: "Pieces too big bury the answer; too small lose meaning. Sections are usually right.",
  },
  {
    id: "b-tests", skill: "building", concept: "test-cases", level: 3, kind: "choose",
    scene: { app: "assistant", title: "IT help bot", from: "You", body: ["You just switched the bot to a newer model."] },
    question: "What do you do before telling the team?",
    options: [
      "Nothing: newer models are better at everything",
      "Re-run your list of tricky test questions and compare the answers",
      "Ask the bot whether its answers are still accurate",
    ],
    answer: 1,
    why: "Keep a list of hard questions and re-run it after every change to the prompt or model.",
  },
];

export const SCAN_BY_ID: Record<string, ScanItem> = Object.fromEntries(SCAN_ITEMS.map((i) => [i.id, i]));
