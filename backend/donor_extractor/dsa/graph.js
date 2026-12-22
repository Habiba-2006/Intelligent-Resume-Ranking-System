const { EDGES } = require('./skills');

// Adjacency list
const adj = new Map();
const add = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
for (const [a, b] of EDGES) { add(a, b); add(b, a); }

// BFS (level by level) from a required skill, looking for a skill the candidate owns.
// distance 1 -> 50% credit, distance 2 -> 25% credit. O(V + E)
function related(target, owned, maxDepth = 2) {
  const seen = new Set([target]);
  let level = [target];
  for (let d = 1; d <= maxDepth; d++) {
    const next = [];
    for (const u of level) {
      for (const v of adj.get(u) || []) {
        if (seen.has(v)) continue;
        seen.add(v);
        if (owned.has(v)) return { weight: d === 1 ? 0.5 : 0.25, via: v };
        next.push(v);
      }
    }
    level = next;
  }
  return null;
}

// Used for custom skills: link a new skill to a related one (undirected edge)
function addEdge(a, b) { add(a, b); add(b, a); }

// Remove a skill and every edge that touches it
function removeSkill(name) {
  for (const v of adj.get(name) || []) {
    adj.set(v, (adj.get(v) || []).filter((x) => x !== name));
  }
  adj.delete(name);
}

module.exports = { related, addEdge, removeSkill };
