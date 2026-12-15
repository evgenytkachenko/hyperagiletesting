// Each row represents an initial execution, optionally followed by one retry.
// Counts are mutually exclusive. Multiple retries are not modeled.
export const example = [
 {test:"checkout receipt",passed:90,recovered:8,repeated:1,unretried:1},
 {test:"inventory refresh",passed:97,recovered:1,repeated:0,unretried:2},
 {test:"refund authorization",passed:94,recovered:0,repeated:6,unretried:0},
 {test:"new payment flow",passed:0,recovered:0,repeated:0,unretried:0}
];
const keys=["passed","recovered","repeated","unretried"];
export function analyze(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>500)throw Error("Supply 1–500 test rows.");
 const seen=new Set();
 return rows.map(row=>{
  if(!row||typeof row.test!=="string"||!row.test.trim()||row.test.length>200||seen.has(row.test.trim()))throw Error("Each row needs a unique nonempty test name (maximum 200 characters).");
  seen.add(row.test.trim());
  if(keys.some(k=>!Number.isSafeInteger(row[k])||row[k]<0||row[k]>1000000))throw Error("Counts must be whole numbers from 0 to 1,000,000.");
  const {passed,recovered,repeated,unretried}=row;
  const failures=recovered+repeated+unretried, retried=recovered+repeated, total=passed+failures;
  const ratio=(n,d)=>d?n/d:null;
  return {test:row.test.trim(),passed,recovered,repeated,unretried,total,failures,retried,
   firstFailureRate:ratio(failures,total),retryCoverage:ratio(retried,failures),
   recoveryAmongRetried:ratio(recovered,retried),observedRecoveredRate:ratio(recovered,total),
   unresolvedFailures:repeated+unretried,
   nextCheck:!total?"Gather initial execution evidence":recovered?"Compare the failed and recovered attempts: revision, environment, input, timing and assertion":repeated?"Investigate repeat failures; do not label them flaky without evidence":unretried?"Review unretried failures before interpreting retry behavior":"No initial failures observed; continue monitoring"};
 });
}
