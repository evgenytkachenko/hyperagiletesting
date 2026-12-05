export const candidate = {revision:"0123456789abcdef0123456789abcdef01234567",run:"184-1",environment:"staging"};
export const now = "2026-12-05T18:00:00Z";
export const policy = {maxMinutes:30, checks:[{id:"inventory-race",producer:"contract-tests"},{id:"lost-response-retry",producer:"fault-tests"}]};
const row = (expected) => ({...candidate,...expected,completedAt:"2026-12-05T17:55:00Z",status:"pass"});
const base = policy.checks.map(row);
export const options = [
  {id:"wrong-build",label:"Green retry check from the prior build",rows:[base[0],{...base[1],revision:"fedcba9876543210fedcba9876543210fedcba98"}]},
  {id:"skipped",label:"Current retry check was skipped",rows:[base[0],{...base[1],status:"skipped"}]},
  {id:"failure",label:"Current retry check found a duplicate",rows:[base[0],{...base[1],status:"fail"}]},
  {id:"complete",label:"Both current checks passed",rows:base},
];
