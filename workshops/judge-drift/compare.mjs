export const maxBytes = 96 * 1024;
export const schemaVersion = "haq-judge-overlap-v1";
const token = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(value);
const label = value => value === "PASS" || value === "FAIL";
const own = (value, keys) => value !== null && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key=>Object.hasOwn(value,key));
const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
function judge(value) {
  return own(value, ["output","verdict"]) && text(value.output,2000) && label(value.verdict);
}

/** @typedef {{output:string,verdict:"PASS"|"FAIL"}} JudgeReply */
/** @typedef {{id:string,scenario:string,reference:"PASS"|"FAIL",critical:boolean,previous:JudgeReply,candidate:JudgeReply|null,state:"MISSING"|"OUTPUT_CHANGED"|"MATCHED",didFlip:boolean}} ComparedRow */
export function compareOverlap(data) {
  if (!own(data, ["schemaVersion","rubric","previousJudge","candidateJudge","cases"]) ||
      data.schemaVersion !== schemaVersion || ![data.rubric,data.previousJudge,data.candidateJudge].every(token) ||
      data.previousJudge === data.candidateJudge || !Array.isArray(data.cases) || !data.cases.length || data.cases.length > 100) {
    throw Error("Use the sample format with two distinct judge versions, one shared rubric, and 1–100 cases.");
  }
  const ids = new Set();
  /** @type {ComparedRow[]} */
  const rows = data.cases.map(row => {
    if (!own(row,["id","scenario","reference","critical","previous","candidate"]) || !token(row.id) || ids.has(row.id) ||
      !text(row.scenario,240) || !label(row.reference) || typeof row.critical !== "boolean" ||
      !judge(row.previous) || (row.candidate !== null && !judge(row.candidate))) {
      throw Error("A case has invalid fields, an invalid verdict, or a duplicate ID.");
    }
    ids.add(row.id);
    const state = row.candidate === null ? "MISSING" : row.previous.output !== row.candidate.output ? "OUTPUT_CHANGED" : "MATCHED";
    return {...row,state,didFlip:state === "MATCHED" && row.previous.verdict !== row.candidate?.verdict};
  });
  const matched = rows.filter(row=>row.state==="MATCHED");
  const count = (side) => {
    const verdict = row=>row[side]?.verdict;
    return {
      agreement: matched.filter(row=>verdict(row)===row.reference).length,
      approved: matched.filter(row=>verdict(row)==="PASS").length,
      falseApprovals: matched.filter(row=>verdict(row)==="PASS"&&row.reference==="FAIL").length,
      falseRejections: matched.filter(row=>verdict(row)==="FAIL"&&row.reference==="PASS").length,
      criticalFalseApprovals: matched.filter(row=>row.critical&&verdict(row)==="PASS"&&row.reference==="FAIL").length,
    };
  };
  const previous = count("previous");
  const candidate = count("candidate");
  const criticalNegative = matched.filter(row=>row.critical && row.reference==="FAIL").length;
  const flips = matched.filter(row=>row.didFlip).length;
  const harmful = matched.filter(row=>row.didFlip&&row.candidate?.verdict!==row.reference).length;
  const exclusions = rows.length-matched.length;
  const decision = candidate.criticalFalseApprovals ? "BLOCK" : exclusions || !criticalNegative ? "HOLD" : "REVIEW";
  return {rubric:data.rubric,previousJudge:data.previousJudge,candidateJudge:data.candidateJudge,previous,candidate,
    total:rows.length,matched:matched.length,criticalNegative,flips,harmful,exclusions,rows,decision};
}

export function parseOverlap(raw) {
  if (new TextEncoder().encode(raw).length > maxBytes) throw Error("Choose a JSON file up to 96 KiB.");
  let data;
  try { data = JSON.parse(raw); } catch { throw Error("The file is not valid JSON."); }
  return {data,report:compareOverlap(data)};
}

const meaning = {
  BLOCK:"Keep the current judge in place. A human-labeled critical failure was approved by the candidate judge.",
  HOLD:"Collect comparable evidence before making a decision. A pair is missing or changed, or there are no matched critical failures to test.",
  REVIEW:"No critical false approvals in the matched set. Review the other disagreements and confirm on fresh cases before making this judge a gate.",
};
export const decisionText = result => meaning[result.decision];
export const decisionTitle = {BLOCK:"Block the judge switch",HOLD:"Hold for comparable evidence",REVIEW:"Continue to human review"};

export function reportMarkdown(result, source) {
  const pct = value=>result.matched ? `${value}/${result.matched}` : "Not measured";
  return [
    "# Judge change review",
    "", `Source: ${source === "sample" ? "authored practice examples (no live model ran)" : "locally imported evidence (not independently verified)"}.`,
    `Rubric: ${result.rubric}. Previous: ${result.previousJudge}. Candidate: ${result.candidateJudge}.`,
    "", `Matched ${result.matched}/${result.total} fixed outputs. Excluded ${result.exclusions}. Matched critical negative cases: ${result.criticalNegative}.`,
    `- Agreement with the reference: ${pct(result.previous.agreement)} → ${pct(result.candidate.agreement)}.`,
    `- Judge approvals: ${pct(result.previous.approved)} → ${pct(result.candidate.approved)}.`,
    `- Decision changes: ${result.flips}; changes away from the reference: ${result.harmful}.`,
    `- Critical false approvals: ${result.previous.criticalFalseApprovals} → ${result.candidate.criticalFalseApprovals}.`,
    "", `**${decisionTitle[result.decision]}**. ${decisionText(result)}`,
    "", "## Investigate these cases",
    ...result.rows.filter(row=>row.didFlip||row.state!=="MATCHED"||row.critical&&row.reference==="FAIL"&&row.candidate?.verdict==="PASS").map(row=>
      row.state==="MATCHED" ? `- ${row.id}: reference ${row.reference}; ${row.previous.verdict} → ${row.candidate?.verdict}${row.critical?" (critical)":""}.`
        : `- ${row.id}: excluded (${row.state === "MISSING" ? "candidate grade missing" : "output changed"}).`),
    "", "This is a comparison of graders on supplied evidence, not an estimate of production assistant reliability.", "",
  ].join("\n");
}
