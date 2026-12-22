const SKILLS = [
  'javascript','typescript','html','css','react','angular','vue','next.js','node.js','express.js','redux',
  'python','django','flask','pandas','numpy','machine learning','deep learning','tensorflow','pytorch','nlp',
  'data analysis','java','spring boot','kotlin','c++','c#','.net','php','laravel','golang','rust','swift',
  'sql','mysql','postgresql','mongodb','nosql','redis','docker','kubernetes','aws','azure','git','github',
  'linux','ci/cd','rest api','graphql','microservices','agile','scrum','jira','figma','tailwind','bootstrap',
  'flutter','react native','android','devops','data structures','algorithms','oop','firebase','power bi',
  'tableau','microsoft excel','cybersecurity','selenium','testing','jest'
];

// Edges of the skill-similarity graph (undirected)
const EDGES = [
  ['javascript','typescript'],['javascript','react'],['javascript','node.js'],['node.js','express.js'],
  ['react','next.js'],['react','redux'],['react','react native'],['angular','typescript'],['vue','javascript'],
  ['python','django'],['python','flask'],['python','pandas'],['pandas','numpy'],['python','machine learning'],
  ['machine learning','deep learning'],['deep learning','tensorflow'],['deep learning','pytorch'],['machine learning','nlp'],
  ['java','spring boot'],['java','kotlin'],['kotlin','android'],['c++','c#'],['c#','.net'],
  ['sql','mysql'],['sql','postgresql'],['mongodb','nosql'],['redis','nosql'],
  ['docker','kubernetes'],['docker','devops'],['aws','azure'],['aws','docker'],['git','github'],
  ['html','css'],['css','tailwind'],['css','bootstrap'],['rest api','graphql'],['rest api','microservices'],
  ['data structures','algorithms'],['agile','scrum'],['scrum','jira'],['selenium','testing'],['testing','jest'],
  ['power bi','tableau'],['tableau','microsoft excel'],['flutter','android']
];

module.exports = { SKILLS, EDGES };
