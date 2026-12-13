# LearnAI V2: stop teaching AI, start giving people their week back

_Proposal, 13 Dec 2026. V1 keeps running; V2 is built beside it. Sources at the end._

## Five things the research says that most AI courses ignore

1. **People don't lack AI knowledge. They can't see how AI fits *their* work.**
   - The top reason non-users give is "it can't help with my work" (44%). Lack of training is only 11%.
   - Every course answers with generic exercises. Nobody starts from the learner's own task.
2. **Prompting tips expire. Judgment doesn't.**
   - 66% of developers are frustrated by AI output that is "almost right".
   - Models change every few months, so tips go stale. The skill that lasts is knowing when the output is wrong, which is what evals are.
   - Almost no course trains judgment directly.
3. **People save time and then nobody tells them what to do with it.**
   - 42% of regular users save a full workday or more each week.
   - Yet 66% get little or no guidance on using that time.
   - "Hours given back" is the number people and managers actually care about, and no learning product tracks it.
4. **Learners can't feel themselves improving.**
   - Active practice teaches more but *feels* like less (Deslauriers, PNAS 2019).
   - Learners only believe their gain when they see it measured against their own earlier work.
5. **Employers don't trust AI certificates. They trust seeing the work.**
   - AI skills with no certificate earn a 15% pay premium; certificates alone, 8%.
   - 52% of employers judge AI skill by tests or project work.
   - Skills-based hiring changed fewer than 1 in 700 hires: a credential alone doesn't open doors.

## The bet

**LearnAI V2 makes you measurably faster at your real work, and proves it.** Three ideas carry it:

### 1. Bring your own task (the front door)
- **The homepage asks one question: "What's eating your week?"** Type it ("answering the same customer emails") or pick one from your role.
- **In seconds you get three things:**
  - which AI skill solves it
  - a 5-minute challenge built from *your* task
  - a rough "≈2 h/week you could get back"
- **You leave the first session with something useful:** an email workflow you'll actually use tomorrow, not a quiz score.
- **Safety is taught from the start:** the box warns against pasting private data, which is itself lesson one.
- **The 3-question placement stays** for people who prefer it.

#### How "your job" scales to every job, and to people without one
- **Model the task, not the job.** O*NET describes about 900 occupations with the same 41 "work activities". The things AI actually helps with reduce to nine **moves**:
  - write and rewrite
  - summarise and understand
  - research and decide
  - plan
  - analyse numbers
  - create (slides, images)
  - reply and communicate
  - learn with a tutor
  - automate a repeated step
- **Each move has challenge templates with slots.** The AI fills the slots from what you typed: the teacher's essays, the job seeker's CV, the café owner's menu.
- **The rubric belongs to the move, not the job,** so grading stays consistent and level certificates stay comparable. Personal challenges are practice and portfolio material. Certificates still test standard challenges.
- **Life counts as much as work.** Personal use is 42% of Claude.ai conversations (Anthropic Economic Index, Mar 2026). The first question is therefore "Where do you want time back?", with these lenses:
  - **At work.**
  - **Studying.** Learning with AI without cheating: tutor mode, citing sources.
  - **Job hunting.** CV, mock interviews, and a portfolio that proves skill. The Stanford LinkedIn study found the biggest gains for the least employable learners.
  - **My own thing.** Side business or creator.
  - **Home, money and family.** Letters, bills, school forms, and checking health information. AI tasting doubles as scam- and fake-spotting.
- **For people without a job, hours back becomes wins,** e.g. "applications sent", "letters done", "a study plan made".
- **The existing `/for/<role>` pages become pre-filled lenses,** so SEO keeps working.

### 2. Judgment training ("AI tasting")
- Fast rounds where you are the grader. Two AI answers appear and you pick the better one, then tap the invented fact, the leaked customer email, the subtle bias.
- **It's like a wine tasting for AI output:** fun, quick and repeatable. It trains the one skill that survives every model change.
- **Each round compares you with an expert answer key,** so your "eye" gets a score that rises.

### 3. Your hours, proven
- **Hours-back ledger.** Every workflow you build and keep using adds the time it saves to your weekly total. This is the main progress number, not XP.
- **Ghost replay.** Your first attempt at a task is saved. At the end of a level you redo it blind, and see day one and today side by side, both scored. That makes the gain visible.
- **Public proof.** A portfolio page shows real workflows, judgment scores and hours back. Certificates link to that evidence and add to LinkedIn in one click.

## The sandboxes are where it happens

| Lab | What you do | Level |
|---|---|---|
| **AI tasting** | Grade AI output: pick the better answer, spot the fail. | 1+ |
| **Prompt Lab** | Run your prompt on visible and hidden cases and watch the checks go green or red. Knobs: system prompt, temperature, compare attempts. | 2–3 |
| **Workflow Lab** | Build trigger → AI → actions on pretend apps that visibly update. Broken data mapping lights up in red. Export to n8n or Zapier. | 4 |
| **Agent Lab** | Give an agent tools and watch its reasoning step by step. Fix loops and add guardrails. | 4–5 |
| **RAG Lab** | See which passages an answer came from; tune until it's grounded. | 5 |

**Every challenge follows the same loop:** try → automatic check → coach hint (never the answer) → retry → 1–3 stars → saved.

## Fun without gimmicks

- **Daily 5-minute "patch notes".** AI changes weekly. Each week's real change (a new model, a new tool feature) becomes a quick challenge.
  - The reason to come back is that the field keeps changing.
  - Every lesson shows a "fresh as of" date.
- **Streaks that forgive:** freezes, and milestones at 3, 7 and 30 days. **No leaderboards by default** (research shows they backfire).
- **The skill map grows only from evidence.** Six skills: Judgment, Prompting, Everyday work, Automation, Agents, Building.

## The growth flywheel nobody in AI education has

1. **A learner's workflow becomes a public page.** If they opt in, their finished workflow is published as a page like "AI workflow: grade 30 essays in 20 minutes (teachers)".
2. **Pages bring new learners.** Those pages rank in Google, and the existing `/for/teachers` pages fill with real community workflows.
3. **New learners fork them.** A new learner copies one into their own sandbox ("steal this workflow") and makes it theirs.
4. **Employers send challenge links.** A recruiter sends a candidate a free LearnAI challenge link as an AI-skills test. The result comes back with the candidate's work, and the candidate becomes a learner.
5. **Teams get an AI audit.** A company runs its team through "What's eating your week?". The manager gets a heat map of which team tasks AI can take over and who needs which lab. This leads into the existing partner form, and paid team plans later if wanted.

## How V2 lives with V1

- **Nothing breaks.** All V1 URLs, lessons, quizzes and certificates keep working, and old certificates still verify.
- **Lessons become prep for doing.** V1's 50 lessons become the "read" layer. Each one gets a "Do it in the lab" challenge, which replaces the self-check "I completed this" box where a lab exists.
- **New routes:**
  - `/start` (bring your task)
  - `/labs`
  - `/labs/[challenge]`
  - `/skills`
  - `/p/[handle]` (portfolio)
  - `/workflows/[slug]` (public gallery)
  - `/challenge/[token]` (employer test links)

## Phases

1. **Phase 1** (this branch):
   - Playful redesign across the whole site.
   - V2 homepage with "What's eating your week?".
   - AI tasting and Prompt Lab with real grading, about 12 challenges.
   - Skill map, hours-back ledger, portfolio page.
   - V1 pages restyled.
2. **Phase 2:**
   - Workflow Lab.
   - Ghost replay.
   - Public workflow gallery and forking.
   - Weekly patch-notes challenge.
   - Certificates linked to evidence.
3. **Phase 3:**
   - Agent and RAG labs.
   - Employer challenge links.
   - Team AI audit and manager view.

## Decisions for Robert

- **AI provider and budget.** Every lab run calls a model.
  - The code uses OpenAI today (`gpt-4o-mini` by default); a small Claude model also works.
  - Rough cost, to confirm against current prices: about 1 cent per attempt.
  - Needs per-learner daily limits and a hard monthly cap.
- **Accounts.** Portfolios, hours-back and the gallery need sign-in; the magic-link accounts already exist. Trying things stays open without signing in.
- **Testimonials.** "Maya R., Daniel K., Priya S.": real, or replace them with real certificates and workflows?
- **Screenshots.** They need a Cloudflare R2 home; LearnAI has none yet.

## Sources

- Gallup, "AI use at work" and "Manager support", 2025
- Pew Research, Feb and Oct 2025
- BCG, *AI at Work*, 2025 and June 2026 (n=11,749)
- McKinsey Global Institute, Nov 2025; McKinsey, *State of AI* 2025
- Lightcast, *Beyond the Buzz*, Jul 2025
- Microsoft, *Work Trend Index* 2025 and 2026
- Stack Overflow Developer Survey 2025
- LinkedIn survey via Fortune, Aug 2025
- WGU, *Workforce Decoded*, 2025
- RCP Magazine, Aug 2025
- HBS and Burning Glass Institute, 2024
- Athey & Palikot, Stanford RCT on LinkedIn credential sharing, 2024
- Koedinger et al., Learning@Scale 2015
- Deslauriers et al., PNAS 2019
- Duolingo blog, 2022; Lenny's Newsletter, 2022
- Hanus & Fox, *Computers & Education* 2015
- Ruzuku cohort study
- Reich & Ruipérez-Valiente, *Science* 2019
