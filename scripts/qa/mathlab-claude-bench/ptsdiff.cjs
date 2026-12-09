// List per-question points disagreements between arms and stored (position-aligned).
const fs = require('fs'); const path = require('path'); const B = __dirname;
const { papers, analyses } = require('./data/papers.json'); const arms = process.argv.slice(2);
const load = (arm, id) => { const f = path.join(B, 'out', arm, id + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)).result : null; };
for (const p of papers) { const s = analyses.find((a) => a.examPaperId === p.id).questions; const R = arms.map((a) => load(a, p.id));
  if (!R[0]) continue;
  s.forEach((q, i) => { const vals = R.map((r) => r && r.questions.length === s.length ? r.questions[i].points : '?');
    if (vals.some((v) => v !== '?' && Number(v) !== Number(q.points))) console.log(p.id.slice(-6), `#${i + 1} ${q.question_number}`, 'stored', q.points, arms.map((a, k) => `${a}=${vals[k]}(${R[k]?.questions[i]?.question_number})`).join(' ')); });
  R.forEach((r, k) => { if (r) r.questions.forEach((q, i) => { if (s[i] && String(s[i].question_number) !== String(q.question_number)) {} }); });
}
