/// The search itself: which entries match a query, and which come first.

/// A row of assets/search.js: kind, whole name, address from the root of the site, summary.
export type Row = [kind: string, name: string, href: string, summary: string];

export type Entry = {
  kind: string;
  name: string;
  href: string;
  summary: string;
  lower: string;
  /// Where the last part of the name starts: `get` in `bxum.Router.get`.
  last: number;
  lowerSummary: string;
};

export type Hit = { entry: Entry; tier: number; marks: Array<[from: number, to: number]> };

export function toEntry([kind, name, href, summary]: Row): Entry {
  const last = kind === "guide" ? 0 : name.lastIndexOf(".") + 1;
  return { kind, name, href, summary, lower: name.toLowerCase(), last, lowerSummary: summary.toLowerCase() };
}

/// Whether a word starts there: after a `.`, `_` or space, or at the hump of `HeaderMap`.
function startsWord(name: string, at: number): boolean {
  if (at === 0) return true;
  const before = name.charAt(at - 1);
  if (!/[a-z0-9]/i.test(before)) return true;
  return /[A-Z]/.test(name.charAt(at)) && !/[A-Z]/.test(before);
}

function findWord(entry: Entry, term: string, from: number): number {
  let at = entry.lower.indexOf(term, from);
  while (at >= 0 && !startsWord(entry.name, at)) at = entry.lower.indexOf(term, at + 1);
  return at;
}

/// Lower tiers are better: 0 is the last part of a name, 1 its start, 2 the start of a word, 3 inside of one, 4 in the summary.
function match(entry: Entry, terms: string[]): Hit | null {
  const marks: Hit["marks"] = [];
  let from = 0;
  let tier = 0;
  for (const [i, term] of terms.entries()) {
    let at = -1;
    let found = 2;
    if (i === terms.length - 1 && entry.last >= from && entry.lower.startsWith(term, entry.last)) {
      at = entry.last;
      found = at + term.length === entry.lower.length ? 0 : 1;
    } else {
      at = findWord(entry, term, from);
      // The words before the last only narrow down where it is.
      if (at >= 0 && i < terms.length - 1) found = 0;
      if (at < 0) {
        at = entry.lower.indexOf(term, from);
        found = 3;
      }
    }
    if (at < 0) {
      const isInText = terms.every((t) => entry.lower.includes(t) || entry.lowerSummary.includes(t));
      return isInText ? { entry, tier: 4, marks: [] } : null;
    }
    tier = Math.max(tier, found);
    from = at + term.length;
    marks.push([at, from]);
  }
  return { entry, tier, marks };
}

export function rank(entries: Entry[], query: string, limit: number): Hit[] {
  const terms = query.toLowerCase().split(/[\s.:/]+/).filter((term) => term !== "");
  if (terms.length === 0) return [];
  const hits: Hit[] = [];
  for (const entry of entries) {
    const hit = match(entry, terms);
    if (hit !== null) hits.push(hit);
  }
  hits.sort((a, b) => a.tier - b.tier || a.entry.name.length - b.entry.name.length || (a.entry.name < b.entry.name ? -1 : 1));
  return hits.slice(0, limit);
}

/// The name in pieces, of which some are marked.
export function pieces({ entry: { name }, marks }: Hit): Array<{ text: string; isMarked: boolean }> {
  const out: Array<{ text: string; isMarked: boolean }> = [];
  let at = 0;
  for (const [from, to] of marks) {
    if (from > at) out.push({ text: name.slice(at, from), isMarked: false });
    out.push({ text: name.slice(from, to), isMarked: true });
    at = to;
  }
  if (at < name.length) out.push({ text: name.slice(at), isMarked: false });
  return out;
}
