const fs = require('fs');
const {Trie} = require('./dsa/trie');
const {SKILLS} = require('./dsa/skills');
const {analyzeResume} = require('./ranking');
const trie = new Trie();
SKILLS.forEach(s => trie.insert(s));
const text = fs.readFileSync(0, 'utf8');
process.stdout.write(JSON.stringify(analyzeResume(text, trie, '', false)));
