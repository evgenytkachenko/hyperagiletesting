import {readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const domain="https://hyperagiletesting.com";
const escape=value=>String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
export function renderFeed(issues){
const items=[...issues].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).map(i=>{
const url=domain+"/newsletter#"+i.id;
return "<item><title>"+escape(i.title)+"</title><link>"+escape(url)+"</link><guid isPermaLink=\"true\">"+escape(url)+"</guid><pubDate>"+new Date(i.date+"T12:00:00Z").toUTCString()+"</pubDate><description>"+escape(i.summary)+"</description></item>";
});
return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Hyper-Agile Testing Digest</title><link>'+domain+'/newsletter</link><description>Free quality engineering field notes and exercises.</description><language>en-us</language><atom:link href="'+domain+'/feed.xml" rel="self" type="application/rss+xml"/>'+items.join("\n")+"</channel></rss>\n";
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
const issues=JSON.parse(await readFile(new URL("../src/app/newsletter/issues.json",import.meta.url),"utf8"));
await writeFile(new URL("../out/feed.xml",import.meta.url),renderFeed(issues));
}
