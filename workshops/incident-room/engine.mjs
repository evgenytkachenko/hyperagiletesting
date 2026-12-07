import { incidents, inspectionBudget } from "./cases.mjs";

export function openIncident(id) {
  const incident = incidents.find((item) => item.id === id);
  if (!incident) throw new RangeError("Unknown incident.");
  return incident;
}

export function inspect(incidentId, selected, probeId) {
  const incident = openIncident(incidentId);
  if (
    !Array.isArray(selected) ||
    selected.length > inspectionBudget ||
    new Set(selected).size !== selected.length ||
    selected.some((id) => !incident.probes.some((probe) => probe.id === id))
  ) throw new RangeError("Invalid inspection history.");
  if (!incident.probes.some((probe) => probe.id === probeId)) throw new RangeError("Unknown evidence source.");
  if (selected.includes(probeId) || selected.length >= inspectionBudget) return selected;
  return [...selected, probeId];
}

/** @param {string} incidentId @param {string[]} selected @param {string} actionId */
export function reviewDecision(incidentId, selected, actionId) {
  const incident = openIncident(incidentId);
  const action = incident.actions.find((item) => item.id === actionId);
  if (!action) throw new RangeError("Unknown response.");
  inspect(incidentId, selected, incident.probes[0].id); // Enforce the same inspection contract.
  if (selected.length === 0) throw new RangeError("Inspect at least one source before committing.");
  const missing = incident.required.filter((id) => !selected.includes(id));
  const complete = missing.length === 0;
  const assessment = actionId === "contain"
    ? complete ? "Containment supported" : "Cautious action, evidence incomplete"
    : actionId === "hold" ? "Exposure is still open" : "Expansion not supported";
  return { incident, selected: selected.slice(), action, missing, complete, assessment };
}

export function decisionMarkdown(result) {
  const { incident, action, selected, assessment, complete, missing } = result;
  return [
    "# Incident Room · Response brief",
    "",
    "**Practice scenario.** Authored evidence; no production data or live systems.",
    "",
    "## " + incident.title,
    "",
    incident.alert,
    "",
    "**Required behavior:** " + incident.invariant,
    "",
    "## Decision",
    "",
    action.label,
    "",
    "**Debrief:** " + assessment + ". " + action.feedback,
    "",
    "## Evidence opened",
    "",
    ...selected.map((id) => {
      const probe = incident.probes.find((item) => item.id === id);
      return "- **" + probe.label + ":** " + probe.observation;
    }),
    "",
    complete ? "Both findings specified for this exercise were inspected." : "Not inspected: " + missing.map((id) => incident.probes.find((p) => p.id === id).label).join("; ") + ".",
    "",
    "## Verify before recovery",
    "",
    incident.followup,
    "",
    "**What remains unknown:** " + incident.limitation,
    "",
    "## Use this in your own tabletop",
    "",
    "1. State the behavior that must hold, and who can be affected.",
    "2. List the evidence you inspected. Separate observed facts from assumptions.",
    "3. Name the temporary action, its owner and when to recheck it.",
    "4. Write a release test or production signal that would catch the next occurrence.",
    "",
  ].join("\n");
}
