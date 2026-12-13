import type { SkillId } from "./types";

// The concept map: the small ideas behind each skill. Progress, the gap map,
// the "I can" list and the concept cards that appear when someone gets stuck
// all run on these. Pure data: safe on client and server.

export type ConceptId =
  // judgment
  | "spot-made-up" | "check-sources" | "privacy" | "bias-fairness" | "when-not-ai" | "scam-spotting"
  // prompting
  | "context" | "role-audience" | "output-format" | "examples" | "constraints" | "iterate" | "tutor-mode"
  // everyday
  | "summarise-actions" | "rewrite-tone" | "extract-structure" | "plan-steps" | "compare-options"
  // automation
  | "trigger" | "data-mapping" | "conditions" | "human-check" | "error-handling" | "ai-step"
  // agents
  | "tools-permissions" | "guardrails" | "agent-loop" | "ask-before-acting"
  // building
  | "grounding" | "chunking" | "retrieval" | "say-idk" | "test-cases";

export interface Concept {
  id: ConceptId;
  skill: SkillId;
  name: string;
  /** Plain "I can ..." line for the progress list. */
  can: string;
  /** The idea in one sentence (concept card). */
  idea: string;
  /** A short before/after that shows the idea. */
  before: string;
  after: string;
}

export const CONCEPTS: Concept[] = [
  // ---- judgment
  { id: "spot-made-up", skill: "judgment", name: "Spotting made-up facts", can: "Spot an AI answer that sounds right but is made up",
    idea: "AI writes fluent text whether or not it knows the answer. Specific numbers, names and quotes are where made-up facts hide.",
    before: "\"Studies show 73% of teams…\" (no source)", after: "Ask: where is this from? If there is no source, treat it as a guess." },
  { id: "check-sources", skill: "judgment", name: "Checking sources", can: "Check an AI claim against its source before using it",
    idea: "A citation only helps if it exists and says what the answer claims. Open it and look.",
    before: "Pasting the answer straight into a report", after: "Clicking each source and matching the claim to the text" },
  { id: "privacy", skill: "judgment", name: "Keeping private things private", can: "Keep personal and company data out of AI tools that shouldn't see it",
    idea: "Anything you paste may be stored or seen by others. Remove names, numbers and secrets first.",
    before: "Pasting a customer's full record into a chat", after: "Replacing it with [Customer], [Order #] before asking" },
  { id: "bias-fairness", skill: "judgment", name: "Catching unfair answers", can: "Notice when an AI answer treats people unfairly",
    idea: "AI repeats patterns from its training data, including unfair ones. Check who an answer helps or leaves out.",
    before: "\"Pick the best candidate\" with names visible", after: "Judge against the role's criteria only, names hidden" },
  { id: "when-not-ai", skill: "judgment", name: "Knowing when not to use AI", can: "Decide when a task should stay with a person",
    idea: "High-stakes, personal or legally binding decisions need a person accountable, even if AI drafts.",
    before: "AI sends the refusal letter on its own", after: "AI drafts, a person checks and sends" },
  { id: "scam-spotting", skill: "judgment", name: "Spotting AI scams", can: "Spot AI-written scams and fake messages",
    idea: "Scams are now well written. Urgency, payment requests and changed contact details are the tell, not spelling.",
    before: "Trusting a perfectly written \"bank\" email", after: "Checking the sender and calling the number you already have" },
  // ---- prompting
  { id: "context", skill: "prompting", name: "Giving context", can: "Give AI the context it needs to do the job well",
    idea: "AI only knows what you tell it. The situation, the goal and the material matter more than clever wording.",
    before: "\"Write a reply\"", after: "\"Write a reply to this customer. Our policy: refunds within 30 days. Here's their email: …\"" },
  { id: "role-audience", skill: "prompting", name: "Role and audience", can: "Tell AI who it's writing as and who it's writing for",
    idea: "Naming the reader changes tone, length and words more than anything else.",
    before: "\"Explain this contract\"", after: "\"Explain this contract to a first-time renter in plain words\"" },
  { id: "output-format", skill: "prompting", name: "Asking for a format", can: "Get answers back in the exact shape I need",
    idea: "Say the shape: bullets, a table, JSON, three lines. AI follows formats well when asked.",
    before: "\"Summarise the meeting\"", after: "\"List action items as: - Owner: task (due date)\"" },
  { id: "examples", skill: "prompting", name: "Showing an example", can: "Show AI an example so it copies the pattern",
    idea: "One good example beats a paragraph of description. AI copies the pattern it sees.",
    before: "\"Make it sound like us\"", after: "\"Here is one reply we liked: … Write the next one like that\"" },
  { id: "constraints", skill: "prompting", name: "Setting limits", can: "Set limits so AI doesn't overdo or invent",
    idea: "Limits on length, scope and what not to do keep answers tight and honest.",
    before: "A 400-word answer to a yes/no question", after: "\"Under 80 words. Don't promise anything not in the policy.\"" },
  { id: "iterate", skill: "prompting", name: "Improving by testing", can: "Improve a prompt by testing it on several cases",
    idea: "A prompt that works once may fail on the next input. Try it on a few different cases and fix what breaks.",
    before: "Testing on the one easy example", after: "Testing on the easy, the messy and the odd case" },
  { id: "tutor-mode", skill: "prompting", name: "AI as a tutor", can: "Use AI to learn something instead of just getting the answer",
    idea: "Ask AI to question you, give hints and check your thinking. You learn more and keep your work your own.",
    before: "\"Solve question 4\"", after: "\"Don't give the answer. Ask me one question at a time until I get it.\"" },
  // ---- everyday
  { id: "summarise-actions", skill: "everyday", name: "Summaries that lead to action", can: "Turn long notes into decisions and next steps",
    idea: "A useful summary answers: what was decided, who does what, by when.",
    before: "A paragraph retelling the meeting", after: "Decisions · Actions with owners · Open questions" },
  { id: "rewrite-tone", skill: "everyday", name: "Rewriting for tone", can: "Rewrite a message for a different person or mood",
    idea: "The same facts land differently for a client, a boss or a friend. Name the tone you want.",
    before: "A blunt internal note sent to a client", after: "\"Rewrite this for a client: warm, clear, no jargon\"" },
  { id: "extract-structure", skill: "everyday", name: "Pulling out structure", can: "Pull clean data out of messy text",
    idea: "AI is good at turning text into fields: names, dates, amounts, ready for a sheet or another tool.",
    before: "Copying details from 40 emails by hand", after: "\"Return name, email, company as JSON\" for each" },
  { id: "plan-steps", skill: "everyday", name: "Planning in steps", can: "Use AI to break a goal into a realistic plan",
    idea: "Give the goal, the deadline and the limits. Ask for steps you can check off.",
    before: "\"Help me plan\"", after: "\"Plan my revision: exam in 3 weeks, 1 hour a day, weakest topic first\"" },
  { id: "compare-options", skill: "everyday", name: "Comparing options", can: "Use AI to compare options against what matters to me",
    idea: "Tell AI your criteria first, then ask for a side-by-side. Otherwise it picks criteria for you.",
    before: "\"Which laptop is best?\"", after: "\"Compare these 3 on battery, weight, price under $900\"" },
  // ---- automation
  { id: "trigger", skill: "automation", name: "Triggers", can: "Pick the event that should start an automation",
    idea: "Every automation starts with one event: a form sent, an email arriving, a time of day.",
    before: "Checking the inbox every hour", after: "\"When a new form entry arrives, run this\"" },
  { id: "data-mapping", skill: "automation", name: "Mapping data between apps", can: "Send the right data to the right field in another app",
    idea: "Each step needs to know which field goes where. Most broken automations are wrong mappings.",
    before: "The whole email body dumped into the Name column", after: "Name → Name, Email → Email, Company → Company" },
  { id: "conditions", skill: "automation", name: "Conditions", can: "Make an automation do different things in different cases",
    idea: "A filter or branch handles the cases that shouldn't follow the main path.",
    before: "Spam sign-ups added to the sheet", after: "\"Only if the email is valid, else send to review\"" },
  { id: "human-check", skill: "automation", name: "A person in the loop", can: "Put a person check where an automation could go wrong",
    idea: "Let the automation do the boring part and stop for a person where a mistake would be costly.",
    before: "Auto-sending AI replies to angry customers", after: "AI drafts, a person approves in one click" },
  { id: "error-handling", skill: "automation", name: "When a step fails", can: "Make an automation handle a failed step safely",
    idea: "Steps fail: an app is down, a field is empty. Decide what happens then, so nothing is silently lost.",
    before: "A missing email stops the whole run", after: "Missing email → post to #review and carry on" },
  { id: "ai-step", skill: "automation", name: "An AI step in a workflow", can: "Add an AI step that cleans, sorts or drafts inside an automation",
    idea: "AI inside a workflow turns messy input into clean fields or a draft the next step can use.",
    before: "\"jOHN smith, ACME inc\" copied as is", after: "AI step → \"John Smith\", \"Acme Inc\"" },
  // ---- agents
  { id: "tools-permissions", skill: "agents", name: "Tools and permissions", can: "Give an AI agent only the tools it needs",
    idea: "An agent can only do what its tools allow. Fewer tools, fewer ways to go wrong.",
    before: "Calendar, email, payments and files all switched on", after: "Calendar read + create invite only" },
  { id: "guardrails", skill: "agents", name: "Guardrails", can: "Set rules an AI agent must not break",
    idea: "Write the lines it must not cross: budgets, hours, who it may contact, what it must never send.",
    before: "\"Book the meeting\"", after: "\"Only 9–5 weekdays, never double-book, never invite outside the company\"" },
  { id: "agent-loop", skill: "agents", name: "How agents work", can: "Follow what an AI agent did step by step",
    idea: "An agent repeats: think, use a tool, look at the result, decide again. Reading its steps shows where it went wrong.",
    before: "\"It just did something weird\"", after: "\"Step 3: it read the wrong calendar\"" },
  { id: "ask-before-acting", skill: "agents", name: "Ask before acting", can: "Make an agent ask before it does something it can't undo",
    idea: "Sending, paying and deleting can't be undone. Make the agent confirm first.",
    before: "The agent emails the whole client list", after: "\"Show me the draft and wait for OK before sending\"" },
  // ---- building
  { id: "grounding", skill: "building", name: "Answering from your documents", can: "Make AI answer from my documents, not from memory",
    idea: "Give AI the source and tell it to answer only from it. This is how company assistants stay accurate.",
    before: "\"What's our leave policy?\" (AI guesses)", after: "\"Answer only from this handbook: …\"" },
  { id: "chunking", skill: "building", name: "Splitting documents well", can: "Split documents so the right part can be found",
    idea: "Documents are cut into pieces for searching. Pieces too small lose meaning; too big bury the answer.",
    before: "One giant chunk per handbook", after: "One chunk per section or topic" },
  { id: "retrieval", skill: "building", name: "Finding the right passages", can: "Tune how many passages an AI assistant reads",
    idea: "The assistant first finds the passages that look relevant. Too few misses facts; too many adds noise.",
    before: "Reading 1 passage and missing the exception", after: "Reading the top 3 and catching it" },
  { id: "say-idk", skill: "building", name: "Saying \"I don't know\"", can: "Make an AI assistant admit when the answer isn't there",
    idea: "A trustworthy assistant says \"that's not in the documents\" instead of guessing.",
    before: "A confident made-up answer", after: "\"The handbook doesn't cover this. Ask HR.\"" },
  { id: "test-cases", skill: "building", name: "Testing what you build", can: "Test an AI tool on tricky cases before others rely on it",
    idea: "Keep a short list of hard questions and re-run them whenever you change the prompt or the model.",
    before: "\"It worked when I tried it\"", after: "\"It passes all 8 test questions, including the tricky ones\"" },
];

export const CONCEPT_BY_ID: Record<ConceptId, Concept> = Object.fromEntries(CONCEPTS.map((c) => [c.id, c])) as Record<
  ConceptId,
  Concept
>;

export function conceptsForSkill(skill: SkillId): Concept[] {
  return CONCEPTS.filter((c) => c.skill === skill);
}
