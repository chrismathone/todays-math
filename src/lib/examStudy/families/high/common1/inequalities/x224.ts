/**
 * HC10224 연립일차부등식(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `i24.ts`는 고치지 않는다. 공개한 유형은 같은 풀이 함수에 새 조건을 주어 `<키>~2`로 늘린다.
 * - 상수만 달라 풀이의 판단이 같은 묶음은 늘린 문항만 세어 다섯까지 둔다(총괄 기준 2026-12-24).
 * - 겹침 열쇠(`twin`)는 답을 정하는 값만으로 만든다. 문자가 든 부등식은 «끝점이 a에 따라 움직이는 기울기 b/d»,
 *   «끝점이 다른 끝점과 만나는 a의 값»과 해의 방향 · 등호로 읽는다. 그래서
 *   양변에 같은 수를 곱한 것(끝점의 식이 같다), x를 -x로 바꾼 것(첫째 부등식의 해가 위로 열리도록 돌려 읽는다),
 *   x를 x+t로 옮긴 것(정수가 걸린 문항은 정수 t만, 아니면 모든 t), 상수 a를 a+s로 바꾼 것(정수 s — 상수항이
 *   l·s만큼 바뀐 같은 문항이다)이 같은 열쇠가 된다. x를 a-x로 바꾼 것은 «-x로 바꾼 뒤 옮긴 것»이라 함께 지워진다.
 * - 정수 a의 «합»을 묻는 문항은 a를 옮기면 답이 바뀌지만 판단은 같으므로 a를 옮긴 것도 같은 열쇠로 둔다.
 * - 이차부등식(HC10226)과 절댓값은 쓰지 않는다(바탕 유형이 이미 그렇다).
 *
 * 늘리지 않는 유형과 까닭은 보고서(high-common1-expand-p-20261224.md)의 HC10224 절에 적는다.
 */
import { more, type HighExpansion, type Marked } from "../../spec";
import { F, fdiv, fsub, meet, type Frac, type Region } from "./kit";
import {
  closed,
  endAt,
  endForm,
  isUp,
  letterFor,
  parts,
  xRegion,
  type Lin,
  type Parts,
} from "./lin";
import { i24 } from "./i24";
import { X224_EXTRA } from "./x224extra";
import {
  gcdOf,
  nz,
  q,
  range,
  RELS,
  sample,
  spanKey,
  sturdy,
  type Rel,
} from "./xkit";

const fl = (f: Frac) => Math.floor(f.n / f.d);
/** 분수의 소수 부분(정수만큼 옮긴 것을 지운다) */
const md = (f: Frac) => q(f.n - fl(f) * f.d, f.d);
const qt = (f: Frac) => q(f.n, f.d);
/** x를 -x로 바꾼 부등식 */
const negL = (L: Lin): Lin => [-L[0], L[1], L[2], L[3], -L[4], L[5]];
const slope = (L: Lin | Parts) => {
  const { b, d } = endForm(L);
  return q(b, d);
};
const flags = (...Ls: (Lin | Parts)[]) =>
  Ls.map((L) => `${isUp(L) ? "+" : "-"}${closed(L) ? "c" : "o"}`).join("");
/** 첫째 부등식의 해가 위로 열리도록 x를 -x로 돌려 읽는다 */
const orient = (L1: Lin, ...rest: Lin[]): [Lin, Lin[], boolean] =>
  isUp(L1) ? [L1, rest, false] : [negL(L1), rest.map(negL), true];
/** 문자가 든 L1과 수만 있는 L2: 실수 범위만 따지는 문항(옮김은 모든 t, a는 정수만큼) */
function keyReal(L1: Lin, L2: Lin, extra = "") {
  const [a, [b]] = orient(L1, L2);
  return `R|${md(letterFor(a, endAt(b)))}|${slope(a)}|${flags(a, b)}|${extra}`;
}
/** 문자가 든 L1과 수만 있는 L2: 정수인 해를 따지는 문항(옮김은 정수 t만) */
function keyInt(L1: Lin, L2: Lin, extra = "") {
  const [a, [b]] = orient(L1, L2);
  const e = endAt(b);
  return `I|${md(letterFor(a, F(fl(e))))}|${slope(a)}|${md(e)}|${flags(a, b)}|${extra}`;
}
/** 두 부등식에 같은 문자 a가 든 문항. 두 끝점이 만나는 a의 값과 그때의 끝점(정수를 따지면 소수 부분) */
function keyBoth(L1: Lin, L2: Lin, int: boolean, extra = "") {
  const [a, [b]] = orient(L1, L2);
  const [p, r] = [endForm(a), endForm(b)];
  const den = p.b * r.d - r.b * p.d;
  if (!den)
    return `B|평행|${slope(a)}|${md(F(r.k * p.d - p.k * r.d, p.d * r.d))}|${flags(a, b)}|${extra}`;
  const v = F(r.k * p.d - p.k * r.d, den);
  const at = endAt(a, v);
  return `B|${md(v)}|${slope(a)}|${slope(b)}|${int ? md(at) : ""}|${flags(a, b)}|${extra}`;
}
/** 끝점이 만나는 a의 값(문자가 든 L1과 수만 있는 L2)이 분모 den 이하, 절댓값 12 이하인가 */
function critBad(L1: Lin, L2: Lin, den: number): string | false {
  const v = letterFor(L1, endAt(L2));
  return (v.d > den || Math.abs(v.n / v.d) > 12) && "a의 경계";
}
/** 두 부등식에 모두 a가 들 때, 두 끝점이 만나는 a의 값 */
function bothBad(L1: Lin, L2: Lin, den: number): string | false {
  const [p, r] = [endForm(L1), endForm(L2)];
  const d = p.b * r.d - r.b * p.d;
  if (!d) return "평행";
  const v = F(r.k * p.d - p.k * r.d, d);
  return (v.d > den || Math.abs(v.n / v.d) > 12) && "a의 경계";
}
/** 양 끝이 있는 공통부분의 열쇠 */
/** 끝의 값(소수)을 분수로 되돌린다. 끝점의 분모는 작다. */
function back(v: number): Frac {
  for (let d = 1; d <= 120; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return { n, d };
  }
  throw Error(`분수로 되돌릴 수 없는 끝 ${v}`);
}
function boxOf(r: Region) {
  if (r.length !== 1 || !r[0].lo || !r[0].hi) return "없음";
  return spanKey(back(r[0].lo.v), r[0].lo.in, back(r[0].hi.v), r[0].hi.in);
}

type Chain3 = readonly [x: number, l: number, c: number];
type L1Coef = readonly [c: number, rel: Rel, X: number, C: number];
type Hm = [number, number];

/** 문자가 든 부등식(x의 계수 1~5, 문자의 계수 ±1~3)과 수만 있는 부등식 */
const LX = range(1, 5);
const LL = nz(-3, 3);
const RX = range(-2, 4);
const RC = range(-9, 9);
const lettered = (
  x: number,
  l: number,
  c: number,
  r: Rel,
  X: number,
  C: number,
): Lin => [x, l, c, r, X, C];
/** 상수항은 한쪽에만 둔다(side 0이면 좌변, 1이면 우변) */
const one = (
  x: number,
  l: number,
  k: number,
  side: number,
  r: Rel,
  X: number,
): Lin => (side ? [x, l, 0, r, X, k] : [x, l, k, r, X, 0]);
const SIDE = [0, 1];
const pairs = (count: number, salt: number) =>
  sample(count, salt, LX, LL, RC, SIDE, RELS, RX, LX, RC, SIDE, RELS, RX).map(
    ([x1, l1, k1, s1, r1, X1, x2, k2, s2, r2, X2]) =>
      [one(x1, l1, k1, s1, r1, X1), one(x2, 0, k2, s2, r2, X2)] as [Lin, Lin],
  );
const bothPairs = (count: number, salt: number) =>
  sample(
    count,
    salt,
    LX,
    LL,
    RC,
    SIDE,
    RELS,
    RX,
    LX,
    LL,
    RC,
    SIDE,
    RELS,
    RX,
  ).map(
    ([x1, l1, k1, s1, r1, X1, x2, l2, k2, s2, r2, X2]) =>
      [one(x1, l1, k1, s1, r1, X1), one(x2, l2, k2, s2, r2, X2)] as [Lin, Lin],
  );
/** «W일 때 …에서 R이므로 R이다.»(경우의 범위가 경우의 조건 안에 다 듦)를 «R이고, 이 범위는 모두 W를 만족시킨다.»로 */
const unrepeat = (t: string) =>
  t.replace(
    /^(\$[^$]+\$)일 때 (.*)에서 (\$[^$]+\$)이므로 \3이다\.$/,
    (_, w: string, mid: string, r: string) =>
      `${w}일 때 ${mid}에서 ${r}이고, 이 범위는 모두 ${w}를 만족시킨다.`,
  );
/** 글이 길어지지 않게: x의 계수가 같지 않고, 좌변의 상수항과 우변의 상수항 중 하나는 0이다 */
function plain(...Ls: Lin[]): string | false {
  for (const [x, l, c, , X, C] of Ls) {
    if (x === X) return "x의 계수가 같음";
    if (c && C) return "상수항이 양변에";
    // «2x≤9»처럼 이미 정리된 꼴이면 공개한 풀이가 «이항하여 정리하면 2x≤9»라고 되풀이한다.
    if (!l && !X && !c) return "이미 정리된 꼴";
  }
  return false;
}
/** 끝점의 분모가 4 이하이고 a가 0일 때의 끝점의 절댓값이 12 이하 */
function small(...Ls: Lin[]): string | false {
  for (const L of Ls) {
    const { A, K } = parts(L);
    if (Math.abs(A) > 4) return "분모";
    if (Math.abs(K / A) > 12) return "끝점";
  }
  return false;
}

export const x224: HighExpansion = {
  lesson: "HC10224",
  same: {},
  extra: X224_EXTRA,
  // 고르기 전에 변조 시험을 미리 돌린다(수 하나를 바꾸어도 답 · 중간값이 같은 조건을 버린다).
  more: sturdy(i24, {
    "system-has-solution-range": more<[Lin, Lin]>({
      domain:
        "문자가 든 부등식(x의 계수 1~5, a의 계수 ±1~3)과 수만 있는 부등식",
      when: "두 해가 마주 본다(공개한 풀이의 조건).",
      branch: "두 끝점 모두 포함 / 한쪽 끝점이 빠짐",
      load: "끝점의 분모 4 이하, 절댓값 12 이하",
      each: () => pairs(4000, 11),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyReal(L1, L2),
      count: 5,
    }),
    "single-point-solution-letter": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식, 둘 다 등호가 있다",
      when: "두 해가 마주 보고 끝점이 같아지는 a가 하나이다.",
      branch: "문자가 왼쪽 끝 / 오른쪽 끝",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 12),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        ((!closed(L1) || !closed(L2)) && "등호"),
      twin: (L1, L2) => keyReal(L1, L2),
      count: 5,
    }),
    "common-part-one-side-range": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식, 해가 같은 쪽으로 열린다",
      when: "공통부분이 한 부등식의 해와 같다.",
      branch: "끝점이 같아도 됨 / 같으면 안 됨",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 13),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        critBad(L1, L2, 3) ||
        (isUp(L1) !== isUp(L2) && "마주 봄"),
      twin: (L1, L2) => keyReal(L1, L2),
      count: 5,
    }),
    "integer-count-lower-letter": more<[Lin, Lin, number]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝. 정수인 해의 개수 2~5",
      when: "공개한 풀이의 조건(문자가 아래 끝).",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () =>
        pairs(3000, 14).flatMap(([L1, L2], i) => [
          [L1, L2, 2 + (i % 4)] as [Lin, Lin, number],
        ]),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      twin: (L1, L2, k) => keyInt(L1, L2, `${k}`),
      count: 5,
    }),
    "no-integer-solution-range": more<[Lin, Lin]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝",
      when: "정수인 해가 하나도 없도록 하는 a의 범위가 있다.",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () => pairs(3000, 15),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      twin: (L1, L2) => keyInt(L1, L2),
      count: 5,
    }),
    "solution-inside-interval": more<[Lin, Lin, readonly [number, boolean]]>({
      domain:
        "문자가 아래 끝, 수만 있는 부등식이 위 끝, 주어진 범위 x>j 또는 x≥j(j는 -4~3)",
      when: "위 끝이 주어진 범위 안에 있다.",
      branch: "아래 끝이 같아도 됨 / 같으면 안 됨",
      load: "끝점의 분모 4 이하",
      each: () =>
        pairs(3000, 16).map(
          ([L1, L2], i) =>
            [L1, L2, [(i % 8) - 4, i % 3 === 0] as const] as [
              Lin,
              Lin,
              readonly [number, boolean],
            ],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      // 실수의 범위만 따지므로 x를 옮긴 것은 주어진 끝 j까지 함께 옮긴 것이다.
      twin: (L1, L2, [j, jin]) =>
        `${md(letterFor(L1, F(j)))}|${slope(L1)}|${qt(fsub(endAt(L2), F(j)))}|${flags(L1, L2)}|${jin}`,
      count: 5,
    }),
    "integer-sum-two-starts": more<[Lin, Lin, number]>({
      domain: "문자가 아래 끝, 수만 있는 부등식이 위 끝, 정수인 해의 합 S",
      when: "합이 S가 되는 시작점이 둘이다(공개한 풀이의 조건).",
      branch: "끝점을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하, |S| 20 이하",
      each: () =>
        pairs(4000, 17).map(
          ([L1, L2], i) => [L1, L2, (i % 25) - 6] as [Lin, Lin, number],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      // 합은 x를 옮기면 바뀌므로 위 끝의 값을 그대로 쓴다. a를 옮긴 것만 지운다.
      twin: (L1, L2, S) =>
        `${md(letterFor(L1, endAt(L2)))}|${slope(L1)}|${qt(endAt(L2))}|${flags(L1, L2)}|${S}`,
      count: 5,
    }),
    "solution-but-no-integer": more<[Lin, Lin]>({
      domain: "문자가 든 부등식과 수만 있는 부등식(끝점이 분수)",
      when: "해는 있지만 정수인 해는 없는 a의 범위가 있다.",
      branch: "끝점이 같아도 해가 있음 / 같으면 해가 없음",
      load: "끝점의 분모 4 이하",
      each: () => pairs(4000, 18),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyInt(L1, L2),
      count: 5,
    }),
    "both-ends-letter-no-solution": more<[Lin, Lin]>({
      domain: "두 부등식에 모두 a가 든다(a의 계수 ±1~3)",
      when: "두 해가 마주 본다.",
      branch: "두 끝점 모두 포함 / 한쪽 끝점이 빠짐",
      load: "끝점의 분모 4 이하",
      each: () => bothPairs(4000, 19),
      test: (L1, L2) =>
        plain(L1, L2) ||
        small(L1, L2) ||
        bothBad(L1, L2, 4) ||
        (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyBoth(L1, L2, false),
      count: 5,
    }),
    "exactly-one-integer-union": more<[Lin, Lin]>({
      domain: "두 부등식에 모두 a가 든다(a의 계수 -1, 공개한 꼴)",
      when: "정수인 해가 오직 하나인 a의 범위가 있다.",
      branch: "공개한 풀이의 갈래",
      load: "끝점의 분모 6 이하",
      each: () =>
        sample(
          4000,
          20,
          range(2, 7),
          range(-2, 2),
          RELS,
          range(0, 3),
          range(1, 4),
          range(-2, 2),
          RELS,
          range(0, 2),
          range(-2, 2),
        ).map(
          ([x1, c1, r1, X1, x2, c2, r2, X2, C2]) =>
            [
              lettered(x1, -1, c1, r1, X1, 0),
              lettered(x2, -1, c2, r2, X2, C2),
            ] as [Lin, Lin],
        ),
      test: (L1, L2) => plain(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2) => keyBoth(L1, L2, true),
      count: 5,
    }),
    "integer-letter-both-ends": more<[Lin, Lin, number, number]>({
      domain: "두 부등식에 모두 a가 든다. 정수인 해의 개수 1~4, 정답 자리 0~4",
      when: "조건을 만족시키는 정수 a가 둘 이상이고 끝없이 이어지지 않는다.",
      branch: "아래 끝을 포함 / 포함하지 않음",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 21).map(
          ([L1, L2], i) =>
            [L1, L2, 1 + (i % 4), (i * 7) % 5] as [Lin, Lin, number, number],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || ((!isUp(L1) || isUp(L2)) && "방향"),
      // 답은 정수 a의 합이라 a를 옮기면 바뀌지만, 판단이 같으므로 옮긴 것을 같은 열쇠로 둔다.
      twin: (L1, L2, k) => keyBoth(L1, L2, true, `${k}`),
      count: 5,
    }),
    "system-given-common-part": more<[Lin, Lin, number, number, number]>({
      domain: "a가 든 부등식과 b가 든 부등식, a, b는 ±1~8, 정답 자리 0~4",
      when: "공통부분의 양 끝이 있다.",
      branch: "첫째가 왼쪽 끝 / 오른쪽 끝",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 22).map(([L1, L2], i) => {
          // a, b를 따로 돌린다(같은 배수로 돌리면 a+b가 한두 값에 몰린다).
          const AB = nz(-8, 8);
          const a = AB[(i * 7 + 3) % AB.length];
          const b = AB[(i * 13 + 5 + Math.floor(i / AB.length)) % AB.length];
          return [L1, L2, a, b, (i * 3) % 5] as [
            Lin,
            Lin,
            number,
            number,
            number,
          ];
        }),
      test: (L1, L2, a, b) => {
        const bad = plain(L1, L2);
        if (bad) return bad;
        if (isUp(L1) === isUp(L2)) return "같은 쪽";
        const [e1, e2] = [endAt(L1, a), endAt(L2, b)];
        if (
          e1.d > 4 ||
          e2.d > 4 ||
          Math.abs(e1.n / e1.d) > 12 ||
          Math.abs(e2.n / e2.d) > 12
        )
          return "끝점";
        return (
          (Math.abs(a) === Math.abs(b) || !(a + b)) && "a와 b의 크기가 같음"
        );
      },
      // 공통부분의 모양(옮긴 것 · 뒤집은 것 지움)과 두 끝점의 기울기로 읽는다.
      twin: (L1, L2, a, b) => {
        const [p, [r]] = orient(L1, L2);
        return `${boxOf(meet(xRegion(L1, a), xRegion(L2, b)))}|${[slope(p), slope(r)].sort().join("|")}`;
      },
      count: 5,
    }),
    "chain-with-letters-given-solution": more<
      [Lin, Rel, Chain3, number, number]
    >({
      domain:
        "A (rel) B (rel) C 꼴. A에 a, C에 b가 든다(계수 ±1~2), a, b는 ±1~9",
      when: "공통부분의 양 끝이 있다.",
      branch: "공개한 풀이의 갈래(첫째 부등식이 아래 끝 / 위 끝)",
      load: "끝점의 분모 4 이하, 절댓값 12 이하",
      each: () =>
        sample(
          4000,
          23,
          range(1, 5),
          [1, -1, 2, -2],
          range(-5, 5),
          ["<", "\\le"] as Rel[],
          range(1, 5),
          range(-6, 6),
          ["<", "\\le"] as Rel[],
          range(-1, 6),
          [1, -1, 2, -2],
          range(-4, 4),
          nz(-9, 9),
          nz(-9, 9),
        ).map(
          ([x1, l1, c1, r1, xm, cm, rel, xr, lr, cr, a, b]) =>
            [
              [x1, l1, c1, r1, xm, cm] as Lin,
              rel,
              [xr, lr, cr] as Chain3,
              a,
              b,
            ] as [Lin, Rel, Chain3, number, number],
        ),
      test: (left, rel, right, a, b) => {
        if (left[0] === left[4] || left[4] === right[0])
          return "x의 계수가 같음";
        if (left[2] && left[5]) return "상수항이 양변에";
        const P2: Parts = {
          A: left[4] - right[0],
          B: right[1],
          K: right[2] - left[5],
          rel,
        };
        const e1 = endAt(left, a);
        const e2 = endAt(P2, b);
        if (
          e1.d > 4 ||
          e2.d > 4 ||
          Math.abs(e1.n / e1.d) > 12 ||
          Math.abs(e2.n / e2.d) > 12
        )
          return "끝점";
        return isUp(left) === isUp(P2) && "같은 쪽";
      },
      twin: (left, rel, right, a, b) => {
        const P2: Parts = {
          A: left[4] - right[0],
          B: right[1],
          K: right[2] - left[5],
          rel,
        };
        return `${boxOf(meet(xRegion(left, a), xRegion(P2, b)))}|${slope(left)}|${slope(P2)}|${a * b}`;
      },
      count: 5,
    }),
    "letter-coefficient-given-solution": more<[L1Coef, Lin, number]>({
      domain: "ax+c (rel) Xx+C 와 수만 있는 부등식, a는 ±1~8",
      when: "공통부분의 양 끝이 있다.",
      branch: "계수가 양수 / 음수",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          4000,
          24,
          range(-9, 9),
          SIDE,
          RELS,
          range(-3, 3),
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          nz(-8, 8),
        ).map(
          ([k, s, r1, X, x2, k2, s2, r2, X2, a]) =>
            [
              (s ? [0, r1, X, k] : [k, r1, X, 0]) as L1Coef,
              one(x2, 0, k2, s2, r2, X2),
              a,
            ] as [L1Coef, Lin, number],
        ),
      test: ([c, , X, C], L2, a) => {
        if (c && C) return "상수항이 양변에";
        if (a === X || C === c) return "계수";
        return plain(L2) || small(L2);
      },
      twin: ([c, rel, X, C], L2, a) => {
        const P1: Parts = { A: a - X, B: 0, K: C - c, rel };
        return `${boxOf(meet(xRegion(P1), xRegion(L2)))}|${isUp(P1)}|${a}`;
      },
      count: 5,
    }),
    "integer-set-two-letters": more<[Lin, Lin, number, number]>({
      domain: "a가 든 부등식과 b가 든 부등식, 정수인 해가 p부터 q까지(2~4개)",
      when: "두 해가 마주 본다.",
      branch: "공개한 풀이의 갈래(a가 아래 끝 / 위 끝)",
      load: "끝점의 분모 4 이하",
      each: () =>
        bothPairs(4000, 25).map(
          ([L1, L2], i) =>
            [L1, L2, (i % 9) - 4, (i % 9) - 4 + 1 + (i % 3)] as [
              Lin,
              Lin,
              number,
              number,
            ],
        ),
      test: (L1, L2) =>
        plain(L1, L2) || small(L1, L2) || (isUp(L1) === isUp(L2) && "같은 쪽"),
      twin: (L1, L2, p, qq) => {
        const [a, [b], neg] = orient(L1, L2);
        const [lo, hi] = neg ? [-qq, -p] : [p, qq];
        return `${md(letterFor(a, F(lo)))}|${md(letterFor(b, F(hi)))}|${slope(a)}|${slope(b)}|${flags(a, b)}|${hi - lo}`;
      },
      count: 5,
    }),
    "moving-window-integer-letters": more<
      [number, number, number, Rel, Rel, number, number, number, number]
    >({
      domain:
        "x - s1·a (r1) p, q·x - s2·a (r2) r. s1, s2는 ±1, q는 2~5, 개수 2~4, 가장 큰 정수 M",
      when: "첫째는 아래 끝, 둘째는 위 끝이고 조건을 만족시키는 정수 a가 둘 이상이다.",
      branch: "공개한 풀이의 갈래",
      load: "|p|, |r| 12 이하",
      each: () =>
        sample(
          4000,
          26,
          [1, -1],
          [1, -1],
          range(2, 5),
          RELS,
          RELS,
          range(-9, 9),
          range(-12, 12),
          range(2, 4),
          range(-5, 6),
        ),
      test: () => false,
      // x를 옮기면 p-M, r-qM은 그대로이고 정수 a는 바뀌지 않는다.
      twin: (s1, s2, qq, r1, r2, p, r, k, M) =>
        `${s1}|${s2}|${qq}|${r1}|${r2}|${k}|${p - M}|${r - qq * M}`,
      count: 5,
    }),
    "two-coefficient-letters": more<[number, Rel, number, Rel, number, number]>(
      {
        domain: "ax (r1) p, bx (r2) q. a, b는 ±1~6, p, q는 ±1~30",
        when: "해가 양쪽으로 막히고 계수가 하나로 정해진다.",
        branch: "공개한 풀이의 갈래",
        load: "끝점의 분모 4 이하",
        each: () =>
          sample(
            4000,
            27,
            nz(-30, 30),
            RELS,
            nz(-30, 30),
            RELS,
            nz(-6, 6),
            nz(-6, 6),
          ),
        test: (p, _r1, qq, _r2, a, b) => {
          const [e1, e2] = [F(p, a), F(qq, b)];
          if (e1.d > 4 || e2.d > 4) return "끝점";
          return (a === b || Math.abs(p) === Math.abs(qq)) && "같은 수";
        },
        twin: (p, r1, qq, r2, a, b) =>
          `${[`${a}${r1}${q(p, a)}`, `${b}${r2}${q(qq, b)}`].sort().join("&")}`,
        count: 5,
      },
    ),
    "coefficient-letter-no-solution-cases": more<[number, Rel, Lin]>({
      domain: "ax+k² (rel) kx+a² 와 수만 있는 부등식, k는 ±1~4",
      when: "계수가 0 · 양수 · 음수인 세 경우가 답을 가른다(공개한 풀이의 조건).",
      branch: "등호 없음 / 있음",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(3000, 28, nz(-4, 4), RELS, LX, RC, SIDE, RELS, RX).map(
          ([k, rel, x2, k2, s2, r2, X2]) =>
            [k, rel, one(x2, 0, k2, s2, r2, X2)] as [number, Rel, Lin],
        ),
      // 끝점이 만나는 a(= e2 - k)가 계수가 0인 a(= k)와 같으면, 공개한 풀이의 «끝점의 등호를 거꾸로» 오답이
      // 그 설명대로 계산한 값과 달라진다(a=k의 경우가 등호를 메운다).
      test: (k, _rel, L2) => {
        const bad = plain(L2) || small(L2);
        if (bad) return bad;
        const e = endAt(L2);
        return e.d === 1 && e.n === 2 * k && "경계가 a=k";
      },
      twin: (k, rel, L2) => `${k}|${rel}|${qt(endAt(L2))}|${flags(L2)}`,
      count: 5,
    }),
    "letter-sign-reciprocal-end": more<[number, Rel, Lin, number]>({
      domain: "ax (rel) p 와 수만 있는 부등식, p는 ±2~12, 개수 1~5",
      when: "아래 끝과 위 끝이 하나씩이다.",
      branch: "a>0 갈래 / a<0 갈래",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          4000,
          29,
          [...range(-12, -2), ...range(2, 12)],
          RELS,
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          range(1, 5),
        ).map(
          ([p, rel, x2, k2, s2, r2, X2, k]) =>
            [p, rel, one(x2, 0, k2, s2, r2, X2), k] as [
              number,
              Rel,
              Lin,
              number,
            ],
        ),
      test: (_p, _rel, L2) => plain(L2) || small(L2),
      twin: (p, rel, L2, k) => `${p}|${rel}|${qt(endAt(L2))}|${flags(L2)}|${k}`,
      count: 5,
    }),
    "two-moving-lower-ends": more<[Lin, Lin, Lin, number]>({
      domain:
        "a가 든 아래 끝 둘(a의 계수 ±1~6)과 수만 있는 위 끝, 정수인 해의 개수 1~3",
      when: "두 아래 끝이 만나는 a가 있고 범위가 갈린다(공개한 풀이의 조건).",
      branch: "공개한 풀이의 갈래",
      load: "끝점의 분모 4 이하",
      each: () =>
        sample(
          4000,
          30,
          range(2, 5),
          nz(-3, 3),
          range(-3, 3),
          range(0, 2),
          range(2, 4),
          [-6, -4, -3, -2, 1, 2, 3, 6],
          range(-3, 3),
          range(0, 2),
          LX,
          RC,
          SIDE,
          RELS,
          RX,
          range(1, 3),
        ).map(
          ([x1, l1, c1, X1, x2, l2, c2, X2, x3, k3, s3, r3, X3, k]) =>
            [
              lettered(x1, l1, c1, ">", X1, 0),
              lettered(x2, l2, c2, ">", X2, 0),
              one(x3, 0, k3, s3, r3, X3),
              k,
            ] as [Lin, Lin, Lin, number],
        ),
      test: (A, B, C) =>
        plain(A, B, C) ||
        small(A, B, C) ||
        ((!isUp(A) || !isUp(B) || isUp(C)) && "방향"),
      twin: (A, B, C, k) =>
        `${keyBoth(A, B, true)}|${md(endAt(C))}|${flags(C)}|${qt(fsub(endAt(C), F(fl(endAt(C)))))}|${k}`,
      // 경우의 범위가 그 경우의 조건 안에 다 들면 «X이므로 X이다»로 되풀이된다. 확장 판에서만 «조건을 만족시킨다»로 쓴다.
      patch: (item) => ({
        ...item,
        steps: item.steps.map((s) =>
          typeof s === "string"
            ? unrepeat(s)
            : ([unrepeat(s[0]), ...s.slice(1)] as unknown as Marked),
        ),
      }),
      count: 5,
    }),

    // ── 활용 ──
    "price-total-count": more<[number, number, number, number, number]>({
      domain:
        "값이 pa, pb인 물건을 모두 N개, 금액 lo 이상 hi 이하. 값은 100원 단위",
      when: "가짓수가 2 이상이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "N 30 이하",
      each: () =>
        sample(
          3000,
          31,
          range(3, 9),
          range(2, 9),
          range(10, 30),
          range(1, 12),
          range(2, 8),
          range(0, 8),
          range(0, 8),
        ).map(([a, g, N, u, len, j1, j2]) => {
          const [pa, pb] = [100 * a, 100 * (a + g)];
          return [
            pa,
            pb,
            N,
            pa * N + (pb - pa) * u - 100 * j1,
            pa * N + (pb - pa) * (u + len) + 100 * j2,
          ] as [number, number, number, number, number];
        }),
      test: (pa, pb, N, lo, hi) => {
        const g = pb - pa;
        if (lo % 100 || hi % 100 || (lo - pa * N) % 100 || lo - pa * N <= 0)
          return "금액";
        return (hi - pa * N) / g >= N && "N";
      },
      twin: (pa, pb, N, lo, hi) =>
        `${q(lo - pa * N, pb - pa)}|${q(hi - pa * N, pb - pa)}`,
      count: 5,
    }),
    "natural-number-two-conditions": more<
      [number, number, number, number, number, number]
    >({
      domain: "px-q > x+r, sx+u ≤ w-x. p 2~6, s 1~5",
      when: "자연수가 둘 이상이다.",
      branch: "첫째 끝점이 자연수 / 분수",
      load: "w 80 이하",
      each: () =>
        sample(
          4000,
          32,
          range(2, 6),
          range(1, 9),
          range(1, 12),
          range(1, 5),
          range(1, 9),
          range(12, 80),
        ),
      test: (p, qq, r, s, u, w) => {
        const lo = (qq + r) / (p - 1);
        const hi = (w - u) / (s + 1);
        return (hi - lo < 1.5 || hi - lo > 8) && "개수";
      },
      twin: (p, qq, r, s, u, w) => `${q(qq + r, p - 1)}|${q(w - u, s + 1)}`,
      count: 5,
    }),
    "chairs-student-range": more<[number, number, number, number]>({
      domain: "p1명씩 앉으면 m명이 남고, p2명씩 앉으면 의자 k개가 빈다",
      when: "의자의 수가 둘 이상이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "p2 9 이하",
      each: () =>
        sample(3000, 33, range(3, 7), range(2, 12), range(4, 9), range(1, 3)),
      // p2-p1이 1이면 공개한 풀이가 «x<17이므로 x<17»처럼 같은 식을 되풀이한다.
      test: (p1, m, p2) => (p2 - p1 < 2 || m >= 3 * p2) && "인원",
      twin: (p1, m, p2, k) => {
        const xs = Array.from({ length: 400 }, (_, i) => i + 1).filter((x) => {
          const s = p1 * x + m;
          return x - k >= 1 && p2 * (x - k - 1) + 1 <= s && s <= p2 * (x - k);
        });
        return xs.map((x) => p1 * x + m).join(",");
      },
      count: 5,
    }),
    "plan-cost-comparison": more<[number, number, number, number, number]>({
      domain:
        "한 번에 h원 / 기본 f + 한 번에 g원 / 기본 F + 한 번에 G원, 금액은 500원 단위",
      when: "두 경계가 자연수이고 그 사이의 자연수가 둘 이상이다.",
      branch: "개수가 홀수 / 짝수",
      load: "금액 60000 이하",
      each: () =>
        sample(
          4000,
          34,
          range(4, 14),
          range(10, 40),
          range(2, 10),
          range(30, 120),
          range(1, 6),
        ).map(
          ([h, f, g, F2, G]) =>
            [500 * h, 1000 * f, 500 * g, 500 * F2, 500 * G] as [
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      test: (h, f, g, F2, G) => (h <= g || g <= G || F2 <= f) && "금액의 차례",
      twin: (h, f, g, F2, G) => `${q(f, h - g)}|${q(F2 - f, g - G)}`,
      count: 5,
    }),
    "group-ticket-advantage": more<[number, number, number, number, number]>({
      domain: "입장료 P원, N1명 이상 r1% 할인, N2명 이상 r2% 할인",
      when: "경계가 분수이고 유리한 인원이 둘 이상이다.",
      branch: "공개한 풀이의 갈래",
      load: "인원 80 이하",
      each: () =>
        sample(
          3000,
          35,
          range(4, 12),
          range(10, 40),
          [5, 10, 15, 20],
          range(20, 80),
          [15, 20, 25, 30, 35, 40],
        ).map(
          ([P, N1, r1, N2, r2]) =>
            [1000 * P, N1, r1, N2, r2] as [
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      // 경계가 N1 이하이면 모든 인원이 유리해 비교하는 조건이 답에 닿지 않는다(조건 하나를 빼도 답이 같다).
      test: (_P, N1, r1, N2, r2) =>
        N2 <= N1 + 4 || r2 <= r1
          ? "차례"
          : (100 - r2) * N2 <= N1 * (100 - r1) && "경계가 N1 이하",
      twin: (_P, N1, r1, N2, r2) =>
        `${q((100 - r2) * N2, 100 - r1)}|${N1}|${N2}`,
      // 공개한 다섯 문항 가운데 넷이 «금액이 같아지는 인원이 경계»여서, 그 갈래는 반을 넘기 전에 하나만 더 받는다.
      // 다른 갈래(«할인 기준 인원이 경계»)는 할인율을 빼도 답이 같아(N2-N1) 버린다. 그래서 늘리지 않는다.
      count: 0,
    }),
    "mixture-concentration-range": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "p1% 소금물 B g에 p2% 소금물 x g을 섞어 c% 이상 d% 이하, 전체 W g 이하",
      when: "농도의 차례가 맞고 소금의 양이 자연수이다.",
      branch: "아래 끝이 자연수 / 분수",
      load: "W 1000 이하",
      each: () =>
        sample(
          3000,
          36,
          range(2, 8),
          [100, 150, 200, 250, 300, 400],
          range(8, 20),
          range(3, 12),
          range(4, 16),
          range(2, 10),
        ).map(
          ([p1, B, p2, c, d, w]) =>
            [p1, B, p2, c, d, B + 50 * w] as [
              number,
              number,
              number,
              number,
              number,
              number,
            ],
        ),
      test: (p1, B, p2, c, d, W) => {
        if (!(p1 < c && c < d && d < p2)) return "차례";
        // 계수가 1이면 «x≤600이므로 x≤600»처럼 되풀이한다.
        if (p2 - d < 2 || c - p1 < 2) return "계수 1";
        // 양의 제한이 위 끝을 정해야 그 조건이 답에 쓰인다.
        return W - B >= (B * (d - p1)) / (p2 - d) && "양의 조건이 안 쓰임";
      },
      twin: (p1, B, p2, c, d, W) =>
        `${q(B * (c - p1), p2 - c)}|${q(B * (d - p1), p2 - d)}|${W - B}`,
      count: 5,
    }),
    "walk-run-time-range": more<[number, number, number, Hm, Hm]>({
      domain:
        "D km를 시속 v1 km로 걷다가 시속 v2 km로 뛴다. 걸리는 시간 h1시간 m1분 이상 h2시간 m2분 이하",
      when: "걷는 쪽이 느리고 범위가 거리 안에 든다(공개한 풀이의 조건).",
      branch: "공개한 풀이의 갈래",
      load: "D 20 이하",
      each: () =>
        sample(
          4000,
          37,
          range(6, 20),
          range(2, 6),
          range(5, 12),
          range(1, 3),
          [0, 5, 10, 15, 20, 24, 30, 36, 40, 45, 50],
          range(1, 4),
          [0, 5, 10, 15, 20, 24, 30, 36, 40, 45, 50],
        ).map(
          ([D, v1, v2, h1, m1, h2, m2]) =>
            [D, v1, v2, [h1, m1] as Hm, [h2, m2] as Hm] as [
              number,
              number,
              number,
              Hm,
              Hm,
            ],
        ),
      test: (D, v1, v2, [h1, m1], [h2, m2]) => {
        if (v1 >= v2) return "속력";
        if (!m1 || !m2) return "0분";
        const [t1, t2] = [h1 + m1 / 60, h2 + m2 / 60];
        if (t1 >= t2 || t1 <= D / v2 || t2 >= D / v1) return "시간";
        // 두 속력의 최소공배수를 곱하면 시간도 정수가 되도록(«각 변에 21을 곱하면 252/5≤…»를 막는다)
        const L = (v1 * v2) / gcdOf(v1, v2);
        if (((60 * h1 + m1) * L) % 60 || ((60 * h2 + m2) * L) % 60)
          return "시간의 분모";
        const k = fsub(F(1, v1), F(1, v2));
        const at = (h: number, m: number) =>
          fdiv(fsub(F(60 * h + m, 60), F(D, v2)), k);
        const [lo, hi] = [at(h1, m1), at(h2, m2)];
        if (lo.d > 6 || hi.d > 6) return "끝의 분모";
        return hi.n / hi.d - lo.n / lo.d < 1 && "범위가 좁음";
      },
      twin: (D, v1, v2, [h1, m1], [h2, m2]) => {
        // 걸어간 거리의 범위: (T - D/v2)/(1/v1 - 1/v2)
        const k = fsub(F(1, v1), F(1, v2));
        const at = (h: number, m: number) =>
          fdiv(fsub(F(60 * h + m, 60), F(D, v2)), k);
        return `${qt(at(h1, m1))}|${qt(at(h2, m2))}|${D}`;
      },
      count: 5,
    }),
  }),
};
