import { monitoringReport } from '../src/labs/eval-monitoring.mjs'

try {
  const args=process.argv.slice(2)
  if(args.length===1&&args[0]==='--help') console.log('Usage: node scripts/replay-eval-monitoring.mjs [0–3]')
  else if(args.length===0||args.length===1&&/^[0-3]$/.test(args[0])) console.log(JSON.stringify(monitoringReport(Number(args[0]??'0')),null,2))
  else throw Error('Choose a monitoring checkpoint from 0 to 3.')
} catch(error) { console.error(error.message);process.exitCode=2 }
