import { gate } from "../ci-evidence-gate/gate.mjs";
import { candidate, now, options, policy } from "../ci-evidence-gate/demo.mjs";

export const checks = [
  {id:"smoke",name:"Reserve an available item",detail:"One shopper submits one request. Check that they get a confirmation."},
  {id:"last-unit",name:"Two shoppers race for one item",detail:"Start both requests from the same stock snapshot. Check the saved reservations and inventory."},
  {id:"lost-response",name:"Retry after the first response is lost",detail:"Retry the same request and inspect the saved reservation and stock, not just the reply."},
  {id:"revision",name:"Match CI evidence to the candidate build",detail:"Ask the CI Evidence Gate whether both required results belong to this run and build."},
];

const faults = [
  {id:"race",title:"Two people reserve the last item",effect:"Both callers read the last unit before either reservation is saved.",next:"Check committed inventory after two overlapping reservations."},
  {id:"retry",title:"A lost reply produces another reservation",effect:"The first request commits, its reply disappears, and the same request is submitted again.",next:"Drop the first acknowledgment and check that the retry returns the original reservation without decrementing stock again."},
  {id:"wrong-build",title:"A green check belongs to the previous build",effect:"The retry report still says pass. Only its revision points to an older candidate.",next:"Require evidence for the revision, run and environment you actually plan to release."},
];

function simulatedReservations(variant, scenario) {
  const initial = scenario === "retry" ? 2 : 1;
  let remaining = initial;
  const records = [];
  const trace = [];
  const observedAtStart = remaining;

  function submit(key, {parallel=false, dropReply=false} = {}) {
    const existing = records.find(r=>r.key===key);
    if (existing && variant !== "retry") {
      trace.push("Retry returned " + existing.id + "; stock stayed at " + remaining + ".");
      return existing.id;
    }
    const available = parallel && variant === "race" ? observedAtStart : remaining;
    if (available < 1) {
      trace.push("Reservation refused; no stock remained.");
      return null;
    }
    remaining--;
    const id = "reservation-" + (records.length+1);
    records.push({id,key});
    trace.push("Saved " + id + "; stock is " + remaining + "." + (dropReply ? " The response was lost after commit." : ""));
    return dropReply ? null : id;
  }

  let returned;
  if (scenario === "race") {
    submit("shopper-a",{parallel:true});
    returned = submit("shopper-b",{parallel:true});
  } else if (scenario === "retry") {
    submit("shopper-a",{dropReply:true});
    returned = submit("shopper-a");
  } else returned = submit("shopper-a");

  return {records,remaining,returned,trace};
}

export function runCheck(check, variant) {
  if (!checks.some(x=>x.id===check) || !["control",...faults.map(x=>x.id)].includes(variant)) {
    throw new TypeError("Unknown check or build");
  }
  if (check === "revision") {
    const rows = options.find(o=>o.id===(variant==="wrong-build"?"wrong-build":"complete")).rows;
    const result = gate(policy,candidate,rows,now);
    const retry = rows.find(r=>r.id==="lost-response-retry");
    return {
      passes:result.state==="PASS", expected:"Two current, matching checks pass.",
      observed:"Retry report: " + retry.status.toUpperCase() + " on " + retry.revision.slice(0,8) + "; candidate: " + candidate.revision.slice(0,8) + ".",
      trace:result.checks.map(c=>c.id+": "+c.message+"."),
    };
  }
  const sample = simulatedReservations(variant, {smoke:"smoke","last-unit":"race","lost-response":"retry"}[check]);
  const {records,remaining,returned,trace} = sample;
  const observed = records.length+" saved; stock "+remaining+"; last reply "+(returned??"no confirmation")+".";
  if (check==="smoke") return {passes:!!returned,expected:"A single request returns a confirmation.",observed,trace};
  if (check==="last-unit") return {passes:records.length===1&&remaining===0&&!returned,expected:"One saved reservation, zero stock, second request refused.",observed,trace};
  return {passes:records.length===1&&remaining===1&&returned===records[0].id,expected:"One saved reservation, one unit left, retry returns the original ID.",observed,trace};
}

/** @param {string[]} selected */
export function runSuite(selected) {
  if (!Array.isArray(selected) || !selected.length || new Set(selected).size!==selected.length ||
      !selected.every(id=>checks.some(x=>x.id===id))) throw new TypeError("Select valid, unique checks");
  const evaluate = (variant) => selected.map(id=>({id,...runCheck(id,variant)}));
  const control=evaluate("control");
  const outcomes=faults.map(f=>{
    const results=evaluate(f.id);
    return {...f,results,caught:results.some(r=>!r.passes)};
  });
  return {edition:"pickup-01",selected:[...selected],control,outcomes,caught:outcomes.filter(x=>x.caught).length};
}
