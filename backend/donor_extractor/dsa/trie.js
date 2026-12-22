const { withinOneEdit } = require('./fuzzy');

class TrieNode {
  constructor() { this.next = new Map(); this.skill = null; this.alias = false; }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
    this.aliases = new Map();   // skill -> spellings that also mean it ("ms-office" <-> "ms office")
    this.single = new Set();    // long one-word skills, used for typo matching
  }

  #put(word, skill, alias) {
    let n = this.root;
    for (const ch of word) {
      if (!n.next.has(ch)) n.next.set(ch, new TrieNode());
      n = n.next.get(ch);
    }
    if (n.skill && alias) return false;      // never let an alias replace a real skill
    n.skill = skill; n.alias = alias;
    return true;
  }

  // O(L). Also stores the other spelling when the word has a hyphen or a space.
  insert(word) {
    this.#put(word, word, false);
    const alt = word.includes('-') ? word.replace(/-/g, ' ') : word.includes(' ') ? word.replace(/ /g, '-') : '';
    if (alt && this.#put(alt, word, true)) this.aliases.set(word, [alt]);
    if (/^[a-z]{7,}$/.test(word)) this.single.add(word);
  }

  // The real skill name for a word or one of its alternate spellings (or null)
  canonical(word) { const n = this.#walk(word); return n && n.skill ? n.skill : null; }

  #walk(s) {
    let n = this.root;
    for (const ch of s) { n = n.next.get(ch); if (!n) return null; }
    return n;
  }

  // O(L)
  has(word) { const n = this.#walk(word); return !!(n && n.skill); }

  // O(L): un-mark the word (the path stays, other words may share it)
  remove(word) {
    const n = this.#walk(word);
    if (!(n && n.skill)) return false;
    n.skill = null; n.alias = false;
    for (const a of this.aliases.get(word) || []) { const m = this.#walk(a); if (m && m.alias) { m.skill = null; m.alias = false; } }
    this.aliases.delete(word); this.single.delete(word);
    return true;
  }

  // Autocomplete: walk to the prefix, then DFS (alphabetical)
  suggest(prefix, limit = 8) {
    const start = this.#walk(prefix);
    const out = [];
    if (!start) return out;
    const dfs = (n) => {
      if (out.length >= limit) return;
      if (n.skill && !n.alias) out.push(n.skill);
      for (const ch of [...n.next.keys()].sort()) dfs(n.next.get(ch));
    };
    dfs(start);
    return out;
  }

  // Finds every dictionary skill (including multi-word ones) in free text.
  // Starts a trie walk at each word boundary -> O(n * L) worst case, ~O(n) in practice.
  extractSkills(text) {
    const t = text.toLowerCase();
    const found = new Map(); // skill -> occurrences
    const isWord = (c) => /[a-z0-9+#]/.test(c);
    for (let i = 0; i < t.length; i++) {
      if (i > 0 && isWord(t[i - 1])) continue; // only start at word boundaries
      let node = this.root;
      for (let j = i; j < t.length; j++) {
        node = node.next.get(t[j]);
        if (!node) break;
        let endsCleanly = j + 1 === t.length || !isWord(t[j + 1]);
        // plural: "sensor" also matches "sensors" and "databases" (not for very short skills like "c" or "r")
        if (!endsCleanly && node.skill && node.skill.length >= 4) {
          const rest = t.slice(j + 1, j + 3);
          const after = (k) => k >= t.length || !isWord(t[k]);
          if (rest[0] === 's' && after(j + 2)) endsCleanly = true;
          else if (rest === 'es' && after(j + 3)) endsCleanly = true;
        }
        if (node.skill && endsCleanly) found.set(node.skill, (found.get(node.skill) || 0) + 1);
      }
    }
    return found;
  }

  // Typos: a word in the text that is one letter away from a long one-word skill.
  // Returns Map(skill -> misspelled word) and how many comparisons were made.
  extractFuzzy(text, exact) {
    const words = new Set(text.toLowerCase().match(/[a-z]{7,}/g) || []);
    const out = new Map();
    let comparisons = 0;
    for (const w of words) {
      if (this.single.has(w)) continue;
      for (const s of this.single) {
        if (exact.has(s) || out.has(s) || s[0] !== w[0]) continue;
        comparisons++;
        if (withinOneEdit(w, s)) out.set(s, w);
      }
    }
    return { found: out, comparisons };
  }
}

module.exports = { Trie };
