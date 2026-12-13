import { test, expect } from "vitest";
import { WORKFLOW_CHALLENGES } from "./content/workflow";
import { gradeWorkflow, type WorkflowLabConfig } from "./workflow";

const cfg = (slug: string) => WORKFLOW_CHALLENGES.find((c) => c.slug === slug)!.config as WorkflowLabConfig;

test("bills solution", () => {
  const g = gradeWorkflow(cfg("bills-with-approval"), {
    steps: [{ id: "invoice" }, { id: "filter", condition: { field: "invoice.needsReview", op: "equals", value: "no" } }, { id: "bills", when: "yes" }, { id: "approve", when: "no" }],
    mappings: { "bills.vendor": "invoice.vendor", "bills.amount": "invoice.amount", "bills.due": "invoice.due", "bills.invoice": "invoice.invoice", "approve.message": "invoice.reason" },
  });
  expect(g.stars).toBe(3);
});

test("onboarding solution", () => {
  const g = gradeWorkflow(cfg("client-onboarding"), {
    steps: [{ id: "tidy" }, { id: "filter", condition: { field: "tidy.emailValid", op: "equals", value: "yes" } }, { id: "crm", when: "yes" }, { id: "welcome", when: "yes" }, { id: "kickoff", when: "yes" }, { id: "review", when: "no" }],
    mappings: { "crm.name": "tidy.name", "crm.email": "tidy.email", "crm.company": "tidy.company", "crm.plan": "tidy.plan", "welcome.to": "tidy.email", "welcome.name": "tidy.name", "kickoff.title": "tidy.company", "kickoff.date": "tidy.kickoff", "kickoff.guest": "tidy.email", "review.message": "form.email" },
  });
  expect(g.stars).toBe(3);
});

test("naive bills fails hidden", () => {
  const g = gradeWorkflow(cfg("bills-with-approval"), {
    steps: [{ id: "invoice" }, { id: "bills" }],
    mappings: { "bills.vendor": "invoice.vendor", "bills.amount": "invoice.amount" },
  });
  expect(g.stars).toBeLessThan(2);
});
