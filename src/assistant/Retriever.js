import { tokenize, hasPhrase, tokMatch } from './text.js';

/**
 * Retrieval over the approved knowledge documents.
 *
 * A document can only be returned when at least one of its keyword phrases is genuinely present
 * in the question (all significant words of the phrase match) — a stray shared word such as
 * "build" or "team" is not enough. That is what makes unrelated questions fall through to the
 * "I don't have verified information" answer instead of a loosely related one.
 *
 * Score = BM25 over keyword/title/question tokens + bonuses for phrase hits.
 * doc: { id, kind, title:{en,bn}, answer?, keywords:string[], …extras }
 */
export class Retriever {
  constructor(docs) {
    this.docs = docs.map((d) => {
      const phrases = [];
      const bag = [];
      const push = (str, w) => {
        if (!str) return;
        const all = tokenize(str, { stop: false });
        const sig = tokenize(str);
        if (sig.length) phrases.push({ all, sig, weight: w });
        for (const t of sig) bag.push({ t, w });
      };
      for (const k of d.keywords ?? []) push(k, 2);
      push(d.title?.en, 1.5);
      push(d.title?.bn, 1.5);
      if (d.q) { push(d.q.en, 1.2); push(d.q.bn, 1.2); }
      return { ...d, phrases, bag };
    });
    const df = new Map();
    for (const d of this.docs) for (const t of new Set(d.bag.map((b) => b.t))) df.set(t, (df.get(t) ?? 0) + 1);
    this.N = this.docs.length;
    this.df = df;
    this.avgLen = this.docs.reduce((s, d) => s + d.bag.length, 0) / Math.max(1, this.N);
  }

  idf(term) {
    let n = this.df.get(term) ?? 0;
    if (!n) for (const [k, v] of this.df) if (tokMatch(term, k)) n = Math.max(n, v);
    return Math.log(1 + (this.N - n + 0.5) / (n + 0.5));
  }

  /** @returns {{doc, score, coverage, hits}[]} best first */
  search(query, { kinds = null, limit = 6 } = {}) {
    const qAll = tokenize(query, { stop: false });
    const qSig = tokenize(query);
    if (!qSig.length) return [];
    const k1 = 1.4;
    const b = 0.6;
    const out = [];
    for (const d of this.docs) {
      if (kinds && !kinds.includes(d.kind)) continue;

      // 1) gate: keyword phrases that are really in the question
      let hits = 0;
      let phraseBonus = 0;
      for (const p of d.phrases) {
        const multi = p.all.length > 1;
        const inOrder = multi && hasPhrase(qAll, p.all);
        let full;
        if (!multi) full = p.sig.every((kt) => qSig.some((qt) => tokMatch(qt, kt)));
        else if (inOrder) full = true;
        // out-of-order is allowed only with exact words and at least two significant ones
        // ("work with you" → [work] alone must NOT count as a hit; "develop"≠"developer")
        else full = p.sig.length > 1 && p.sig.every((kt) => qSig.includes(kt));
        if (!full) continue;
        hits++;
        // distinctive words ("seo", "laravel") count far more than generic ones ("services", "offer")
        const distinct = p.sig.reduce((sum, kt) => sum + this.idf(kt), 0);
        phraseBonus += p.weight * distinct * (inOrder ? 1.6 : 1.0);
      }
      if (!hits) continue;

      // 2) BM25 over significant tokens
      let score = phraseBonus;
      const len = d.bag.length || 1;
      let matched = 0;
      const unmatched = [];
      for (const qt of new Set(qSig)) {
        let tf = 0;
        for (const { t, w } of d.bag) if (tokMatch(qt, t)) tf += w;
        if (!tf) { unmatched.push(qt); continue; }
        matched++;
        score += this.idf(qt) * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * len) / this.avgLen)));
      }
      out.push({ doc: d, score, hits, unmatched, coverage: matched / new Set(qSig).size });
    }
    out.sort((a, b2) => b2.score - a.score);
    return out.slice(0, limit);
  }
}
