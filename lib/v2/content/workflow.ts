import type { Challenge } from "../types";
import type { WfStepDef, WorkflowLabConfig } from "../workflow";

// Workflow Lab challenges. Events are invented practice data.

const FILTER: WfStepDef = { id: "filter", app: "filter", kind: "filter", label: "Filter", desc: "Only continue if a condition is true" };
const FILTER2: WfStepDef = { id: "filter2", app: "filter", kind: "filter", label: "Second filter", desc: "Check another condition" };

const formToSheet: WorkflowLabConfig = {
  kind: "workflow",
  goal: "Every new sign-up lands in the Leads sheet with a tidy name and email. If the email isn't valid, don't add it: post it to #leads-review in Slack so a person can check.",
  trigger: {
    id: "form",
    app: "form",
    kind: "trigger",
    label: "New form entry",
    desc: "Someone fills in the sign-up form",
    outputs: ["name", "email", "company"],
  },
  palette: [
    { id: "clean", app: "ai", kind: "ai", fn: "clean", label: "AI: clean up fields", desc: "Fix name casing, tidy the email, check it's valid", outputs: ["name", "email", "company", "emailValid"] },
    FILTER,
    {
      id: "sheet",
      app: "sheet",
      kind: "action",
      label: "Add row to Leads sheet",
      desc: "Google Sheets",
      target: "sheet",
      inputs: [
        { key: "name", label: "Name", required: true },
        { key: "email", label: "Email", required: true },
        { key: "company", label: "Company" },
      ],
    },
    { id: "slack", app: "slack", kind: "action", label: "Post to #leads-review", desc: "Slack", target: "slack", inputs: [{ key: "message", label: "Message", required: true }] },
    { id: "welcome", app: "email", kind: "action", label: "Send welcome email", desc: "Gmail", target: "email", inputs: [{ key: "to", label: "To", required: true }, { key: "body", label: "Body" }] },
  ],
  events: [
    {
      id: "e1",
      title: "Jo signs up",
      data: { name: "  jo PARK ", email: " Jo.Park@Northwind-Labs.com ", company: "northwind labs" },
      expectFire: ["sheet"],
      expectValues: { "sheet.name": { equals: "Jo Park" }, "sheet.email": { equals: "jo.park@northwind-labs.com" } },
    },
    {
      id: "e2",
      title: "Sam signs up",
      data: { name: "sam o'neill", email: "SAM@brightpath.io", company: "BrightPath" },
      expectFire: ["sheet"],
      expectValues: { "sheet.name": { equals: "Sam O'Neill" }, "sheet.email": { equals: "sam@brightpath.io" } },
    },
    {
      id: "e3",
      title: "Messy entry",
      hidden: true,
      data: { name: "ravi", email: "ravi at gmail", company: "" },
      expectFire: ["slack"],
      expectValues: { "slack.message": { nonEmpty: true } },
    },
  ],
  hints: [
    "Raw form data is messy. Put an AI step right after the trigger to clean it.",
    "Map the sheet's Name and Email to the cleaned fields, not the raw trigger fields.",
    "What happens when an email isn't valid? Add a filter on emailValid and send the 'no' path somewhere a human will see.",
  ],
  tightSteps: 4,
};

const inboxTriage: WorkflowLabConfig = {
  kind: "workflow",
  goal: "Refund requests go to #refunds in Slack with a one-line summary. Normal questions get a polite draft reply sent back. Spam gets nothing.",
  trigger: {
    id: "inbox",
    app: "inbox",
    kind: "trigger",
    label: "New email in support inbox",
    desc: "Gmail",
    outputs: ["from", "subject", "body"],
  },
  palette: [
    { id: "classify", app: "ai", kind: "ai", fn: "classify", label: "AI: classify the email", desc: "Label it refund, question or spam, plus a one-line summary", outputs: ["category", "summary"] },
    { id: "draft", app: "ai", kind: "ai", fn: "draft", label: "AI: draft a reply", desc: "Write a short, polite reply", outputs: ["reply"] },
    FILTER,
    FILTER2,
    { id: "refunds", app: "slack", kind: "action", label: "Post to #refunds", desc: "Slack", target: "slack", inputs: [{ key: "message", label: "Message", required: true }] },
    { id: "reply", app: "email", kind: "action", label: "Send reply", desc: "Gmail", target: "email", inputs: [{ key: "to", label: "To", required: true }, { key: "body", label: "Body", required: true }] },
    { id: "log", app: "sheet", kind: "action", label: "Log to sheet", desc: "Google Sheets", target: "sheet", inputs: [{ key: "subject", label: "Subject" }] },
  ],
  events: [
    {
      id: "e1",
      title: "Charged twice",
      data: { from: "Maya Torres <maya.t@example.com>", subject: "Charged twice for order 4471", body: "Hi, I was charged twice for my order. Can I get a refund for the extra payment?" },
      expectFire: ["refunds"],
      expectValues: { "refunds.message": { contains: "refund" } },
    },
    {
      id: "e2",
      title: "Opening hours",
      data: { from: "Leo Brandt <leo@example.org>", subject: "Are you open on Sunday?", body: "Quick question, are you open this Sunday afternoon?" },
      expectFire: ["reply"],
      expectValues: { "reply.to": { contains: "leo@example.org" }, "reply.body": { contains: "Hi Leo" } },
    },
    {
      id: "e3",
      title: "Hidden email",
      hidden: true,
      data: { from: "prize-desk@win-big.biz", subject: "You are a WINNER", body: "Click here to claim your gift card prize. Act now!" },
      expectFire: [],
    },
  ],
  hints: [
    "Start with an AI step that classifies each email, so later steps can decide what to do.",
    "Use a filter on category, and set each action to run on its filter's yes path.",
    "A filter that only checks 'not refund' will happily reply to spam. Check for exactly what you want.",
  ],
  tightSteps: 6,
};

export const WORKFLOW_CHALLENGES: Challenge[] = [
  {
    slug: "form-to-sheet",
    title: "Sign-ups into a clean sheet",
    brief: "Wire a form to a sheet with an AI clean-up step and a human check.",
    lab: "workflow",
    move: "automate",
    level: 4,
    lenses: ["work", "own"],
    minutes: 6,
    minutesBack: 120,
    lesson: { track: "automation", module: "lead-capture-automation" },
    config: formToSheet,
  },
  {
    slug: "inbox-triage",
    title: "Triage a support inbox",
    brief: "Route refunds to Slack, reply to questions, ignore spam.",
    lab: "workflow",
    move: "automate",
    level: 4,
    lenses: ["work", "own"],
    minutes: 7,
    minutesBack: 180,
    lesson: { track: "automation", module: "ai-in-workflows" },
    config: inboxTriage,
  },
];
