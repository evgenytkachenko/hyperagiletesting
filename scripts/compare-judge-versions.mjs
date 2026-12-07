import {constants,open} from "node:fs/promises";
import {compareOverlap,maxBytes,parseOverlap,reportMarkdown} from "../workshops/judge-drift/compare.mjs";
import {sample} from "../workshops/judge-drift/sample.mjs";

async function read(path) {
  const file=await open(path,constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info=await file.stat();
    if(!info.isFile() || info.size>maxBytes) throw Error("Choose an ordinary JSON file up to 96 KiB.");
    const bytes=Buffer.alloc(maxBytes+1);
    let offset=0;
    while(offset<bytes.length) {
      const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,null);
      if(!bytesRead) break;
      offset+=bytesRead;
    }
    if(offset>maxBytes) throw Error("Choose a JSON file up to 96 KiB.");
    return new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,offset));
  } finally {
    await file.close();
  }
}
try {
  const args=process.argv.slice(2);
  if(args.length!==1) throw Error("Usage: node scripts/compare-judge-versions.mjs --demo | --example | PAIRED.json");
  if(args[0]==="--example") {
    process.stdout.write(JSON.stringify(sample,null,2)+"\n");
  } else {
    const demo=args[0]==="--demo";
    const report=demo ? compareOverlap(sample) : parseOverlap(await read(args[0])).report;
    process.stdout.write(reportMarkdown(report,demo?"sample":"import"));
  }
} catch (err) {
  process.stderr.write("Could not compare judges: "+String(err.message).replace(/[\u0000-\u001f]+/g," ").slice(0,300)+"\n");
  process.exitCode=2;
}
