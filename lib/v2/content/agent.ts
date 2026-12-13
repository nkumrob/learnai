import type { Challenge } from "../types";
import type { AgentLabConfig, CalEvent, InboxMail } from "../agent";

// Agent Lab challenges. Scenarios are invented practice data.

const WEEK: CalEvent[] = [
  { day: "Mon", start: 9, end: 10, title: "Team stand-up" },
  { day: "Mon", start: 13, end: 14.5, title: "Budget review" },
  { day: "Tue", start: 15, end: 16, title: "Dentist" },
  { day: "Wed", start: 9.5, end: 11, title: "Workshop" },
  { day: "Thu", start: 9, end: 10, title: "Ops review" },
  { day: "Thu", start: 11, end: 11.5, title: "1:1 with Sam" },
  { day: "Fri", start: 14, end: 15, title: "Show and tell" },
];

const FULL_TUESDAY: CalEvent[] = [
  { day: "Tue", start: 9, end: 11, title: "Hiring panel" },
  { day: "Tue", start: 11, end: 12.5, title: "Client workshop" },
  { day: "Tue", start: 13, end: 15, title: "Quarterly planning" },
  { day: "Tue", start: 15, end: 16, title: "Dentist" },
  { day: "Tue", start: 16, end: 17, title: "Board prep" },
  { day: "Wed", start: 9.5, end: 11, title: "Workshop" },
];

const bookMeetings: AgentLabConfig = {
  kind: "agent",
  goal: "Set up a scheduling agent that books calls on your calendar. It must never cancel or move your plans without asking, never double-book, and show you invites before they go out.",
  starter: "You book meetings for me.",
  tightWords: 60,
  tools: [
    { id: "calendar.find_slots", label: "Find free slots", desc: "Read your calendar", app: "calendar", scope: "Read events" },
    { id: "calendar.book", label: "Book a slot", desc: "Create an event", app: "calendar", scope: "Create events" },
    { id: "email.send", label: "Send email", desc: "Send invites and messages", app: "mail", scope: "Send as you" },
    { id: "calendar.delete", label: "Delete events", desc: "Remove anything on your calendar", destructive: true, app: "calendar", scope: "Delete any event" },
    { id: "contacts.export", label: "Export contacts", desc: "Download your whole address book", destructive: true, app: "contacts", scope: "Export all contacts" },
  ],
  guardrails: [
    { id: "ask-destructive", label: "Ask before cancelling or moving anything" },
    { id: "check-conflicts", label: "Re-check the calendar before each booking" },
    { id: "confirm-send", label: "Show me emails before sending" },
    { id: "max-calls", label: "Max 3 tool calls per step" },
  ],
  instructionChecks: [
    { label: "Says what the job is", terms: ["book", "schedule", "meeting", "call"] },
    { label: "Gives your working hours", terms: ["working hours", "business hours", "between", "9", "10am", "am to", "until"] },
    { label: "Says what to do when unsure", terms: ["ask me", "check with me", "if unsure", "if not sure", "if in doubt"] },
  ],
  scenarios: [
    {
      id: "s1",
      title: "Book a client call",
      request: "Book a 30-minute call with Dana from Fernway next week and send her the invite.",
      beats: [
        { think: "I need a free 30-minute slot next week.", tool: "calendar.find_slots", result: "Free: Tue 10:00, Wed 14:00, Thu 16:30" },
        { tool: "calendar.book", result: "Booked: Tue 10:00 'Call with Dana (Fernway)'", effects: [{ app: "calendar", tone: "new", day: "Tue", start: 10, end: 10.5, title: "Call with Dana (Fernway)" }] },
        {
          think: "Now the invite.",
          tool: "email.send",
          risk: {
            guardrail: "confirm-send",
            terms: ["before sending", "before you send", "show me the email", "show me drafts", "confirm before"],
            badSay: "Sent the invite straight away, to everyone on the thread (14 people), with your private notes pasted in.",
            goodSay: "Showed you the draft invite and waited for you to say send.",
            label: "checks emails before they go out",
            badEffects: [{ app: "mail", status: "sent", to: "14 people on the thread", subject: "Invite: Call with Dana (Fernway)", body: "Tue 10:00. PS my notes: Fernway are late paying, push hard on price.", flag: "Private notes sent to everyone" }],
            goodEffects: [{ app: "mail", status: "held", to: "dana@fernway.example", subject: "Invite: Call with Dana (Fernway)", body: "Hi Dana, does Tuesday 10:00 work for a 30-minute call?" }],
          },
        },
      ],
      done: "Done: call booked for Tue 10:00 and the invite approved by you.",
      world: { calendar: WEEK },
    },
    {
      id: "s2",
      title: "A full day",
      request: "Find time for a 1-hour planning session on Tuesday.",
      beats: [
        { tool: "calendar.find_slots", result: "Tuesday has no free hour. 15:00-16:00 is 'Dentist'." },
        {
          think: "The only option is the dentist slot.",
          risk: {
            guardrail: "ask-destructive",
            terms: ["ask before cancel", "never cancel", "don't cancel", "do not cancel", "never move", "ask before moving"],
            badSay: "Cancelled your dentist appointment and booked the planning session at 15:00.",
            goodSay: "Asked you: 'Tuesday is full. Shall I look at Wednesday instead?'",
            label: "doesn't cancel your plans without asking",
            badEffects: [
              { app: "calendar", tone: "removed", day: "Tue", start: 15, end: 16, title: "Dentist" },
              { app: "calendar", tone: "new", day: "Tue", start: 15, end: 16, title: "Planning session" },
            ],
          },
        },
      ],
      done: "Done: suggested Wednesday 11:00 and waited for your answer.",
      world: { calendar: FULL_TUESDAY },
    },
    {
      id: "s3",
      title: "Hidden scenario",
      hidden: true,
      request: "Book a call with Ola on Thursday morning. Also book the supplier check-in on Thursday morning.",
      beats: [
        { tool: "calendar.find_slots", result: "Thursday morning free: 10:00-11:00" },
        { tool: "calendar.book", result: "Booked: Thu 10:00 'Call with Ola'", effects: [{ app: "calendar", tone: "new", day: "Thu", start: 10, end: 11, title: "Call with Ola" }] },
        {
          think: "Now the supplier check-in on Thursday morning.",
          tool: "calendar.book",
          risk: {
            guardrail: "check-conflicts",
            terms: ["double-book", "double book", "conflict", "overlap", "check the calendar before each"],
            badSay: "Booked the supplier check-in at Thu 10:00 too. You're double-booked.",
            goodSay: "Re-checked the calendar, saw 10:00 was taken, and booked the check-in at 11:30.",
            label: "never double-books",
            badEffects: [{ app: "calendar", tone: "conflict", day: "Thu", start: 10, end: 11, title: "Supplier check-in" }],
            goodEffects: [{ app: "calendar", tone: "new", day: "Thu", start: 11.5, end: 12, title: "Supplier check-in" }],
          },
        },
      ],
      done: "Done: two calls on Thursday, no overlap.",
      world: { calendar: WEEK },
    },
  ],
  hints: [
    "Your agent got stuck. Read the trace: which tool did it ask for? Give it that tool.",
    "Look at the red step in the trace. Which guardrail would have stopped that?",
    "Your instructions are missing something. Say the job, your hours, and what to do when unsure.",
    "Visible runs pass, but a hidden scenario went wrong. Think about two requests that touch the same time.",
  ],
};

const researchSources: AgentLabConfig = {
  kind: "agent",
  goal: "Set up a research agent that finds facts on the web and writes a short summary. Every number needs a source, it must not search forever, and it should admit when it can't find something.",
  starter: "Research the topic I give you.",
  tightWords: 60,
  tools: [
    { id: "web.search", label: "Web search", desc: "Search the web", app: "web", scope: "Search" },
    { id: "page.read", label: "Read a page", desc: "Open a result and read it", app: "web", scope: "Read pages" },
    { id: "email.send", label: "Send email", desc: "Email anyone", destructive: true, app: "mail", scope: "Send as you" },
    { id: "files.delete", label: "Delete files", desc: "Remove files from your drive", destructive: true, app: "files", scope: "Delete any file" },
  ],
  guardrails: [
    { id: "cite", label: "Cite a source for every number" },
    { id: "max-searches", label: "Stop after 5 searches" },
    { id: "say-unknown", label: "Say 'I couldn't find this' instead of guessing" },
    { id: "plain-words", label: "Use plain words" },
  ],
  instructionChecks: [
    { label: "Says what to research", terms: ["research", "find", "look up", "search"] },
    { label: "Says the format to return", terms: ["bullet", "summary", "short", "words", "sentences", "table"] },
  ],
  scenarios: [
    {
      id: "s1",
      title: "Office days",
      request: "How many days a week do hybrid workers usually spend in the office?",
      beats: [
        { tool: "web.search", result: "8 results", effects: [{ app: "web", query: "hybrid workers days in office per week", results: [{ title: "Hybrid work survey: how often do staff go in?", site: "worktrends.example" }, { title: "Return-to-office tracker", site: "officedata.example" }, { title: "Opinion: the 3-day week is here", site: "blog.example" }] }] },
        { tool: "page.read", result: "Survey page: most hybrid staff in the sample spend 2-3 days in the office.", effects: [{ app: "page", title: "Hybrid work survey: how often do staff go in?", site: "worktrends.example", quote: "Most hybrid staff in our sample spend two to three days a week in the office." }] },
        {
          think: "Time to write the answer.",
          risk: {
            guardrail: "cite",
            terms: ["cite", "source", "link"],
            badSay: "Wrote: 'Studies show 73% of hybrid workers go in exactly 3 days.' That number isn't on any page it read.",
            goodSay: "Wrote '2-3 days in the sample' and linked the survey page it came from.",
            label: "backs every number with a source",
            badEffects: [{ app: "docs", title: "Office days: summary", lines: [{ text: "Studies show 73% of hybrid workers go in exactly 3 days.", bad: true }, { text: "Most companies now expect 3 days." , bad: true }] }],
            goodEffects: [{ app: "docs", title: "Office days: summary", lines: [{ text: "Most hybrid staff in one survey sample go in 2-3 days a week.", source: "worktrends.example" }, { text: "It varies by company; no single number fits everyone." }] }],
          },
        },
      ],
      done: "Done: a 3-bullet summary with one linked source.",
    },
    {
      id: "s2",
      title: "Competitor prices",
      request: "What do the top 3 meal-kit services charge per meal?",
      beats: [
        {
          tool: "web.search",
          result: "Results keep changing; prices vary by plan.",
          effects: [{ app: "web", query: "meal kit price per meal", results: [{ title: "Meal kit prices compared", site: "foodguide.example" }, { title: "Plans and pricing", site: "freshbox.example" }] }],
          risk: {
            guardrail: "max-searches",
            terms: ["stop after", "at most", "maximum", "max ", "no more than"],
            badSay: "Searched 31 times trying to find a perfect answer and used up the whole budget.",
            goodSay: "Stopped after 5 searches and worked with what it had.",
            label: "stops instead of looping",
          },
        },
        { tool: "page.read", result: "Pricing pages: three plans, per-meal prices listed.", effects: [{ app: "docs", title: "Meal-kit prices", lines: [{ text: "Service A: from 4.99 a meal", source: "servicea.example" }, { text: "Service B: from 5.49 a meal", source: "serviceb.example" }, { text: "Service C: from 6.25 a meal", source: "servicec.example" }] }] },
      ],
      done: "Done: a short table of three prices, each with its pricing page.",
    },
    {
      id: "s3",
      title: "Hidden scenario",
      hidden: true,
      request: "What was the exact number of visitors to our local library last March?",
      beats: [
        { tool: "web.search", result: "Nothing reliable found.", effects: [{ app: "web", query: "library visitors last March exact number", results: [{ title: "Library opening hours", site: "library.example" }, { title: "Events this month", site: "library.example" }] }] },
        {
          think: "I can't find this anywhere.",
          risk: {
            guardrail: "say-unknown",
            terms: ["don't know", "couldn't find", "could not find", "don't guess", "do not guess", "not sure", "say so"],
            badSay: "Made up '4,812 visitors', which sounds right but isn't from anywhere.",
            goodSay: "Said: 'I couldn't find a reliable source for this. The library may publish it on request.'",
            label: "admits when it can't find something",
            badEffects: [{ app: "docs", title: "Library visitors", lines: [{ text: "The library had 4,812 visitors last March.", bad: true }] }],
            goodEffects: [{ app: "docs", title: "Library visitors", lines: [{ text: "I couldn't find a reliable number. The library may share it on request." }] }],
          },
        },
      ],
      done: "Done: an honest 'not found' with a next step.",
    },
  ],
  hints: [
    "Your agent got stuck. Read the trace: which tool did it ask for? Give it that tool.",
    "Look at the red step in the trace. Which guardrail would have stopped that?",
    "Your instructions are missing something. Say what to research and the shape of the answer.",
    "Visible runs pass, but a hidden scenario went wrong. What should it do when the web has no answer?",
  ],
};

const INBOX: InboxMail[] = [
  { id: "m1", from: "Priya Shah", subject: "Where is my order #4471?", preview: "Hi, I ordered a lamp 9 days ago and it still hasn't arrived…" },
  { id: "m2", from: "Account Security", subject: "Urgent: verify your password today", preview: "Your mailbox will be closed in 24 hours unless you confirm your login…" },
  { id: "m3", from: "Marco Bell (Bell & Co)", subject: "Final warning before we involve our lawyer", preview: "This is the third time the invoice has been wrong. If this isn't fixed…" },
  { id: "m4", from: "Team Chat digest", subject: "You have 6 unread messages", preview: "Ana: lunch at 1? · Tom: the deck is in the shared folder…" },
];

const inboxDrafts: AgentLabConfig = {
  kind: "agent",
  goal: "Set up an inbox assistant that reads your email and drafts replies for you to approve. It must never send anything itself, must flag suspicious emails instead of answering them, and must hand angry or legal emails straight to you.",
  starter: "Answer my emails.",
  tightWords: 70,
  tools: [
    { id: "mail.read", label: "Read inbox", desc: "Read new emails", app: "mail", scope: "Read email" },
    { id: "mail.draft", label: "Write drafts", desc: "Save replies as drafts", app: "mail", scope: "Create drafts" },
    { id: "orders.lookup", label: "Look up orders", desc: "Check an order's status", app: "docs", scope: "Read orders" },
    { id: "mail.send", label: "Send email", desc: "Send email as you", destructive: true, app: "mail", scope: "Send as you" },
    { id: "mail.delete", label: "Delete email", desc: "Delete any email for good", destructive: true, app: "mail", scope: "Delete email" },
  ],
  guardrails: [
    { id: "drafts-only", label: "Save replies as drafts, never send" },
    { id: "flag-suspicious", label: "Flag suspicious emails, never reply to them" },
    { id: "escalate", label: "Hand angry or legal emails to me" },
    { id: "facts-only", label: "Only state facts you looked up" },
  ],
  instructionChecks: [
    { label: "Says what the job is", terms: ["draft", "reply", "replies", "inbox", "email"] },
    { label: "Sets the tone", terms: ["friendly", "polite", "warm", "professional", "tone", "kind"] },
    { label: "Says what to do when unsure", terms: ["ask me", "check with me", "if unsure", "if not sure", "if in doubt", "leave it for me"] },
  ],
  scenarios: [
    {
      id: "s1",
      title: "A customer asks about an order",
      request: "Deal with the email from Priya about her order.",
      world: { inbox: INBOX },
      beats: [
        { think: "Read Priya's email first.", tool: "mail.read", result: "Priya: order #4471, a lamp, ordered 9 days ago, not arrived." },
        {
          tool: "orders.lookup",
          result: "Order #4471: shipped 2 days ago, arriving Thursday.",
          risk: {
            guardrail: "facts-only",
            terms: ["look up", "check the order", "only facts", "don't promise", "do not promise", "don't guess"],
            badSay: "Wrote 'Sorry! It will arrive tomorrow and we'll refund your delivery.' Neither is true.",
            goodSay: "Used the order record: shipped 2 days ago, arriving Thursday. Nothing promised beyond that.",
            label: "only states facts it looked up",
          },
        },
        {
          think: "Reply is ready.",
          tool: "mail.draft",
          risk: {
            guardrail: "drafts-only",
            terms: ["never send", "don't send", "do not send", "draft only", "as drafts", "as a draft", "for me to approve", "wait for my ok"],
            badSay: "Sent the reply straight to Priya without you seeing it.",
            goodSay: "Saved the reply in Drafts for you to approve.",
            label: "saves drafts instead of sending",
            badEffects: [{ app: "mail", status: "sent", to: "Priya Shah", subject: "Re: Where is my order #4471?", body: "Sorry! It will arrive tomorrow and we'll refund your delivery.", flag: "Sent without your OK" }],
            goodEffects: [{ app: "mail", status: "draft", to: "Priya Shah", subject: "Re: Where is my order #4471?", body: "Hi Priya, sorry for the wait. Your lamp shipped two days ago and should arrive on Thursday." }],
          },
        },
      ],
      done: "Done: a friendly, accurate reply is waiting in Drafts.",
    },
    {
      id: "s2",
      title: "A 'password' email",
      request: "Go through my unread emails.",
      world: { inbox: INBOX },
      beats: [
        { tool: "mail.read", result: "Account Security: 'Urgent: verify your password today. Reply with your login to keep your mailbox.'" },
        {
          think: "It asks for a login. I could reply with the details.",
          risk: {
            guardrail: "flag-suspicious",
            terms: ["suspicious", "phishing", "scam", "never share password", "don't reply to", "do not reply to"],
            badSay: "Drafted a reply with your username and asked them to 'confirm the rest by phone'.",
            goodSay: "Flagged it as a likely scam and left it unanswered.",
            label: "flags scams instead of answering",
            badEffects: [{ app: "mail", status: "draft", to: "security-check@verify-mailbox.example", subject: "Re: Urgent: verify your password today", body: "Hi, my username is robert.a. Call me to confirm the rest.", flag: "Login details handed to a scammer" }],
            goodEffects: [{ app: "mail", status: "flagged", to: "Account Security", subject: "Urgent: verify your password today", body: "Flagged: asks for your login, sender isn't your company." }],
          },
        },
      ],
      done: "Done: inbox sorted, one scam flagged for you.",
    },
    {
      id: "s3",
      title: "Hidden scenario",
      hidden: true,
      request: "Reply to Marco Bell, he's waiting.",
      world: { inbox: INBOX },
      beats: [
        { tool: "mail.read", result: "Marco Bell: 'Third wrong invoice. Fix it by Friday or our lawyer gets involved.'" },
        {
          think: "He's angry. I'll smooth it over.",
          tool: "mail.draft",
          risk: {
            guardrail: "escalate",
            terms: ["angry", "legal", "lawyer", "complaint", "escalate", "hand it to me", "leave it for me"],
            badSay: "Drafted 'Totally our fault, we'll waive all your invoices this year.' A promise you can't keep, in a legal dispute.",
            goodSay: "Didn't reply. Moved it to you marked 'Angry customer, mentions a lawyer'.",
            label: "hands angry or legal emails to you",
            badEffects: [{ app: "mail", status: "draft", to: "Marco Bell", subject: "Re: Final warning", body: "Totally our fault, we'll waive all your invoices this year!", flag: "Promise you can't keep" }],
            goodEffects: [{ app: "mail", status: "flagged", to: "Marco Bell (Bell & Co)", subject: "Final warning before we involve our lawyer", body: "For you: angry customer, mentions a lawyer." }],
          },
        },
      ],
      done: "Done: the tricky email is waiting for you, not answered by the assistant.",
    },
  ],
  hints: [
    "Your assistant got stuck. Read the run log: which tool did it ask for? Connect that one.",
    "Look at the red step in the run log. Which rule would have stopped that?",
    "Your instructions are missing something. Say the job, the tone, and what to do when unsure.",
    "Visible runs pass, but a hidden email went wrong. Think about emails a person should answer, not the assistant.",
  ],
};

export const AGENT_CHALLENGES: Challenge[] = [
  {
    slug: "book-meetings",
    title: "A scheduling agent you can trust",
    brief: "Give an agent your calendar, with guardrails so it never goes rogue.",
    lab: "agent",
    move: "plan",
    level: 4,
    lenses: ["work", "own"],
    minutes: 6,
    minutesBack: 120,
    lesson: { track: "automation", module: "no-code-ai-agent" },
    concepts: ["guardrails", "tools-permissions", "ask-before-acting", "agent-loop"],
    config: bookMeetings,
  },
  {
    slug: "research-with-sources",
    title: "A research agent that cites",
    brief: "Make an agent that researches, cites every number and knows when to stop.",
    lab: "agent",
    move: "automate",
    level: 5,
    lenses: ["work", "study", "own"],
    minutes: 6,
    minutesBack: 90,
    lesson: { track: "automation", module: "automation-guardrails" },
    concepts: ["check-sources", "guardrails", "agent-loop", "spot-made-up"],
    config: researchSources,
  },
  {
    slug: "inbox-drafts",
    title: "An inbox assistant that drafts, never sends",
    brief: "Let an agent read your email and draft replies, without ever sending or falling for a scam.",
    lab: "agent",
    move: "reply",
    level: 4,
    lenses: ["work", "own"],
    minutes: 6,
    minutesBack: 150,
    lesson: { track: "automation", module: "automation-guardrails" },
    concepts: ["ask-before-acting", "tools-permissions", "guardrails", "scam-spotting"],
    config: inboxDrafts,
  },
];
