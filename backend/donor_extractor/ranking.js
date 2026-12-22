const { related } = require('./dsa/graph');

function guessName(text) {
  const first = (text.split(/\r?\n/).map(l => l.trim()).find(Boolean)) || '';
  return /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(first) && first.split(/\s+/).length <= 4 ? first : '';
}

function detectEducation(text) {
  const t = text.toLowerCase();
  if (/\b(ph\.?d|doctorate)\b/.test(t)) return 4;
  if (/(?<!scrum )(?<!web )(?<!grand )\b(masters?|m\.?sc|mba|m\.?tech)\b/.test(t)) return 3;
  if (/\b(bachelors?|b\.?sc|b\.?tech|bscs|bs)\b/.test(t)) return 2;
  // Diploma level: "diploma", "associate", and the Pakistani DAE (Diploma of Associate Engineer)
  if (/\b(diploma|associate|d\.?a\.?e)\b/.test(t)) return 1;
  return 0;
}

// Field of study: "BSc in Computer Science", "Diploma of Associate Engineer in Electronics"
function detectDegreeField(text) {
  const m = text.match(/\b(?:b\.?sc|bscs|bs|bachelors?|masters?|m\.?sc|ms|mba|diploma|ph\.?d)\b[^\n]{0,40}?\b(?:in|of)\s+([A-Za-z][A-Za-z &/]{2,40}?)(?=\s*(?:[\n,.;(|]|\s{2,}|$))/i);
  return m ? m[1].trim() : '';
}

// Certification lines such as "Certified Welding Inspector" or "OSHA safety certificate"
function detectCerts(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (l.length >= 6 && l.length <= 90 && /\b(certified|certification|certificate)\b/i.test(l) && !out.includes(l)) out.push(l);
    if (out.length >= 5) break;
  }
  return out;
}

function analyzeResume(text, trie, fallbackName, preferFallback = false) {
  const skills = trie.extractSkills(text);                    // TRIE
  const fz = trie.extractFuzzy(text, skills);                 // TRIE + edit distance (typos)
  const fuzzy = [...fz.found].map(([skill, word]) => ({ skill, word }));
  for (const f of fuzzy) skills.set(f.skill, 1);
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0];
  let experience = 0;
  for (const m of text.matchAll(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)/gi))
    experience = Math.max(experience, parseFloat(m[1]));
  return {
    name: (preferFallback ? fallbackName : guessName(text) || fallbackName) || 'Unknown',
    email,
    skills: Object.fromEntries(skills),
    fuzzy,
    experience,
    education: detectEducation(text),
    degreeField: detectDegreeField(text),
    certs: detectCerts(text)
  };
}

// Skill weights: a "must have" skill counts double, a "nice to have" skill counts once.
// When every skill has the same weight, the result equals the plain average.
// final = 60% skills + 25% experience + 15% education
// Education: if the job sets a minimum level, meeting it gives full marks (like minimum experience).
// If no minimum is set, higher degrees simply score higher (level / 4).
function scoreResume(job, cand) {
  const owned = new Set(Object.keys(cand.skills));
  const matched = [], relatedList = [], missing = [];
  const nice = new Set(job.nice || []);
  let pts = 0, totalW = 0;
  for (const s of job.required) {
    const w = nice.has(s) ? 1 : 2;
    totalW += w;
    if (owned.has(s)) { pts += w; matched.push(s); continue; }
    const r = related(s, owned);                              // GRAPH BFS
    if (r) { pts += w * r.weight; relatedList.push({ skill: s, via: r.via }); }
    else missing.push(s);
  }
  const skillScore = totalW ? (pts / totalW) * 100 : 0;
  const expScore = job.minExp > 0 ? Math.min(cand.experience / job.minExp, 1) * 100 : 100;
  const eduScore = job.minEdu > 0 ? Math.min(cand.education / job.minEdu, 1) * 100 : (cand.education / 4) * 100;
  const total = 0.6 * skillScore + 0.25 * expScore + 0.15 * eduScore;
  return {
    score: Math.round(total * 100) / 100,
    breakdown: {
      matched, related: relatedList, missing,
      fuzzy: (cand.fuzzy || []).filter((f) => matched.includes(f.skill)),
      certs: cand.certs || [], degreeField: cand.degreeField || '',
      skillScore: Math.round(skillScore), expScore: Math.round(expScore), eduScore: Math.round(eduScore)
    }
  };
}

module.exports = { analyzeResume, scoreResume };
