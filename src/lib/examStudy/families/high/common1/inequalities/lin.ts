/**
 * 연립일차부등식(2) 이후의 저작 도구: 상수 문자가 든 일차부등식 하나와 그 해의 끝점, 끝점의 조건을
 * 문자에 대하여 푸는 문장. 저작 쪽만 쓴다. 검산은 `check.ts`가 발문의 글을 다시 읽어 푼다.
 */
import {
  F,
  cx,
  end,
  fadd,
  fdiv,
  feq,
  flip,
  fmul,
  fsub,
  fv,
  lin,
  num,
  rs,
  seq,
  single,
  strict,
  type Frac,
  type Region,
  type Rel,
} from "./kit";

/** 왼쪽 x·x + l·(문자) + c, 오른쪽 X·x + C 인 일차부등식. 문자가 없으면 l = 0 */
export type Lin = readonly [
  x: number,
  l: number,
  c: number,
  rel: Rel,
  X: number,
  C: number,
];
/** 이항하여 정리한 A x (rel) B·문자 + K */
export type Parts = { A: number; B: number; K: number; rel: Rel };
const terms = (list: [number, string][]) => seq(list.filter(([c]) => c)) || "0";
export const linT = ([x, l, c, r, X, C]: Lin, name = "a") =>
  `${terms([
    [x, "x"],
    [l, name],
    [c, ""],
  ])}${rs(r)}${terms([
    [X, "x"],
    [C, ""],
  ])}`;
export const parts = ([x, l, c, rel, X, C]: Lin): Parts => ({
  A: x - X,
  B: -l,
  K: C - c,
  rel,
});
const P = (L: Lin | Parts): Parts => ("A" in L ? L : parts(L));
/** 해의 부등호: x (solRel) 끝점 */
export const solRel = (L: Lin | Parts): Rel => {
  const p = P(L);
  return p.A < 0 ? flip(p.rel) : p.rel;
};
/** 해가 x의 값이 큰 쪽으로 열려 있는가 */
export const isUp = (L: Lin | Parts) => {
  const r = solRel(L);
  return r === ">" || r === "\\ge";
};
/** 끝점이 해에 속하는가 */
export const closed = (L: Lin | Parts) => !strict(P(L).rel);
const asF = (v: Frac | number) => (typeof v === "number" ? F(v) : v);
/** 문자가 v일 때의 끝점 */
export function endAt(L: Lin | Parts, v: Frac | number = 0): Frac {
  const { A, B, K } = P(L);
  return fdiv(fadd(fmul(F(B), asF(v)), F(K)), F(A));
}
/** 문자가 v일 때의 해 */
export const xRegion = (L: Lin | Parts, v: Frac | number = 0): Region =>
  single(solRel(L), endAt(L, v));
/** 끝점이 t가 되는 문자의 값 */
export function letterFor(L: Lin | Parts, t: Frac | number): Frac {
  const { A, B, K } = P(L);
  if (!B) throw Error("문자가 없는 부등식입니다.");
  return fdiv(fsub(fmul(asF(t), F(A)), F(K)), F(B));
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 끝점 (b·문자 + k)/d, d > 0, 약분한 것 */
export function endForm(L: Lin | Parts) {
  const { A, B, K } = P(L);
  let [b, k, d] = A < 0 ? [-B, -K, -A] : [B, K, A];
  const g = gcd(gcd(b, k), d) || 1;
  [b, k, d] = [b / g, k / g, d / g];
  return { b, k, d };
}
/** 끝점을 문자의 식으로 쓴 글 */
export function endT(L: Lin | Parts, name = "a"): string {
  const { b, k, d } = endForm(L);
  if (!b) return num(F(k, d));
  if (d === 1) return lin(b, k, name);
  if (!k && b < 0) return `-\\dfrac{${lin(-b, 0, name)}}{${d}}`;
  return `\\dfrac{${lin(b, k, name)}}{${d}}`;
}
/** 정리한 식의 우변 */
const rhsT = ({ B, K }: Parts, name: string) => (B ? lin(B, K, name) : `${K}`);
/** 이미 쓴 부등식 text 를 풀어 해를 얻는 문장. label 은 «첫째 부등식» 처럼 */
export function solveText(
  text: string,
  L: Parts,
  label: string,
  name = "a",
): string {
  const head = `${label} $${text}$에서 이항하여 정리하면 $${cx(L.A)}${rs(L.rel)}${rhsT(L, name)}$이`;
  const sol = `$${solT(L, name)}$`;
  if (L.A === 1) return `${head}다.`;
  return L.A < 0
    ? `${head}고, 양변을 음수 $${L.A}$로 나누면 부등호의 방향이 바뀌어 ${sol}이다.`
    : `${head}고, 양변을 $${L.A}$로 나누면 ${sol}이다.`;
}
export const solveT = (L: Lin, label: string, name = "a") =>
  solveText(linT(L, name), parts(L), label, name);
/** 해의 글. x (부등호) 끝점 */
export const solT = (L: Lin | Parts, name = "a") =>
  `x${rs(solRel(L))}${endT(L, name)}`;

/* ── 끝점의 조건을 문자에 대하여 푼다 ─────────────────────────────────────── */

const lt = (inc: boolean) => (inc ? "\\le " : "<");
/** p·문자 (rel) r 의 마지막 걸음 */
function lastStep(p: number, rel: Rel, r: Frac, name: string) {
  const out = fdiv(r, F(p));
  const rr = p < 0 ? flip(rel) : rel;
  const sol = `$${name}${rs(rr)}${num(out)}$`;
  const text =
    p === 1
      ? ""
      : p < 0
        ? `양변을 음수 $${p}$로 나누면 부등호의 방향이 바뀌어 `
        : `양변을 $${p}$로 나누면 `;
  return { text, sol, region: single(rr, out) };
}
/** 상수 k 를 옮기는 말 */
const moveK = (k: number, each: boolean) =>
  k > 0
    ? `${each ? "각 변" : "양변"}에서 $${k}$를 빼면`
    : `${each ? "각 변" : "양변"}에 $${-k}$를 더하면`;
/** 끝점 E 에 대한 조건 E (rel) t 를 문자에 대하여 푼 문장(«…에서 …이다.»)과 문자의 범위 */
export function solveForLetter(
  L: Lin | Parts,
  rel: Rel,
  t: Frac | number,
  name = "a",
) {
  const { b, k, d } = endForm(L);
  const T = asF(t);
  const dt = fmul(F(d), T);
  const moved = fsub(dt, F(k));
  const said: string[] = [];
  if (d !== 1)
    said.push(
      `양변에 $${d}$를 곱하면 $${lin(b, k, name)}${rs(rel)}${num(dt)}$이고`,
    );
  if (k)
    said.push(`${moveK(k, false)} $${cx(b, name)}${rs(rel)}${num(moved)}$이고`);
  const last = lastStep(b, rel, moved, name);
  const head = `$${endT(L, name)}${rs(rel)}${num(T)}$에서`;
  if (b === 1 && said.length)
    said[said.length - 1] = said[said.length - 1].replace(/이고$/, "이다");
  const body = said.length ? ` ${said.join(", ")}` : "";
  return {
    text:
      b === 1
        ? `${head}${body || ` ${last.sol}이다`}.`
        : `${head}${body}${body ? ", " : " "}${last.text}${last.sol}이다.`,
    region: last.region,
  };
}
/** lo (≤ 또는 <) E (≤ 또는 <) hi 를 문자에 대하여 푼 문장과 범위 */
export function boxForLetter(
  L: Lin | Parts,
  lo: Frac | number,
  loIn: boolean,
  hi: Frac | number,
  hiIn: boolean,
  name = "a",
) {
  const { b, k, d } = endForm(L);
  const [Lo, Hi] = [asF(lo), asF(hi)];
  const box = (l: Frac, m: string, h: Frac, li = loIn, hi2 = hiIn) =>
    `${num(l)}${lt(li)}${m}${lt(hi2)}${num(h)}`;
  const said: string[] = [];
  let [l1, h1] = [fmul(F(d), Lo), fmul(F(d), Hi)];
  if (d !== 1)
    said.push(`각 변에 $${d}$를 곱하면 $${box(l1, lin(b, k, name), h1)}$이고`);
  [l1, h1] = [fsub(l1, F(k)), fsub(h1, F(k))];
  if (k) said.push(`${moveK(k, true)} $${box(l1, cx(b, name), h1)}$이고`);
  let [li, hi2] = [loIn, hiIn];
  if (b !== 1) {
    let [l2, h2] = [fdiv(l1, F(b)), fdiv(h1, F(b))];
    if (b < 0) {
      [l2, h2] = [h2, l2];
      [li, hi2] = [hi2, li];
    }
    said.push(
      `${b < 0 ? `각 변을 음수 $${b}$로 나누면 부등호의 방향이 바뀌어` : `각 변을 $${b}$로 나누면`} $${box(l2, name, h2, li, hi2)}$이다`,
    );
    [l1, h1] = [l2, h2];
  } else if (said.length)
    said[said.length - 1] = said[said.length - 1].replace(/이고$/, "이다");
  const region: Region = [{ lo: end(l1, li), hi: end(h1, hi2) }];
  const head = `$${box(Lo, endT(L, name), Hi)}$에서`;
  return {
    text: said.length ? `${head} ${said.join(", ")}.` : "",
    region,
  };
}
/** E1 (rel) E2 를 문자에 대하여 푼 문장과 범위. 두 끝점은 모두 문자의 식이다. */
export function compareForLetter(
  L1: Lin | Parts,
  rel: Rel,
  L2: Lin | Parts,
  name = "a",
) {
  const [e1, e2] = [endForm(L1), endForm(L2)];
  const D = (e1.d * e2.d) / gcd(e1.d, e2.d);
  const [m1, m2] = [D / e1.d, D / e2.d];
  const p = m1 * e1.b - m2 * e2.b;
  const r = F(m2 * e2.k - m1 * e1.k);
  if (!p) throw Error("문자의 계수가 0입니다.");
  const head = `$${endT(L1, name)}${rs(rel)}${endT(L2, name)}$에서`;
  const mul =
    D !== 1
      ? ` 양변에 $${D}$를 곱하면 $${lin(m1 * e1.b, m1 * e1.k, name)}${rs(rel)}${lin(m2 * e2.b, m2 * e2.k, name)}$이고,`
      : "";
  const last = lastStep(p, rel, r, name);
  return {
    text: `${head}${mul} 이항하여 정리하면 $${cx(p, name)}${rs(rel)}${num(r)}$${p === 1 ? "이다." : `이고, ${last.text}${last.sol}이다.`}`,
    region: last.region,
  };
}

/**
 * 문자의 값에 따라 참과 거짓이 바뀌는 조건의 범위. 바뀔 수 있는 점은 저작이 식에서 구해 넘긴다.
 * 점과 점 사이의 한 값, 점 자체에서 조건을 본다.
 */
export function fsweep(
  cuts: readonly Frac[],
  test: (v: Frac) => boolean,
): Region {
  const cs = [...cuts]
    .sort((p, q) => fv(p) - fv(q))
    .filter((c, i, all) => !i || !feq(c, all[i - 1]));
  const mid = (p: Frac, q: Frac) => fdiv(fadd(p, q), F(2));
  const gaps = [
    fsub(cs[0], F(1)),
    ...cs.slice(1).map((c, i) => mid(cs[i], c)),
    fadd(cs[cs.length - 1], F(1)),
  ].map(test);
  const out: Region = [];
  let open: Region[number] | undefined;
  const close = (hi?: Region[number]["hi"]) => {
    if (open) out.push(hi ? { ...open, hi } : open);
    open = undefined;
  };
  gaps.forEach((gap, i) => {
    if (gap && !open) open = i ? { lo: end(cs[i - 1], false) } : {};
    const c = cs[i];
    if (c === undefined) return;
    const on = test(c);
    if (on && !open) open = { lo: end(c, true) };
    if (!on && open) close(end(c, false));
    if (on && open && !gaps[i + 1]) close(end(c, true));
  });
  close();
  return out;
}
export { strict };
