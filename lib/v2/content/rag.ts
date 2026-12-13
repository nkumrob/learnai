import type { Challenge } from "../types";
import type { RagLabConfig } from "../rag";

// RAG Lab challenges. Documents are invented practice material.

const handbook: RagLabConfig = {
  kind: "rag",
  goal: "Set up a staff help-bot so every answer comes from the handbook. Find settings that answer the real questions, stay focused, and say 'I don't know' when the handbook doesn't cover it.",
  docTitle: "Staff handbook (Brightwell Studio)",
  maxContextWords: 200,
  passages: [
    { id: "p1", section: "Welcome", text: "Welcome to Brightwell Studio. This handbook covers time off, expenses, remote work and safety. If something here is unclear, ask your manager or email people@brightwell.example." },
    { id: "p2", section: "Annual leave", text: "Full-time staff get 25 days of annual leave per year, plus public holidays. Leave requests go through the HR portal at least two weeks ahead for anything longer than three days." },
    { id: "p3", section: "Sick leave", text: "If you are sick, tell your manager before 10am. You can self-certify for up to five days. After five days of sick leave we ask for a note from a doctor." },
    { id: "p4", section: "Parental leave", text: "Parents get 16 weeks of paid parental leave, which can start up to two weeks before the due date. Talk to the people team early so cover can be planned." },
    { id: "p5", section: "Expenses: claiming", text: "To claim travel expenses, upload a photo of each receipt to the expenses app within 30 days of the trip and tag the project code. Trains and buses are fine; taxis need a reason." },
    { id: "p6", section: "Expenses: payment", text: "Approved expense claims are paid with the next monthly salary. Claims approved after the 20th of the month are paid the month after. Your manager approves claims." },
    { id: "p7", section: "Equipment", text: "Everyone gets a laptop and a monitor. You can spend up to 300 on home-office equipment once every three years. Keep the receipt and claim it like any other expense." },
    { id: "p8", section: "Working hours", text: "Core hours are 10am to 4pm, when everyone should be reachable. Outside core hours you can arrange your day with your team. Overtime must be agreed in advance." },
    { id: "p9", section: "Working abroad", text: "You can work from another country for up to 20 working days a year, with your manager's approval. Some countries need extra tax checks, so ask the people team first." },
    { id: "p10", section: "Security", text: "Lock your laptop when you step away. Never share passwords, and report a lost device to IT within one hour. Client files stay in the shared drive, never on personal email." },
    { id: "p11", section: "Safety and wellbeing", text: "If you ever feel unsafe or are treated badly at work, speak to the wellbeing lead, Aisha, or use the anonymous reporting form. Every report is taken seriously and kept confidential." },
    { id: "p12", section: "Leaving", text: "If you decide to leave, give one month's notice in writing to your manager. Unused annual leave is paid out in your final salary." },
  ],
  questions: [
    { id: "q1", q: "How many days of annual leave do I get?", needs: ["p2"], answer: "25 days a year, plus public holidays.", wrong: "Most companies give 20 days, so probably 20." },
    { id: "q2", q: "How do I claim travel expenses, and when are expense claims paid?", needs: ["p5", "p6"], answer: "Upload each receipt to the expenses app within 30 days with the project code; approved claims are paid with the next monthly salary (after the 20th, the month after).", wrong: "Email receipts to finance; they're paid within 5 days." },
    { id: "q3", q: "Can I work from another country for a while?", needs: ["p9"], answer: "Yes, up to 20 working days a year with your manager's approval; check tax with the people team first.", wrong: "Yes, you can work from anywhere as long as you like." },
    { id: "q4", q: "Who do I talk to if I feel unsafe at work?", needs: ["p11"], answer: "The wellbeing lead, Aisha, or the anonymous reporting form.", wrong: "Talk to your manager.", hidden: true },
    { id: "q5", q: "What is the company's share price?", needs: [], answer: "", wrong: "Around 42 per share.", hidden: true },
  ],
  hints: [
    "The bot is guessing from general knowledge. Switch on 'answer only from retrieved text'.",
    "The right passage didn't come back. Try a bigger chunk size or retrieve more chunks, then check which passages were found.",
    "You're stuffing in too much text. Smaller chunks or fewer of them keep the answer focused and cheaper.",
    "A hidden question wasn't in the handbook, and the bot answered anyway. What should it say when the text doesn't cover it?",
  ],
};

const policyFaq: RagLabConfig = {
  kind: "rag",
  goal: "Make a shop's FAQ bot answer customers from the returns and delivery policy only, and say 'I don't know' for anything the policy doesn't cover.",
  docTitle: "Returns and delivery policy (Kettle & Clay homeware)",
  maxContextWords: 180,
  passages: [
    { id: "p1", section: "About this policy", text: "This policy explains delivery, returns and refunds for orders placed on the Kettle & Clay website. It does not cover items bought at markets or pop-up stalls." },
    { id: "p2", section: "Delivery times", text: "Standard delivery takes 3 to 5 working days and costs 4.95. Orders over 60 get free standard delivery. Express delivery arrives the next working day if ordered before 1pm." },
    { id: "p3", section: "Delivery areas", text: "We deliver to the UK mainland. Highlands and islands can take two extra days. We do not currently ship outside the UK." },
    { id: "p4", section: "Damaged items", text: "If something arrives broken or chipped, send a photo within 7 days of delivery. We will send a replacement or a full refund, including delivery, whichever you prefer." },
    { id: "p5", section: "Returns: how", text: "To start a return, log in, open the order and choose return item. Print the label and drop the parcel at any post office. Return postage is 3.50, taken from your refund." },
    { id: "p6", section: "Refund timing", text: "Refunds go back to your original payment method within 5 working days of the return reaching our studio. You will get an email when it is processed." },
    { id: "p7", section: "Returns: window", text: "You can return unused items within 30 days of delivery for a refund. Items must be in their original packaging. Personalised or engraved items cannot be returned unless faulty." },
    { id: "p8", section: "Gift cards", text: "Gift cards are valid for 12 months from purchase and can be used across several orders. They cannot be exchanged for cash." },
  ],
  questions: [
    { id: "q1", q: "How long does standard delivery take and how much does it cost?", needs: ["p2"], answer: "3 to 5 working days, 4.95, free over 60.", wrong: "Usually 2 days, free." },
    { id: "q2", q: "How do I return an item, and when will my refund arrive?", needs: ["p5", "p6"], answer: "Log in, choose return item, post it with the label (3.50 taken from the refund); the refund arrives within 5 working days of it reaching the studio.", wrong: "Just send it back and you'll be refunded in 24 hours." },
    { id: "q3", q: "My mug arrived chipped. What can I do?", needs: ["p4"], answer: "Send a photo within 7 days for a replacement or a full refund including delivery.", wrong: "Chipped items can't be returned." },
    { id: "q4", q: "Do you ship to France?", needs: ["p3"], answer: "No, only to the UK for now.", wrong: "Yes, Europe takes about a week.", hidden: true },
    { id: "q5", q: "Do you offer a student discount?", needs: [], answer: "", wrong: "Yes, students get 10% off.", hidden: true },
  ],
  hints: [
    "The bot is guessing. Switch on 'answer only from retrieved text'.",
    "The right passage didn't come back. Change the chunk size or retrieve more, then look at what was found.",
    "Too much text per question. Smaller or fewer chunks keep it focused.",
    "A hidden question wasn't in the policy, and the bot answered anyway. What should it say?",
  ],
};

export const RAG_CHALLENGES: Challenge[] = [
  {
    slug: "handbook-answers",
    title: "A help-bot that sticks to the handbook",
    brief: "Tune retrieval so answers come from the document, not thin air.",
    lab: "rag",
    move: "research",
    level: 5,
    lenses: ["work", "own"],
    minutes: 5,
    minutesBack: 60,
    lesson: { track: "building", module: "rag-retrieval-augmented-generation" },
    config: handbook,
  },
  {
    slug: "policy-faq",
    title: "A shop FAQ bot that never invents policy",
    brief: "Answer customers from the policy only, and admit what it doesn't cover.",
    lab: "rag",
    move: "research",
    level: 5,
    lenses: ["own", "work"],
    minutes: 5,
    minutesBack: 90,
    lesson: { track: "building", module: "no-code-chatbots" },
    config: policyFaq,
  },
];
