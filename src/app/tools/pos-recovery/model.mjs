// Synthetic single-sale recovery model. Each effect is atomic in this model;
// actual terminals have more failure modes and independently durable systems.
export const checkpoints = ["payment", "order", "inventory", "receipt"];
export const policies = ["resume", "restart"];
export function simulate({checkpoint, policy}) {
  if (!checkpoints.includes(checkpoint) || !policies.includes(policy)) throw new Error("Unsupported scenario");
  const effects = {payment:0, order:0, inventory:0, receipt:0};
  const trace = [];
  const durable = new Set();
  function apply(stage, phase, record = true) {
    if (policy === "resume" && phase === "recovery" && effects[stage] > 0) {
      trace.push({phase, stage, outcome:"Existing effect reconciled by stable transaction ID", ...effects});
    } else {
      effects[stage]++;
      trace.push({phase, stage, outcome:"Effect applied", ...effects});
    }
    if (record) durable.add(stage);
  }
  for (const stage of checkpoints) {
    apply(stage,"initial",stage !== checkpoint);
    if (stage === checkpoint) break;
  }
  const interrupted = {...effects};
  const journalAtCrash = [...durable];
  trace.push({phase:"interruption",stage:checkpoint,outcome:"Effect occurred; local acknowledgement lost",...effects});
  for (const stage of checkpoints) {
    if (policy === "resume" && durable.has(stage)) {
      trace.push({phase:"recovery",stage,outcome:"Durable journal entry already complete",...effects});
      continue;
    }
    apply(stage,"recovery");
  }
  const checks = checkpoints.map(stage=>({stage,expected:1,observed:effects[stage],pass:effects[stage]===1}));
  return {scenario:{checkpoint,policy},interrupted,journalAtCrash,effects:{...effects},trace,checks,pass:checks.every(c=>c.pass)};
}
