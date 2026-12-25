/**
 * HC10223 일차부등식, 연립일차부등식(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `i23.ts`는 고치지 않는다. 공개한 유형은 같은 풀이 함수에 새 조건을 주어 `<키>~2`로 늘린다.
 * - 상수만 달라 풀이의 판단이 같은 묶음은 늘린 문항만 세어 다섯까지 둔다(총괄 기준 2026-12-24).
 * - 같은 유형 안의 겹침 열쇠(`twin`)는 답에 쓰이는 값만으로: 양변에 같은 수를 곱한 것, x를 -x로 바꾼 것,
 *   정수만큼 옮긴 것(정수인 해의 개수처럼 옮겨도 판단이 같은 문항), 두 변수를 맞바꾼 것을 지운다.
 * - 차시 전체의 «같은 수» 열쇠(`same`)는 연립의 해 · 두 변수의 범위로 «묻는 값만 다른 문항»을 막는다.
 * - 이차부등식(HC10226)은 쓰지 않는다(이 차시의 바탕 유형이 이미 그렇다).
 *
 * 늘리지 않는 유형과 까닭
 * - properties-of-inequality, zero-coefficient-claims: <보기> 세 문장이 손으로 적은 다섯 묶음뿐이다. 새 묶음은
 *   새 문장이어서 늘린 판이 아니라 새 구조로 다룬다.
 * - letter-coefficient-sign: 조건(문자의 대소 · 부호)과 인수분해 문장을 손으로 적은 다섯 조건이다.
 * - zero-coefficient-conditions: 수 두 개(p, q)가 답을 옮기기만 하고(더하는 상수), 판단은 네 꼴(모든 실수 · 해가
 *   없음 × 등호)뿐인데 공개한 다섯 문항이 네 꼴을 모두 썼다.
 */
import { remark, retext, rewrong } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { X223_EXTRA } from "./x223extra";
import { i23 } from "./i23";
import { F as KF, type Frac } from "./kit";
import {
  boxKey,
  boxesKey,
  gcdOf,
  nz,
  range,
  rayKey,
  RELS,
  sample,
  spanKey,
  sturdy,
  type Box,
  type Rel,
} from "./xkit";

type Pair = readonly [number, number];
type Part = readonly [k: number, a: number, b: number];
type Side = readonly Part[];
type Ineq = readonly [left: Side, rel: Rel, right: Side];
type FBox = readonly [
  lo: { n: number; d: number },
  loIn: boolean,
  hi: { n: number; d: number },
  hiIn: boolean,
];
type Lettered = readonly [c: number, s: number, rel: Rel, d: number, e: number];

const F = (n: number, d = 1) => {
  const g = gcdOf(n, d) || 1;
  return d < 0 ? { n: -n / g, d: -d / g } : { n: n / g, d: d / g };
};
const closed = (r: Rel) => r === "\\le" || r === "\\ge";
const big = (r: Rel) => r === ">" || r === "\\ge";
/** 정리한 부등식 Ax (rel) C의 해. 끝 e, 오른쪽으로 뻗는가, 끝이 드는가 */
function ray(A: number, rel: Rel, C: number) {
  // 계수가 0이면 d가 0이다(부르는 쪽이 거른다).
  return {
    e: C / A,
    up: A > 0 ? big(rel) : !big(rel),
    in: closed(rel),
    n: C,
    d: A,
  };
}
/** 두 반직선의 공통부분(양 끝이 있어야 한다) */
function meet2(p: ReturnType<typeof ray>, r: ReturnType<typeof ray>) {
  if (!p.d || !r.d || p.up === r.up) return undefined;
  const [lo, hi] = p.up ? [p, r] : [r, p];
  if (lo.e >= hi.e) return undefined;
  return spanKey(F(lo.n, lo.d), lo.in, F(hi.n, hi.d), hi.in);
}
/** 두 반직선의 공통부분에 드는 정수의 개수(양 끝이 없거나 공통부분이 없으면 -1) */
function count2(p: ReturnType<typeof ray>, r: ReturnType<typeof ray>): number {
  if (!p.d || !r.d || p.up === r.up) return -1;
  const [lo, hi] = p.up ? [p, r] : [r, p];
  let n = 0;
  for (let k = Math.ceil(lo.e - 1e-9); k <= Math.floor(hi.e + 1e-9); k++) {
    if (Math.abs(k - lo.e) < 1e-9 && !lo.in) continue;
    if (Math.abs(k - hi.e) < 1e-9 && !hi.in) continue;
    n++;
  }
  return n;
}
/** 만점 문장이 re 에 맞는 채점 줄의 대안 뒤에 글을 잇는다(2026-12-24 검토). */
function alt(item: HighCase, re: RegExp, text: string): HighCase {
  const at = item.steps.findIndex(
    (l) => typeof l !== "string" && re.test(l[0] as string),
  );
  if (at < 0) return item;
  const line = item.steps[at] as Exclude<HighCase["steps"][number], string>;
  return remark(item, at, 2, `${line[2] as string} ${text}`);
}
/** 오답 설명 모두에 바꾸기를 한다. */
const rewords = (item: HighCase, from: RegExp, to: string): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).map((w) => [w[0], w[1].replace(from, to)]),
});
const sideSum = (s: Side, i: 1 | 2) => s.reduce((v, p) => v + p[0] * p[i], 0);
const collect = ([l, rel, r]: Ineq) =>
  ray(sideSum(l, 1) - sideSum(r, 1), rel, sideSum(r, 2) - sideSum(l, 2));
const onePair = (p: Pair, rel: Rel, q: Pair) =>
  ray(p[0] - q[0], rel, q[1] - p[1]);
const lcm = (a: number, b: number) => Math.abs(a * b) / gcdOf(a, b);
const frac = (
  u: number,
  p: number,
  m: number,
  rel: Rel,
  v: number,
  r: number,
  d: number,
) => {
  const L = lcm(m, d);
  return ray((L / m) * u - (L / d) * v, rel, (L / d) * r - (L / m) * p);
};
/** 분수 계수 «(ux+p)/m»이 약분되지 않는가 */
const lowest = (u: number, p: number, m: number) => gcdOf(u, p, m) === 1;
const ib = (lo: number, loIn: boolean, hi: number, hiIn: boolean): Box => [
  lo,
  loIn,
  hi,
  hiIn,
];
/** 끝이 정수인 범위 후보 */
const boxes = (lo: number, hi: number, len: number) =>
  range(lo, hi).flatMap((a) =>
    range(a + 1, Math.min(hi, a + len)).flatMap((b) =>
      [true, false].flatMap((ai) =>
        [true, false].map((bi) => ib(a, ai, b, bi)),
      ),
    ),
  );

/** 두 수의 짝(±1~3, 공약수 없음 — 공개한 조건처럼 «3a−3b» 같은 묶을 수 있는 계수는 쓰지 않는다) */
const PAIRS: readonly Pair[] = nz(-3, 3).flatMap((a) =>
  nz(-3, 3)
    .filter((b) => gcdOf(a, b) === 1)
    .map((b) => [a, b] as const),
);
/** x의 계수로 쓰는 짝: 공개한 조건처럼 a의 계수가 양수 */
const LEAD: readonly Pair[] = PAIRS.filter(([a]) => a > 0);
/**
 * 해설 · 답에 분모가 9보다 크거나 분자가 40보다 큰 분수가 나오면 버린다(«a=29/19 b» 같은 관계는 공개한 조건의
 * 크기를 벗어난다).
 */
function heavy(key: string, args: readonly unknown[]): string | false {
  const s = i23.specs.find((x) => x.key === key)!;
  try {
    const c = s.make(...(args as never[]));
    const text = [c.answer, ...c.steps.flat()].join(" ");
    for (const m of text.matchAll(/\\dfrac\{(\d+)\}\{(\d+)\}/g))
      if (Number(m[2]) > 9 || Number(m[1]) > 40) return "분수가 큼";
    return false;
  } catch {
    return false;
  }
}
/** 해의 끝 후보: 분모 1~7, 분자 ±1~12, 기약 */
const FRACS: readonly Frac[] = range(1, 7).flatMap((d) =>
  nz(-12, 12)
    .filter((n) => gcdOf(n, d) === 1)
    .map((n) => KF(n, d)),
);
/**
 * 답과 갈래가 같으면 같은 문항으로 본다. 관계식을 몇 배 하거나 문자를 바꿔 적은 쌍둥이는 답이 같아 여기서 걸린다.
 * 만들 수 없는 조건은 만들기가 따로 막으므로 열쇠는 비운다.
 */
function answerKey(key: string, args: readonly unknown[]): string {
  const s = i23.specs.find((x) => x.key === key)!;
  try {
    const c = s.make(...(args as never[]));
    return `${c.branch}|${c.form ?? 0}|${c.answer}`;
  } catch {
    return `만들 수 없음|${JSON.stringify(args)}`;
  }
}

export const x223: HighExpansion = {
  lesson: "HC10223",
  same: {},
  // 고르기 전에 변조 시험을 미리 돌린다(수 하나를 바꾸어도 답 · 중간값이 같은 조건을 버린다).
  more: sturdy(i23, {
    "fraction-coefficient-inequality": more<
      [number, number, number, number, number, number, Rel, number]
    >({
      domain:
        "(ux+p)/m − (qx+r)/d (rel) s. u, q는 1~3, p, r는 ±1~6, 분모 2~6(서로 다름), s는 ±1~4",
      when: "분자와 분모가 약분되지 않는다. 정리한 x의 계수가 0이 아니다. 실제 잘못의 보기가 넷 이상이다.",
      branch: "x의 계수가 양수 / 음수(나눌 때 방향이 바뀜)",
      load: "최소공배수 12 이하, 정리한 상수의 절댓값 40 이하",
      each: () =>
        sample(
          2400,
          1,
          [1, 2, 3],
          nz(-6, 6),
          [2, 3, 4, 5, 6],
          [1, 2, 3],
          nz(-6, 6),
          [2, 3, 4, 5, 6],
          RELS,
          nz(-4, 4),
        ),
      test: (u, p, m, q, r, d, rel, s) => {
        if (m === d || lcm(m, d) > 12) return "분모";
        if (!lowest(u, p, m) || !lowest(q, r, d)) return "약분됨";
        if (u === q && p === r) return "같은 분자";
        const k = frac(u, p, m, rel, q, r, d);
        const L = lcm(m, d);
        if (!k.d || Math.abs(k.n + L * s) > 40) return "계수";
        return false;
      },
      // 정리한 부등식이 같거나 x를 -x로 바꾼 것이면 같은 문항으로 본다.
      twin: (u, p, m, q, r, d, rel, s) => {
        const L = lcm(m, d);
        const A = (L / m) * u - (L / d) * q;
        const B = (L / m) * p - (L / d) * r;
        return rayKey(A, rel, L * s - B);
      },
      count: 5,
    }),
    "integers-in-system": more<[Ineq, Ineq]>({
      domain:
        "a x + b (rel) c x + d 두 개, 하나는 k(ax+b) 꼴(k는 2~3). 계수 1~5, 상수 ±1~9",
      when: "공통부분의 양 끝이 있고, 정수가 3개 이상 12개 이하이다.",
      branch: "끝점이 정수 / 끝점이 정수가 아님",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          3000,
          2,
          range(2, 5),
          nz(-9, 9),
          range(0, 4),
          nz(-9, 9),
          RELS,
          [1, 2, 3],
          range(1, 4),
          nz(-6, 6),
          range(0, 3),
          nz(-9, 9),
          RELS,
        ).map(
          ([a1, b1, c1, d1, r1, k, a2, b2, c2, d2, r2]) =>
            [
              [[[1, a1, b1]], r1, [[1, c1, d1]]],
              [[[k, a2, b2]], r2, [[1, c2, d2]]],
            ] as [Ineq, Ineq],
        ),
      test: (one, two) => {
        const p = collect(one);
        const r = collect(two);
        if (!p.d || !r.d || Math.abs(p.d) > 4 || Math.abs(r.d) > 4)
          return "분모";
        // 좌변과 우변의 상수항이 같은 꼴(«3x+3<3»)은 쓰지 않는다.
        if (one[0][0][2] === one[2][0][2] || two[0][0][2] === two[2][0][2])
          return "같은 상수항";
        const n = count2(p, r);
        return (n < 3 || n > 12) && "정수의 개수";
      },
      twin: (one, two) => meet2(collect(one), collect(two)) ?? "없음",
      same: (one, two) => [meet2(collect(one), collect(two)) ?? "!없음"],
      count: 5,
    }),
    "constant-from-number-line": more<[number, number, number, number, number]>(
      {
        domain:
          "form 0 · 1, x의 계수 p, q는 -3~6, 상수 r은 ±1~7, 끝점 m은 -6~6",
        when: "정리한 x의 계수 p-q가 0이 아니다.",
        branch: "x의 계수가 양수 / 음수",
        load: "a의 절댓값 30 이하",
        each: () =>
          sample(
            1500,
            3,
            [0, 1],
            range(-3, 6),
            range(-3, 6),
            nz(-7, 7),
            range(-6, 6),
          ),
        test: (form, p, q, r, m) => {
          const A = p - q;
          // |p-q|=1이면 공개한 풀이가 «1로 나누면 (a+6)/1»처럼 쓰므로 쓰지 않는다(공개한 다섯 문항은 모두 2 이상).
          if (Math.abs(A) < 2 || p === 0 || q === 0) return "계수";
          const a = form ? r - m * A : m * A - r;
          return (Math.abs(a) > 30 || a === 0) && "a";
        },
        // 답에 쓰이는 값: 정리한 계수 p-q, 상수 r, 끝점 m(p, q 각각은 답에 쓰이지 않는다)
        twin: (form, p, q, r, m) => `${form}|${p - q}|${r}|${m}`,
        count: 5,
      },
    ),
    "decimal-coefficient-least-integer": more<
      [number, number, number, number, number, Rel]
    >({
      domain:
        "0.lk(0.la x + 0.lb) 또는 0.la x + 0.lb, 우변 0.ra x + 0.rb. 소수 첫째 자리까지",
      when: "해가 x보다 큰 쪽으로 뻗어 가장 작은 정수가 있다. 세 오류가 모두 정답과 다르다.",
      branch: "음수로 나누어 방향이 바뀜 / 양수로 나눔",
      load: "정리한 상수의 절댓값 60 이하",
      each: () =>
        sample(
          3000,
          4,
          [0, 0, 2, 3, 4, 5],
          range(1, 15),
          nz(-30, 30),
          range(1, 15),
          nz(-30, 30),
          RELS,
        ),
      test: (lk, la, lb, ra, rb, rel) => {
        if (la % 10 === 0 && lb % 10 === 0 && !lk) return "정수 계수";
        const [a1, b1] = lk ? [lk * la, lk * lb] : [la, lb];
        const A = a1 - ra;
        if (!A || Math.abs(rb - b1) > 60) return "계수";
        if (lk && (la % 10 !== 0 || lb % 10 !== 0)) return "괄호 안은 정수";
        return !ray(A, rel, rb - b1).up && "가장 작은 정수가 없음";
      },
      twin: (lk, la, lb, ra, rb, rel) => {
        const [a1, b1] = lk ? [lk * la, lk * lb] : [la, lb];
        return rayKey(a1 - ra, rel, rb - b1);
      },
      // 늘리지 않는다: 소수 계수가 이 유형의 조건인데, 확장 판의 표기 검사(`machine`의 «소수점»)가 소수를 막는다.
      count: 0,
    }),
    "double-inequality-integer-sum": more<[Pair, Rel, Pair, Rel, Pair]>({
      domain: "ax+b (rel) cx+d (rel) ex+f. 계수 -2~6, 상수 ±1~15",
      when: "두 부등식의 공통부분에 양 끝이 있고 정수가 2~9개이다.",
      branch: "왼쪽 부등식이 아래 끝 / 위 끝을 정함",
      load: "정수의 합의 절댓값 40 이하",
      each: () =>
        sample(
          3000,
          5,
          range(-1, 6),
          nz(-12, 12),
          ["<", "\\le"] as Rel[],
          range(1, 6),
          nz(-12, 12),
          ["<", "\\le"] as Rel[],
          range(-2, 6),
          nz(-20, 20),
        ).map(
          ([a, b, r1, c, d, r2, e, f]) =>
            [[a, b], r1, [c, d], r2, [e, f]] as [Pair, Rel, Pair, Rel, Pair],
        ),
      test: (A, r1, B, r2, C) => {
        if (A[0] === B[0] || B[0] === C[0]) return "계수";
        const p = onePair(A, r1, B);
        const r = onePair(B, r2, C);
        if (!p.d || !r.d || Math.abs(p.d) > 3 || Math.abs(r.d) > 3)
          return "분모";
        const n = count2(p, r);
        return (n < 2 || n > 9) && "정수의 개수";
      },
      twin: (A, r1, B, r2, C) =>
        meet2(onePair(A, r1, B), onePair(B, r2, C)) ?? "없음",
      same: (A, r1, B, r2, C) => [
        meet2(onePair(A, r1, B), onePair(B, r2, C)) ?? "!없음",
      ],
      count: 5,
    }),
    "x-coefficient-from-solution": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "ax+p (rel) qx+r. p, r는 ±1~12, q는 ±1~6, 끝점 m은 ±1~6, 정답 자리 0~4",
      when: "정리한 x의 계수 (r-p)/m이 음의 정수이다(해의 방향이 바뀐다).",
      branch: "끝점을 포함하는 해 / 포함하지 않는 해",
      load: "a의 절댓값 20 이하",
      each: () =>
        sample(
          3000,
          6,
          [0, 1],
          nz(-12, 12),
          nz(-6, 6),
          nz(-12, 12),
          nz(-6, 6),
          [0, 1, 2, 3, 4],
        ),
      test: (form, p, q, r, m) => {
        const K = r - p;
        if (!K || K % m || K / m >= 0) return "계수가 음의 정수가 아님";
        return Math.abs(q + K / m) > 20 && "a";
      },
      // 답에 쓰이는 값: 정리한 상수 K=r-p, 끝점 m, q. 같은 K/m에 q만 다른 것(더하는 상수)도 같게 본다.
      twin: (form, p, q, r, m) => `${form}|${(r - p) / m}|${Math.abs(m)}`,
      // 검토 32④ · 33⑤ · 34③: 적힌 식은 끝점을 상수항으로 나눈 것이다.
      patch: (item) =>
        rewords(
          item,
          /^끝점을 계수로 나눈 것이 아니라 계수를 끝점으로 나눈 것으로 보아/,
          "상수항을 끝점으로 나누어야 하는데 거꾸로 끝점을 상수항으로 나누어",
        ),
      count: 5,
    }),
    "range-of-two-variable-expression": more<[Box, Box, number, number]>({
      domain: "x, y의 범위(끝 -5~6), 계수 ±1~4",
      when: "두 계수가 0이 아니다. 실제 잘못의 보기가 넷 이상이다.",
      branch: "등호가 남는 끝: 두 끝 / 한 끝 / 없음",
      load: "끝값의 절댓값 30 이하",
      each: () =>
        sample(3000, 7, boxes(-5, 6, 5), boxes(-5, 6, 5), nz(-4, 4), nz(-4, 4)),
      // 두 계수의 크기가 같으면 «-4(x+y)»처럼 한 범위로 끝난다. 끝이 0인 범위는 오답 설명의 계산 하나가 빠진다.
      test: (x, y, kx, ky) =>
        (Math.abs(kx) === Math.abs(ky) && "같은 크기의 계수") ||
        ([x[0], x[2], y[0], y[2]].includes(0) && "끝이 0"),
      twin: (x, y, kx, ky) => boxKey(x, kx, y, ky),
      same: (x, y, kx, ky) => [boxKey(x, kx, y, ky)],
      count: 5,
    }),
    "system-with-one-point-or-none": more<[Ineq, Ineq]>({
      domain:
        "a x + b (rel) c x + d 두 개(하나는 k(ax+b) 꼴). 끝점이 같은 정수",
      when: "두 끝점이 같다.",
      branch: "한 점 / 해가 없음",
      load: "끝점의 절댓값 8 이하",
      each: () =>
        // 끝점 e를 먼저 정하고 상수항을 맞춘다: (a-c)e = d-b, (ka-c)e = d-kb.
        sample(
          4000,
          8,
          range(1, 6),
          nz(-9, 9),
          range(0, 4),
          RELS,
          [1, 2, 3],
          range(-1, 5),
          nz(-6, 6),
          range(-1, 4),
          RELS,
          nz(-6, 6),
        ).map(
          ([a1, b1, c1, r1, k, a2, b2, c2, r2, e]) =>
            [
              [[[1, a1, b1]], r1, [[1, c1, b1 + (a1 - c1) * e]]],
              [[[k, a2, b2]], r2, [[1, c2, k * b2 + (k * a2 - c2) * e]]],
            ] as [Ineq, Ineq],
        ),
      test: (one, two) => {
        const p = collect(one);
        const r = collect(two);
        if (p.e !== r.e || !Number.isInteger(p.e) || Math.abs(p.e) > 8)
          return "끝점";
        return p.up === r.up && "같은 쪽";
      },
      // 구조가 좁다: 판단을 가르는 것은 두 계수의 부호와 등호뿐이라 공개한 다섯과 겹치지 않는 것이 적다.
      // 옮기면 같은 판단: 두 계수의 부호와 등호(끝점 자체는 지운다)
      twin: (one, two) => {
        const p = collect(one);
        const r = collect(two);
        const k = (v: typeof p) =>
          `${Math.sign(v.d)}${v.up ? "+" : "-"}${v.in ? "c" : "o"}`;
        return [k(p), k(r)].sort().join("|");
      },
      // 공개한 다섯과 합친 갈래 셈이 고르기와 시험에서 달라(«한 점» 4/6) 늘리지 않는다. 열쇠만 남겨 둔다.
      count: 0,
    }),
    "integer-values-of-expression": more<
      [FBox, { n: number; d: number }, { n: number; d: number }]
    >({
      domain:
        "x의 범위(끝은 정수나 분모 2), 식 kx+c(k는 ±1~4, ±1/2, ±3/2, c는 ±1~5)",
      when: "식의 값의 범위의 정수가 3개 이상 15개 이하이다.",
      branch: "음수를 곱해 끝이 바뀜 / 양수를 곱함",
      load: "식의 끝값의 절댓값 25 이하",
      each: () =>
        sample(
          3000,
          9,
          range(-10, 8),
          [true, false],
          range(1, 8),
          [true, false],
          [1, 2],
          [-4, -3, -2, 2, 3, 4, 1, -1],
          [1, 2],
          nz(-5, 5),
        ).map(
          ([lo2, li, len, hi, ld, kn, kd, c]) =>
            [[F(lo2, ld), li, F(lo2 + len * ld, ld), hi], F(kn, kd), F(c)] as [
              FBox,
              { n: number; d: number },
              { n: number; d: number },
            ],
        ),
      test: (x, k, c) => {
        // 1을 곱하는 것은 «각 변에 1을 곱하면»이 되어 쓰지 않는다. -1은 x의 끝이 분수일 때만.
        if (k.d === 1 && k.n === 1) return "그대로";
        if (k.d === 1 && k.n === -1 && x[0].d === 1 && x[2].d === 1)
          return "그대로";
        const ends = [x[0], x[2]].map(
          (e) => (k.n * e.n) / (k.d * e.d) + c.n / c.d,
        );
        const ins = k.n > 0 ? [x[1], x[3]] : [x[3], x[1]];
        const [lo, hi] = k.n > 0 ? ends : [ends[1], ends[0]];
        if (Math.max(Math.abs(lo), Math.abs(hi)) > 25) return "큼";
        const n = count2(
          { e: lo, up: true, in: ins[0], n: 0, d: 1 },
          { e: hi, up: false, in: ins[1], n: 0, d: 1 },
        );
        return (n < 3 || n > 15) && "개수";
      },
      // 옮기면 같은 판단: 식의 값의 범위(정수 옮김 · 부호 지움)
      twin: (x, k, c) => {
        const a = {
          n: k.n * x[0].n * c.d + c.n * k.d * x[0].d,
          d: k.d * x[0].d * c.d,
        };
        const b = {
          n: k.n * x[2].n * c.d + c.n * k.d * x[2].d,
          d: k.d * x[2].d * c.d,
        };
        const [lo, li, hi, hi2] =
          k.n > 0 ? [a, x[1], b, x[3]] : [b, x[3], a, x[1]];
        // 끝값이 정수가 아니면 그 끝의 등호는 답에 쓰이지 않는다(검토 36 ↔ 39).
        const whole = (v: { n: number; d: number }) => v.n % v.d === 0;
        return spanKey(
          F(lo.n, lo.d),
          whole(lo) && li,
          F(hi.n, hi.d),
          whole(hi) && hi2,
        );
      },
      count: 5,
    }),
    "chain-and-fraction-system": more<
      [
        readonly [Pair, Rel, Pair, Rel, Pair],
        readonly [number, number, number, Rel, number, number, number],
      ]
    >({
      domain:
        "A<B<C 꼴(계수 0~5, 상수 ±1~12)과 분수 계수 부등식(분모 2~5) 하나",
      when: "세 해의 공통부분에 양 끝이 있고 정수가 2~9개이다. 세 오류가 모두 정답과 다르다.",
      branch: "끝점이 겹쳐 등호를 따짐 / 세 끝점이 모두 다름",
      load: "끝점의 분모 3 이하",
      each: () =>
        // 절반은 첫 부등식의 끝점을 분수 계수 부등식의 끝점(정수일 때)에 맞춰 «끝점이 겹쳐» 갈래를 만든다.
        sample(
          20000,
          10,
          range(0, 4),
          nz(-12, 12),
          ["<", "\\le"] as Rel[],
          range(1, 5),
          nz(-12, 12),
          ["<", "\\le"] as Rel[],
          range(0, 4),
          nz(-15, 15),
          [1, 2, 3],
          nz(-6, 6),
          [2, 3, 4, 5],
          RELS,
          [1, 2, 3],
          nz(-6, 6),
          [2, 3, 4, 5],
          [false, true],
        ).map(([a, b, r1, c, d, r2, e, f, u, p, m, rel, v, r, dd, meet]) => {
          const den = dd * u - m * v;
          const fe = den ? (m * r - dd * p) / den : NaN;
          const d2 = meet && Number.isInteger(fe) ? b + (a - c) * fe : d;
          return [
            [[a, b], r1, [c, d2], r2, [e, f]],
            [u, p, m, rel, v, r, dd],
          ] as [
            readonly [Pair, Rel, Pair, Rel, Pair],
            readonly [number, number, number, Rel, number, number, number],
          ];
        }),
      test: ([A, r1, B, r2, C], [u, p, m, rel, v, r, d]) => {
        if (A[0] === B[0] || B[0] === C[0] || m === d) return "계수";
        if (!lowest(u, p, m) || !lowest(v, r, d)) return "약분됨";
        const t = frac(u, p, m, rel, v, r, d);
        if (!t.d) return "계수";
        const all = [onePair(A, r1, B), onePair(B, r2, C), t];
        if (
          all.some((x) => !x.d || (Math.abs(x.d) > 3 && !Number.isInteger(x.e)))
        )
          return "분모";
        if (Math.abs(B[1]) > 15) return "상수항";
        if (!all.some((x) => x.up) || all.every((x) => x.up))
          return "한쪽으로 열림";
        // 세 해에 모두 드는 정수를 직접 센다.
        const countOf = (xs: typeof all) => {
          let n = 0;
          for (let k = -30; k <= 30; k++)
            if (
              xs.every((x) =>
                Math.abs(k - x.e) < 1e-9 ? x.in : x.up ? k > x.e : k < x.e,
              )
            )
              n++;
          return n;
        };
        const n = countOf(all);
        if (n < 2 || n > 9) return "정수의 개수";
        // 2026-12-24 검토 44 ~ 48: 분수 부등식을 지워도 답이 같으면 쓸모없는 조건이다.
        return countOf(all.slice(0, 2)) === n && "분수 부등식이 답에 안 쓰임";
      },
      // 검토 44: 하나 바깥의 정수는 세 부등식 가운데 «적어도 하나»를 만족시키지 않는다.
      patch: (item) =>
        retext(
          item,
          "어느 하나를 만족시키지 않는다",
          "적어도 하나를 만족시키지 않는다",
        ),
      twin: ([A, r1, B, r2, C], [u, p, m, rel, v, r, d]) => {
        const all = [
          onePair(A, r1, B),
          onePair(B, r2, C),
          frac(u, p, m, rel, v, r, d),
        ];
        const lo = all
          .filter((x) => x.up)
          .sort((x, y) => y.e - x.e || (x.in ? 1 : -1))[0];
        const hi = all
          .filter((x) => !x.up)
          .sort((x, y) => x.e - y.e || (x.in ? 1 : -1))[0];
        return lo && hi
          ? spanKey(F(lo.n, lo.d), lo.in, F(hi.n, hi.d), hi.in)
          : "없음";
      },
      // 분수 부등식이 답을 줄이는 조건(검토 44 ~ 48)으로 고르면 셋이다.
      count: 3,
    }),
    "transfer-given-solution": more<[Rel, Rel, number, Pair, Pair, Rel]>({
      domain:
        "ax+b (given) 0의 해 x (solRel) m(m은 ±1~6), 새 부등식 (c₁a+c₂b)x (rel) d₁a+d₂b(계수 ±1~3)",
      when: "등호가 맞다. 새 부등식의 계수와 우변이 0이 아니다. 실제 잘못의 보기가 넷 이상이다.",
      branch: "새 계수가 양수 / 음수",
      load: "끝점의 분모 9 이하",
      each: () =>
        sample(
          3000,
          11,
          RELS,
          RELS,
          nz(-6, 6),
          nz(-3, 3),
          nz(-3, 3),
          nz(-3, 3),
          range(-3, 3),
          RELS,
        ).map(
          ([g, s, m, c0, c1, d0, d1, rel]) =>
            [g, s, m, [c0, c1], [d0, d1], rel] as [
              Rel,
              Rel,
              number,
              Pair,
              Pair,
              Rel,
            ],
        ),
      test: (g, s, m, c, d) => {
        if (closed(g) !== closed(s)) return "등호";
        // b가 빠진 식은 풀이가 «-a=-a=-a», «(-a)x»처럼 같은 식을 되풀이한다.
        if (!c[1] || !d[1]) return "b가 없음";
        const kC = c[0] - c[1] * m;
        const kD = d[0] - d[1] * m;
        if (!kC || !kD || Math.abs(kC) > 9) return "계수";
        return Math.abs(kD / kC) > 12 && "끝점";
      },
      // 답에 쓰이는 값: a의 부호, 새 부등식을 정리한 kC·a x (rel) kD·a
      twin: (g, s, m, c, d, rel) => {
        const aNeg = big(g) !== big(s);
        const kC = c[0] - c[1] * m;
        const kD = d[0] - d[1] * m;
        return rayKey(aNeg ? -kC : kC, rel, aNeg ? -kD : kD);
      },
      // 2026-12-24 재검토 55 · 58: 주어진 조건에서 읽는 것(b=-ma 와 a의 부호)이 같으면 새 부등식만 다른 같은 문항이다
      // (조건이 같고 묻는 것만 다름 — 등호만 다른 조건도 같다).
      same: (g, s, m) => [`전달조건|${m}|${big(g) !== big(s)}`],
      // 검토 55 · 56: «a<0이므로 a는 음수이고»의 되풀이, 53⑤: 뜻 없는 괄호.
      patch: (item) =>
        rewords(
          retext(
            item,
            /\$a[<>]0\$이므로 \$a\$는 (음수|양수)이고, 양변을/,
            "$a$는 $1이므로 양변을",
          ),
          /-\\left\(([^$]*)\\right\)\$/,
          "-$1$",
        ),
      count: 5,
    }),
    "system-constants-from-number-line": more<
      [Lettered, Lettered, number, number]
    >({
      domain:
        "cx ± a (rel) dx + e 두 개(계수 1~5, 상수 ±1~6), 그림의 두 끝점 p < q(-5~6)",
      when: "끝점이 맞고 두 상수가 정수이다.",
      branch: "두 해의 방향이 같음 / 다름",
      load: "상수의 절댓값 25 이하",
      each: () =>
        sample(
          4000,
          12,
          range(1, 5),
          [1, -1, 2, -2],
          RELS,
          range(1, 5),
          nz(-6, 6),
          range(1, 5),
          [1, -1, 2, -2],
          RELS,
          range(1, 5),
          nz(-6, 6),
          range(-5, 5),
          range(1, 6),
        ).map(
          ([c, s, r, d, e, c2, s2, r2, d2, e2, p, len]) =>
            [[c, s, r, d, e], [c2, s2, r2, d2, e2], p, p + len] as [
              Lettered,
              Lettered,
              number,
              number,
            ],
        ),
      test: (one, two, p, q) => {
        if (one[0] === one[3] || two[0] === two[3]) return "계수";
        if (q > 7) return "끝";
        const v = [
          one[4] - (one[0] - one[3]) * p,
          one[4] - (one[0] - one[3]) * q,
          two[4] - (two[0] - two[3]) * p,
          two[4] - (two[0] - two[3]) * q,
        ];
        return v.some((x) => Math.abs(x) > 25) && "상수";
      },
      twin: (one, two, p, q) =>
        JSON.stringify([
          one[0] - one[3],
          one[1],
          one[2],
          two[0] - two[3],
          two[1],
          two[2],
          q - p,
        ]),
      count: 5,
    }),
    "letter-coefficient-three-cases": more<[number, number, Rel, number]>({
      domain: "ax+p (rel) qx+ma+t(p는 ±1~6, q는 ±1~5, m은 ±1~6)",
      when: "세 경우가 모두 나온다.",
      branch: "계수가 0이면 해가 없음 / 모든 실수",
      load: "상수의 절댓값 30 이하",
      each: () => sample(1500, 13, nz(-6, 6), nz(-5, 5), RELS, nz(-6, 6)),
      test: (p, q, rel, m) => Math.abs(p - m * q) > 30 && "상수",
      // 답에 쓰이는 값: 끝점 m과 부등호. q는 a를 옮기고 p는 지워진다. 정리하면 t x (rel) m t (t=a-q)이고,
      // x를 -x로 바꾸면 m의 부호와 방향이, t를 -t로 바꾸면(a를 2q-a로) 방향이 바뀐다. 등호만 다른 것도 같은 문항이다
      // (2026-12-24 재검토 70 ↔ 71, 73 ↔ 공개-83, 74 ↔ 공개-84). 남는 것은 |m| 하나다.
      twin: (p, q, rel, m) => `${Math.abs(m)}`,
      // 공개한 문항이 |m| 1 · 2 · 3을 썼다. 남는 4 · 5 · 6 셋이다.
      count: 3,
    }),
    "sum-difference-ranges": more<[Box, Box, Pair]>({
      domain: "x+y, x-y의 범위(끝 -4~8), 구하는 식 fx·x+fy·y(계수 ±1~4)",
      when: "구하는 식이 x+y, x-y 하나만으로 나타내어지지 않는다.",
      branch: "두 계수가 모두 양수 / 음수를 곱하는 쪽이 있음",
      load: "끝값의 분모 2 이하",
      each: () =>
        sample(
          3000,
          14,
          boxes(-4, 8, 6),
          boxes(-4, 8, 6),
          nz(-4, 4),
          nz(-4, 4),
        ).map(([u, v, a, b]) => [u, v, [a, b]] as [Box, Box, Pair]),
      // 공개한 풀이는 끝에 늘 등호를 쓰고 «양 끝값이 실제로 나온다»를 보인다. 열린 끝은 그 글과 어긋나 쓰지 않는다.
      test: (u, v, [fx, fy]) =>
        (![u[1], u[3], v[1], v[3]].every(Boolean) && "열린 끝") ||
        (Math.abs(fx) === Math.abs(fy) && "한 식") ||
        // 별책 높이(2026-12-25): x+y, x-y 에 곱하는 수가 반정수이면 곱셈과 끝값 확인이 모두 분수 줄이 되어
        // 228.6mm 를 넘는다(재검토 HC10223z-73 · 76, 252.1mm). 곱하는 수가 정수인 조건만 쓴다.
        ((fx + fy) % 2 !== 0 && "곱하는 수가 반정수"),
      twin: (u, v, [fx, fy]) => boxKey(u, (fx + fy) / 2, v, (fx - fy) / 2),
      same: (u, v) => [boxesKey(u, v)],
      // 검토 72 ~ 76: 기준 2 · 3 이 인정하는 «끝값 네 쌍» 풀이가 기준 1 에서 점수를 잃지 않게 한다.
      patch: (item) => {
        const at = item.steps.findIndex((l) => typeof l !== "string");
        if (at < 0) return item;
        const line = item.steps[at] as Exclude<
          HighCase["steps"][number],
          string
        >;
        return remark(
          item,
          at,
          2,
          `${line[2] as string} $x+y$, $x-y$의 끝값 네 쌍마다 $x$, $y$를 구해 식의 값을 구할 준비를 해도 된다. 다만 최솟값과 최댓값이 끝값에서 나오는 까닭을 밝혀야 한다.`,
        );
      },
      count: 5,
    }),
    "range-of-product": more<[Box, Box]>({
      domain: "x의 범위(끝 -6~6), y의 범위(한 부호, 끝 ±1~5)",
      when: "y의 범위가 0을 포함하지 않는다. 실제 잘못의 보기가 넷 이상이다.",
      branch: "y가 양수 / 음수",
      load: "곱의 절댓값 30 이하",
      each: () =>
        sample(3000, 15, boxes(-6, 6, 6), [
          ...boxes(1, 6, 4),
          ...boxes(-6, -1, 4),
        ]),
      test: (x, y) => {
        if (y[0] * y[2] <= 0) return "y가 0을 지남";
        // 공개한 오답 설명(«같은 쪽끼리 곱해»)은 x도 한 부호일 때의 말이다. 네 모서리 곱이 같으면 «5<xy<5» 같은 빈 보기가 생긴다.
        if (x[0] * x[2] <= 0) return "x가 0을 지남";
        const c = [x[0] * y[0], x[0] * y[2], x[2] * y[0], x[2] * y[2]];
        return new Set(c).size < 4 && "같은 곱";
      },
      twin: (x, y) => boxesKey(x, y, false),
      same: (x, y) => [boxesKey(x, y)],
      count: 5,
    }),
    "number-line-transfer-integer": more<[Rel, Rel, number, Pair, Pair, Rel]>({
      domain:
        "그림의 해 x (solRel) m(m은 ±1~5), 새 부등식 (c₁a+c₂b)x (rel) d₁a+d₂b(계수 ±1~3)",
      when: "등호가 맞다. 새 부등식의 계수가 0이 아니다.",
      branch: "새 계수가 양수 / 음수",
      load: "끝점의 절댓값 12 이하",
      each: () =>
        sample(
          3000,
          16,
          RELS,
          RELS,
          nz(-5, 5),
          nz(-3, 3),
          range(-3, 3),
          range(-3, 3),
          range(-3, 3),
          RELS,
        ).map(
          ([g, s, m, c0, c1, d0, d1, rel]) =>
            [g, s, m, [c0, c1], [d0, d1], rel] as [
              Rel,
              Rel,
              number,
              Pair,
              Pair,
              Rel,
            ],
        ),
      test: (g, s, m, c, d) => {
        if (closed(g) !== closed(s)) return "등호";
        // b가 빠진 식은 풀이가 «-a=-a=-a», «(-a)x»처럼 같은 식을 되풀이한다.
        if (!c[1] || !d[1]) return "b가 없음";
        const kC = c[0] - c[1] * m;
        const kD = d[0] - d[1] * m;
        if (!kC || Math.abs(kC) > 9) return "계수";
        return Math.abs(kD / kC) > 12 && "끝점";
      },
      twin: (g, s, m, c, d, rel) => {
        const aNeg = big(g) !== big(s);
        const kC = c[0] - c[1] * m;
        const kD = d[0] - d[1] * m;
        return rayKey(aNeg ? -kC : kC, rel, aNeg ? -kD : kD);
      },
      count: 5,
    }),
    "zero-coefficient-extreme": more<[boolean, number, number, number, Pair]>({
      domain:
        "ax+p (rel) bx+ca+q(p, q는 ±1~8, c는 ±1~4), 구하는 식 fa·a+fb·b(계수 ±1~3)",
      when: "구하는 식이 상수가 아니다.",
      branch: "해가 모든 실수 / 해가 없음",
      load: "끝값의 분모 4 이하",
      each: () =>
        sample(
          2500,
          17,
          [true, false],
          nz(-8, 8),
          nz(-4, 4),
          range(-8, 8),
          nz(-3, 3),
          nz(-3, 3),
        ).map(
          ([all, p, c, q, fa, fb]) =>
            [all, p, c, q, [fa, fb]] as [boolean, number, number, number, Pair],
        ),
      test: (all, p, c, q, [fa, fb]) =>
        (fa + fb === 0 && "상수") || (p === q && "끝 0"),
      // 답에 쓰이는 값: 경계 (p-q)/c, c의 부호, 식의 계수 fa+fb
      twin: (all, p, c, q, [fa, fb]) =>
        `${all}|${(p - q) / c}|${Math.sign(c)}|${fa + fb}`,
      count: 5,
    }),
    "given-solution-letter-endpoint": more<[number, number, Rel, Rel, number]>({
      domain:
        "ax+p (rel) kx+a²+p-k²(k는 ±1~5, p는 ±1~6), 해 x (solRel) m(m은 ±1~10)",
      when: "구한 a가 그 경우의 조건(a>k 또는 a<k)에 맞는다. 세 오류가 정답과 다르다.",
      branch: "계수가 양수인 경우 / 음수인 경우",
      load: "a의 절댓값 15 이하",
      each: () =>
        sample(2500, 18, nz(-5, 5), nz(-6, 6), RELS, RELS, nz(-10, 10)),
      test: (k, p, rel, s, m) =>
        (closed(rel) !== closed(s) && "등호") || (Math.abs(m - k) > 15 && "a"),
      // p는 양변에서 지워진다. 답에 쓰이는 값: k, 방향이 바뀌는가, 끝점 m, 등호
      twin: (k, p, rel, s, m) =>
        `${k}|${big(rel) === big(s)}|${m}|${closed(rel)}`,
      // 검토 94 ↔ 공개-111: 부등식이 글자까지 같고 주어진 해만 다르면 같은 문항이다(등호만 다른 것도).
      // 2026-12-24 재검토 101 ↔ 공개-113, 102 ↔ 공개-112: p 는 지워지므로 정리한 식 (a-k)x (rel) (a-k)(a+k) 가 같으면
      // 같은 문항이다. a를 -a로, x를 -x로 함께 바꾸면 k의 부호만 바뀐다. 남는 것은 |k| 와 방향이다.
      same: (k, p, rel) => [`부등식|${Math.abs(k)}|${big(rel)}`],
      // 검토 96: 계수가 1이면 «부등식은 x≥-3이고, 해는 x≥-3»으로 되풀이된다. 넣은 식을 그대로 적는다.
      // 넣은 a는 그 줄에서 읽는다(줄이 되풀이할 때만 바꾼다).
      patch: (item, k, p, rel) => {
        const lin = (c: number, d: number) =>
          `${c === 1 ? "" : c === -1 ? "-" : c}x${d > 0 ? `+${d}` : d < 0 ? d : ""}`;
        const re =
          // 2026-12-24 재검토 103: 계수 1은 «1x»로 적혀 있어 되풀이를 못 찾았다. 앞의 1을 함께 본다.
          /\$a=(-?\d+)\$을 넣으면 부등식은 \$1?([^$]*)\$이고, 해는 \$\2\$이 된다\./;
        return {
          ...item,
          steps: item.steps.map((l) =>
            typeof l === "string"
              ? l.replace(re, (_w, at: string, sol: string) => {
                  const a = Number(at);
                  const put = `$${lin(a, p)}${rel === "<" || rel === ">" ? rel : `${rel} `}${lin(k, a * a + p - k * k)}$`;
                  return `$a=${a}$을 넣으면 ${put}이고, 정리하면 $${sol}$이다.`;
                })
              : l,
          ),
        };
      },
      count: 5,
    }),
    "range-of-quotient": more<[Box, Box]>({
      domain: "x의 범위(끝 -9~9), y의 범위(한 부호, 끝 ±1~6)",
      when: "y의 범위가 0을 포함하지 않는다. 실제 잘못의 보기가 넷 이상이다.",
      branch: "x, y의 부호",
      load: "끝값의 분모 6 이하",
      each: () =>
        sample(3000, 19, boxes(-9, 9, 6), [
          ...boxes(1, 6, 4),
          ...boxes(-6, -1, 4),
        ]),
      test: (x, y) =>
        ((y[0] < 0 && y[2] > 0) || y[0] === 0 || y[2] === 0) && "y가 0을 지남",
      twin: (x, y) => boxesKey(x, y, false),
      same: (x, y) => [boxesKey(x, y)],
      count: 5,
    }),
    "product-both-crossing-zero": more<[Pair, Pair]>({
      domain: "x, y의 범위 [x₀, x₁], [y₀, y₁](모두 0을 지남, 끝 ±1~6)",
      when: "두 오류가 정답과 다르다.",
      branch: "곱의 양 끝을 정하는 쌍",
      load: "곱의 절댓값 36 이하",
      each: () =>
        sample(1500, 20, nz(-6, -1), range(1, 6), nz(-6, -1), range(1, 6)).map(
          ([a, b, c, d]) =>
            [
              [a, b],
              [c, d],
            ] as [Pair, Pair],
        ),
      twin: ([a, b], [c, d]) =>
        boxesKey([a, true, b, true], [c, true, d, true]),
      same: ([a, b], [c, d]) => [
        boxesKey([a, true, b, true], [c, true, d, true]),
      ],
      // 검토 102 ~ 106: 두 끝값 사이의 값이 모두 나오는 까닭을 적는다.
      patch: (item, [x0, x1], [y0, y1]) => ({
        ...item,
        steps: item.steps.map((l) =>
          typeof l === "string" && /^두 범위는 모두/.test(l)
            ? `${l} 그 사이의 값도 모두 나온다. $x$의 값을 $${x1}$에 두고 $y$를 $${y0}$부터 $${y1}$까지 움직이면 $${x1 * y0}$부터 $${x1 * y1}$까지, $x$의 값을 $${x0}$에 두면 $${x0 * y1}$부터 $${x0 * y0}$까지의 값이 모두 나오고, 두 범위가 모두 $0$을 포함하므로 합치면 빈틈이 없다.`
            : l,
        ),
      }),
      count: 5,
    }),
    "square-coefficient-four-cases": more<[number, Rel, number]>({
      domain: "(a²-k²)x (rel) a+sk(k는 1~6, s는 ±1)",
      when: "계수가 0이 되는 값이 둘이다.",
      branch: "남는 부등식이 참 / 거짓",
      load: "k 6 이하",
      each: () => sample(60, 21, range(1, 6), RELS, [1, -1]),
      // a를 -a로 바꾸면 s의 부호가 바뀌고, x를 -x로 함께 바꾸면 부등호의 방향이 바뀐다. 등호만 다른 것도 같은
      // 문항으로 본다(2026-12-24 검토 107 ↔ 108, 111 ↔ 공개-141). 남는 것은 k 하나다.
      twin: (k) => `${k}`,
      // 공개한 문항이 쓰지 않은 k가 하나뿐이다(k 하나만 남는 열쇠).
      count: 1,
    }),
    // ── 2차(2026-12-24 총괄 지시 1): 까닭을 적지 않았던 다섯 유형을 재어 늘린다 ──
    "relation-letter-end-count": more<
      [
        readonly [number, number, number],
        readonly [number, boolean, boolean],
        Box,
        Pair,
        number,
      ]
    >({
      domain:
        "px+qy=c(p 1~3, q ±1~3, c −6~12), x의 아래 끝 −5~8, y의 범위(끝 −6~12), 식 fx+fy(±1~3), 개수 2~8",
      when: "공개 유형의 만들기가 막는 조건(두 아래 끝이 다름 · a가 y에서 온 끝을 넘으면 개수가 넘침 · a의 범위가 두 끝 사이)을 지난다.",
      branch: "한 변수로 바꾼 식의 계수가 양수 / 음수",
      load: "끝값의 절댓값 30 이하",
      each: () =>
        sample(
          6000,
          31,
          range(1, 3),
          nz(-3, 3),
          range(-6, 12),
          range(-5, 8),
          [true, false],
          [true, false],
          boxes(-6, 12, 8),
          nz(-3, 3),
          nz(-3, 3),
          range(2, 8),
        ).map(
          ([p, q, c, x0, x0In, aIn, y, fx, fy, n]) =>
            [[p, q, c], [x0, x0In, aIn], y, [fx, fy], n] as const,
        ),
      test: (...a) => {
        const [[p, q, c], [x0], y] = a;
        if (gcdOf(p, q, c) !== 1) return "관계식이 약분됨";
        // c=0이면 한 변수의 식에 더하는 상수가 없어 해설의 «곱하고 … 더하면»이 끊긴다.
        if (c === 0) return "더하는 상수가 0";
        // x의 아래 끝 조건이 y에서 온 아래 끝보다 작으면 그 조건을 빼도 답이 같다(늘린 문항은 x의 끝이 이기게 둔다).
        const s = -q / p;
        const fromLo = (s > 0 ? s * y[0] : s * y[2]) + c / p;
        if (x0 <= fromLo + 1e-9) return "x의 아래 끝 조건을 빼도 답이 같음";
        return heavy("relation-letter-end-count", a);
      },
      twin: (...a) => answerKey("relation-letter-end-count", a),
      count: 5,
    }),
    "two-letter-transfer": more<[Pair, Pair, Rel, Rel, Frac, Pair, Pair, Rel]>({
      domain:
        "(c₁a+c₂b)x (g) k₁a+k₂b 의 해가 x (s) m 일 때 둘째 부등식(계수 ±1~3, m은 분모 1~4)",
      when: "공개 유형의 만들기가 막는 조건(두 문자의 관계와 부호가 하나로 정해짐)을 지난다.",
      branch: "공개 유형의 갈래",
      load: "계수의 절댓값 3 이하",
      each: () =>
        sample(6000, 32, LEAD, PAIRS, RELS, RELS, FRACS, LEAD, PAIRS, RELS),
      test: (...a) => {
        // 2026-12-24 재검토 104: 둘째 부등식의 계수와 상수항이 각각 첫째의 계수나 상수항의 배수이면, 두 문자의
        // 관계를 구하지 않고 첫째의 끝점과 계수의 부호만으로 둘째의 끝점이 나온다.
        const [c, k, , , , c2, k2] = a;
        const par = (u: Pair, v: Pair) => u[0] * v[1] === u[1] * v[0];
        const from = (v: Pair) => par(v, c) || par(v, k);
        if (from(c2) && from(k2)) return "관계 없이 풀림";
        return heavy("two-letter-transfer", a);
      },
      twin: (...a) => answerKey("two-letter-transfer", a),
      count: 5,
    }),
    "square-coefficient-given-solution": more<
      [number, number, Frac, Rel, boolean, number]
    >({
      domain:
        "(a²+k)x 꼴의 계수(k 1~4), 상수 c ±1~10, 해의 끝 m(분모 2~7), 부등호, a의 부호, 정답 자리",
      when: "공개 유형의 만들기가 막는 조건을 지난다.",
      branch: "공개 유형의 갈래",
      load: "공개한 조건과 같은 크기",
      each: () =>
        sample(
          6000,
          33,
          range(1, 4),
          nz(-10, 10),
          FRACS,
          RELS,
          [true, false],
          range(0, 4),
        ),
      twin: (...a) => answerKey("square-coefficient-given-solution", a),
      // 2026-12-24 재검토 114 ↔ 115, 116 ↔ 공개-126: 끝점의 식 m a² - c a - m k² = 0 은 a를 몇 배 하거나 부호를 바꾸면
      // (a→λa) 두 근이 함께 λ배가 될 뿐이고, 처음 부등호의 방향은 어느 근을 고르는지만 정한다. 남는 것은 두 근의 비,
      // 곧 |c/(mk)| 하나다(두 근의 합² ÷ 곱).
      same: (k, c, m) => {
        const [num, den] = [Math.abs(m.d * c), Math.abs(m.n * k)];
        const g = gcdOf(num, den);
        return [`제곱계수|${num / g}/${den / g}`];
      },
      // 다섯 · 넷은 갈래 상한(반)에서 모자란다(4/5 · 3/4). 2026-12-24 재검토의 «두 근의 비» 열쇠를 지나는 조건은
      // 공개한 다섯과 겹치지 않는 것이 하나뿐이다(3 → 1).
      count: 1,
    }),
    "relation-with-two-bounds": more<
      [
        readonly [number, number, number],
        readonly [Rel, number],
        readonly [Rel, number],
        Pair,
      ]
    >({
      domain:
        "px+qy=c(p 1~3, q ±1~3, c −6~9), x와 y의 한쪽 범위(끝 −12~8), 식 fx+fy(±1~2)",
      when: "공개 유형의 만들기가 막는 조건(두 정수의 범위가 유한하게 막힘)을 지난다.",
      branch: "공개 유형의 갈래",
      load: "끝값의 절댓값 12 이하",
      each: () =>
        sample(
          6000,
          34,
          range(1, 3),
          nz(-3, 3),
          range(-6, 9),
          RELS,
          range(-5, 8),
          RELS,
          range(-12, 5),
          nz(-2, 2),
          nz(-2, 2),
        ).map(
          ([p, q, c, xr, xv, yr, yv, fx, fy]) =>
            [
              [p, q, c],
              [xr, xv],
              [yr, yv],
              [fx, fy],
            ] as const,
        ),
      test: ([p, q, c]) => gcdOf(p, q, c) !== 1 && "관계식이 약분됨",
      twin: (...a) => answerKey("relation-with-two-bounds", a),
      count: 5,
    }),
    "zero-coefficient-transfer": more<
      [number, Pair, Pair, Rel, Pair, Pair, Rel]
    >({
      domain:
        "해가 모든 실수 / 없음인 부등식에서 두 문자의 관계를 읽어 둘째 부등식을 푼다(계수 ±1~3)",
      when: "공개 유형의 만들기가 막는 조건을 지난다.",
      branch: "공개 유형의 갈래",
      load: "계수의 절댓값 3 이하",
      each: () =>
        sample(6000, 35, [0, 1], LEAD, PAIRS, RELS, LEAD, PAIRS, RELS),
      test: (...a) => heavy("zero-coefficient-transfer", a),
      twin: (...a) => answerKey("zero-coefficient-transfer", a),
      // 2026-12-24 재검토 135 ↔ 공개-149, 134 ↔ 공개-147: «해가 없다»와 «해가 모든 실수»는 부등호를 뒤집으면 같은
      // 조건이다. 주어진 부등식에서 읽는 것(a=λb 와 b의 부호)이 같으면 둘째 부등식만 다른 같은 문항이다.
      same: (form, c1, k1, g) => {
        const lam = -c1[1] / c1[0];
        const K1 = k1[0] * lam + k1[1];
        const tPos = g === "<" || g === "\\le";
        const tSidePos = form === 0 ? tPos : !tPos;
        const bNeg = tSidePos ? -K1 < 0 : -K1 > 0;
        return [`계수0조건|${c1[1]}/${c1[0]}|${bNeg}`];
      },
      count: 5,
    }),
  }),
  extra: X223_EXTRA,
};
