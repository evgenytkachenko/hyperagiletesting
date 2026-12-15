const MAX_BYTES = 4 * 1024 * 1024;
const DAY = 86_400_000;
const KEEP = 3;
const origins = { api: "https://api.github.com", web: "https://github.com" };

export function normalize(releases, source, now) {
  if (!Array.isArray(releases) || !Number.isFinite(now)) throw new Error("Invalid upstream release response");
  const allowed = new URL(`/${source.repo}/releases/tag/`, origins.web);
  const rows = [];
  for (const item of releases) {
    if (!item || item.draft !== false || item.prerelease !== false) continue;
    if (typeof item.tag_name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9.+_/-]{0,76}$/.test(item.tag_name)) continue;
    if (source.tagPrefix === "version" && !/^v?\d+\.\d+\.\d+(?:\+[A-Za-z0-9.-]+)?$/.test(item.tag_name)) continue;
    if (typeof item.published_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(item.published_at)) continue;
    const date = Date.parse(item.published_at);
    if (!Number.isFinite(date) || date > now+DAY || new Date(date).toISOString().replace(".000","") !== item.published_at) continue;
    let url;
    try { url = new URL(item.html_url); } catch { continue; }
    if (url.origin !== allowed.origin || url.username || url.password || url.search || url.hash || !url.pathname.startsWith(allowed.pathname)) continue;
    let tag;
    try { tag = decodeURIComponent(url.pathname.slice(allowed.pathname.length)); } catch { continue; }
    if (tag !== item.tag_name || tag.split("/").some(part => !part || part === "." || part === "..")) continue;
    rows.push({ repo: source.repo, version: tag, published: item.published_at, url: url.href });
  }
  rows.sort((a,b) => b.published.localeCompare(a.published) || a.version.localeCompare(b.version));
  const seen = new Set();
  return rows.filter(row=>!seen.has(row.version) && seen.add(row.version)).slice(0,KEEP);
}

async function readBody(response) {
  if (!response.body || !response.headers.get("content-type")?.includes("json")) throw new Error("Expected a JSON response");
  if (Number(response.headers.get("content-length")) > MAX_BYTES) { await response.body.cancel(); throw new Error("Response too large"); }
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { await reader.cancel(); throw new Error("Response too large"); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { reader.releaseLock(); }
}

export async function refresh(sources, {request=fetch, clock=Date.now, token} = {}) {
  const now = clock();
  const bundles = await Promise.all(sources.map(async source => {
    if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(source.repo)) throw new Error("Invalid source repository");
    try {
      const endpoint = new URL(`/repos/${source.repo}/releases?per_page=12`, origins.api);
      const response = await request(endpoint,{
        headers:{Accept:"application/vnd.github+json","User-Agent":"HyperAgileTesting-QualitySignals",...(token?{Authorization:`Bearer ${token}`}:{})},
        redirect:"error", signal:AbortSignal.timeout(12000)
      });
      if (!response.ok) { await response.body?.cancel(); throw new Error(`HTTP ${response.status}`); }
      const rows = normalize(await readBody(response), source, now);
      if (!rows.length) throw new Error("No valid stable releases");
      return rows;
    } catch(error) { throw new Error(`${source.repo}: ${error.message}`); }
  }));
  const entries = bundles.flat().sort((a,b)=>b.published.localeCompare(a.published)||a.repo.localeCompare(b.repo)||a.version.localeCompare(b.version));
  return { checkedAt:new Date(now).toISOString(), entries };
}

const xml = value => String(value).replace(/[<>&"']/g, char => ({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"})[char]);

export function makeRss(snapshot, sources, domain="https://hyperagiletesting.com") {
  const names = new Map(sources.map(s=>[s.repo,s]));
  const items = snapshot.entries.map(entry => {
    const s = names.get(entry.repo);
    return `<item><title>${xml(s.name+" "+entry.version)}</title><link>${xml(entry.url)}</link><guid isPermaLink="true">${xml(entry.url)}</guid><pubDate>${new Date(entry.published).toUTCString()}</pubDate><category>${xml(s.topic)}</category><description>${xml("Suggested upgrade check: "+s.check)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Quality Signals | Hyper-Agile Testing</title><link>${domain}/signals</link><atom:link href="${domain}/signals.xml" rel="self" type="application/rss+xml"/><description>Official release links for testing and AI evaluation tools, with a practical verification check.</description><lastBuildDate>${new Date(snapshot.checkedAt).toUTCString()}</lastBuildDate>${items.join("")}</channel></rss>\n`;
}
