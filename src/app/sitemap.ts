import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import { referencePatterns } from "@/lib/inPractice";

export const dynamic = "force-static";

import skills from "./skills/catalog.json";

const routes = [
  "/academy",
  "/newsletter",
  "/skills",
  "/research",
  "/projects",
  ...skills.map(s => `/skills/${s.slug}`),
  "",
  "/book",
  "/practice",
  "/casebook",
  "/companion",
  "/companion/plan",
  "/companion/checkout",
  "/companion/challenge",
  "/companion/field-guide",
  "/companion/showcase",
  "/companion/eval-slices",
  "/companion/rehearsal",
  "/companion/ci-evidence-gate",
  "/companion/break-green-build",
  "/framework",
  "/quality-loop",
  "/courses",
  "/signals",
  "/labs",
  "/missions",
  "/missions/refund-review",
  "/missions/twenty-minute-release",
  "/missions/same-count-wrong-data",
  "/labs/trust-calendar",
  "/labs/vanishing-delivery",
  "/labs/retail/inventory",
  "/labs/retail/renewal",
  "/labs/retail/terminal",
  "/labs/retail/split-tender-return",
  "/tools",
  "/tools/release-workspace",
  "/tools/qe-simulator",
  "/tools/threshold-lab",
  "/tools/test-design-lab",
  "/tools/green-test-trap",
  "/tools/release-evidence-diff",
  "/tools/automation-strategy",
  "/tools/eval-evidence-handoff",
  "/tools/calendar-datasets",
  "/tools/eval-monitoring",
  "/tools/eval-project",
  "/tools/eval-workshop",
  "/tools/incident-room",
  "/tools/judge-drift",
  "/tools/maturity-assessment",
  "/tools/pos-recovery",
  "/tools/retry-evidence",
  "/tools/automation-economics",
  "/in-practice",
  ...referencePatterns.map((pattern) => `/in-practice/${pattern.slug}`),
  "/speaking",
  "/about",
  "/contact",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: route === "" ? `${siteConfig.domain}/` : `${siteConfig.domain}${route}`,
  }));
}
