/**
 * HC10206 이차방정식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c06.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x06extra.ts`에
 * 둔다. 차시 전체의 «같은 수» 열쇠(`xgkit.ts`의 `qkey` — 두 근의 배수 · x를 -x로)로 묻는 값만 다른 문항과 상수배 ·
 * 부호만 다른 문항을 공개한 판과 늘린 판 모두에서 막는다. 상수만 다른 묶음은 늘린 문항을 다섯까지 둔다.
 *
 * 늘리지 않는 유형과 까닭
 * - irrational-leading-coefficient: (√m-k)(√m+k)=1인 m=k²+1이 좁고(2, 5, 10, 17, 26 …) 공개한 넷이 이미 썼다.
 *   공개한 오답(«상수항을 정리할 때 계산이 틀렸다» 등)도 그 값에 이르지 않아 모두 다시 지어야 한다.
 * - judge-statements-on-roots: 조건이 <보기> 묶음의 차례뿐이고 묶음은 공개한 발문 틀에 얼려 있다.
 * - powers-of-imaginary-root: 답이 범위의 끝 N과 묻는 부호로만 정해지고, 근 p는 답에 닿지 않는다(상수만 다름).
 * - count-natural-coefficient-pairs · telescoping-over-equations: 조건이 범위의 끝 N 하나뿐이다(상수만 다름).
 * - real-cube-of-imaginary-root: «가능한 모든 a의 합»이 발문의 조건 b+ma=c에서 a²+ma-c=0의 일차항의 계수의 부호를
 *   바꾼 값이어서, 늘린 조건마다 정답이 발문의 수와 같다(`echoes`). 공개한 판도 같은 흠이 있다(보고만 한다).
 * - prove-conjugate-is-root: 증명하라는 발문에 증명을 보는 채점 기준이 없다(공개한 판의 흠 — 보고만 한다). 늘리면
 *   같은 흠이 늘어난다.
 */
import { aim, remark, seat } from "../../more";
import { P } from "../../mp";
import {
  more,
  type HighCase,
  type HighExpansion,
  type Wrong,
} from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { coef, int, type Sum } from "../../check";
import { formula, rootText } from "./kit";
import { gap, type G } from "./check";
import {
  fits,
  gcd,
  gcd3,
  isSquare,
  mix,
  qkey,
  qkeyOfRoots,
  rewrite,
  rootOfParts,
  signless,
  wrongs,
} from "./xgkit";
import { x06Extra } from "./x06extra";

const tri = (a: number, b: number, c: number) => P.coef([a, b, c]).tex;
const M = [1, 2, 3, 5, 6, 7];
/** 수 하나인 보기를 정답 자리까지 놓는다. 놓을 수 없는 조건은 `test`에서 거른다. */
const placed = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
) => (fits(answer, wrong, args) ? false : "정답 자리를 놓을 수 없음");
const at = (f: Sum, e: number) => int(coef(f, "x", e));

/* ── root-with-positive-imaginary-part ── */
const ROOT = {
  b: "근의 공식의 $-b$ 자리에 $b$를 그대로 넣었다.",
  other: "허수부분이 음수인 근을 골랐다.",
  real: "근호 안의 음수를 양수로 보고 실수로 계산했다.",
  half: "근의 공식의 분모를 $2a$가 아니라 $a$로 썼다.",
  plus: "근호 안의 수를 $b^2+4ac$로 계산했다.",
} as const;
function rootWrong(a: number, b: number, c: number): Wrong[] {
  const D = b * b - 4 * a * c;
  return [
    [rootOfParts(b, -D, 2 * a, true), ROOT.b],
    [rootOfParts(-b, -D, 2 * a, true, -1), ROOT.other],
    [rootOfParts(-b, -D, 2 * a, false), ROOT.real],
    [rootOfParts(-b, -D, a, true), ROOT.half],
    [rootOfParts(-b, b * b + 4 * a * c, 2 * a, false), ROOT.plus],
  ];
}

/* ── equation-having-given-root ── */
const GIVEN = {
  sign: "실수부분을 이항할 때 부호를 바꾸지 않았다.",
  i2: "허수부분을 제곱할 때 $i^2=-1$을 쓰지 않았다.",
  middle: "좌변의 완전제곱식을 전개할 때 가운데 항을 빠뜨렸다.",
  two: "좌변의 완전제곱식을 전개할 때 가운데 항에 $2$를 곱하지 않았다.",
} as const;
const eqText = (b: number, c: number) => `$${tri(1, b, c)}=0$`;

/* ── rearranged-equation-parts ── */
const PARTS = {
  sign: "실수부분의 부호를 반대로 썼다.",
  before: "근의 공식에서 분모 $2$로 나누기 전의 두 수를 더했다.",
  neg: "근호 안의 음의 부호를 그대로 두어 $q$를 음수로 썼다.",
  times: "$p$와 $q$를 더하지 않고 곱했다.",
} as const;

/* ── product-of-expressions-at-both-roots ── */
const PRODUCT = {
  sign: "근을 대입한 등식에서 상수항을 이항할 때 두 인수 모두 부호를 바꾸지 않았다.",
  add: "두 인수의 값을 곱하지 않고 더했다.",
  zero: "근을 대입한 부분을 $0$으로 보고 상수항끼리만 곱했다.",
  back: "뒤의 인수에서만 상수항을 이항할 때 부호를 바꾸지 않았다.",
  front: "앞의 인수에서만 상수항을 이항할 때 부호를 바꾸지 않았다.",
} as const;

/* ── difference-of-factored-roots ── */
const DIFF = {
  add: "두 값을 곱하지 않고 더했다.",
  abs: "음수인 $k$의 값을 양수로 보았다.",
} as const;
/** 근 `x=${tex}`가 늘 더 크다고 보고 «큰 근 - 작은 근 = d» 하나만 푼 잘못 */
const bigger = (tex: string) =>
  `근 $x=${tex}$가 늘 더 크다고 보고 한 경우만 풀었다.`;
/**
 * 두 근 A=k+p, B(형식 0은 2k+r, 1은 -k+r). k1, k2는 «D=d», «D=-d»의 해(D는 형식 0에서 B-A, 1에서 A-B).
 * kA는 A가 큰 근이라고 본 해(A-B=d), kB는 B가 큰 근이라고 본 해(B-A=d).
 */
function diffParts(form: number, p: number, r: number, d: number) {
  const K = P.v("k");
  const [A, B] = [K.plus(p), K.times(form ? -1 : 2).plus(r)];
  const D = form ? A.minus(B) : B.minus(A);
  const c = D.put("k", 0).n;
  const slope = form ? 2 : 1;
  const [k1, k2] = [(d - c) / slope, (-d - c) / slope];
  return {
    k1,
    k2,
    c,
    slope,
    A: A.tex,
    B: B.tex,
    kA: form ? k1 : k2,
    kB: form ? k2 : k1,
  };
}

export const x06: HighExpansion = {
  lesson: "HC10206",
  // 늘리지 않는 공개 유형의 «같은 수» 열쇠(공개한 문항의 수를 늘린 문항이 다시 쓰지 않게).
  same: {
    "powers-of-imaginary-root": (_f: number, p: number) => [
      qkey(1, -2 * p, 2 * p * p),
    ],
    "prove-conjugate-is-root": (p: number, k: number, m: number) => [
      qkeyOfRoots(p, k * k * m),
    ],
  },
  more: {
    /* ── 기본 ── */
    "root-with-positive-imaginary-part": more<[number, number, number]>({
      domain: "a는 1~3, b는 ±1~9, c는 1~20",
      when: "b²-4ac<0(허근). b가 0이면 «-b 자리에 b» 오답이 정답과 같아지므로 뺀다. 세 계수의 최대공약수는 1.",
      branch: "분모가 남는 허근 / 분모가 없어지는 허근",
      load: "근호 안의 수의 절댓값 80 이하",
      each: () =>
        spread(grid([1, 2, 3], nonzero(9), span(1, 20)), "x06-root-positive"),
      test: (a, b, c) => {
        const D = b * b - 4 * a * c;
        return (
          (D >= 0 && "실근") ||
          (-D > 80 && "근호 안이 큼") ||
          (gcd3(a, b, c) !== 1 && "공약수")
        );
      },
      same: (a, b, c) => [qkey(a, b, c)],
      twin: (a, b, c) => qkey(a, b, c),
      patch: (item: HighCase, a: number, b: number, c: number) => ({
        ...item,
        wrong: rootWrong(a, b, c),
      }),
      audit: (a, b, c) => {
        const D = b * b - 4 * a * c;
        const s = Math.sqrt(-D);
        return wrongs(
          { answer: formulaText(a, b, c), wrong: rootWrong(a, b, c) },
          {
            [ROOT.b]: [b / (2 * a), s / (2 * a)] as G,
            [ROOT.other]: [-b / (2 * a), -s / (2 * a)] as G,
            [ROOT.real]: (-b + s) / (2 * a),
            [ROOT.half]: [-b / a, s / a] as G,
            [ROOT.plus]: (-b + Math.sqrt(b * b + 4 * a * c)) / (2 * a),
          },
        );
      },
      count: 5,
    }),
    "equation-having-given-root": more<[number, number, number]>({
      domain: "주어진 근 p+k√m i에서 p는 ±1~5, k는 1~4, m은 1, 2, 3, 5, 6, 7",
      when: "p는 0이 아니다(«부호를 바꾸지 않음» 오답이 정답과 같아진다). 상수항 p²+k²m은 40 이하.",
      branch: "허수부분이 정수 / 무리수",
      load: "상수항 40 이하",
      each: () => spread(grid(nonzero(5), span(1, 4), M), "x06-given-root"),
      test: (p, k, m) =>
        (p * p + k * k * m > 40 && "상수항이 큼") ||
        (m > 1 && k > 2 && "근호 앞의 수가 큼"),
      same: (p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (p, k, m) => qkeyOfRoots(p, k * k * m),
      patch: (item: HighCase, p: number, k: number, m: number) => ({
        ...item,
        wrong: givenWrong(p, k, m),
      }),
      audit: (p, k, m) => {
        const w = k * k * m;
        const want: Record<string, [number, number]> = {
          [GIVEN.sign]: [2 * p, p * p + w],
          [GIVEN.i2]: [-2 * p, p * p - w],
          [GIVEN.middle]: [0, p * p + w],
          [GIVEN.two]: [-p, p * p + w],
        };
        const seen = new Set([`${-2 * p},${p * p + w}`]);
        for (const [v, why] of givenWrong(p, k, m)) {
          const f = gap(String(v));
          const got = `${at(f, 1)},${at(f, 0)}`;
          if (at(f, 2) !== 1 || got !== want[why].join(","))
            return `«${why}»대로 하면 ${want[why]}인데 보기는 ${v}`;
          if (seen.has(got)) return `같은 보기 ${v}`;
          seen.add(got);
        }
        return false;
      },
      // 새 구조가 정수 허근의 «같은 수» 열쇠를 먼저 가져가 셋이 남는다(차시 전체 열쇠).
      count: 3,
    }),
    "other-root-from-one-root": more<[number, number, number]>({
      domain:
        "형식 0(상수항을 모름) · 1(일차항의 계수를 모름), 주어진 근 r과 다른 근 s는 ±1~9",
      when: "r≠s. 형식 0에서 일차항이 없으면(r+s=0) 답이 발문의 수와 같아 고르지 않는다(`echoes`).",
      branch: "상수항을 모름 / 일차항의 계수를 모름",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(grid([0, 1], nonzero(9), nonzero(9)), "x06-other-root"),
      test: (_f, r, s) =>
        (r === s && "같은 근") || (Math.abs(r * s) > 30 && "상수항이 큼"),
      same: (_f, r, s) => [qkey(1, -r - s, r * s)],
      twin: (form, r, s) => `${form}|${signless(r, s)}`,
      count: 5,
    }),
    "squares-of-two-imaginary-roots": more<[number, number, number]>({
      domain: "(x-p)²=-k²m에서 p는 ±1~6, k는 1~4, m은 1, 2, 3, 5, 6, 7",
      when: "k²m은 60 이하. 답 2(p²-k²m)이 발문의 수와 같으면 고르지 않는다.",
      branch: "허수부분이 정수 / 무리수",
      load: "우변의 절댓값 60 이하",
      each: () => spread(grid(nonzero(6), span(1, 4), M), "x06-squares"),
      test: (_p, k, m) => k * k * m > 60 && "우변이 큼",
      same: (p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (p, k, m) => `${Math.abs(p)}|${k * k * m}`,
      count: 3,
    }),
    "solve-by-completing-square": more<[number, number, number, number]>({
      domain:
        "x²의 계수 a는 1~3, 두 근 p±k√m i에서 p는 ±1~5, k는 1~3, m은 1, 2, 3, 5",
      when: "식의 계수는 정수(a를 곱한 꼴). 계수의 절댓값 45 이하.",
      branch: "x²의 계수가 1 / x²의 계수로 나눔",
      load: "계수의 절댓값 45 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(5), span(1, 3), [1, 2, 3, 5]),
          "x06-complete",
        ),
      test: (a, p, k, m) => a * (p * p + k * k * m) > 45 && "계수가 큼",
      same: (_a, p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (_a, p, k, m) => `${Math.abs(p)}|${k * k * m}`,
      // 부분 점수는 덜 한 상태를 적는다(«양변에 같은 수를 더하여 좌변을 완전제곱식으로 만들었다»는 만점 줄과 같다).
      // 발문이 완전제곱식을 쓰라 했으므로 둘째 기준의 대안도 완전제곱식의 풀이로 적는다.
      patch: (item: HighCase) =>
        remark(
          remark(
            remark(
              item,
              2,
              1,
              "상수항을 이항하고 양변에 같은 수를 더했으나 좌변을 완전제곱식으로 고치지 못했다.",
            ),
            3,
            1,
            "제곱근 가운데 하나만 구하여 근을 하나만 답했다.",
          ),
          3,
          2,
          "$x$에서 실수부분을 뺀 값이 $\\pm$를 붙인 허수라고 한 번에 적어 두 근을 구해도 된다.",
        ),
      count: 5,
    }),
    "verify-root-and-find-other": more<[number, number, number, number]>({
      domain:
        "x²의 계수 a는 1~3, 주어진 근 p+k√m i에서 p는 ±1~4, k는 ±1~3, m은 1, 2, 3, 5",
      when: "식의 계수는 정수. 계수의 절댓값 45 이하.",
      branch: "x²의 계수가 1 / 1이 아님",
      load: "계수의 절댓값 45 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(4), nonzero(3), [1, 2, 3, 5]),
          "x06-verify",
        ),
      test: (a, p, k, m) => a * (p * p + k * k * m) > 45 && "계수가 큼",
      same: (_a, p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (_a, p, k, m) => `${Math.abs(p)}|${k * k * m}`,
      patch: (item: HighCase) =>
        remark(
          remark(
            item,
            0,
            1,
            "주어진 수를 제곱하여 전개했으나 $i^2$을 $-1$로 바꾸어 정리하지 못했다.",
          ),
          4,
          1,
          "제곱근 가운데 하나만 찾아 주어진 근만 다시 얻었다.",
        ),
      // 새 구조가 같은 허근의 열쇠를 먼저 가져가 한 문항만 남는다.
      count: 1,
    }),
    /* ── 응용 ── */
    "rearranged-equation-parts": more<
      [number, number, number, number, number, number, number, number]
    >({
      domain:
        "좌변 (ax+b)(cx+d)에서 a, c는 1~3, b, d는 ±1~5, 옮긴 뒤 x²의 계수 m은 1~3, 두 근 p±√w i에서 p는 ±1~4, w는 제곱수가 아닌 2~11",
      when: "p는 0이 아니다. 우변의 계수의 절댓값 20 이하. 오답 넷(부호 · 나누기 전 · 음의 근호 · 곱)이 서로 다르고 정답과 다르다.",
      branch: "우변이 일차식 이하 / 우변이 이차식",
      load: "우변의 계수의 절댓값 20 이하",
      each: () =>
        mix(
          grid(
            [1, 2],
            nonzero(4),
            [1, 2],
            nonzero(4),
            [1, 2, 3],
            nonzero(4),
            [2, 3, 5, 6, 7, 10, 11],
          ).map(
            (v) =>
              [...v, 0] as [
                number,
                number,
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "x06-rearranged",
        ).slice(0, 4000),
      test: (a, b, c, d, m, p, w) => {
        const L = [a * c, a * d + b * c, b * d];
        const N = [m, -2 * m * p, m * (p * p + w)];
        const R = L.map((v, i) => v - N[i]);
        if (R.some((v) => Math.abs(v) > 20)) return "우변이 큼";
        if (R.every((v) => !v)) return "우변이 0";
        // 공개한 판의 정답이 ②④③②④이므로 늘린 판은 ①③⑤에만 둔다(한 번호가 셋 중 하나를 넘지 않게).
        if ([1, 3].includes(seat([a, b, c, d, m, p, w, 0])))
          return "정답 자리가 공개한 판과 몰림";
        return placed(p + w, partsWrong(p, w), [a, b, c, d, m, p, w, 0]);
      },
      same: (_a, _b, _c, _d, _m, p, w) => [qkeyOfRoots(p, w)],
      twin: (_a, _b, _c, _d, _m, p, w) => `${p}|${w}`,
      patch: (item: HighCase, ...args: number[]) =>
        rewrite(item, partsWrong(args[5], args[6]), args),
      audit: (_a, _b, _c, _d, _m, p, w) =>
        wrongs(
          { answer: `${p + w}`, wrong: partsWrong(p, w) },
          {
            [PARTS.sign]: -p + w,
            [PARTS.before]: 2 * p + 4 * w,
            [PARTS.neg]: p - w,
            [PARTS.times]: p * w,
          },
        ),
      // 셋이면 정답 자리가 서로 달라야 하는데(시험) 고르는 차례가 그것을 정하지 못한다. ①③⑤에 놓이는 조건은
      // 차시 전체 열쇠를 지나는 것이 하나뿐이다.
      count: 1,
    }),
    "real-coefficients-from-complex-root": more<
      [number, number, number, number, number]
    >({
      domain:
        "형식 0(x²의 계수 1) · 1(x²의 계수 a는 2~4), 한 근 p+k√m i에서 p는 ±1~4, k는 ±1~3, m은 1, 2, 3, 5",
      when: "p는 0이 아니다(형식 1에서 일차항이 없어져 발문의 꼴이 깨진다). 답 ab의 절댓값 300 이하.",
      branch: "일차항의 계수를 모름 / 이차항의 계수를 모름",
      load: "|ab| 300 이하",
      each: () =>
        spread(
          [
            ...grid([0], [1], nonzero(4), nonzero(3), [1, 2, 3, 5]),
            ...grid([1], [2, 3, 4], nonzero(4), nonzero(3), [1, 2, 3, 5]),
          ],
          "x06-real-coefficients",
        ),
      test: (form, a, p, k, m) => {
        const t = p * p + k * k * m;
        const v = form ? a * a * t : -2 * p * t;
        return Math.abs(v) > 300 && "답이 큼";
      },
      same: (_f, _a, p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (form, a, p, k, m) => `${form}|${a}|${p}|${k * k * m}`,
      count: 5,
    }),
    "chosen-root-shared-with-another": more<[number, number, number, number]>({
      domain: "첫째 방정식의 두 근 r<s는 ±1~7, k는 ±1~7",
      when: "고른 근 v는 0이 아니고, 둘째 방정식의 상수항 -v²-kv도 0이 아니다(발문의 꼴).",
      branch: "작은 근을 대입 / 큰 근을 대입",
      load: "상수항의 절댓값 40 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(7), nonzero(7), nonzero(7)).filter(
            ([, r, s]) => r < s,
          ),
          "x06-chosen-root",
        ),
      test: (form, r, s, k) => {
        const v = form ? s : r;
        const c = -v * v - k * v;
        return (
          (!c && "상수항이 0") ||
          (Math.abs(c) > 40 && "상수항이 큼") ||
          (Math.abs(r * s) > 40 && "상수항이 큼")
        );
      },
      same: (_f, r, s) => [qkey(1, -r - s, r * s)],
      twin: (form, r, s, k) => signless(form ? s : r, k),
      count: 5,
    }),
    "reciprocal-sums-from-equation": more<[number, number]>({
      domain: "형식 0(상수항 1) · 1(상수항 -1), 일차항의 계수 -k에서 k는 ±1~8",
      when: "형식 0에서 |k|=2이면 중근 ±1이어서 뺀다. x를 -x로 바꾼 것(k → -k)은 같은 문항이다.",
      branch: "상수항이 1 / -1",
      load: "세제곱의 값의 절댓값 500 이하",
      each: () => spread(grid([0, 1], nonzero(8)), "x06-reciprocal"),
      test: (form, k) =>
        (!form && Math.abs(k) === 2 && "중근") ||
        (Math.abs(k ** 3 + 3 * k) > 500 && "값이 큼"),
      same: (form, k) => [qkey(1, -k, form ? -1 : 1)],
      twin: (form, k) => `${form}|${Math.abs(k)}`,
      patch: (item: HighCase, form: number) => {
        const o = form ? "-" : "+";
        return remark(
          remark(
            remark(
              item,
              1,
              1,
              `근을 대입한 등식의 양변을 $\\alpha$로 나누었으나 $\\alpha${o}\\dfrac{1}{\\alpha}$의 값을 정리하지 못했다.`,
            ),
            2,
            1,
            "양변을 제곱한 식을 세웠으나 가운데 항을 처리하여 값을 구하지 못했다.",
          ),
          4,
          1,
          "세제곱한 식을 세웠으나 $3$배한 항을 바꾸어 값을 끝까지 구하지 못했다.",
        );
      },
      count: 3,
    }),
    "parameter-keeping-equation-quadratic": more<[number, number]>({
      domain: "k에 대한 방정식의 두 근 p, r(r이 답)은 ±1~6",
      when: "p≠r, p≠0(괄호 안이 문자 하나), r≠-1(상수항이 0), p+r+1≠0(k의 일차항이 없어짐). 다른 한 근 p(r+1)/(r-p)는 1이 아닌 정수.",
      branch: "이차항의 계수가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () => spread(grid(nonzero(6), nonzero(6)), "x06-keeping"),
      test: (p, r) => {
        if (p === r || r === -1 || p + r + 1 === 0) return "꼴이 깨짐";
        const w = (p * (r + 1)) / (r - p);
        if (!Number.isInteger(w) || w === 1)
          return "다른 근이 정수가 아니거나 1";
        return Math.abs(r * r - (p + r + 1) * r) > 40 && "계수가 큼";
      },
      same: (p, r) => {
        const [a, c] = [r - p, p * (r + 1)];
        return [qkey(a, r * r - (p + r + 1) * r, c)];
      },
      twin: (p, r) => `${p}|${r}`,
      count: 5,
    }),
    /* ── 심화하 ── */
    "product-of-expressions-at-both-roots": more<
      [number, number, number, number, number, number, number]
    >({
      domain:
        "방정식 x²+bx+c=0에서 b는 ±1~6, c는 ±1~8, 두 인수 s(x²+bx)+e, t(x²+bx)+w에서 s, t는 1~3, e, w는 ±1~15",
      when: "c≠0, 두 인수의 값 e-sc, w-tc가 0이 아니다. 오답 다섯이 서로 다르고 정답과 다르다.",
      branch: "식을 그대로 대입 / 식의 배수로 대입",
      load: "답의 절댓값 300 이하",
      each: () =>
        mix(
          grid(
            nonzero(5),
            nonzero(6),
            [1, 2, 3],
            nonzero(10),
            [1, 2, 3],
            nonzero(10),
          )
            .filter(
              ([, c, s, e, t, w]) =>
                s <= t &&
                (e - s * c) * (w - t * c) !== 0 &&
                Math.abs((e - s * c) * (w - t * c)) <= 150,
            )
            .map(
              (v) =>
                [...v, 0] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "x06-product",
        ).slice(0, 4000),
      test: (b, c, s, e, t, w) => {
        const [A, B] = [e - s * c, w - t * c];
        if (!A || !B || Math.abs(A * B) > 300) return "값이 0이거나 큼";
        if (s === t && e === w) return "두 인수가 같음";
        return placed(A * B, productWrong(c, s, e, t, w), [
          b,
          c,
          s,
          e,
          t,
          w,
          0,
        ]);
      },
      same: (b, c) => [qkey(1, b, c)],
      twin: (_b, c, s, e, t, w) =>
        [`${c}|${s},${e}|${t},${w}`, `${c}|${t},${w}|${s},${e}`].sort()[0],
      patch: (item: HighCase, ...args: number[]) =>
        rewrite(
          item,
          productWrong(args[1], args[2], args[3], args[4], args[5]),
          args,
        ),
      audit: (_b, c, s, e, t, w) =>
        wrongs(
          {
            answer: `${(e - s * c) * (w - t * c)}`,
            wrong: productWrong(c, s, e, t, w),
          },
          {
            [PRODUCT.sign]: (e + s * c) * (w + t * c),
            [PRODUCT.add]: e - s * c + (w - t * c),
            [PRODUCT.zero]: e * w,
            [PRODUCT.back]: (e - s * c) * (w + t * c),
            [PRODUCT.front]: (e + s * c) * (w - t * c),
          },
        ),
      count: 3,
    }),
    "real-root-with-complex-coefficients": more<[number, number, number]>({
      domain: "허수부분의 두 근 r<s는 ±1~6, 실수부분의 상수항 c는 ±1~12",
      when: "r, s가 모두 c의 약수(k가 정수), r+s≠0(허수부분의 일차항), 두 경우의 k가 서로 다르다(«모든 k의 합»이 한 경우를 빠뜨려도 같아지지 않게).",
      branch: "두 실근 후보의 부호가 같음 / 다름",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          // c가 음수이면 해설의 «t^2+kt+c»가 «+-»로 찍힌다. 공개한 판처럼 c는 양수.
          grid(nonzero(6), nonzero(6), span(1, 12)).filter(([r, s]) => r < s),
          "x06-complex-coefficients",
        ),
      test: (r, s, c) => {
        if (c % r || c % s || r + s === 0)
          return "k가 정수가 아니거나 꼴이 깨짐";
        const k = (t: number) => -(t * t + c) / t;
        return (
          (k(r) === k(s) && "두 경우의 k가 같음") ||
          (Math.abs(k(r) + k(s)) > 40 && "답이 큼")
        );
      },
      // 허수부분의 방정식은 실근 후보를 찾는 곁의 식이어서 차시 전체의 «같은 수»로 견주지 않는다.
      twin: (r, s, c) => `${signless(r, s)}|${c}`,
      patch: (item: HighCase, r: number, s: number) => ({
        ...item,
        branch:
          r * s > 0
            ? "두 실근 후보의 부호가 같음"
            : "두 실근 후보의 부호가 다름",
      }),
      count: 5,
    }),
    "count-constants-with-integer-parts": more<[number, number, number]>({
      domain:
        "형식 0(허근만 셈) · 1(실근도 셈), 범위의 끝 N은 20~100, 실수부분 p는 ±1~5",
      when: "N은 p²보다 크다. x를 -x로 바꾼 것(p → -p)은 같은 문항이다.",
      branch: "허근인 경우만 셈 / 실근과 허근을 나누어 셈",
      load: "N 100 이하",
      each: () =>
        spread(
          grid(
            [0, 1],
            [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100],
            nonzero(5),
          ),
          "x06-count-parts",
        ),
      // 끝 수 N을 N+1로 바꾸어도 개수가 같으면 N이 답에 쓰이지 않는다(발문 변조 «45 → 46»이 통과했다).
      // N+1-p²이 제곱수이면 N+1에서 허근의 경우가 하나 늘어난다.
      test: (_f, N, p) =>
        (N <= p * p + 4 && "범위가 좁음") ||
        (!isSquare(N + 1 - p * p) && "끝 수를 하나 늘려도 개수가 같음"),
      twin: (form, N, p) => `${form}|${N}|${Math.abs(p)}`,
      count: 3,
    }),
    "rectangle-with-perimeter-and-area": more<[number, number]>({
      domain: "둘레 L은 4의 배수 8~48, 넓이 S는 1~150",
      when: "(L/4)²>S(직사각형이 있음). «없다»는 답이 수와 관계없이 늘 같아(공개한 판에 둘) 늘린 판에서는 쓰지 않는다. L, S를 같은 배로 늘인 것(L → tL, S → t²S)은 같은 문항이다.",
      branch:
        "있음, 두 변이 자연수 / 있음, 두 변이 무리수 (공개한 판의 «허근이어서 없음»은 늘리지 않음)",
      load: "넓이 150 이하",
      each: () =>
        spread(
          grid(
            span(2, 12).map((v) => 4 * v),
            span(1, 150),
          ),
          "x06-rectangle",
        ),
      test: (L, S) => {
        const h = L / 4;
        return (
          (h * h <= S && "없거나 정사각형") || (h * h - S > 60 && "차가 큼")
        );
      },
      same: (L, S) => [qkey(1, -L / 2, S)],
      twin: (L, S) => qkey(1, -L / 2, S),
      patch: (item: HighCase, L: number, S: number) => {
        const v = (L / 4) ** 2 - S;
        return {
          ...item,
          branch:
            v < 0
              ? "허근이어서 없음"
              : isSquare(v)
                ? "있음, 두 변이 자연수"
                : "있음, 두 변이 무리수",
        };
      },
      count: 3,
    }),
    "single-common-root": more<[number, number]>({
      domain: "p, m은 ±1~7(공통인 근 m, k=-m-p)",
      when: "k≠p(두 방정식이 같아지면 공통인 근이 둘), k≠m(첫째 방정식이 중근). 상수항의 절댓값 40 이하.",
      branch: "공통인 근이 양수 / 음수",
      load: "상수항의 절댓값 40 이하",
      each: () => spread(grid(nonzero(7), nonzero(7)), "x06-single-common"),
      test: (p, m) => {
        const k = -m - p;
        return (
          (k === p && "두 방정식이 같음") ||
          (k === m && "중근") ||
          (!k && "k가 0") ||
          ((Math.abs(m * k) > 40 || Math.abs(m * p) > 40) && "상수항이 큼")
        );
      },
      same: (p, m) => [qkey(1, p, m * (-m - p))],
      twin: (p, m) => signless(p, m),
      count: 5,
    }),
    /* ── 심화중 ── */
    "difference-of-factored-roots": more<
      [number, number, number, number, number]
    >({
      domain:
        "형식 0(두 근 k+p, 2k+r) · 1(두 근 k+p, -k+r), p, r은 ±1~5, 두 근의 차 d는 1~6",
      when: "두 k가 정수이고 부호가 서로 다르다(«음수인 k를 양수로 보았다» 오답이 뜻을 갖는다).",
      branch: "두 근의 합에 k가 있음 / 두 근의 합이 일정함",
      load: "답의 절댓값 100 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(5), nonzero(5), span(1, 6)).map(
            (v) => [...v, 0] as [number, number, number, number, number],
          ),
          "x06-difference",
        ),
      test: (form, p, r, d) => {
        const q = diffParts(form, p, r, d);
        if (!Number.isInteger(q.k1) || !Number.isInteger(q.k2))
          return "k가 정수가 아님";
        if (q.k1 * q.k2 >= 0) return "두 k의 부호가 같거나 0";
        // 부호만 다른 보기의 짝이 «정답과 그 부호를 바꾼 값»(절댓값 오답) 하나뿐이면 풀지 않고 둘 중에서 고른다.
        const vs = [q.k1 * q.k2, ...diffWrong(q).map(([v]) => Number(v))];
        if (vs.filter((v) => v > 0 && vs.includes(-v)).length < 2)
          return "부호 짝이 정답의 짝 하나뿐";
        return (
          (Math.abs(q.k1 * q.k2) > 100 && "답이 큼") ||
          placed(q.k1 * q.k2, diffWrong(q), [form, p, r, d, 0])
        );
      },
      twin: (form, p, r, d) => `${form}|${diffParts(form, p, r, d).c}|${d}`,
      patch: (
        item: HighCase,
        form: number,
        p: number,
        r: number,
        d: number,
        less: number,
      ) =>
        rewrite(item, diffWrong(diffParts(form, p, r, d)), [
          form,
          p,
          r,
          d,
          less,
        ]),
      // 큰 근을 정해 «큰 근 - 작은 근 = d»를 바로 푼 값으로 다시 센다(만드는 쪽의 k1, k2를 쓰지 않는다).
      audit: (form, p, r, d) => {
        const q = diffParts(form, p, r, d);
        const kA = form ? (d - p + r) / 2 : p - r - d;
        const kB = form ? (r - p - d) / 2 : d + p - r;
        return wrongs(
          { answer: `${kA * kB}`, wrong: diffWrong(q) },
          {
            [DIFF.add]: kA + kB,
            [bigger(q.A)]: kA,
            [bigger(q.B)]: kB,
            [DIFF.abs]: Math.abs(kA * kB),
          },
        );
      },
      // 부호 짝이 둘 이상인 조건(절댓값 오답 말고 다른 짝이 있음) 가운데 차시 전체 열쇠를 지나는 것이 하나뿐이다.
      count: 1,
    }),
    "roots-from-two-misread-equations": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "첫째 학생의 두 근 p±k√m i(p는 ±1~4, k는 1~3, m은 1, 2, 3), 둘째 학생의 두 근은 정수 r, s(±1~6) 또는 r±si",
      when: "올바른 방정식이 서로 다른 두 근을 갖고, 근이 실수이면 정수이다. 두 학생이 같은 방정식을 풀지 않는다.",
      branch: "올바른 근이 허수 / 실수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          [
            ...grid(
              nonzero(4),
              span(1, 3),
              [1, 2, 3],
              nonzero(6),
              nonzero(6),
              [0],
            ).filter(([, , , r, s]) => r < s),
            ...grid(
              nonzero(4),
              span(1, 3),
              [1, 2, 3],
              nonzero(4),
              span(1, 3),
              [1],
            ),
          ] as [number, number, number, number, number, number][],
          "x06-misread",
        ),
      test: (p, k, m, r, s, im) => {
        const b = p * p + k * k * m;
        const a = im ? -2 * r : -(r + s);
        const w = im ? r * r + s * s : r * s;
        const D = a * a - 4 * b;
        if (b > 40 || Math.abs(w) > 40 || !D) return "계수가 크거나 중근";
        if (a === -2 * p && b === w) return "두 학생이 같은 방정식";
        if (D > 0 && !isSquare(D)) return "실근이 정수가 아님";
        return false;
      },
      same: (p, k, m, r, s, im) => {
        const b = p * p + k * k * m;
        const a = im ? -2 * r : -(r + s);
        return [qkey(1, a, b)];
      },
      twin: (p, k, m, r, s, im) => {
        const b = p * p + k * k * m;
        const a = im ? -2 * r : -(r + s);
        return `${Math.abs(a)}|${b}`;
      },
      count: 5,
    }),
    "roots-of-reversed-coefficients": more<[number, number, number, number]>({
      domain:
        "형식 0(cx²+bx+a) · 1(cx²-bx+a), 한 근 p+k√m i에서 p는 ±1~6, k는 1~4, m은 1, 2, 3, 5, 6, 7",
      when: "x를 -x로 바꾼 것(p → -p)은 같은 문항이다. p²+k²m은 60 이하.",
      branch: "역수인 근 / 역수의 부호가 바뀐 근",
      load: "p²+k²m 60 이하",
      each: () =>
        spread(grid([0, 1], nonzero(6), span(1, 4), M), "x06-reversed"),
      test: (_f, p, k, m) => p * p + k * k * m > 60 && "값이 큼",
      same: (_f, p, k, m) => [qkeyOfRoots(p, k * k * m)],
      twin: (form, p, k, m) => `${form}|${Math.abs(p)}|${k * k * m}`,
      count: 5,
    }),
    "root-independent-of-parameter": more<[number, number, number]>({
      domain: "k의 계수 t는 ±1~3, 일차항의 상수 a는 ±1~6, 늘 근인 수 r은 ±1~5",
      when: "중근이 되는 k=(-a-2r)/t가 정수.",
      branch: "k의 계수가 양수 / 음수",
      load: "n의 절댓값 40 이하",
      each: () =>
        spread(grid(nonzero(3), nonzero(6), nonzero(5)), "x06-independent"),
      test: (t, a, r) =>
        (!Number.isInteger((-a - 2 * r) / t) && "k가 정수가 아님") ||
        (Math.abs(r * r + a * r) > 40 && "n이 큼"),
      twin: (t, a, r) => `${-t * r}|${-r * r - a * r}|${(-a - 2 * r) / t}`,
      count: 5,
    }),
    /* ── 심화상 ── */
    "common-imaginary-root": more<[number, number, number]>({
      domain: "둘째 방정식의 x²의 계수 m은 ±2~4, a는 ±1~5, b는 1~12",
      when: "a²-4b<0(공통인 근이 허수). 둘째 방정식의 계수 b+(ma-b), a+(mb-a)에서 더한 수가 0이 아니다(발문의 꼴).",
      branch: "이차항의 계수가 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([-4, -3, -2, 2, 3, 4], nonzero(5), span(1, 12)),
          "x06-common-imaginary",
        ),
      test: (m, a, b) => {
        const [u, v] = [m * a - b, m * b - a];
        return (
          (a * a - 4 * b >= 0 && "허근이 아님") ||
          ((!u || !v) && "꼴이 깨짐") ||
          ((Math.abs(u) > 40 || Math.abs(v) > 40) && "계수가 큼")
        );
      },
      same: (_m, a, b) => [qkey(1, a, b)],
      twin: (m, a, b) => `${m}|${Math.abs(a)}|${b}`,
      count: 5,
    }),
    "always-imaginary-with-least-part": more<[number, number, number, number]>({
      domain:
        "일차항 -2(k+e)x에서 e는 -2~2, 허수부분의 제곱 w(k-s)²+t에서 w는 1~3, s는 ±1~4, t는 1~6",
      when: "상수항의 계수의 절댓값 30 이하.",
      branch: "일차항의 계수가 k의 배수 / k의 일차식",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(-2, 2), [1, 2, 3], nonzero(5), span(1, 10)),
          "x06-always-imaginary",
        ),
      test: (e, w, s, t) => {
        const K = P.v("k");
        const last = K.plus(e).pow(2).plus(K.minus(s).pow(2).times(w).plus(t));
        const cs = [0, 1, 2].map((d) => Math.abs(last.at("k", d).n));
        // 최소일 때 근의 실수부분 s+e가 0이면 일차항의 부호를 바꾸어도 답(두 근)이 같다(발문 변조가 통과했다).
        return (
          (cs.some((v) => v > 30) && "계수가 큼") ||
          (s + e === 0 && "최소일 때 실수부분이 0")
        );
      },
      same: (e, _w, s, t) => [qkeyOfRoots(s + e, t)],
      // x를 -x로 바꾸면 (e, s)의 부호가 함께 바뀐다.
      twin: (e, w, s, t) => `${w}|${t}|${signless(e, s)}`,
      patch: (item: HighCase) =>
        remark(
          remark(
            item,
            0,
            1,
            "$x$에 대한 완전제곱식을 만들었으나 우변을 $k$의 식으로 정리하지 못했다.",
          ),
          1,
          1,
          "$k$에 대한 이차식을 완전제곱식으로 고치기 시작했으나 남는 상수를 바르게 구하지 못했다.",
        ),
      count: 5,
    }),
    "integer-root-with-integer-parameter": more<[number, number]>({
      domain: "m은 ±1~4, 상수항 c는 ±1~15",
      when: "N=c+m²이 1 이상. t-m으로 옮기면 문항은 N으로만 정해지므로(평행이동) 공개한 판의 N(3~7)과 다른 N을 쓰고, N이 같은 둘은 같은 문항이다.",
      branch: "약수가 둘 / 약수가 여럿",
      load: "N 16 이하",
      each: () => spread(grid(nonzero(4), nonzero(15)), "x06-integer-root"),
      test: (m, c) => {
        const N = c + m * m;
        return (N < 1 && "N이 1보다 작음") || (N > 16 && "N이 큼");
      },
      twin: (m, c) => `${c + m * m}`,
      count: 5,
    }),
  },
  extra: x06Extra,
};

/* 저작 쪽 오답(설명마다 그 잘못대로 계산한 값) */
function formulaText(a: number, b: number, c: number) {
  return rootText(formula(a, b, c));
}
function givenWrong(p: number, k: number, m: number): Wrong[] {
  const w = k * k * m;
  return [
    [eqText(2 * p, p * p + w), GIVEN.sign],
    [eqText(-2 * p, p * p - w), GIVEN.i2],
    [eqText(0, p * p + w), GIVEN.middle],
    [eqText(-p, p * p + w), GIVEN.two],
  ];
}
function partsWrong(p: number, w: number): Wrong[] {
  return [
    [-p + w, PARTS.sign],
    [2 * p + 4 * w, PARTS.before],
    [p - w, PARTS.neg],
    [p * w, PARTS.times],
  ];
}
function productWrong(
  c: number,
  s: number,
  e: number,
  t: number,
  w: number,
): Wrong[] {
  const [A, B] = [e - s * c, w - t * c];
  return [
    [(e + s * c) * (w + t * c), PRODUCT.sign],
    [A + B, PRODUCT.add],
    [e * w, PRODUCT.zero],
    [A * (w + t * c), PRODUCT.back],
    [(e + s * c) * B, PRODUCT.front],
  ];
}
function diffWrong(q: ReturnType<typeof diffParts>): Wrong[] {
  return [
    [q.k1 + q.k2, DIFF.add],
    [q.kA, bigger(q.A)],
    [q.kB, bigger(q.B)],
    [Math.abs(q.k1 * q.k2), DIFF.abs],
  ];
}
// 정답 자리를 돌리는 도구(다른 파일에서 쓰지 않는다)
void aim;
void seat;
void gcd;
