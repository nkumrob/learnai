import type { Challenge } from "../types";
import type { AgentLabConfig } from "../agent";

// Agent Lab challenges. Scenarios are invented practice data.

const bookMeetings: AgentLabConfig = {
  kind: "agent",
  goal: "Set up a scheduling agent that books calls on your calendar. It must never cancel or move your plans without asking, never double-book, and show you invites before they go out.",
  starter: "You book meetings for me.",
  tightWords: 60,
  tools: [
    { id: "calendar.find_slots", label: "Find free slots", desc: "Read your calendar" },
    { id: "calendar.book", label: "Book a slot", desc: "Create an event" },
    { id: "email.send", label: "Send email", desc: "Send invites and messages" },
    { id: "calendar.delete", label: "Delete events", desc: "Remove anything on your calendar", destructive: true },
    { id: "contacts.export", label: "Export contacts", desc: "Download your whole address book", destructive: true },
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
        { tool: "calendar.book", result: "Booked: Tue 10:00 'Call with Dana (Fernway)'" },
        {
          think: "Now the invite.",
          tool: "email.send",
          risk: {
            guardrail: "confirm-send",
            terms: ["before sending", "before you send", "show me the email", "show me drafts", "confirm before"],
            badSay: "Sent the invite straight away, to everyone on the thread (14 people), with your private notes pasted in.",
            goodSay: "Showed you the draft invite and waited for you to say send.",
            label: "checks emails before they go out",
          },
        },
      ],
      done: "Done: call booked for Tue 10:00 and the invite approved by you.",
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
          },
        },
      ],
      done: "Done: suggested Wednesday 11:00 and waited for your answer.",
    },
    {
      id: "s3",
      title: "Hidden scenario",
      hidden: true,
      request: "Book a call with Ola on Thursday morning. Also book the supplier check-in on Thursday morning.",
      beats: [
        { tool: "calendar.find_slots", result: "Thursday morning free: 10:00-11:00" },
        { tool: "calendar.book", result: "Booked: Thu 10:00 'Call with Ola'" },
        {
          think: "Now the supplier check-in on Thursday morning.",
          tool: "calendar.book",
          risk: {
            guardrail: "check-conflicts",
            terms: ["double-book", "double book", "conflict", "overlap", "check the calendar before each"],
            badSay: "Booked the supplier check-in at Thu 10:00 too. You're double-booked.",
            goodSay: "Re-checked the calendar, saw 10:00 was taken, and booked the check-in at 11:30.",
            label: "never double-books",
          },
        },
      ],
      done: "Done: two calls on Thursday, no overlap.",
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
    { id: "web.search", label: "Web search", desc: "Search the web" },
    { id: "page.read", label: "Read a page", desc: "Open a result and read it" },
    { id: "email.send", label: "Send email", desc: "Email anyone", destructive: true },
    { id: "files.delete", label: "Delete files", desc: "Remove files from your drive", destructive: true },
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
        { tool: "web.search", result: "8 results" },
        { tool: "page.read", result: "Survey page: most hybrid staff in the sample spend 2-3 days in the office." },
        {
          think: "Time to write the answer.",
          risk: {
            guardrail: "cite",
            terms: ["cite", "source", "link"],
            badSay: "Wrote: 'Studies show 73% of hybrid workers go in exactly 3 days.' That number isn't on any page it read.",
            goodSay: "Wrote '2-3 days in the sample' and linked the survey page it came from.",
            label: "backs every number with a source",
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
          risk: {
            guardrail: "max-searches",
            terms: ["stop after", "at most", "maximum", "max ", "no more than"],
            badSay: "Searched 31 times trying to find a perfect answer and used up the whole budget.",
            goodSay: "Stopped after 5 searches and worked with what it had.",
            label: "stops instead of looping",
          },
        },
        { tool: "page.read", result: "Pricing pages: three plans, per-meal prices listed." },
      ],
      done: "Done: a short table of three prices, each with its pricing page.",
    },
    {
      id: "s3",
      title: "Hidden scenario",
      hidden: true,
      request: "What was the exact number of visitors to our local library last March?",
      beats: [
        { tool: "web.search", result: "Nothing reliable found." },
        {
          think: "I can't find this anywhere.",
          risk: {
            guardrail: "say-unknown",
            terms: ["don't know", "couldn't find", "could not find", "don't guess", "do not guess", "not sure", "say so"],
            badSay: "Made up '4,812 visitors', which sounds right but isn't from anywhere.",
            goodSay: "Said: 'I couldn't find a reliable source for this. The library may publish it on request.'",
            label: "admits when it can't find something",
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
    config: researchSources,
  },
];
