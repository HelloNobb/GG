// 말걸기 대사 검사: 문장마다 공백·문장부호 빼고 10자 이상인지, 같은 대사가 두 번 들어갔는지 본다. 실행: node check_talk.js
const src = require('fs').readFileSync(__dirname + '/game.js', 'utf8');
const TALK = new Function(src.slice(src.indexOf('const TALK = {'), src.indexOf('\n};', src.indexOf('const TALK = {')) + 3) + 'return TALK;')();
const lines = Object.values(TALK).flat(2);
const short = lines.flatMap(l => l.split(/(?<=[.?!])\s+/)).filter(t => t.replace(/[\s…『』(),.?!]/g, '').length < 10);
const dup = lines.filter((l, i) => lines.indexOf(l) !== i);
console.log(`대사 ${lines.length}줄, 짧은 문장 ${short.length}, 중복 ${dup.length}`);
short.concat(dup).forEach(t => console.log(' -', t));
process.exit(short.length || dup.length ? 1 : 0);
