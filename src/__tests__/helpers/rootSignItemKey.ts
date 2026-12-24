/**
 * 실근의 부호(HC10231) · 실근의 위치(HC10232) 문항의 «같은 문항» 열쇠 (재검토 2026-12-24).
 * 발문의 x 의 방정식마다 (A, B, C) 를 k 의 이차 이하 식으로 읽어, 다음에 변하지 않는 꼴로 맞춘다.
 *  - k 의 일차 치환(평행이동 · 배율 · 부호) — 방정식이 여럿이면 모든 방정식에 함께
 *  - x 의 배율과 부호(x→-x 는 x 의 방정식에서만 — |x| · x^2 의 치환에서는 막는다)
 *  - 양변에 곱한 수
 * 문항의 열쇠는 방정식이 하나이면 그 열쇠, 둘 이상이면 «문항 전체» 열쇠와 방정식마다의 «같은 k 의 같은 방정식» 열쇠다.
 */
import { E, put, rat, val } from "@/lib/examStudy/families/high/check";
import { Qn, qNum, tri } from "@/lib/examStudy/families/high/common1/conditions/check";

type P3 = [number, number, number]; // c0 + c1 k + c2 k^2
type Tri = [P3, P3, P3];
const fit = (s: Parameters<typeof put>[0]): P3 => {
  const [v0, v1, v2] = [0, 1, 2].map((k) => qNum(val(put(s, "k", rat(Qn(k))))));
  const c2 = (v2 - 2 * v1 + v0) / 2;
  return [v0, v1 - v0 - c2, c2];
};
const deg = (p: P3) => (Math.abs(p[2]) > 1e-12 ? 2 : Math.abs(p[1]) > 1e-12 ? 1 : 0);
/** p(a k + b) */
const sub = ([c0, c1, c2]: P3, a: number, b: number): P3 => [c0 + c1 * b + c2 * b * b, c1 * a + 2 * c2 * a * b, c2 * a * a];

/** 가우스 소거. 행이 일차 독립이 아닌 것은 고르기 전에 rank 로 걸러 둔다. 모자라는 미지수는 0 으로 둔다. */
function eliminate(W: number[][], y: number[] | null, n: number) {
  const A = W.map((w, i) => (y ? [...w, y[i]] : [...w]));
  const piv: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < A.length; c++) {
    const p = A.findIndex((row, idx) => idx >= r && Math.abs(row[c]) > 1e-9);
    if (p < 0) continue;
    [A[r], A[p]] = [A[p], A[r]];
    for (let q = 0; q < A.length; q++)
      if (q !== r) {
        const f = A[q][c] / A[r][c];
        for (let cc = 0; cc < A[q].length; cc++) A[q][cc] -= f * A[r][cc];
      }
    piv.push(c);
    r++;
  }
  return { A, piv, rank: r };
}
const rankN = (ws: number[][], n: number) => eliminate(ws, null, n).rank;
function solveN(W: number[][], y: number[], n: number): number[] {
  const s = Array(n).fill(0);
  const { A, piv } = eliminate(W, y, n);
  piv.forEach((c, i) => (s[c] = A[i][n] / A[i][c]));
  return s;
}

/** 방정식들을 한 꼴로 맞춘 열쇠. kMove=false 이면 k 를 건드리지 않는다(같은 k 의 같은 방정식). */
export function jointKey(eqs: Tri[], kinds: string[], kMove = true): string {
  const perms = eqs.length === 2 ? [[0, 1], [1, 0]] : [eqs.map((_, i) => i)];
  const outs: string[] = [];
  for (const perm of perms) {
    let es = perm.map((i) => eqs[i].map((p) => [...p] as P3) as Tri);
    const ks = perm.map((i) => kinds[i]);
    if (kMove) {
      // k 의 평행이동: 첫 방정식에서 차수가 있는 첫 식의 꼭짓점(이차) 또는 근(일차)을 0 으로
      const lead = es[0].find((p) => deg(p) > 0);
      if (lead) {
        const b = deg(lead) === 2 ? -lead[1] / (2 * lead[2]) : -lead[0] / lead[1];
        es = es.map((e) => e.map((p) => sub(p, 1, b)) as Tri);
      }
    }
    // 크기: 단항식(방정식 e 의 x^(2-i) 계수의 k^j 항)의 무게 [k 배율 j, 배수_e 1, x 배율_e 2-i]
    const nU = 1 + 2 * es.length;
    const mons: { e: number; i: number; j: number; w: number[] }[] = [];
    es.forEach((e, ei) => {
      for (let i = 0; i < 3; i++)
        for (const j of [2, 1, 0])
          if (Math.abs(e[i][j]) > 1e-12) {
            const w = Array(nU).fill(0);
            w[0] = kMove ? j : 0;
            w[1 + 2 * ei] = 1;
            w[2 + 2 * ei] = 2 - i;
            mons.push({ e: ei, i, j, w });
          }
    });
    const picked: typeof mons = [];
    for (const m of mons) if (rankN([...picked, m].map((x) => x.w), nU) > picked.length) picked.push(m);
    const s = solveN(picked.map((m) => m.w), picked.map((m) => -Math.log(Math.abs(es[m.e][m.i][m.j]))), nU);
    const mag = es.map((e, ei) =>
      e.map((p, i) => p.map((c, j) => c * Math.exp((kMove ? j * s[0] : 0) + s[1 + 2 * ei] + (2 - i) * s[2 + 2 * ei])) as P3),
    );
    // 부호: 방정식마다 배수 · x(허용되면), k 는 함께
    let signSets: number[][] = [[]];
    for (let ei = 0; ei < es.length; ei++)
      signSets = signSets.flatMap((cur) => [1, -1].flatMap((sm) => (ks[ei] === "x" ? [1, -1] : [1]).map((sl) => [...cur, sm, sl])));
    for (const sa of kMove ? [1, -1] : [1])
      for (const sg of signSets)
        outs.push(
          mag
            .flatMap((e, ei) => e.flatMap((p, i) => p.map((c, j) => c * sg[2 * ei] * sg[2 * ei + 1] ** (2 - i) * sa ** j)))
            .map((c) => String(Math.round(c * 1e6) / 1e6 + 0))
            .join(",") + `|${ks.join("")}`,
        );
  }
  return outs.sort()[0];
}

/** 발문의 x 의 방정식들을 t 의 (A, B, C) 로 읽는다. x^4 은 t=x^2, |x| 는 t=|x| 로 놓는다. */
export function triplesOf(body: string): { tri: Tri; kind: string }[] {
  const out: { tri: Tri; kind: string }[] = [];
  for (const [, m] of body.matchAll(/\$([^$\n]*x[^$\n]*)=0\$/g)) {
    if (!/x\^2|x\^4|\|x\|/.test(m)) continue;
    let kind = "x";
    let t = m;
    if (/x\^4/.test(t)) {
      kind = "t";
      t = t.replace(/x\^4/g, "(x^2)^2").replace(/x\^2/g, "t").replace(/\(t\)\^2/g, "t^2");
    } else if (/\|x\|/.test(t)) {
      kind = "a";
      t = t.replace(/\|x\|/g, "t").replace(/x\^2/g, "t^2");
    } else t = t.replace(/x/g, "t");
    const [A, B, C] = tri(E(t), "t");
    out.push({ tri: [fit(A), fit(B), fit(C)], kind });
  }
  return out;
}

/** 문항의 열쇠들 */
export function itemKeysOf(body: string): string[] {
  const ts = triplesOf(body);
  if (ts.length <= 1) return ts.map((t) => jointKey([t.tri], [t.kind]));
  return [`문항 ${jointKey(ts.map((t) => t.tri), ts.map((t) => t.kind))}`, ...ts.map((t) => `식 ${jointKey([t.tri], [t.kind], false)}`)];
}
