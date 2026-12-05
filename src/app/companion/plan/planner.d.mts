export type ChangeType = "checkout" | "ai" | "database" | "own";
export type Reach = "internal" | "pilot" | "broad" | "unknown";
export type Impact = "minor" | "workflow" | "severe" | "unknown";
export type Recovery = "simple" | "coordinated" | "hard" | "unknown";
export interface PlannerInput {
  type: ChangeType;
  change: string;
  audience: string;
  reach: Reach | "";
  impact: Impact | "";
  recovery: Recovery | "";
  owner: string;
}
export interface Plan {
  change: string;
  audience: string;
  owner: string;
  depth: string;
  why: string;
  gaps: string[];
  checks: { title: string; evidence: string }[];
  reach: string;
  impact: string;
  recovery: string;
  rollout: string;
  pause: string;
  observe: string;
  tool: { href: string; label: string };
  chapters: string;
}
export const riskQuestions: {
  reach: Record<Reach, string>;
  impact: Record<Impact, string>;
  recovery: Record<Recovery, string>;
};
export const changeTypes: Record<ChangeType, { name: string }>;
export const checkoutExample: PlannerInput;
export function buildPlan(input: PlannerInput): Plan;
export function renderMarkdown(plan: Plan): string;
