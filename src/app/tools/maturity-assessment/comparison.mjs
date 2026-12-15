import {assess, questions, rubricVersion, evidenceLimit} from "./assessment.mjs";

// Validate both imports consistently. Do not trust calculated scores in an exported report.
export function parseReport(raw) {
  if (typeof raw !== "string" || raw.length > 40_000) throw new Error("Invalid report size");
  const data = JSON.parse(raw);
  if (data?.version !== rubricVersion || !data.answers || typeof data.answers !== "object" || Array.isArray(data.answers)) throw new Error("Unsupported report");
  const known = new Set(questions.map(q => q.id));
  for (const [id, a] of Object.entries(data.answers)) {
    if (!known.has(id) || !a || typeof a !== "object" || Array.isArray(a) ||
        !(a.level === null || Number.isInteger(a.level) && a.level >= 0 && a.level <= 3) ||
        typeof a.evidence !== "string" || a.evidence.length > evidenceLimit) throw new Error("Invalid answer");
  }
  return Object.fromEntries(Object.entries(data.answers).map(([id,a])=>[id,{level:a.level,evidence:a.evidence}]));
}

export function compareAssessments(baseline, current) {
  const before = assess(baseline).rows;
  const after = assess(current).rows;
  const rows = after.map((q,i) => {
    const previous = before[i].level;
    const delta = previous === null || q.level === null ? null : q.level - previous;
    return {id:q.id,prompt:q.prompt,weight:q.weight,before:previous,after:q.level,delta};
  });
  const comparable = rows.filter(q=>q.delta !== null);
  const possible = comparable.reduce((n,q)=>n+3*q.weight,0);
  const beforePoints = comparable.reduce((n,q)=>n+q.before*q.weight,0);
  const afterPoints = comparable.reduce((n,q)=>n+q.after*q.weight,0);
  return {rows,comparable:comparable.length,total:rows.length,
    improved:comparable.filter(q=>q.delta>0).length,
    declined:comparable.filter(q=>q.delta<0).length,
    unchanged:comparable.filter(q=>q.delta===0).length,
    deltaPoints:possible ? (afterPoints-beforePoints)/possible*100 : null};
}
