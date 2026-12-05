export function matchingTerms<T extends {
  term: string; aliases: string; definition: string; example: string; ask: string; avoid: string; group: string;
}>(terms: readonly T[], query: string, group: string): T[];
