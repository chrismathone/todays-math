/**
 * 방정식 차시 확장 판 g 묶음(HC10206 ~ HC10208)이 함께 쓰는 도구.
 *
 * - `qkey`: 차시 전체에서 견주는 «같은 수» 열쇠(`More.same`). 이차방정식의 두 근을 같은 배로 늘이거나(식 전체의
 *   상수배 포함) x를 -x로 바꾼 것을 지운다. 평행이동(x → x-h)은 지우지 않는다: 근의 공식 · 완전제곱식의 계산은
 *   평행이동으로 같은 일이 되지 않는다. 답이 평행이동에 따라 바뀌지 않는 유형은 제 `twin`에서 따로 지운다.
 * - `wrongs`: 객관식 오답을 설명대로 다시 계산한 값과 견준다(`More.audit`). 값은 저작 쪽 표기 도구를 쓰지 않고
 *   인쇄된 글을 검산 쪽 파서(`check.ts`)로 다시 읽어 수로 견준다.
 */
import { aim, remark, seat } from "../../more";
import type { HighCase, Marked, Wrong } from "../../spec";
import { frac, squareFreePart } from "../same";
import { C, approx, type G } from "./check";
import { rootText, type Root } from "./kit";

export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
export const gcd3 = (a: number, b: number, c: number) => gcd(gcd(a, b), c);
/** 제곱수인가 */
export const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));

/**
 * 이차방정식 ax²+bx+c=0(정수 계수)의 «같은 수» 열쇠. 근에 a를 곱한 두 수의 합 -b, 곱 ac로 본다. 두 근을 같은 배로
 * 늘이거나 x를 -x로 바꾸면 같은 열쇠이다. 근이 실수인지 허수인지는 열쇠에 남긴다.
 */
export function qkey(a: number, b: number, c: number): string {
  if (!a) throw Error("이차식이 아닙니다.");
  const S = -b;
  const D = S * S - 4 * a * c;
  if (D === 0) return S === 0 ? "q:0" : "q:d";
  const kind = D < 0 ? "c" : "r";
  return S === 0
    ? `q:${kind}:0:${squareFreePart(D)}`
    : `q:${kind}:${frac(S * S, Math.abs(D))}`;
}
/** 두 근이 p±√w i(또는 p±√w)인 x²의 계수가 1인 식의 열쇠 */
export const qkeyOfRoots = (p: number, w: number, imaginary = true) =>
  qkey(1, -2 * p, imaginary ? p * p + w : p * p - w);

/** 두 근의 꼴 (top ± √rad (i))/den 을 약분하여 지면에 쓴다. side가 -1이면 근호 앞의 부호가 반대인 근이다. */
export function rootOfParts(
  top: number,
  rad: number,
  den: number,
  imaginary: boolean,
  side: 1 | -1 = 1,
): string {
  if (rad <= 0 || !den) throw Error(`근호 안 ${rad}, 분모 ${den}`);
  let [k, m] = [1, rad];
  for (let d = 2; d * d <= m; d++)
    while (m % (d * d) === 0) [k, m] = [k * d, m / (d * d)];
  let [p, s, e] = [top, side, den];
  if (e < 0) [p, s, e] = [-p, -s as 1 | -1, -e];
  const g = gcd(gcd(Math.abs(p), k), e) || 1;
  const r: Root = { p: p / g, k: k / g, m, d: e / g, imaginary };
  return rootText(r, s as 1 | -1);
}

/** 인쇄된 수(복소수 · 근호 · 분수)의 근삿값 */
export function valueOf(text: string | number): G {
  const t = String(text).replace(/\$/g, "").trim();
  return approx(C(t));
}
const near = (a: G, b: G) =>
  Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/**
 * 오답마다 설명대로 다시 계산한 값(`expect[설명]`)과 보기의 값이 같은지, 서로 다른 오답이 넷 이상이고 정답과
 * 다른지 본다. 흠이 있으면 그 까닭. 설명이 표에 없는 오답도 흠이다(확인하지 못한 설명).
 */
export function wrongs(
  item: Pick<HighCase, "answer"> & { wrong?: readonly Wrong[] },
  expect: Readonly<Record<string, number | G>>,
): string | false {
  const answer = valueOf(item.answer);
  const seen: G[] = [answer];
  for (const [v, why] of item.wrong ?? []) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    const w: G = typeof want === "number" ? [want, 0] : want;
    let got: G;
    try {
      got = valueOf(v);
    } catch {
      return `읽을 수 없는 보기 ${v}`;
    }
    if (!near(got, w))
      return `«${why}»대로 하면 ${w.join(",")}인데 보기는 ${v}`;
    if (near(got, answer)) return `오류대로 해도 정답이 나온다: ${why}`;
    if (seen.some((s) => near(s, got))) return `같은 값의 오답: ${v}`;
    seen.push(got);
  }
  return seen.length >= 5 ? false : "서로 다른 오답이 넷이 아님";
}
/** 오답을 통째로 바꾸고 수 보기의 정답 자리를 조건마다 돌린다. */
export const rewrite = (
  item: HighCase,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): HighCase => aim({ ...item, wrong: [...wrong] }, seat(args));
/** 정답 자리를 조건이 정한 곳에 놓을 수 있는가(수 보기). 놓을 수 없으면 `aim`이 끝으로 붙어 번호가 몰린다. */
export function fits(
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
) {
  const seen = new Set<number>([answer]);
  let [lo, hi] = [0, 0];
  for (const [v] of wrong) {
    const x = Number(String(v).replace(/\$/g, ""));
    if (!Number.isFinite(x) || seen.has(x)) continue;
    seen.add(x);
    if (x < answer) lo++;
    else hi++;
  }
  const at = seat(args);
  return at >= Math.max(0, 4 - hi) && at <= Math.min(4, lo);
}
/**
 * 정해진 차례로 섞는다(`grid.ts`의 `spread`와 같은 뜻). 후보가 수십만인 격자에서 sha256 대신 가벼운 지문(FNV)을
 * 쓴다. 난수를 쓰지 않으므로 언제나 같은 차례이다.
 */
export function mix<T>(list: readonly T[], salt: string): T[] {
  const mark = (v: T) => {
    let h = 2166136261;
    for (const ch of `${salt}|${JSON.stringify(v)}`)
      h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    return h;
  };
  return list
    .map((v) => [mark(v), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
}
/**
 * 평행이동(x → x-h) · 식 전체의 상수배 · x를 -x로 바꾼 것을 모두 지운 열쇠(HC10206 검토 — «(x+2)²=-18»과
 * «2(x+5)²=-36»은 같은 문항). 두 근의 차의 제곱 (b²-4ac)/a²만 남는다. 허근이면 허수부분의 제곱의 -4배이다.
 * 유형 안(`twin`)에서만 쓴다: 차시 전체에서 쓰면 허수부분이 같은 근은 모든 유형에서 한 번만 쓰인다.
 */
export function shiftKey(a: number, b: number, c: number): string {
  if (!a) throw Error("이차식이 아닙니다.");
  return `s:${frac(b * b - 4 * a * c, a * a)}`;
}
/** 두 근이 p±√w i(허근) · p±√w(실근)인 식의 `shiftKey` — p는 지워진다. */
export const shiftOfRoots = (w: number, imaginary = true) =>
  `s:${frac(imaginary ? -4 * w : 4 * w, 1)}`;
/** 채점 줄의 칸을 여럿 바꾼다(`remark`를 차례로). 줄 번호는 바꾸기 전의 해설 줄 차례이다. */
export const remarks = (
  item: HighCase,
  rows: readonly (readonly [at: number, part: 0 | 1 | 2 | 3, text: string])[],
): HighCase =>
  rows.reduce((it, [at, part, text]) => remark(it, at, part, text), item);
/**
 * 해설 줄 `from`(채점 줄이 아닌 줄)을 채점 줄 `at`의 만점 줄에 붙인다. 앞에 있던 줄은 앞에, 뒤에 있던 줄은 뒤에
 * 붙는다. 발문이 요구한 판단(버리는 까닭 · 결론)을 만점의 조건에 넣을 때 쓴다(HC10206 검토 — 새 채점 줄을
 * 끼우면 검산의 «채점 줄마다 중간값»이 한 줄씩 밀린다). 해설의 글은 그대로이고 묶음만 바뀐다.
 */
export function absorb(
  item: HighCase,
  at: number,
  from: readonly number[],
): HighCase {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  const text = (i: number) => {
    const l = item.steps[i];
    if (typeof l !== "string") throw Error(`${i}번 줄은 채점 줄입니다.`);
    return l;
  };
  const full = [
    ...from.filter((i) => i < at).map(text),
    line[0],
    ...from.filter((i) => i > at).map(text),
  ].join(" ");
  const next = [
    full,
    line[1],
    line[2],
    line[3],
    ...(line[4] ? [line[4]] : []),
  ] as unknown as Marked;
  return {
    ...item,
    steps: item.steps.flatMap((l, i) =>
      from.includes(i) ? [] : i === at ? [next] : [l],
    ),
  };
}
/**
 * 채점 줄 `at`의 만점 글 앞에 판단 한 마디를 붙인다. 줄 수는 그대로여서(서술형은 풀이 줄이 다섯 이상이어야 한다)
 * 줄을 접을 수 없는 문항에 쓴다. 검산의 근거 줄은 만점 글 안에 그대로 남는다.
 */
export function lead(
  item: HighCase,
  at: number,
  text: string,
  after = "",
): HighCase {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  const next = [
    `${text}${line[0]}${after}`,
    line[1],
    line[2],
    line[3],
    ...(line[4] ? [line[4]] : []),
  ] as unknown as Marked;
  return { ...item, steps: item.steps.map((l, i) => (i === at ? next : l)) };
}
/** 부호를 바꾼 꼴과 같은 열쇠(사전순으로 앞의 것) */
export const signless = (...vs: number[]) =>
  [vs.join(","), vs.map((v) => -v || 0).join(",")].sort()[0];
