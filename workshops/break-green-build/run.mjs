import { checks, runSuite } from "./challenge.mjs";
const args = process.argv.slice(2);
try {
  const run=runSuite(args.length===1&&args[0]==="--all"?checks.map(c=>c.id):args.length?args:["smoke"]);
  console.log(JSON.stringify(run,null,2));
} catch (e) {
  console.error(e.message + ". Use --all or select smoke, last-unit, lost-response, revision.");
  process.exitCode=2;
}
