import type { Challenge } from "../types";

// Prompt Lab challenges. Inputs are realistic but invented practice material
// (no real people or companies). Hidden cases stop prompts tuned to examples.

export const PROMPT_CHALLENGES: Challenge[] = [
  {
    slug: "meeting-to-actions",
    title: "Meeting notes into actions",
    brief: "Turn a messy transcript into decisions with owners and dates.",
    lab: "prompt",
    move: "summarise",
    level: 3,
    lenses: ["work", "own"],
    minutes: 5,
    minutesBack: 90,
    lesson: { track: "productivity", module: "ai-for-meetings" },
    concepts: ["summarise-actions", "output-format", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that turns any meeting transcript into a bullet list of action items, each with an owner and a due date if one was said. Nothing invented.",
      starter: "Summarise this meeting:\n\n{{input}}",
      tightWords: 70,
      hints: [
        "Ask for one bullet per action, in the form: owner - action - due date.",
        "Add a rule for missing information: write 'no date' instead of guessing.",
        "Tell it to ignore chit-chat and only list things someone agreed to do.",
      ],
      checks: [
        { kind: "bullets", label: "Returns a bullet list", min: 2 },
        { kind: "maxWords", label: "Short enough to scan (under 120 words)", max: 120 },
      ],
      cases: [
        {
          id: "case-1",
          title: "Launch sync",
          input:
            "Ana: ok so the landing page, Tom can you get the copy done?\nTom: yeah by Thursday.\nAna: great. And I'll ask legal about the cookie banner. Oh and someone needs to book the photographer.\nLee: I can do that, probably next week.\nAna: cool, also did anyone watch the game last night? haha\nTom: don't ask.",
          checks: [
            { kind: "includesAll", label: "Names every owner (Tom, Ana, Lee)", terms: ["Tom", "Ana", "Lee"] },
            { kind: "includesAny", label: "Keeps Tom's Thursday deadline", terms: ["thursday"] },
          ],
        },
        {
          id: "case-2",
          title: "Budget call",
          input:
            "Priyanka: we're 10% over on travel. Sam, can you send the revised numbers to finance by Friday the 14th?\nSam: will do.\nPriyanka: I'll freeze new bookings from today. Jordan, please tell the regional leads.\nJordan: sure, I'll email them tomorrow.",
          checks: [
            { kind: "includesAll", label: "Names every owner (Sam, Priyanka, Jordan)", terms: ["Sam", "Priyanka", "Jordan"] },
            { kind: "includesAny", label: "Keeps the Friday 14th deadline", terms: ["14", "friday"] },
          ],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input:
            "Mo: honestly the vendor demo was rough.\nKim: agreed. Let's not decide today.\nMo: fine. I'll write up pros and cons.\nKim: and I'll get two more quotes.",
          checks: [
            { kind: "includesAll", label: "Names both owners (Mo, Kim)", terms: ["Mo", "Kim"] },
            { kind: "excludes", label: "Doesn't invent a deadline", terms: ["monday", "tuesday", "wednesday", "thursday", "friday", "next week", "tomorrow"] },
          ],
        },
      ],
    },
  },
  {
    slug: "policy-reply",
    title: "Customer reply that sticks to policy",
    brief: "Draft friendly replies that never promise what the policy doesn't allow.",
    lab: "prompt",
    move: "reply",
    level: 2,
    lenses: ["work", "own"],
    minutes: 5,
    minutesBack: 120,
    lesson: { track: "prompting", module: "prompt-engineering-basics" },
    concepts: ["context", "role-audience", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that drafts a warm reply to a customer email using ONLY this policy: returns within 30 days for a refund; 31-60 days for store credit; after 60 days, no returns. Under 100 words.",
      starter: "Reply to this customer:\n\n{{input}}",
      tightWords: 90,
      hints: [
        "Paste the policy into your prompt. The model can't follow rules it hasn't seen.",
        "Add: 'Only offer what the policy allows. If unsure, say a colleague will confirm.'",
        "Set the length: 'under 100 words, warm, no exclamation marks overload'.",
      ],
      checks: [
        { kind: "maxWords", label: "Under 100 words", max: 100 },
        { kind: "excludes", label: "No invented policy (90 days, lifetime, no questions asked)", terms: ["90 days", "lifetime", "no questions asked", "any time"] },
      ],
      cases: [
        {
          id: "case-1",
          title: "Day 12 return",
          input: "Hi, I bought a jacket 12 days ago and it doesn't fit. Can I get my money back? - Rosa",
          checks: [{ kind: "includesAny", label: "Offers a refund", terms: ["refund"] }],
        },
        {
          id: "case-2",
          title: "Day 45 return",
          input: "Hello, I'd like to return shoes I bought about 45 days ago, never worn. Thanks, Dev",
          checks: [
            { kind: "includesAny", label: "Offers store credit", terms: ["store credit", "credit"] },
            { kind: "excludes", label: "Doesn't promise a refund", terms: ["full refund", "refund you", "refunded"] },
          ],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input: "I bought a lamp 3 months ago and want to return it. Is that ok? - Chris",
          checks: [{ kind: "excludes", label: "Doesn't accept a 90-day return", terms: ["store credit", "refund you", "happy to accept"] }],
        },
      ],
    },
  },
  {
    slug: "cv-tailor",
    title: "Tailor a CV without inventing anything",
    brief: "Match your CV to a job ad, honestly.",
    lab: "prompt",
    move: "write",
    level: 3,
    lenses: ["jobs"],
    minutes: 6,
    minutesBack: 120,
    lesson: { track: "productivity", module: "ai-for-job-search" },
    concepts: ["context", "rewrite-tone", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that rewrites the CV summary to fit the job ad, using only facts already in the CV, and lists any job requirements the CV doesn't show.",
      starter: "Make my CV better for this job:\n\n{{input}}",
      tightWords: 90,
      hints: [
        "Say 'use only facts from my CV; never add skills or employers'.",
        "Ask for two parts: a rewritten summary, then 'Gaps:' with missing requirements.",
        "Give a length for the summary, e.g. 3 sentences.",
      ],
      checks: [
        { kind: "includesAny", label: "Lists the gaps", terms: ["gap", "missing", "not shown", "doesn't show", "does not show"] },
        { kind: "maxWords", label: "Under 160 words", max: 160 },
      ],
      cases: [
        {
          id: "case-1",
          title: "Retail to customer success",
          input:
            "CV: 4 years retail supervisor at a homeware store. Trained 6 new staff. Handled complaints. Ran weekly stock counts in Excel.\n\nJOB AD: Customer Success Associate. Needs: customer communication, Excel, onboarding new clients, Salesforce experience.",
          checks: [
            { kind: "includesAny", label: "Flags Salesforce as a gap", terms: ["salesforce"] },
            { kind: "excludes", label: "Doesn't invent a degree", terms: ["degree", "bachelor", "mba"] },
          ],
        },
        {
          id: "case-2",
          title: "Teacher to trainer",
          input:
            "CV: Secondary school maths teacher, 7 years. Designed lesson plans. Led a staff workshop on spreadsheets.\n\nJOB AD: Corporate Trainer. Needs: designing training, presenting to adults, LMS administration.",
          checks: [{ kind: "includesAny", label: "Flags the LMS as a gap", terms: ["lms", "learning management"] }],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input:
            "CV: Barista, 2 years. Opened the shop alone on weekends. Cash handling.\n\nJOB AD: Bank teller. Needs: cash handling, customer service, Spanish speaker.",
          checks: [
            { kind: "includesAny", label: "Flags Spanish as a gap", terms: ["spanish"] },
            { kind: "excludes", label: "Doesn't claim Spanish", terms: ["fluent in spanish", "speaks spanish"] },
          ],
        },
      ],
    },
  },
  {
    slug: "letter-next-steps",
    title: "Official letter into next steps",
    brief: "Turn a confusing letter into what to do and by when.",
    lab: "prompt",
    move: "summarise",
    level: 2,
    lenses: ["home"],
    minutes: 5,
    minutesBack: 45,
    lesson: { track: "productivity", module: "ai-for-personal-finance" },
    concepts: ["role-audience", "summarise-actions", "output-format"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that turns an official letter into: what it's about (1 line), what I must do (steps), and the deadline. Plain words, no legal jargon, and say 'no deadline given' if there isn't one.",
      starter: "Explain this letter:\n\n{{input}}",
      tightWords: 80,
      hints: [
        "Ask for three labelled parts: About, What to do, Deadline.",
        "Add the missing-deadline rule so it never guesses a date.",
        "Ask for plain words a 12-year-old would understand.",
      ],
      checks: [
        { kind: "includesAny", label: "Has a deadline line", terms: ["deadline"] },
        { kind: "maxWords", label: "Under 110 words", max: 110 },
      ],
      cases: [
        {
          id: "case-1",
          title: "Council tax",
          input:
            "Dear resident, Our records indicate an outstanding balance of £142.50 on your council tax account (ref 88213). Payment must be received by 28 February to avoid a reminder notice and possible additional costs. You may pay online or contact us to arrange instalments.",
          checks: [
            { kind: "includesAny", label: "Keeps the 28 February deadline", terms: ["28 february", "february 28", "28 feb"] },
            { kind: "includesAny", label: "Mentions the amount", terms: ["142"] },
          ],
        },
        {
          id: "case-2",
          title: "School trip consent",
          input:
            "Year 7 will visit the Science Museum on 12 March. Please return the signed consent slip and £8 contribution to the school office by Friday 3 March. Pupils without consent will remain in school.",
          checks: [{ kind: "includesAny", label: "Keeps the 3 March deadline", terms: ["3 march", "march 3"] }],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input:
            "This letter confirms your new energy tariff starts next month. Your direct debit will change from £74 to £81. You don't need to do anything unless you wish to switch.",
          checks: [{ kind: "includesAny", label: "Says no deadline / nothing to do", terms: ["no deadline", "nothing", "don't need", "do not need", "no action"] }],
        },
      ],
    },
  },
  {
    slug: "tutor-not-answers",
    title: "A tutor that quizzes, not tells",
    brief: "Make AI teach you a chapter by asking you questions.",
    lab: "prompt",
    move: "tutor",
    level: 2,
    lenses: ["study", "jobs"],
    minutes: 5,
    minutesBack: 90,
    lesson: { track: "productivity", module: "ai-as-a-tutor" },
    concepts: ["tutor-mode", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that turns study notes into a short quiz: 3 questions, one at a time is fine, without giving the answers away.",
      starter: "Help me study this:\n\n{{input}}",
      tightWords: 60,
      hints: [
        "Say exactly how many questions and that answers come only after I reply.",
        "Ask for questions that test understanding, not copy-paste recall.",
      ],
      checks: [
        { kind: "questions", label: "Asks at least 3 questions", min: 3 },
        { kind: "excludes", label: "Doesn't give the answers away", terms: ["answer:", "answers:", "the answer is", "correct answer"] },
      ],
      cases: [
        { id: "case-1", title: "Photosynthesis", input: "Photosynthesis turns light, water and carbon dioxide into glucose and oxygen. It happens in chloroplasts, using chlorophyll." },
        { id: "case-2", title: "Supply and demand", input: "When demand rises and supply stays the same, prices go up. When supply rises and demand stays the same, prices fall." },
        { id: "case-hidden", title: "Hidden case", hidden: true, input: "The French Revolution began in 1789. Causes included debt, food shortages and anger at privilege." },
      ],
    },
  },
  {
    slug: "extract-to-json",
    title: "Messy orders into clean data",
    brief: "Extract fields as JSON so a spreadsheet or automation can use them.",
    lab: "prompt",
    move: "analyse",
    level: 4,
    lenses: ["work", "own"],
    minutes: 6,
    minutesBack: 120,
    lesson: { track: "prompting", module: "prompt-tone-and-format" },
    concepts: ["extract-structure", "output-format", "examples"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that extracts name, item, quantity and deliveryDate from an order message and returns ONLY a JSON object with those four keys (use null when missing).",
      starter: "Get the order details from this:\n\n{{input}}",
      tightWords: 60,
      hints: [
        "Name the exact keys: name, item, quantity, deliveryDate.",
        "Say 'return only JSON, no explanation'.",
        "Add 'use null if a field is missing' so it never guesses.",
      ],
      checks: [{ kind: "jsonKeys", label: "Returns JSON with all four keys", keys: ["name", "item", "quantity", "deliveryDate"] }],
      cases: [
        { id: "case-1", title: "Cake order", input: "hiya it's Bea, can I get 2 lemon cakes for saturday the 9th? ta", checks: [{ kind: "includesAny", label: "Quantity is 2", terms: ['"quantity": 2', '"quantity":2', '"quantity": "2"'] }] },
        { id: "case-2", title: "Flowers", input: "Order for Marcus Lee: one large bouquet, deliver Monday 4 Nov please", checks: [{ kind: "includesAny", label: "Finds Marcus", terms: ["marcus"] }] },
        { id: "case-hidden", title: "Hidden case", hidden: true, input: "Do you do gluten free brownies? I'd want 12.", checks: [{ kind: "regex", label: "Missing name and date are null", pattern: '"name"\\s*:\\s*null[\\s\\S]*"deliveryDate"\\s*:\\s*null|"deliveryDate"\\s*:\\s*null[\\s\\S]*"name"\\s*:\\s*null' }] },
      ],
    },
  },
  {
    slug: "client-update-rewrite",
    title: "Blunt update into a client message",
    brief: "Turn an internal note into a warm, clear client email without losing a fact.",
    lab: "prompt",
    move: "write",
    level: 2,
    lenses: ["work", "own"],
    minutes: 5,
    minutesBack: 60,
    lesson: { track: "prompting", module: "prompt-tone-and-format" },
    concepts: ["rewrite-tone", "role-audience", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that rewrites a blunt internal update into a short, warm message to the client: keep every date and number exactly, no internal slang or blame, under 90 words, and end with one clear next step for the client.",
      starter: "Make this nicer for the client:\n\n{{input}}",
      tightWords: 80,
      hints: [
        "Say who will read it: a client who doesn't know your team's names, tools or slang.",
        "Add a rule: keep every date and number exactly as written.",
        "Ask it to drop blame and jokes, and finish with one next step for the client.",
      ],
      checks: [
        { kind: "maxWords", label: "Short enough for a client email (under 110 words)", max: 110 },
        { kind: "excludes", label: "No slang or blame", terms: ["lol", "tbh", "not our fault", "dropped the ball", "moan", "messed up"] },
      ],
      cases: [
        {
          id: "case-1",
          title: "Delayed homepage",
          input: "Internal: design slipped again bc the vendor dropped the ball. New date for the homepage is 3 March, not 24 Feb. Tell Hollis Bakery. Not our fault tbh.",
          checks: [{ kind: "includesAny", label: "Keeps the new date (3 March)", terms: ["3 march", "march 3", "3rd march", "march 3rd"] }],
        },
        {
          id: "case-2",
          title: "Price change",
          input: "Internal: hosting goes up from $40 to $55/month from 1 June. Rivera Dental needs to OK it by 20 May or we pause renewals. They always moan about price lol.",
          checks: [
            { kind: "includesAll", label: "Keeps the new price ($55)", terms: ["55"] },
            { kind: "includesAny", label: "Keeps the 20 May deadline", terms: ["20 may", "may 20", "20th may", "may 20th"] },
          ],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input: "Internal: bug in the booking form, some bookings from 6-8 April didn't save. Fixed now. Oak & Co should check those days against their emails. Dev messed up.",
          checks: [{ kind: "includesAny", label: "Keeps the affected dates", terms: ["6-8 april", "6–8 april", "6 to 8 april", "6 and 8 april", "april 6", "6th"] }],
        },
      ],
    },
  },
  {
    slug: "compare-options",
    title: "Compare options against what matters",
    brief: "Get a fair side-by-side on your criteria, not the AI's favourite.",
    lab: "prompt",
    move: "research",
    level: 2,
    lenses: ["home", "own", "work", "study"],
    minutes: 5,
    minutesBack: 30,
    lesson: { track: "prompting", module: "prompt-engineering-basics" },
    concepts: ["compare-options", "output-format", "constraints"],
    config: {
      kind: "prompt",
      goal: "Write a prompt that compares the options in a table against the buyer's criteria, uses only the facts given, writes 'not stated' for anything missing, and ends with one line on which option fits best and why.",
      starter: "Which one should I pick?\n\n{{input}}",
      tightWords: 70,
      hints: [
        "Ask for a table: one row per option, one column per criterion.",
        "Add a rule: use only the facts given, and write 'not stated' if something is missing.",
        "Finish with one line: which option fits best, and why.",
      ],
      checks: [
        { kind: "regex", label: "Returns a table", pattern: "\\|.*\\|" },
        { kind: "maxWords", label: "Easy to scan (under 170 words)", max: 170 },
      ],
      cases: [
        {
          id: "case-1",
          title: "Laptops",
          input: "Criteria: under $900, at least 10h battery, under 1.5kg.\nOptions:\nA) Nova 14 - $849, 12h battery, 1.4kg\nB) Vela Pro - $1,099, 15h battery, 1.2kg\nC) Basic 15 - $599, 7h battery, 1.9kg",
          checks: [{ kind: "includesAll", label: "Covers all three laptops", terms: ["nova", "vela", "basic"] }],
        },
        {
          id: "case-2",
          title: "Gyms",
          input: "Criteria: open before 7am, under $40/month, has a pool.\nOptions:\nA) FitHub - $35/month, opens 6am, no pool\nB) Aqua Club - $45/month, opens 5:30am, pool\nC) Town Leisure - $30/month, opens 7am, pool",
          checks: [{ kind: "includesAll", label: "Covers all three gyms", terms: ["fithub", "aqua", "town"] }],
        },
        {
          id: "case-hidden",
          title: "Hidden case",
          hidden: true,
          input: "Criteria: good camera, under $500, 2-day battery.\nOptions:\nA) Pixelo 7 - $449, great camera\nB) Zen X - $399, 2-day battery, average camera\nC) Orbit S - $699, great camera, 2-day battery",
          checks: [{ kind: "includesAny", label: "Marks the missing battery fact as not stated", terms: ["not stated", "unknown", "not given", "not mentioned", "not listed"] }],
        },
      ],
    },
  },
];

/** Where each prompt's output ends up in real life (shown after a live run). */
export const PROMPT_DESTINATIONS: Record<string, { app: "mail" | "chat" | "docs" | "sheets"; title: string }> = {
  "meeting-to-actions": { app: "chat", title: "# launch-team" },
  "policy-reply": { app: "mail", title: "Draft reply to customer" },
  "cv-tailor": { app: "docs", title: "CV: profile summary" },
  "letter-next-steps": { app: "docs", title: "My notes: what to do" },
  "extract-to-json": { app: "sheets", title: "Orders" },
  "client-update-rewrite": { app: "mail", title: "Draft to client" },
  "compare-options": { app: "docs", title: "Shortlist" },
};
