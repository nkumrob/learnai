import type { AppId } from "../AppWindow";
import type { FilterOp, WfApp, WfStepDef } from "@/lib/v2/workflow";

/** Which generic app window a workflow step belongs to. */
export const WF_APP: Record<WfApp, AppId> = {
  form: "form",
  inbox: "mail",
  ai: "assistant",
  filter: "flow",
  sheet: "sheets",
  slack: "chat",
  email: "mail",
  crm: "crm",
  calendar: "calendar",
};

/** Picker groups, in the order people think about them. */
export const PICKER_GROUPS: { name: string; apps: WfApp[] }[] = [
  { name: "AI", apps: ["ai"] },
  { name: "Logic", apps: ["filter"] },
  { name: "Sheets", apps: ["sheet"] },
  { name: "Team Chat", apps: ["slack"] },
  { name: "Mail", apps: ["email"] },
  { name: "Clients", apps: ["crm"] },
  { name: "Calendar", apps: ["calendar"] },
];

export const OPS: { id: FilterOp; label: string }[] = [
  { id: "equals", label: "equals" },
  { id: "not_equals", label: "does not equal" },
  { id: "contains", label: "contains" },
  { id: "is_empty", label: "is empty" },
  { id: "not_empty", label: "is not empty" },
];

/** "clean.email" -> "AI: clean up fields › email" style label. */
export function fieldLabel(token: string, defs: WfStepDef[], trigger: WfStepDef): string {
  const [src, field] = token.split(".");
  const def = src === trigger.id ? trigger : defs.find((d) => d.id === src);
  const from = def ? (def.kind === "trigger" ? "Trigger" : def.label.replace(/^AI: /, "AI ")) : src;
  return `${from} › ${field}`;
}

export function kindLabel(def: WfStepDef): string {
  if (def.kind === "trigger") return "Trigger";
  if (def.kind === "ai") return "AI step";
  if (def.kind === "filter") return "Logic";
  return "Action";
}
