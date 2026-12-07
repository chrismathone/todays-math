// Compare benchmark arms against the stored analyses (and against each other).
const fs = require('fs'); const path = require('path');
const B = __dirname;
const { papers, analyses } = JSON.parse(fs.readFileSync(path.join(B, 'data/papers.json'), 'utf8'));
const stored = Object.fromEntries(analyses.map((a) => [a.examPaperId, a]));
const arms = process.argv.slice(2); // e.g. claude-r1 gemini-r1
const load = (arm, id) => { const f = path.join(B, 'out', arm, id + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const isPh = (q) => q && (q.is_placeholder || q.placeholder || /판독 불가|누락/.test(String(q.topic ?? '')) && q.points == null);
const normNum = (n) => String(n).replace(/^(서술형|서답형|서논술형|논술형|단답형)\s*/, 'E');
const byNum = (qs) => Object.fromEntries(qs.map((q) => [normNum(q.question_number), q]));
const topicLv = (t, n) => (t == null ? null : String(t).split('>').map((s) => s.trim()).slice(0, n).join(' > '));
const PRICE = { 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] };
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
const quant = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : null; };

function cmp(refQs, qs, opts = {}) {
  // Align by position when both lists have the same length (printed labels can differ); else by normalized label.
  let R, Q;
  if (refQs.length === qs.length) { R = Object.fromEntries(refQs.map((q, i) => [String(i), q])); Q = Object.fromEntries(qs.map((q, i) => [String(i), q])); }
  else { R = byNum(refQs); Q = byNum(qs); }
  const nums = Object.keys(R);
  const c = { labelExact: 0, ref: nums.length, got: qs.length, matched: 0, points: 0, format: 0, diff: 0, type: 0, topic1: 0, topic2: 0, topicFull: 0, teacherDiffN: 0, teacherDiffHit: 0 };
  for (const n of nums) {
    const r = R[n], q = Q[n]; if (!q) continue; c.matched++;
    if (String(r.question_number) === String(q.question_number)) c.labelExact++;
    if (Number(r.points) === Number(q.points)) c.points++;
    if (r.question_format === q.question_format) c.format++;
    if (String(r.difficulty) === String(q.difficulty)) c.diff++;
    if (r.question_type === q.question_type) c.type++;
    if (topicLv(r.topic, 2) === topicLv(q.topic, 2)) c.topic1++;
    if (topicLv(r.topic, 3) === topicLv(q.topic, 3)) c.topic2++;
    if (String(r.topic) === String(q.topic)) c.topicFull++;
    if (opts.teacher && r.ai_difficulty != null && String(r.ai_difficulty) !== String(r.difficulty)) { c.teacherDiffN++; if (String(r.difficulty) === String(q.difficulty)) c.teacherDiffHit++; }
  }
  return c;
}

const rows = []; const tot = {};
for (const p of papers) {
  const s = stored[p.id]; const row = { id: p.id.slice(-6), subj: p.subject, model: (s.modelVersion || '').split(' /')[0], storedQ: s.questions.length, storedPts: s.questions.reduce((a, q) => a + (Number(q.points) || 0), 0) };
  for (const arm of arms) {
    const r = load(arm, p.id); if (!r) continue;
    if (r.error || !r.result) { row[arm] = { error: r.error }; continue; }
    const qs = r.result.questions; const c = cmp(s.questions, qs, { teacher: true });
    const ptsSum = qs.reduce((a, q) => a + (Number(q.points) || 0), 0);
    const usage = r.calls.reduce((a, k) => { const u = k.usage || {}; a.in += u.input_tokens || u.promptTokenCount || 0; a.out += u.output_tokens || u.candidatesTokenCount || 0; a.think += (u.output_tokens_details?.thinking_tokens) || u.thoughtsTokenCount || 0; return a; }, { in: 0, out: 0, think: 0 });
    const model = r.calls[0]?.model; const pr = PRICE[model];
    row[arm] = { Q: qs.length, pts: ptsSum, status: r.result.summary.completeness?.status, retried: r.result.summary.completeness?.retried, calls: r.calls.length, s: Math.round(r.ms / 1000), usd: pr ? (usage.in * pr[0] + usage.out * pr[1]) / 1e6 : null, ...c, usage };
    const t = (tot[arm] ??= { labelExact: 0, n: 0, err: 0, qEq: 0, pts100: 0, ok: 0, retried: 0, matched: 0, ref: 0, points: 0, format: 0, diff: 0, type: 0, topic1: 0, topic2: 0, topicFull: 0, teacherDiffN: 0, teacherDiffHit: 0, secs: [], usd: 0, in: 0, out: 0 });
    t.n++; if (qs.length === s.questions.length) t.qEq++; if (ptsSum === row.storedPts) t.pts100++; if (row[arm].status === 'ok') t.ok++; if (row[arm].retried) t.retried++;
    for (const k of ['labelExact', 'matched', 'ref', 'points', 'format', 'diff', 'type', 'topic1', 'topic2', 'topicFull', 'teacherDiffN', 'teacherDiffHit']) t[k] += c[k];
    t.secs.push(r.ms / 1000); t.usd += row[arm].usd || 0; t.in += usage.in; t.out += usage.out;
  }
  rows.push(row);
}
for (const arm of arms) for (const p of papers) { const r = load(arm, p.id); if (r && (r.error || !r.result)) (tot[arm] ??= { n: 0, err: 0 }).err = (tot[arm].err || 0) + 1; }

// arm vs arm (first two)
let pair = null;
if (arms.length >= 2) {
  const t = { matched: 0, ref: 0, points: 0, format: 0, diff: 0, type: 0, topic1: 0, topic2: 0, topicFull: 0 };
  for (const p of papers) { const a = load(arms[0], p.id), b = load(arms[1], p.id); if (!a?.result || !b?.result) continue; const c = cmp(b.result.questions, a.result.questions); for (const k of Object.keys(t)) t[k] += c[k]; }
  pair = t;
}
const summary = {};
for (const [arm, t] of Object.entries(tot)) summary[arm] = t.secs ? {
  papers: t.n, errors: t.err || 0, sameQuestionCount: `${t.qEq}/${t.n}`, samePointsSum: `${t.pts100}/${t.n}`, completenessOk: `${t.ok}/${t.n}`, retried: t.retried,
  perQuestion_vsStored_pct: { matched: pct(t.matched, t.ref), labelExact: pct(t.labelExact, t.matched), points: pct(t.points, t.matched), format: pct(t.format, t.matched), difficulty: pct(t.diff, t.matched), type: pct(t.type, t.matched), topicLv2: pct(t.topic1, t.matched), topicLv3: pct(t.topic2, t.matched), topicFull: pct(t.topicFull, t.matched) },
  teacherCorrectedDifficulty: `${t.teacherDiffHit}/${t.teacherDiffN}`,
  secs_p50: Math.round(quant(t.secs, 0.5)), secs_p95: Math.round(quant(t.secs, 0.95)), secs_max: Math.round(Math.max(...t.secs)),
  usd_total: t.usd ? Math.round(t.usd * 100) / 100 : null, tokens_in: t.in, tokens_out: t.out,
} : { errors: t.err };
const out = { arms, summary, pairVs: pair && { a: arms[0], b: arms[1], pct: Object.fromEntries(Object.entries(pair).filter(([k]) => k !== 'ref' && k !== 'matched').map(([k, v]) => [k, pct(v, pair.matched)])), matched: pct(pair.matched, pair.ref) }, rows };
fs.writeFileSync(path.join(B, 'out', 'compare-' + arms.join('_') + '.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ summary: out.summary, pairVs: out.pairVs }, null, 1));
for (const r of rows) console.log(r.id, r.subj, r.model, 'stored', r.storedQ + 'Q/' + r.storedPts, ...arms.map((a) => r[a] ? (r[a].error ? `${a}:ERR ${String(r[a].error).slice(0, 80)}` : `${a}:${r[a].Q}Q/${r[a].pts} ${r[a].status}${r[a].retried ? '(retry)' : ''} ${r[a].s}s pts=${r[a].points}/${r[a].matched} diff=${r[a].diff}`) : `${a}:-`));
