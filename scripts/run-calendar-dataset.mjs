import { constants, openSync, fstatSync, readSync, closeSync } from 'node:fs'
import { importDataset, maxBytes, runDataset, sampleDataset, serializeDataset } from '../src/labs/dataset-studio.mjs'

function readLimited(file) {
  const fd=openSync(file,constants.O_RDONLY|constants.O_NONBLOCK)
  try {
    const stat=fstatSync(fd)
    if(!stat.isFile()||stat.size>maxBytes) throw Error('Use a regular dataset file no larger than 64 KiB.')
    const bytes=Buffer.alloc(maxBytes+1)
    let n=0
    while(n<bytes.length) {
      const count=readSync(fd,bytes,n,bytes.length-n,null)
      if(!count) break
      n+=count
    }
    if(n>maxBytes) throw Error('Dataset exceeds 64 KiB.')
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n))
  }finally{closeSync(fd)}
}

try {
  const [command,file,...extra]=process.argv.slice(2)
  if(command==='--example'&&!file) process.stdout.write(serializeDataset(sampleDataset()))
  else if(command==='--help'&&!file) console.log('Usage: node scripts/run-calendar-dataset.mjs --example | --run dataset.json')
  else if(command==='--run'&&file&&!extra.length) {
    const report=runDataset(importDataset(readLimited(file)))
    console.log(JSON.stringify(report,null,2))
    process.exitCode=report.gate==='BLOCKED'||!report.cases.some(x=>x.admission==='scored')?2:report.cases.some(x=>x.status==='FAIL'||x.status==='INCONCLUSIVE')?1:0
  } else throw Error('Use --help for commands.')
} catch(error) { console.error(error.message); process.exitCode=2 }
