/** Text helpers shared by the retriever and the dialogue manager (EN + Bangla + romanised Bangla). */

const BN_RANGE = /[ঀ-৿]/g;
const LATIN = /[A-Za-z]/g;

/** 'bn' when Bangla script clearly dominates the letters, 'en' when Latin does, else null */
export function detectScript(text) {
  const words = text.split(/[\s/]+/).filter(Boolean);
  const bnWords = words.filter((w) => /[ঀ-৿]/.test(w)).length;
  const enWords = words.filter((w) => /^[A-Za-z][A-Za-z'.+#-]*$/.test(w) && w.length >= 2).length;
  if (!bnWords && !enWords) return null;
  // Bangla speakers mix in English brand / tech terms ("MAKTECH কী করে?"), so Bangla wins unless clearly outnumbered
  if (bnWords && bnWords * 2 >= enWords) return 'bn';
  return enWords ? 'en' : 'bn';
}

export function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[‘’`´]/g, "'")
    .replace(/[‌‍]/g, '') // zero-width (joiners) used in Bangla typing
    .replace(/[^\p{L}\p{N}\p{M}'./+#\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP = new Set([
  // English
  'a', 'an', 'the', 'is', 'are', 'am', 'was', 'be', 'do', 'does', 'did', 'you', 'your', 'yours', 'can', 'could', 'would', 'will', 'shall',
  'i', 'me', 'my', 'we', 'our', 'us', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'with', 'it', 'its', 'this', 'that', 'there',
  'what', 'how', 'where', 'who', 'which', 'please', 'tell', 'about', 'want', 'like', 'need', 'have', 'has', 'get', 'any', 'some', 'so',
  // Bangla function words
  'কি', 'কী', 'আপনি', 'আপনারা', 'আপনাদের', 'আমি', 'আমার', 'আমাদের', 'এবং', 'ও', 'এর', 'করে', 'কর', 'হয়', 'হবে', 'থেকে', 'জন্য', 'এই', 'সেই', 'একটি', 'একটা', 'কোন', 'কোনো', 'আছে', 'নাকি', 'তো', 'না', 'যে', 'কিছু',
  // romanised Bangla function words
  'ki', 'ke', 'amar', 'apnara', 'apnar', 'er', 'ta', 'ache', 'kore', 'korte', 'chai', 'dite', 'pari', 'hobe',
]);

/** Split into comparable tokens. Keeps Bangla combining marks together. */
export function tokenize(text, { stop = true } = {}) {
  const t = normalize(text).split(/[\s/]+/).map((w) => w.replace(/^[-.'+#]+|[-.'+#]+$/g, '')).filter(Boolean);
  return stop ? t.filter((w) => !STOP.has(w)) : t;
}

const isBn = (s) => /[ঀ-৿]/.test(s);

/**
 * Loose token equality: exact, or Bangla/Latin stem match (suffixes such as ওয়েবসাইটে / websites).
 */
export function tokMatch(q, k) {
  if (q === k) return true;
  if (isBn(q) || isBn(k)) return k.length >= 3 && q.startsWith(k);
  if (k.length >= 4 && q.length >= 4) {
    const [s, l] = q.length <= k.length ? [q, k] : [k, q];
    return l.startsWith(s) && l.length - s.length <= 3;
  }
  return false;
}

/** Does `phrase` (already tokenised, stop words kept) occur in `qTokens` as a loose token run? */
export function hasPhrase(qTokens, phraseTokens) {
  const n = phraseTokens.length;
  if (!n) return false;
  for (let i = 0; i + n <= qTokens.length; i++) {
    let ok = true;
    for (let j = 0; j < n; j++) if (!tokMatch(qTokens[i + j], phraseTokens[j])) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}
