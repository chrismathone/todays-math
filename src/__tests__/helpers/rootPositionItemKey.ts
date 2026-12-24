/**
 * 실근의 위치(HC10232) · 부호(HC10231) · 이차부등식(HC10228 · HC10229 · 부등식 차시) 문항의 «같은 문항» 열쇠 (HC10232 첫 독립 검토 2026-12-24).
 *
 * 문항을 «x 의 이차식들 + 경계들»로 읽는다. 경계는 x 축 위의 자리로, 수(x=p) 또는 k 의 일차식(x=k, x=k+c)이다.
 * 다음을 함께 해서 이차식과 경계가 모두 같아지면 같은 문항이다(조건이 «두 근 사이»인지 «모두 크다»인지는 보지 않는다 —
 * 같은 식 · 같은 경계에서 등호나 묻는 꼴만 다른 것도 같은 문항으로 센다).
 *  - k 의 일차 치환 k → aK + b
 *  - x 의 일차 치환 x → λX + μ (평행이동 · 배율 · 부호. t=x^2 · t=|x| 로 읽은 식은 λ>0, μ=0 만)
 *  - 식마다 양변에 곱한 수
 *
 * 맞추는 차례: 첫 식의 축(꼭짓점의 x 좌표, k 의 식)과 경계가 만나는 점들을 원점 후보로 삼고(평행이동이 이 점들을 그대로 옮긴다),
 * 원점을 옮긴 뒤 단항식의 크기로 배율을 정하고, 부호를 모두 견주어 가장 작은 글을 열쇠로 한다.
 * 앞의 `rootSignItemKey.ts` 는 x 의 평행이동과 경계를 보지 않아 «두 근이 모두 p 보다 크다»의 p 를 옮긴 짝을 놓쳤다.
 */
import { E, put, rat, val } from "@/lib/examStudy/families/high/check";
import { Qn, qNum, tri } from "@/lib/examStudy/families/high/common1/conditions/check";

/** x^i k^j 의 계수 c[i][j] (i ≤ 2, j ≤ 2) */
type Poly = number[][];
type Bound = { u: number; v: number }; // x = u k + v
/** tags: 두 근에 대한 등식(«\alpha^2+\beta^2=25») — 경계가 아니라 열쇠에 글 그대로 붙인다 */
export type PosItem = { polys: Poly[]; kinds: string[]; bounds: Bound[]; tags?: string[] };
export type Mode = "position" | "sign" | "range";

const EPS = 1e-9;
const P3 = (s: Parameters<typeof put>[0]): number[] => {
  const [v0, v1, v2] = [0, 1, 2].map((k) => qNum(val(put(s, "k", rat(Qn(k))))));
  const c2 = (v2 - 2 * v1 + v0) / 2;
  return [v0, v1 - v0 - c2, c2];
};
/** x 의 식(문자 x, k 만)을 c[i][j] 로. x^4 · |x| 는 t 로 읽는다 */
function polyOf(text: string): { poly: Poly; kind: string; low?: number } | undefined {
  let kind = "x";
  let t = text;
  let low: number | undefined;
  // (x^2+bx) 를 한 문자 t 로 읽는다. t 의 최솟값 -b^2/4 만큼 옮긴 T=t+b^2/4=(x+b/2)^2 의 식으로 바꾸어 x^4 꼴(t=x^2)과
  // 같은 자리에 둔다 — 그래서 경계는 T=0 이다(HC10232 두 번째 독립 검토: 이웃 차시 HC10231 의 사차방정식과 같은 문항이 있었다).
  const sub = t.match(/\(x\^2([+-]\d*)x\)/);
  if (sub) {
    const b = sub[1] === "+" ? 1 : sub[1] === "-" ? -1 : Number(sub[1]);
    kind = "t";
    low = 0;
    t = t.split(sub[0]).join("t");
    if (/[a-jl-su-z]/.test(t.replace(/\\[a-zA-Z]+/g, ""))) return undefined;
    try {
      const [A, B, C] = tri(E(t), "t");
      return { poly: shift([P3(C), P3(B), P3(A)], -(b * b) / 4, 0), kind, low };
    } catch {
      return undefined;
    }
  } else if (/x\^4/.test(t)) {
    kind = "t";
    t = t.replace(/x\^4/g, "(x^2)^2").replace(/x\^2/g, "t").replace(/\(t\)\^2/g, "t^2");
  } else if (/\|x\|/.test(t)) {
    kind = "a";
    t = t.replace(/\|x\|/g, "t").replace(/x\^2/g, "t^2");
  } else t = t.replace(/x/g, "t");
  if (/[a-jl-su-z]/.test(t.replace(/\\[a-zA-Z]+/g, ""))) return undefined;
  try {
    const [A, B, C] = tri(E(t), "t");
    return { poly: [P3(C), P3(B), P3(A)], kind, low };
  } catch {
    return undefined;
  }
}
const NUM = String.raw`-?\\dfrac\{\d+\}\{\d+\}|-?\d+(?:\.\d+)?`;
const numOf = (s: string) => {
  const m = s.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(s);
};

/** 발문(보기 앞)에서 이차식과 경계를 읽는다 */
export function readItem(content: string, mode: Mode): PosItem {
  let body = content
    .split("①")[0]
    .split("<보기>")[0]
    // «모든 실수 $k$에 대하여»의 k 는 경계(x=k)가 아니다
    .replace(/모든 실수 \$k\$에 대하여/g, "모든 실수 k에 대하여")
    // 연립부등식은 식마다 따로
    .replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, inner: string) => inner.split("\\\\").join("$, $"));
  // 문자가 k 가 아닌 하나(a, m …)뿐이면 k 로 읽는다
  const letters = new Set(
    [...body.matchAll(/\$([^$]*)\$/g)].flatMap((m) => [...m[1].replace(/\\[a-zA-Z]+/g, "").matchAll(/[a-wyz]/g)].map((x) => x[0])),
  );
  if (letters.size === 1 && !letters.has("k")) {
    const [l] = [...letters];
    body = body.replace(/\$([^$]*)\$/g, (_, m: string) => `$${m.replace(/\\[a-zA-Z]+|[a-z]/g, (t) => (t === l ? "k" : t))}$`);
  }
  const polys: Poly[] = [];
  const kinds: string[] = [];
  const bounds: Bound[] = [];
  const ys: string[] = [];
  const tags: string[] = [];
  for (const m of body.matchAll(/\$([^$\n]*)\$(.?)/g)) {
    const s = m[1].replace(/\s/g, "");
    const after = m[2];
    const add = (p: ReturnType<typeof polyOf>) => {
      if (p && p.poly[2].some((c) => Math.abs(c) > EPS)) {
        polys.push(p.poly);
        kinds.push(p.kind);
        if (p.low !== undefined) bounds.push({ u: 0, v: p.low });
      }
    };
    const y = s.match(/^(?:y|f\(x\))=(.+)$/);
    if (y && /x/.test(y[1])) {
      ys.push(y[1]);
      continue;
    }
    // 방정식 · 부등식: 오른쪽이 0 또는 k
    const rel = s.match(/^(.*x.*?)(=|\\ge|\\le|<|>)(0|k)$/);
    if (rel && !/\\alpha|\\beta/.test(s) && !/^-?[\d.]*(\\le|<)x/.test(s)) {
      add(polyOf(rel[3] === "0" ? rel[1] : `${rel[1]}-(k)`));
      continue;
    }
    if (mode === "position") {
      if (/\\alpha|\\beta/.test(s)) {
        // 위치의 경계는 «-2<\alpha<1<\beta» 같은 부등식의 수뿐이다. «\alpha^2+\beta^2=25» 의 지수와 값은 x 축 위의 자리가 아니다
        // (HC10232 두 번째 독립 검토: 그 수를 경계로 읽어 x→-x 로 같은 문항을 놓쳤다). 그 등식은 글 그대로 열쇠에 붙인다 —
        // x→-x 에서는 그대로이고, 평행이동 · 배율로는 같은 등식이 되지 않는다.
        if (/=/.test(s)) tags.push(s);
        else if (!/\^/.test(s))
          for (const n of s.replace(/\\alpha|\\beta/g, "").matchAll(new RegExp(NUM, "g"))) bounds.push({ u: 0, v: numOf(n[0]) });
        continue;
      }
      if (new RegExp(`^(${NUM})$`).test(s)) bounds.push({ u: 0, v: numOf(s) });
      const kb = s.match(/^k(?:([+-])(\d+))?$/);
      if (kb && after !== "의") bounds.push({ u: 1, v: kb[1] ? (kb[1] === "-" ? -1 : 1) * Number(kb[2]) : 0 });
    }
    if (mode === "range") {
      // 범위: a≤x≤b, a<x<b, x≥a 등
      const r = s.match(new RegExp(`^(?:(${NUM})(?:\\\\le|<))?x(?:(?:\\\\le|<|\\\\ge|>)(${NUM}))?$`));
      if (r && (r[1] !== undefined || r[2] !== undefined)) {
        if (r[1] !== undefined) bounds.push({ u: 0, v: numOf(r[1]) });
        if (r[2] !== undefined) bounds.push({ u: 0, v: numOf(r[2]) });
      }
    }
  }
  if (ys.length === 2) {
    const p = polyOf(`${ys[0]}-(${ys[1]})`);
    if (p && p.poly[2].some((c) => Math.abs(c) > EPS)) {
      polys.push(p.poly);
      kinds.push(p.kind);
    } else {
      const q = polyOf(`${ys[1]}-(${ys[0]})`);
      if (q) {
        polys.push(q.poly);
        kinds.push(q.kind);
      }
    }
  } else if (ys.length === 1) {
    const p = polyOf(ys[0]);
    if (p) {
      polys.push(p.poly);
      kinds.push(p.kind);
    }
  }
  if (mode === "sign") bounds.push({ u: 0, v: 0 });
  const seen = new Set<string>();
  return {
    polys,
    kinds,
    bounds: bounds.filter((b) => {
      const k = `${b.u},${b.v}`;
      return !seen.has(k) && (seen.add(k), true);
    }),
    tags,
  };
}

/** p(x + x0, k + k0) */
function shift(p: Poly, x0: number, k0: number): Poly {
  const out = [0, 1, 2].map(() => [0, 0, 0]);
  const binom = [[1], [1, 1], [1, 2, 1]];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const c = p[i][j];
      if (Math.abs(c) < EPS) continue;
      for (let a = 0; a <= i; a++)
        for (let b = 0; b <= j; b++) out[a][b] += c * binom[i][a] * x0 ** (i - a) * binom[j][b] * k0 ** (j - b);
    }
  return out;
}
const kpoly = (p: Poly, i: number) => p[i]; // x^i 의 계수(k 의 식)
const evalK = (c: number[], k: number) => c[0] + c[1] * k + c[2] * k * k;

/** 실근(차수 3 이하) */
function realRoots(c: number[]): number[] {
  let d = c.length - 1;
  while (d > 0 && Math.abs(c[d]) < EPS) d--;
  if (d <= 0) return [];
  if (d === 1) return [-c[0] / c[1]];
  if (d === 2) {
    const [a0, a1, a2] = c;
    const D = a1 * a1 - 4 * a2 * a0;
    if (D < -EPS) return [];
    const s = Math.sqrt(Math.max(D, 0));
    return [(-a1 - s) / (2 * a2), (-a1 + s) / (2 * a2)];
  }
  // 3차: 도함수의 근으로 구간을 나누고 이분법
  const f = (x: number) => c[0] + c[1] * x + c[2] * x * x + c[3] * x ** 3;
  const crit = realRoots([c[1], 2 * c[2], 3 * c[3]]).sort((a, b) => a - b);
  const pts = [-1e6, ...crit, 1e6];
  const out: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    let [lo, hi] = [pts[i], pts[i + 1]];
    if (Math.abs(f(lo)) < 1e-9) out.push(lo);
    if (f(lo) * f(hi) > 0) continue;
    for (let t = 0; t < 200; t++) {
      const m = (lo + hi) / 2;
      if (f(lo) * f(m) <= 0) hi = m;
      else lo = m;
    }
    out.push((lo + hi) / 2);
  }
  return out;
}

/** 원점 후보: 첫 식의 축 x = -B(k)/(2A(k)) 와 경계 x = u k + v 가 만나는 점 */
function centers(item: PosItem, first: number): [number, number][] {
  const p = item.polys[first];
  const [C, B, A] = [kpoly(p, 0), kpoly(p, 1), kpoly(p, 2)];
  const out: [number, number][] = [];
  for (const b of item.bounds) {
    // 2A(k)(u k + v) + B(k) = 0
    const eq = [0, 0, 0, 0];
    for (let j = 0; j < 3; j++) {
      eq[j] += 2 * A[j] * b.v + B[j];
      eq[j + 1] += 2 * A[j] * b.u;
    }
    const ks = realRoots(eq).filter((k) => Math.abs(evalK(A, k)) > EPS);
    if (ks.length) for (const k of ks) out.push([b.u * k + b.v, k]);
    else {
      // 축이 경계와 나란하다: x 는 경계에, k 는 처음으로 k 에 따라 변하는 계수의 꼭짓점(이차) · 근(일차)에
      const q = shift(p, b.v, 0);
      let k0 = 0;
      for (const i of [2, 1, 0]) {
        const c = kpoly(q, i);
        if (Math.abs(c[2]) > EPS) {
          k0 = -c[1] / (2 * c[2]);
          break;
        }
        if (Math.abs(c[1]) > EPS) {
          k0 = -c[0] / c[1];
          break;
        }
      }
      out.push([b.u * k0 + b.v, k0]);
    }
  }
  if (!out.length) {
    // 경계가 없으면(«모든 실수 k 에 대하여 두 근 사이에 a») x 와 k 를 함께 옮길 기준이 없다. 두 문자의 이차식이면 그 정류점
    // (∂/∂x = ∂/∂k = 0)을 원점으로 삼는다 — 평행이동 · 배율이 정류점을 정류점으로 옮긴다(HC10232 두 번째 독립 검토: 두 문자의 식의
    // 배율로 같은 문항을 놓쳤다). k^2 의 항이 없거나(조건이 <보기>에 있는 문항은 식만으로는 거의 다 같아진다), 이차보다 높은
    // 항이 있거나, 정류점이 하나로 정해지지 않으면 옮기지 않는다.
    const high = p.some((row, i) => row.some((c, j) => i + j > 2 && Math.abs(c) > EPS));
    const [c20, c11, c02, c10, c01] = [p[2][0], p[1][1], p[0][2], p[1][0], p[0][1]];
    const det = 4 * c20 * c02 - c11 * c11;
    if (!high && Math.abs(c02) > EPS && Math.abs(det) > EPS)
      out.push([(-c10 * 2 * c02 + c01 * c11) / det, (-2 * c20 * c01 + c11 * c10) / det]);
    else out.push([0, 0]);
  }
  void C;
  return out;
}

const r6 = (x: number) => String(Math.round(x * 1e6) / 1e6 + 0);

/** 원점을 옮긴 뒤 배율과 부호를 맞춘 글 가운데 가장 작은 것 */
function normalized(item: PosItem, order: number[], x0: number, k0: number): string {
  const polys = order.map((i) => shift(item.polys[i], x0, k0));
  const kinds = order.map((i) => item.kinds[i]);
  const bounds = item.bounds.map((b) => ({ u: b.u, v: b.u * k0 + b.v - x0 }));
  // 로그 크기: 단항식 c x^i k^j → c · s_e · λ^i · a^j. 미지수 [log a, log λ, log s_0, log s_1 …]
  const nU = 2 + polys.length;
  const rows: { w: number[]; y: number }[] = [];
  polys.forEach((p, e) => {
    for (const i of [2, 1, 0])
      for (const j of [0, 1, 2])
        if (Math.abs(p[i][j]) > 1e-9) {
          const w = Array(nU).fill(0);
          w[0] = j;
          w[1] = i;
          w[2 + e] = 1;
          rows.push({ w, y: -Math.log(Math.abs(p[i][j])) });
        }
  });
  // 경계: X = (u a / λ) K + v / λ — 축이 정하지 못한 배율을 경계의 가장 큰 크기로 정한다
  const bigV = Math.max(0, ...bounds.map((b) => Math.abs(b.v)));
  if (bigV > 1e-9) {
    const w = Array(nU).fill(0);
    w[1] = -1;
    rows.push({ w, y: -Math.log(bigV) });
  }
  const picked: typeof rows = [];
  for (const r of rows) if (rank([...picked, r].map((x) => x.w), nU) > picked.length) picked.push(r);
  const sol = solve(picked.map((r) => r.w), picked.map((r) => r.y), nU);
  const [la, ll] = [sol[0], sol[1]];
  const outs: string[] = [];
  const xFree = kinds.every((k) => k === "x");
  for (const sa of [1, -1])
    for (const sl of xFree ? [1, -1] : [1]) {
      const a = sa * Math.exp(la);
      const l = sl * Math.exp(ll);
      const ps = polys.map((p, e) => {
        const s = Math.exp(sol[2 + e]);
        const q = p.map((row, i) => row.map((c, j) => c * s * l ** i * a ** j));
        // 식의 부호: 첫 0 아닌 계수를 양수로
        const flat = q.flat();
        const f = flat.find((c) => Math.abs(c) > 1e-9) ?? 1;
        return q.map((row) => row.map((c) => (f < 0 ? -c : c)));
      });
      const bs = bounds
        .map((b) => [(b.u * a) / l, b.v / l])
        .map(([u, v]) => `${r6(u)}k${r6(v)}`)
        .sort();
      outs.push(`${kinds.join("")}|${ps.map((p) => p.flat().map(r6).join(",")).join(";")}|${bs.join(";")}`);
    }
  return outs.sort()[0];
}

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
const rank = (ws: number[][], n: number) => eliminate(ws, null, n).rank;
function solve(W: number[][], y: number[], n: number): number[] {
  const s = Array(n).fill(0);
  const { A, piv } = eliminate(W, y, n);
  piv.forEach((c, i) => (s[c] = A[i][n] / A[i][c]));
  return s;
}

/** 문항의 열쇠. 이차식을 못 읽으면 undefined */
export function positionKeyOf(content: string, mode: Mode): string | undefined {
  const item = readItem(content, mode);
  if (!item.polys.length) return undefined;
  const orders = item.polys.length === 2 ? [[0, 1], [1, 0]] : [item.polys.map((_, i) => i)];
  const outs: string[] = [];
  for (const order of orders) for (const [x0, k0] of centers(item, order[0])) outs.push(normalized(item, order, x0, k0));
  const tags = item.tags?.length ? `${[...item.tags].sort().join(";")}|` : "";
  return `${item.bounds.length}|${tags}${outs.sort()[0]}`;
}
