// Local-only search: every query token must appear somewhere in the entry.
function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/@/g, ' at ').replace(/\^/g, ' power ').replace(/[^a-z\d]+/g,' ').trim();
}

export function matchingTerms(terms, query, group) {
  const tokens = normalize(query.slice(0,120)).split(' ').filter(Boolean);
  return terms.filter(term => {
    if (group && term.group !== group) return false;
    const text = normalize([term.term,term.aliases,term.definition,term.example,term.ask,term.avoid].join(' '));
    return tokens.every(word => text.includes(word));
  });
}
