/**
 * HC10202 복소수의 연산 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c02.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x02extra.ts`에 둔다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다.
 * - `sgn`은 1을 «+1»로 쓴다. 발문의 칸에 `sgn`으로 들어가는 계수(«a@b», «z@i», «iz@w», «x^2@xy», 삼차식의 계수)와
 *   «@z»에 들어가는 복소수는 절댓값 1을 두지 않는다(«a+1b», «1z»). 풀이가 «${b}i^2», «${b*b}i^2», «${v}i^2»으로 쓰는
 *   자리(순허수로 나눔, 제곱의 전개, 허수부분끼리의 곱)도 절댓값 1을 두지 않는다(«1i^2»). 공개한 판에는 그런 조건이
 *   있으나 고치지 않는다.
 * - 풀이의 «$k=6$를», «$15$을»처럼 수 뒤의 조사가 그 수의 읽기와 맞지 않는 자리는 맞는 수만 고른다.
 *
 * 늘리지 않은 공개 유형:
 * - sign-of-square: 두 값이 모두 맞는 갈래에서는 정답(두 근의 합)이 발문의 x의 계수에 그대로 찍힌다(근의 합). 그 갈래를
 *   늘릴 수 없어, 다른 갈래만 늘리면 한 갈래가 절반을 넘는다.
 * - «=@z+@»처럼 칸 앞에 «+»가 붙는 자리에는 음수로 시작하는 수를 두지 않는다(«+-»).
 * - 객관식 오답은 공개한 판의 이웃한 수(`near`)를 걷고 설명대로 계산한 값만 쓴다. 정답 자리는 조건의 해시가 정하고,
 *   그 자리에 정답을 놓을 수 없는 조건은 `test`가 버린다(`fits` — 한 자리가 삼분의 일을 넘지 않게).
 * - `twin`은 답에 쓰이는 값만으로 적는다. 모든 수를 켤레로 바꾼 것(허수부분의 부호를 모두 바꿈), 두 수의 차례를
 *   바꾼 것, 수를 같은 배로 늘린 것을 같은 열쇠로 본다.
 */
import { int } from "../../check";
import { rebox } from "../../more";
import {
  more,
  type HighCase,
  type HighExpansion,
  type Wrong,
} from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { c02 } from "./c02";
import { parts } from "./check";
import { flip, size, zadd, zmul, zsub, zt, type Z } from "./kit";
import {
  baseOf,
  eul,
  firstFour,
  gcd,
  keepAmong,
  least,
  mismatch,
  pairUp,
  seatsFor,
  spreadOut,
} from "./xkit";
import { x02Extra } from "./x02extra";

const base = baseOf(c02.specs);
const key = (...vs: unknown[]) => JSON.stringify(vs);
const neg = (z: Z): Z => [-z[0], -z[1]];
/** 두 부분이 모두 0이 아닌 복소수(두 부분의 절댓값 r 이하) */
const zn = (r: number) => grid(nonzero(r), nonzero(r)) as unknown as Z[];
/** 0이 아닌 복소수(두 부분의 절댓값 r 이하) */
const zs = (r: number) =>
  (grid(span(-r, r), span(-r, r)) as unknown as Z[]).filter(([a, b]) => a || b);
const num = (t: string) => Number(String(t).replace(/\$/g, ""));
/** 인쇄된 복소수의 두 부분 */
const read = (t: unknown): [number, number] =>
  parts(String(t)).map(int) as [number, number];
/**
 * 공개한 풀이의 오답 앞 n개(이웃한 수를 걷음)가 서로 다르고 정답과도 달라 보기 넷이 서는지, 그리고 해시가 정한 자리에
 * 정답을 놓을 수 있는지
 */
function seatable(k: string, n: number, args: readonly unknown[]): boolean {
  const it = base(k, ...args);
  const wrong = (it.wrong ?? []).slice(0, n);
  if (firstFour({ ...it, wrong }).length < 4) return false;
  const a = num(it.answer);
  return !Number.isFinite(a) || seatsFor(a, wrong).length > 0;
}
/** 설명대로 계산한 오답이 서로 다른 넷 이상이고, 정답을 놓을 수 있는 자리가 있는지(자리는 `spreadOut`이 조건마다 고른다) */
const place = (answer: number, wrong: readonly Wrong[]) =>
  firstFour({
    branch: "",
    slots: [],
    steps: [],
    answer: `$${answer}$`,
    wrong: [...wrong],
  } as HighCase).length === 4 && seatsFor(answer, wrong).length > 0;
/** 공개한 풀이가 «ni^2»으로 쓰는 자리에 1, -1이 오면 «1i^2»이 된다. 그 자리의 수는 절댓값 2 이상이어야 한다. */
const big = (v: number) => Math.abs(v) >= 2;

/* ── combine-multiples ── */
type Comb = [u: number, z: Z, v: number, w: Z];
const COMB = {
  sign: "뒤의 괄호를 풀 때 허수부분의 부호를 바꾸지 않았다.",
  minus: "허수부분을 더하지 않고 뺐다.",
  back: "뒤의 괄호에서 허수부분에 수를 곱하지 않았다.",
  front: "앞의 괄호에서 허수부분에 수를 곱하지 않았다.",
  re: "실수부분만 답으로 썼다.",
  im: "허수부분만 답으로 썼다.",
} as const;
/** 공개한 판의 «허수부분의 부호를 바꾸지 않았다»는 뒤의 수에 음수를 곱할 때만 뜻이 있다. 갈래마다 따로 짓는다. */
function combWrong(u: number, z: Z, v: number, w: Z): Wrong[] {
  const [A, B] = [zmul([u, 0], z), zmul([v, 0], w)];
  const s = zadd(A, B);
  return [
    ...(v < 0 ? ([[A[0] + A[1] + B[0] - B[1], COMB.sign]] as Wrong[]) : []),
    [s[0] - s[1], COMB.minus],
    [s[0] + A[1] + w[1], COMB.back],
    [s[0] + z[1] + B[1], COMB.front],
    [s[0], COMB.re],
    [s[1], COMB.im],
  ];
}

/* ── product-parts ── */
const PROD = {
  one: "$i^2$을 $1$로 계산했다.",
  drop: "허수부분끼리의 곱을 실수부분에 넣지 않았다.",
  only: "실수부분끼리, 허수부분끼리만 곱했다.",
  swap: "실수부분과 허수부분을 바꾸어 읽었다.",
} as const;

/* ── judge-three-results ── */
type Judge = [a: Z, b: Z, c: Z, d: Z, e: Z];
function judgeOk([a, b, c, d, e]: Judge): boolean[] {
  const [s, m, t] = [zmul(a, a), zmul(b, c), zmul(d, flip(e))];
  return [!s[1] && s[0] < 0, !m[1], !t[0] && !!t[1]];
}

/* ── integers-making-quotient-whole ── */
function wholeCounts([p, q]: Z) {
  const S = q ? size([p, q]) : p;
  const reach = span(-Math.abs(S), Math.abs(S)).filter(
    (v) => S % (v * v + 1) === 0,
  );
  const ok = reach.filter(
    (v) => (p * v + q) % (v * v + 1) === 0 && (q * v - p) % (v * v + 1) === 0,
  );
  return { S, reach, ok, divisors: new Set(reach.map((v) => v * v + 1)).size };
}
const WHOLE = {
  reach: "후보를 두 조건에 다시 넣어 확인하지 않았다.",
  neg: "음의 정수를 세지 않았다.",
  zero: "$n=0$인 경우를 세지 않았다.",
  divisors: "$n$이 아니라 약수의 개수를 셌다.",
  minus: "분모와 분자에 $n-i$를 곱할 때 분모를 $n^2-1$로 계산했다.",
  pos: "양의 정수만 셌다.",
} as const;
/** 공개한 판의 오답 넷(이웃한 수를 걷음)에, 분모를 n²-1로 계산한 잘못을 더한다. */
function wholeWrong(z: Z): Wrong[] {
  const [p, q] = z;
  const { reach, ok, divisors } = wholeCounts(z);
  // |n²-1|이 |pn+q|를 넘으면 나누어떨어지지 않으므로(pn+q, qn-p가 함께 0일 수는 없다) n은 ±70 안에 있다.
  const ns = span(-70, 70);
  const bad = ns.filter(
    (n) =>
      n * n !== 1 &&
      (p * n + q) % (n * n - 1) === 0 &&
      (q * n - p) % (n * n - 1) === 0,
  );
  return [
    [reach.length, WHOLE.reach],
    [ok.filter((v) => v >= 0).length, WHOLE.neg],
    [ok.filter((v) => v !== 0).length, WHOLE.zero],
    [divisors, WHOLE.divisors],
    [bad.length, WHOLE.minus],
    // 분자가 실수이면 조건에 맞는 n이 0과 ±짝이라 «음수를 뺌»과 «약수의 개수»가 같아진다. 0과 음수를 함께 뺀 값을 더한다.
    [ok.filter((v) => v > 0).length, WHOLE.pos],
  ];
}

/* ── two-sums-of-squares ── */
function sumPairs(N: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 1; p < 60; p++)
    for (let q = p + 1; q < 60; q++) if (p * p + q * q === N) out.push([p, q]);
  return out;
}

export const x02: HighExpansion = {
  lesson: "HC10202",
  more: {
    /* ── 기본 ── */
    "combine-multiples": more<Comb>({
      domain:
        "앞의 실수 u는 2~5, 뒤의 실수 v는 ±2~5, 두 복소수의 두 부분은 ±1~5",
      when: "계산한 복소수의 두 부분이 0이 아니다. v가 ±1이면 «-1(…)»이 남아 두지 않는다.",
      branch: "음수를 곱하여 뺌 / 양수를 곱하여 더함",
      load: "답의 절댓값 40 이하",
      each: () =>
        pairUp(
          spread(grid([2, 3, 4, 5], zn(5)), "combine-multiples-a"),
          spread(
            grid([-5, -4, -3, -2, 2, 3, 4, 5], zn(5)),
            "combine-multiples-b",
          ),
        ).map(([[u, z], [v, w]]) => [u, z, v, w] as Comb),
      test(u, z, v, w) {
        const s = zadd(zmul([u, 0], z), zmul([v, 0], w));
        if (!s[0] || !s[1] || Math.abs(s[0] + s[1]) > 40)
          return "답이 0이거나 큼";
        // 괄호 안의 두 부분의 합이 0이면 앞의 실수가 답에 쓰이지 않는다.
        if (!(z[0] + z[1]) || !(w[0] + w[1]))
          return "괄호 앞의 실수가 답에 쓰이지 않음";
        return (
          !place(s[0] + s[1], combWrong(u, z, v, w)) &&
          "오답이 넷이 아니거나 정답 자리"
        );
      },
      count: 9,
      // 괄호 앞의 실수와 괄호 안을 함께 바꾸어 곱이 같은 것, 두 항의 차례를 바꾼 것은 같은 문항이다.
      twin: (u, z, v, w) => {
        const [A, B] = [zt(zmul([u, 0], z)), zt(zmul([v, 0], w))];
        return least(`${A}|${B}`, `${B}|${A}`);
      },
      patch: (item, u, z, v, w) =>
        spreadOut({ ...item, wrong: combWrong(u, z, v, w) }, [u, z, v, w]),
      audit(u, z, v, w) {
        // 인쇄된 칸을 다시 읽어 오답의 값을 따로 계산한다.
        const item = spreadOut(
          {
            ...base("combine-multiples", u, z, v, w),
            wrong: combWrong(u, z, v, w),
          },
          [u, z, v, w],
        );
        const [U, V] = [Number(item.slots[0]), Number(item.slots[2])];
        const [p, q] = read(item.slots[1]);
        const [r, t] = read(item.slots[3]);
        const [re, im] = [U * p + V * r, U * q + V * t];
        return mismatch(item, {
          [COMB.sign]: U * p + V * r + U * q - V * t,
          [COMB.minus]: re - im,
          [COMB.back]: re + U * q + t,
          [COMB.front]: re + q + V * t,
          [COMB.re]: re,
          [COMB.im]: im,
        });
      },
    }),
    "product-parts": more<[Z, Z, number]>({
      domain: "두 복소수의 두 부분은 ±1~5, 식 a+vb의 v는 ±2~4",
      when: "v가 ±1이면 발문의 칸이 «a+1b»가 되어 두지 않는다. 오답 넷(i²=1, 허수부분끼리의 곱을 빠뜨림, 같은 부분끼리만 곱함, 두 부분을 바꿈)이 서로 다르다.",
      branch: "실수부분이 커짐 / 실수부분이 작아짐",
      load: "답의 절댓값 40 이하",
      each: () =>
        pairUp(
          spread(grid(zn(5), zn(5)), "product-parts-zw"),
          spread([-4, -3, -2, 2, 3, 4], "product-parts-v"),
        ).map(([[z, w], v]) => [z, w, v] as [Z, Z, number]),
      test(z, w, v) {
        const m = zmul(z, w);
        if (Math.abs(m[0] + v * m[1]) > 40) return "답이 큼";
        return !seatable("product-parts", 4, [z, w, v]) && "정답 자리";
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 5,
      // 두 수의 차례를 바꾼 것, 곱과 식의 계수의 부호를 함께 바꾼 것(값이 같음)은 같은 문항이다.
      twin: (z, w, v) => {
        const m = zmul(z, w);
        return `${m[0]}|${Math.abs(m[1])}|${v * Math.sign(m[1])}`;
      },
      patch: keepAmong(4),
      audit(z, w, v) {
        const item = keepAmong(4)(base("product-parts", z, w, v), z, w, v);
        const [[a, b], [c, d]] = [read(item.slots[0]), read(item.slots[1])];
        const f = (x: number, y: number) => x + v * y;
        return mismatch(item, {
          [PROD.one]: f(a * c + b * d, a * d + b * c),
          [PROD.drop]: f(a * c, a * d + b * c),
          [PROD.only]: f(a * c, b * d),
          [PROD.swap]: f(a * d + b * c, a * c - b * d),
        });
      },
    }),
    "quotient-standard-form": more<[Z, Z]>({
      domain:
        "몫 q의 두 부분은 -5~5, 나누는 수 w는 실수부분 0~3, 허수부분 ±1~3",
      when: "나누는 수의 허수부분이 0이 아니다(실수로 나누면 나눗셈이 아니다). 풀이가 «a^2+b^2»으로 쓰므로 실수부분은 음수가 아니고, 순허수로 나눌 때는 «1i^2»이 되지 않게 허수부분의 절댓값이 2 이상이다.",
      branch: "분모에 두 부분이 모두 있음 / 분모가 순허수",
      load: "분자의 두 부분의 절댓값 30 이하",
      each: () =>
        pairUp(
          spread(zs(5), "quotient-standard-form-q"),
          spread(
            grid(span(0, 3), nonzero(3)) as unknown as Z[],
            "quotient-standard-form-w",
          ),
        ),
      test(q, w) {
        if (!w[0] && !big(w[1])) return "1i^2";
        return zmul(q, w).some((v) => Math.abs(v) > 30) && "분자가 큼";
      },
      count: 9,
      // 모든 수를 켤레로 바꾼 것, 분자와 분모에 -1을 곱한 것은 같은 문항이다.
      twin: (q, w) =>
        least(
          key(q, w),
          key(flip(q), flip(w)),
          key(neg(q), neg(w)),
          key(flip(neg(q)), flip(neg(w))),
        ),
    }),
    "square-plus-multiple": more<[Z, number, Z]>({
      domain:
        "제곱하는 수의 실수부분은 ±1~4, 허수부분은 ±2~4, 곱하는 실수는 ±2~6, 더하는 수의 두 부분은 ±1~5",
      when: "곱하는 실수가 ±1이면 «+1(…)»이 남고, 제곱하는 수의 허수부분이 ±1이면 풀이의 전개식이 «+1i^2»이 되어 두지 않는다.",
      branch: "둘 다 있음 / 순허수 / 실수",
      load: "결과의 두 부분의 절댓값 40 이하",
      each: () =>
        pairUp(
          spread(
            zn(4).filter(([, b]) => big(b)),
            "square-plus-multiple-z",
          ),
          spread(
            grid([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6], zn(5)),
            "square-plus-multiple-vw",
          ),
        ).map(([z, [v, w]]) => [z, v, w] as [Z, number, Z]),
      test: (z, v, w) =>
        zadd(zmul(z, z), zmul([v, 0], w)).some((t) => Math.abs(t) > 40) &&
        "결과가 큼",
      count: 9,
      // 제곱하는 수에 -1을 곱한 것(제곱이 같음), 모든 수를 켤레로 바꾼 것은 같은 문항이다.
      twin: (z, v, w) =>
        least(
          key(z, v, w),
          key(neg(z), v, w),
          key(flip(z), v, flip(w)),
          key(flip(neg(z)), v, flip(w)),
        ),
    }),
    "product-real-part-explained": more<[Z, Z]>({
      domain: "두 복소수의 두 부분은 ±1~5",
      when: "두 허수부분이 모두 0이 아니어야 «허수부분끼리의 곱이 실수가 됨»을 설명할 수 있다. 그 곱이 ±1이면 풀이가 «1i^2»이 되어 두지 않는다.",
      branch: "실수부분의 곱보다 큼 / 실수부분의 곱보다 작음",
      load: "곱의 두 부분의 절댓값 40 이하",
      each: () => spread(grid(zn(5), zn(5)), "product-real-part-explained"),
      test(z, w) {
        if (!big(z[1] * w[1])) return "1i^2";
        return zmul(z, w).some((t) => Math.abs(t) > 40) && "곱이 큼";
      },
      // 갈래는 대소만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 5,
      // 모든 수를 켤레로 바꾼 것은 같은 문항이다(차는 차례가 있어 두 수를 바꾸면 다른 문항).
      twin: (z, w) => least(key(z, w), key(flip(z), flip(w))),
    }),
    "make-denominator-real": more<[Z, Z]>({
      domain: "몫 q의 두 부분은 -5~5, 분모 w는 실수부분 -3~3, 허수부분 ±1~4",
      when: "분모의 허수부분이 0이 아니다. 분모가 순허수이면 풀이가 «bi^2»과 분자의 «ai+bi^2»을 쓰므로, 분모의 허수부분과 분자의 허수부분은 절댓값 2 이상이고 분자의 실수부분은 0이 아니다.",
      branch: "분모에 두 부분이 모두 있음 / 분모가 순허수",
      load: "분자의 두 부분의 절댓값 30 이하",
      each: () =>
        pairUp(
          spread(zs(5), "make-denominator-real-q"),
          spread(
            grid(span(-3, 3), nonzero(4)) as unknown as Z[],
            "make-denominator-real-w",
          ),
        ),
      test(q, w) {
        const z = zmul(q, w);
        if (!w[0] && (!big(w[1]) || !z[0] || !big(z[1]))) return "1i^2";
        return z.some((v) => Math.abs(v) > 30) && "분자가 큼";
      },
      count: 9,
      twin: (q, w) =>
        least(
          key(q, w),
          key(flip(q), flip(w)),
          key(neg(q), neg(w)),
          key(flip(neg(q)), flip(neg(w))),
        ),
    }),

    /* ── 응용 ── */
    "sum-of-two-quotients": more<[Z, Z, Z, Z]>({
      domain: "두 몫의 두 부분은 -3~3, 분모는 1±i, 2±i, 1±2i, 3±i, 1±3i",
      when: "두 분모가 다르다. 오답 다섯(한 분수의 허수부분의 부호, 더하지 않고 뺌, 한 분수만 계산)이 서로 다르다.",
      branch: "둘 다 있음 / 순허수 / 실수",
      load: "분자의 두 부분의 절댓값 20 이하",
      each: () => {
        const ws: Z[] = [
          [1, 1],
          [1, -1],
          [2, 1],
          [2, -1],
          [1, 2],
          [1, -2],
          [3, 1],
          [3, -1],
          [1, 3],
          [1, -3],
        ];
        return pairUp(
          spread(grid(zs(3), ws), "sum-of-two-quotients-a"),
          spread(grid(zs(3), ws), "sum-of-two-quotients-b"),
        ).map(([[q, w], [r, v]]) => [q, w, r, v] as [Z, Z, Z, Z]);
      },
      test(q, w, r, v) {
        if (w[0] === v[0] && w[1] === v[1]) return "분모가 같음";
        if ([...zmul(q, w), ...zmul(r, v)].some((t) => Math.abs(t) > 20))
          return "분자가 큼";
        if (!zadd(q, r).some(Boolean)) return "합이 0";
        return (
          !seatable("sum-of-two-quotients", 5, [q, w, r, v]) &&
          "서로 다른 오답이 넷이 아님"
        );
      },
      count: 9,
      // 두 분수의 차례를 바꾼 것, 모든 수를 켤레로 바꾼 것은 같은 문항이다.
      twin: (q, w, r, v) =>
        least(
          key(q, w, r, v),
          key(r, v, q, w),
          key(flip(q), flip(w), flip(r), flip(v)),
          key(flip(r), flip(v), flip(q), flip(w)),
        ),
      patch: keepAmong(5),
    }),
    // real-coefficients-of-combination은 늘리지 않는다. 공개한 다섯 문항 가운데 셋의 답이 6이라, 같은 답이 삼분의 일을
    // 넘지 않으려면 넷 이상을 더해야 하는데, 답 xy의 절댓값이 오답보다 커서 정답 번호가 ①, ⑤에 몰린다.
    "solve-for-complex-unknown": more<[Z, Z, Z]>({
      domain:
        "좌변의 계수 A의 두 부분은 ±1~4, 우변의 계수 B는 ±2, ±3 또는 ±i, ±2i, ±3i, 답 z의 두 부분은 -3~3",
      when: "B가 ±1이면 «1z»가 남아 두지 않는다. A-B의 두 부분이 모두 0이 아니다. 더하는 수가 음수로 시작하면 «+-»가 되어 두지 않는다.",
      branch: "우변의 계수가 순허수 / 우변의 계수가 실수",
      load: "더하는 수의 두 부분의 절댓값 30 이하",
      each: () => {
        const bs: Z[] = [
          [2, 0],
          [3, 0],
          [-2, 0],
          [-3, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, -1],
          [0, -2],
          [0, -3],
        ];
        return pairUp(
          spread(grid(zn(4), bs), "solve-for-complex-unknown-ab"),
          spread(zs(3), "solve-for-complex-unknown-z"),
        ).map(([[A, B], z]) => [A, B, z] as [Z, Z, Z]);
      },
      test(A, B, z) {
        const D = zsub(A, B);
        if (!D[0] || !D[1]) return "계수가 실수나 순허수";
        const c = zmul(D, z);
        if (c.some((t) => Math.abs(t) > 30)) return "더하는 수가 큼";
        return (
          !(c[0] > 0 || (c[0] === 0 && c[1] > 0)) && "더하는 수가 음수로 시작"
        );
      },
      count: 9,
      twin: (A, B, z) => least(key(A, B, z), key(flip(A), flip(B), flip(z))),
    }),
    "real-product-value": more<[number, number, Z]>({
      domain:
        "문자가 실수부분(k+mi) 또는 허수부분(m+ki)에 있고, m은 ±1~6, 곱하는 수의 두 부분은 ±1~5",
      when: "k가 0이 아닌 정수이고, 그 실수가 0이 아니다. 풀이가 «$k=…$를 넣어 $…$을 얻는다»로 쓰므로 k는 «를», 답은 «을»이 붙는 수만 고른다.",
      branch: "허수부분에 문자가 있음 / 실수부분에 문자가 있음",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(grid([0, 1], nonzero(6), zn(5)), "real-product-value") as [
          number,
          number,
          Z,
        ][],
      test(type, m, [c, d]) {
        const k = type ? (-m * d) / c : (-m * c) / d;
        if (!Number.isInteger(k) || !k) return "k가 0이거나 정수가 아님";
        const r = type ? -d * k + m * c : c * k - m * d;
        if (!r || Math.abs(r) > 60) return "답이 0이거나 큼";
        return (eul(k) !== "를" || eul(r) !== "을") && "조사";
      },
      count: 9,
      // k와 곱해서 나온 실수가 같으면 곱하는 수만 다른 같은 문항이다.
      twin: (type, m, [c, d]) => {
        const k = type ? (-m * d) / c : (-m * c) / d;
        return `${type}|${k}|${type ? -d * k + m * c : c * k - m * d}`;
      },
    }),
    "pure-quotient-value": more<[number, number, Z]>({
      domain:
        "문자가 실수부분(k+mi) 또는 허수부분(m+ki)에 있고, m은 ±1~6, 나누는 수의 두 부분은 ±1~4",
      when: "k가 0이 아닌 정수이고, 그때 허수부분이 0이 아니다.",
      branch: "허수부분에 문자가 있음 / 실수부분에 문자가 있음",
      load: "분자의 허수부분의 절댓값 60 이하",
      each: () =>
        spread(grid([0, 1], nonzero(6), zn(4)), "pure-quotient-value") as [
          number,
          number,
          Z,
        ][],
      test(type, m, [c, d]) {
        const k = type ? (-m * c) / d : (-m * d) / c;
        if (!Number.isInteger(k) || !k) return "k가 0이거나 정수가 아님";
        const v = type ? c * k - m * d : -d * k + m * c;
        return (!v || Math.abs(v) > 60) && "허수부분이 0이거나 큼";
      },
      count: 9,
      twin: (type, m, [c, d]) => {
        const k = type ? (-m * c) / d : (-m * d) / c;
        const v = type ? c * k - m * d : -d * k + m * c;
        return `${type}|${k}|${v}/${c * c + d * d}`;
      },
    }),
    "symmetric-expression-of-two": more<[Z, Z, number]>({
      domain: "두 복소수의 두 부분은 ±1~3, 식 x²+kxy+y²의 k는 -5~-2, 4~6",
      when: "k가 ±1이면 «-1xy»가 남고, k가 2이면 식이 (x+y)²이고, k가 1, 3이면 풀이의 «(x+y)^2+(k-2)xy»가 «±1xy»가 되어 두지 않는다. 절반은 두 수의 허수부분의 부호만 다르다(합과 곱이 실수).",
      branch: "곱이 허수 / 합과 곱이 모두 실수",
      load: "식의 값의 두 부분의 절댓값 60 이하",
      each: () => {
        const ks = [-5, -4, -3, -2, 4, 5, 6];
        const pair = spread(
          grid(zn(3), ks),
          "symmetric-expression-of-two-pair",
        ).map(([x, k]) => [x, flip(x), k] as [Z, Z, number]);
        const any = pairUp(
          spread(grid(zn(3), ks), "symmetric-expression-of-two-x"),
          spread(zn(3), "symmetric-expression-of-two-y"),
        ).map(([[x, k], y]) => [x, y, k] as [Z, Z, number]);
        return pair.flatMap((p, i) => (any[i] ? [p, any[i]] : [p]));
      },
      test(x, y, k) {
        if (x[0] === y[0] && x[1] === y[1]) return "두 수가 같음";
        const [s, t] = [zadd(x, y), zmul(x, y)];
        return (
          zadd(zmul(s, s), zmul([k - 2, 0], t)).some((v) => Math.abs(v) > 60) &&
          "값이 큼"
        );
      },
      count: 9,
      twin: (x, y, k) =>
        least(
          key(x, y, k),
          key(y, x, k),
          key(flip(x), flip(y), k),
          key(flip(y), flip(x), k),
        ),
    }),

    /* ── 심화하 ── */
    "cubic-value-by-quadratic-relation": more<
      [Z, number, readonly [number, number]]
    >({
      domain:
        "x의 두 부분은 ±1~3, 몫 x+m의 m은 ±1~4, 나머지 ex+r의 e는 0, 1, 2, r은 ±1~6",
      when: "삼차식의 계수가 ±1이거나 0이면 «+1x»가 남아 두지 않는다. 풀이가 나머지를 «+ex+r»로 이어 쓰므로 e는 음수가 아니다. 오답 넷이 서로 다르다.",
      branch: "나머지에 일차항이 있음 / 나머지가 상수",
      load: "삼차식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(zn(3), nonzero(4), [0, 1, 2], nonzero(6)),
          "cubic-value-by-quadratic-relation-2",
        ).map(
          ([z, m, e, r]) =>
            [z, m, [e, r] as const] as [Z, number, readonly [number, number]],
        ),
      test(z, m, [e, r]) {
        const [a, N] = [z[0], size(z)];
        // (x²-2ax+N)(x+m)+ex+r
        const cs = [m - 2 * a, N - 2 * a * m + e, N * m + r];
        if (cs.some((v) => Math.abs(v) < 2 || Math.abs(v) > 40))
          return "계수가 ±1, 0이거나 큼";
        return (
          !seatable("cubic-value-by-quadratic-relation", 4, [z, m, [e, r]]) &&
          "정답 자리"
        );
      },
      count: 9,
      // 허수부분의 부호만 다른 x는 같은 삼차식을 낸다.
      twin: (z, m, [e, r]) => `${z[0]}|${Math.abs(z[1])}|${m}|${e}|${r}`,
      patch: keepAmong(4),
    }),
    "judge-three-results": more<Judge>({
      domain:
        "제곱하는 수는 실수부분 -3~3, 허수부분 ±2, ±3, 곱하는 두 수는 두 부분이 ±1~3과 -4~4, 나누는 두 수는 -6~6과 ±1~3",
      when: "곱하는 두 수와 나누는 수는 실수가 아니다. 제곱하는 수의 허수부분이 ±1이면 풀이의 전개식이 «+1i^2»이 되어 두지 않는다. 옳은 것이 하나도 없으면 보기에 답이 없어 두지 않는다. 오답 넷은 참인 묶음이 아닌 묶음으로 다시 짓는다.",
      branch: "옳은 것이 1개 / 2개 / 3개",
      load: "곱과 몫의 두 부분의 절댓값 30 이하",
      each: () =>
        pairUp(
          pairUp(
            spread(
              grid(span(-3, 3), [-3, -2, 2, 3]) as unknown as Z[],
              "judge-three-results-a",
            ),
            spread(grid(zn(3), zs(4)), "judge-three-results-bc"),
          ),
          spread(grid(zs(6), zn(3)), "judge-three-results-de"),
        ).map(([[a, [b, c]], [d, e]]) => [a, b, c, d, e] as Judge),
      test(a, b, c, d, e) {
        if (!c[1]) return "곱하는 수가 실수";
        if (!judgeOk([a, b, c, d, e]).some(Boolean)) return "옳은 것이 없음";
        const t = zmul(d, flip(e));
        if (t.some((v) => v % size(e) !== 0)) return "몫이 정수가 아님";
        return zmul(b, c).some((v) => Math.abs(v) > 30) && "곱이 큼";
      },
      count: 9,
      twin: (a, b, c, d, e) =>
        least(
          key(a, b, c, d, e),
          key(flip(a), flip(b), flip(c), flip(d), flip(e)),
        ),
      patch: (item, ...t) => rebox(item, judgeOk(t), t),
    }),
    "undo-wrong-operation": more<[number, Z, Z]>({
      domain:
        "곱하거나 나누는 수의 두 부분은 ±1~3, 처음 수를 그 수로 나눈 몫의 두 부분은 -3~3",
      when: "곱해야 할 것을 나눈 꼴과 나누어야 할 것을 곱한 꼴을 모두 쓴다. 발문이 «$…$가 되었다»로 쓰므로 인쇄되는 수는 허수부분이 있어 «i»로 끝난다.",
      branch: "곱한 것을 되돌림 / 나눈 것을 되돌림",
      load: "인쇄되는 수와 답의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(grid([0, 1], zn(3), zs(3)), "undo-wrong-operation") as [
          number,
          Z,
          Z,
        ][],
      test(form, w, q) {
        const m = zmul(zmul(q, w), w);
        const shown = form ? m : q;
        if (!shown[1]) return "인쇄되는 수가 실수";
        return m.some((v) => Math.abs(v) > 30) && "수가 큼";
      },
      count: 9,
      twin: (form, w, q) => least(key(form, w, q), key(form, flip(w), flip(q))),
    }),
    "system-of-two-complex-unknowns": more<[Z, Z, number]>({
      domain: "두 답의 두 부분은 -3~3, 둘째 등식의 w의 계수 k는 ±2, ±3",
      when: "k가 ±1이면 «iz-1w»가 남아 두지 않는다. 두 등식의 우변이 0이 아니다.",
      branch: "변끼리 더하여 없앰 / 변끼리 빼어 없앰",
      load: "우변의 두 부분의 절댓값 20 이하",
      each: () =>
        spread(
          grid(zs(3), zs(3), [-3, -2, 2, 3]),
          "system-of-two-complex-unknowns",
        ) as [Z, Z, number][],
      test(z, w, k) {
        const s = zadd(z, w);
        const t = zadd(zmul([0, 1], z), zmul([k, 0], w));
        if (!s.some(Boolean) || !t.some(Boolean)) return "우변이 0";
        return [...s, ...t].some((v) => Math.abs(v) > 20) && "우변이 큼";
      },
      count: 9,
      twin: (z, w, k) => key(z, w, k),
    }),
    "do-not-divide-by-unknown": more<[Z, Z]>({
      domain:
        "z²의 계수 A의 두 부분은 ±1~3, 0이 아닌 해는 실수부분 -4~4, 허수부분 ±1~4",
      when: "0이 아닌 해가 하나 있고, 그 해는 실수가 아니다(갈래 이름이 «두 부분이 모두 있음 / 순허수»이다).",
      branch: "다른 값에 두 부분이 모두 있음 / 다른 값이 순허수",
      load: "우변의 계수의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(
          grid(zn(3), grid(span(-4, 4), nonzero(4)) as unknown as Z[]),
          "do-not-divide-by-unknown",
        ) as [Z, Z][],
      test: (A, z) => zmul(A, z).some((v) => Math.abs(v) > 30) && "계수가 큼",
      count: 9,
      twin: (A, z) => least(key(A, z), key(flip(A), flip(z))),
    }),
    "real-numerators-over-complex": more<[Z, Z, number, number]>({
      domain:
        "첫 분모의 실수부분은 1~3, 허수부분은 ±1~3. 둘째 분모는 허수부분의 부호만 바꾸거나 두 부분을 바꾼 수, x, y는 ±1~6",
      when: "두 분모의 제곱의 합이 같다. 우변의 두 부분이 정수이고, 연립방정식의 해가 하나이다.",
      branch: "두 분모의 허수부분의 부호만 다름 / 두 분모의 두 부분이 바뀜",
      load: "우변의 두 부분의 절댓값 20 이하",
      each: () =>
        pairUp(
          spread(
            (grid(span(1, 3), nonzero(3)) as unknown as Z[]).flatMap((z) =>
              [flip(z), [z[1], z[0]] as Z, [z[1], -z[0]] as Z]
                .filter((w) => (w[0] === z[0] ? w[1] !== z[1] : w[0] !== z[0]))
                .map((w) => [z, w] as [Z, Z]),
            ),
            "real-numerators-over-complex-zw",
          ),
          spread(
            grid(nonzero(6), nonzero(6)),
            "real-numerators-over-complex-xy",
          ),
        ).map(([[z, w], [x, y]]) => [z, w, x, y] as [Z, Z, number, number]),
      test(z, w, x, y) {
        const [u, v, N] = [flip(z), flip(w), size(z)];
        if (u[0] * v[1] - u[1] * v[0] === 0) return "해가 하나가 아님";
        const s = zadd(zmul([x, 0], u), zmul([y, 0], v));
        if (s.some((t) => t % N !== 0)) return "우변이 정수가 아님";
        return s.some((t) => Math.abs(t / N) > 20) && "우변이 큼";
      },
      count: 9,
      twin: (z, w, x, y) => least(key(z, w, x, y), key(w, z, y, x)),
    }),

    /* ── 심화중 ── */
    "real-shift-and-pure-product": more<[number, Z]>({
      domain: "z의 허수부분 s는 ±2~6, 곱하는 수의 두 부분은 ±1~6",
      when: "s가 ±1이면 «z-1i»가 남아 두지 않는다. z의 실수부분이 0이 아닌 정수이고 ±s가 아니며, 곱의 허수부분이 0이 아니다.",
      branch: "허수부분이 양수 / 허수부분이 음수",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6], zn(6)),
          "real-shift-and-pure-product",
        ) as [number, Z][],
      test(s, [a, b]) {
        const x = (b * s) / a;
        if (!Number.isInteger(x) || !x || Math.abs(x) === Math.abs(s))
          return "실수부분";
        if (b * x + a * s === 0) return "곱이 0";
        if (Math.abs(x + s) > 30) return "답이 큼";
        return (
          !seatable("real-shift-and-pure-product", 4, [s, [a, b]]) &&
          "정답 자리"
        );
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 정답 번호가 ①, ⑤에 쏠리지 않는 데까지 셋에서 멈춘다.
      count: 3,
      // 답 z가 같으면(곱하는 수만 다르면) 같은 문항이다. z를 -z로 바꾼 것(s와 실수부분의 부호를 함께 바꿈)도 같다.
      twin: (s, [a, b]) => `${Math.abs(s)}|${((b * s) / a) * Math.sign(s)}`,
      patch: keepAmong(4),
    }),
    "numbers-with-given-square": more<[Z]>({
      domain: "답 a+bi에서 a는 1~7, b는 ±1~7(|a|≠|b|)",
      when: "제곱의 실수부분이 0이 아니다(a, b의 절댓값이 다름). 풀이가 «x^4+(실수부분)x^2»으로 쓰므로 실수부분은 ±1이 아니다.",
      branch: "실수부분이 양수 / 실수부분이 음수",
      load: "제곱의 두 부분의 절댓값 100 이하",
      each: () =>
        spread(
          (grid(span(1, 7), nonzero(7)) as unknown as Z[])
            .filter(([a, b]) => big(a * a - b * b))
            .map((z) => [z] as [Z]),
          "numbers-with-given-square",
        ),
      test: (z) => zmul(z, z).some((v) => Math.abs(v) > 100) && "제곱이 큼",
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 5,
      // 허수부분의 부호만 바꾼 것은 같은 문항이다.
      twin: ([a, b]) => `${a}|${Math.abs(b)}`,
    }),
    "extreme-imaginary-part": more<[number, Z, number]>({
      domain: "곱하는 수 c-ei에서 c, e는 2~6, 실수부분 R은 10~60",
      when: "c, e가 1이면 «1a»가 남아 두지 않는다. 자연수 순서쌍이 2~6개이다.",
      branch: "가장 큰 값 / 가장 작은 값",
      load: "순서쌍 여섯 개 이하",
      each: () =>
        spread(
          grid([0, 1], span(2, 6), span(2, 6), span(10, 60)),
          "extreme-imaginary-part",
        ).map(
          ([form, c, e, R]) => [form, [c, -e] as Z, R] as [number, Z, number],
        ),
      test(_form, [c, d], R) {
        const e = -d;
        let n = 0;
        for (let a = 1; c * a < R; a++) if ((R - c * a) % e === 0) n++;
        return (n < 2 || n > 6) && "순서쌍의 수";
      },
      count: 9,
      // 세 수를 같은 배로 늘린 것은 같은 순서쌍을 낸다.
      twin: (form, [c, d], R) => {
        const g = gcd(gcd(c, -d), R);
        return `${form}|${c / g}|${-d / g}|${R / g}`;
      },
    }),
    "reciprocal-from-quadratic-relation": more<[Z, number]>({
      domain: "z의 두 부분은 ±1~4, 분자의 배수 k는 ±1~3",
      when: "z의 두 부분이 0이 아니고 절댓값이 다르다(z²의 실수부분이 0이면 풀이의 «q+0»이 남는다).",
      branch: "실수부분이 양수 / 실수부분이 음수",
      load: "분자의 절댓값 75 이하",
      each: () =>
        spread(
          grid(zn(4), [-3, -2, -1, 1, 2, 3]),
          "reciprocal-from-quadratic-relation",
        ) as [Z, number][],
      test(z, k) {
        if (Math.abs(z[0]) === Math.abs(z[1])) return "z²이 순허수";
        return Math.abs(k * size(z)) > 75 && "분자가 큼";
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 5,
      twin: ([a, b], k) => `${a}|${Math.abs(b)}|${k}`,
    }),
    "real-or-pure-quotient-with-size": more<[number, Z, number]>({
      domain: "나누는 수의 두 부분은 ±1~4, 실수배 k는 1~3",
      when: "제곱의 합이 100 이하이다.",
      branch: "나눈 결과가 순허수 / 나눈 결과가 실수",
      load: "제곱의 합 100 이하",
      each: () =>
        spread(
          grid([0, 1], zn(4), [1, 2, 3]),
          "real-or-pure-quotient-with-size",
        ) as [number, Z, number][],
      test: (_form, w, k) => k * k * size(w) > 100 && "제곱의 합이 큼",
      count: 9,
      // 답(두 수)이 같으면 같은 문항이다. 나누는 수에 -1을 곱하거나 켤레로 바꾼 것도 같다.
      twin: (form, w, k) => {
        const z = zmul([k, 0], form ? zmul([0, 1], w) : w);
        return `${form}|${least(key(z), key(neg(z)), key(flip(z)), key(neg(flip(z))))}`;
      },
    }),

    /* ── 심화상 ── */
    "integers-making-quotient-whole": more<[Z]>({
      domain:
        "분자 p+qi에서 p는 1~60, q는 1~25. 분자가 실수(q=0)이면 p는 1~650",
      when: "조건에 맞는 n이 둘 이상이다. 분자가 실수이면 후보가 모두 맞아 «후보를 확인하지 않음»이 정답과 같으므로, 분모를 n²-1로 계산한 잘못을 하나 더 두어 서로 다른 오답 넷을 세운다.",
      branch: "분자가 허수 / 분자가 실수",
      load: "n²+1이 나누는 수 650 이하",
      each: () =>
        spread(
          [
            ...(grid(span(1, 60), span(1, 25)) as unknown as Z[]),
            ...span(1, 650).map((p) => [p, 0] as Z),
          ],
          "integers-making-quotient-whole",
        ).map((z) => [z] as [Z]),
      test(z) {
        const { S, ok } = wholeCounts(z);
        if (S > 650 || ok.length < 2) return "수가 크거나 n이 적음";
        return (
          !place(ok.length, wholeWrong(z)) && "오답이 넷이 아니거나 정답 자리"
        );
      },
      // 답이 4~8에 몰려 같은 답이 삼분의 일을 넘지 않고 한 갈래가 절반을 넘지 않는 데까지 늘리면 하나가 끝이다.
      count: 1,
      // 분자에 i를 곱하고 n을 -n으로 바꾼 것(두 부분이 바뀜)은 정수 조건이 같다.
      twin: ([p, q]) => least(key(p, q), key(q, p)),
      patch: (item, z) => spreadOut({ ...item, wrong: wholeWrong(z) }, [z]),
      audit(z) {
        // 인쇄된 분자로 n을 -40~40에서 하나씩 넣어 다시 센다.
        const item = spreadOut(
          {
            ...base("integers-making-quotient-whole", z),
            wrong: wholeWrong(z),
          },
          [z],
        );
        const [p, q] = read(item.slots[0]);
        const ns = span(-70, 70);
        const whole = (n: number, d: number) =>
          d !== 0 && (p * n + q) % d === 0 && (q * n - p) % d === 0;
        const ok = ns.filter((n) => whole(n, n * n + 1));
        const S = q ? p * p + q * q : p;
        const reach = ns.filter((n) => S % (n * n + 1) === 0);
        return mismatch(item, {
          [WHOLE.reach]: reach.length,
          [WHOLE.neg]: ok.filter((n) => n >= 0).length,
          [WHOLE.zero]: ok.filter((n) => n !== 0).length,
          [WHOLE.divisors]: new Set(reach.map((n) => n * n + 1)).size,
          [WHOLE.minus]: ns.filter((n) => whole(n, n * n - 1)).length,
          [WHOLE.pos]: ok.filter((n) => n > 0).length,
        });
      },
    }),
    // natural-parts-with-pure-product는 늘리지 않는다. 공개한 다섯 가운데 넷이 «짝수인 경우»라 갈래가 절반을 넘지
    // 않으려면 «홀수인 경우»를 셋 넘게 더해야 하는데, 답이 4, 8, 12에 몰리고 정답 자리가 ②, ③ 둘뿐이라 정답 번호가
    // 삼분의 일을 넘는다.
    "count-pairs-with-real-expression": more<[number]>({
      domain: "더하는 수 N은 2~650",
      when: "a, b가 모두 0이 아닌 a²+b²=N의 자연수 순서쌍이 있다(없으면 풀이의 «절댓값의 쌍은 …의 0개»가 빈다).",
      branch: "순허수인 경우도 있음 / 두 부분이 모두 0이 아님",
      load: "순서쌍 40개 이하",
      each: () =>
        spread(
          span(2, 650).map((N) => [N] as [number]),
          "count-pairs-with-real-expression",
        ),
      test(N) {
        let n = 0;
        for (let a = 1; a * a < N; a++)
          for (let b = 1; b * b < N; b++) if (a * a + b * b === N) n++;
        return (!n || n * 4 > 40) && "순서쌍";
      },
      // 제곱수이면서 두 제곱의 합인 N은 650까지 25, 100, 169, 225, 289, 400, 625뿐이다. 625 말고는 답이 모두 10이고
      // 공개한 판에 10이 둘(25, 100) 있어, 같은 답이 삼분의 일을 넘지 않으려면 그 갈래에서 새로 둘(10 하나, 625)이 끝이다.
      // 한 갈래가 절반을 넘지 않고 같은 답이 삼분의 일을 넘지 않는 데까지 늘리면 하나가 끝이다.
      count: 1,
      twin: (N) => `${N}`,
    }),
    "squares-from-three-products": more<[Z, Z, Z]>({
      domain: "세 복소수의 두 부분은 -2~2",
      when: "세 수가 모두 0이 아니다. 순허수인 곱의 허수부분이 ±1이면 그 수로 나누는 풀이가 «1i^2»이 되어 두지 않는다.",
      branch: "실수나 순허수인 곱이 있음 / 세 곱에 두 부분이 모두 있음",
      load: "제곱의 합의 두 부분의 절댓값 30 이하",
      each: () =>
        pairUp(
          spread(zs(2), "squares-from-three-products-x"),
          spread(grid(zs(2), zs(2)), "squares-from-three-products-yz"),
        ).map(([x, [y, z]]) => [x, y, z] as [Z, Z, Z]),
      test(x, y, z) {
        if (
          [zmul(x, y), zmul(y, z), zmul(z, x)].some((p) => !p[0] && !big(p[1]))
        )
          return "1i^2";
        const s = zadd(zadd(zmul(x, x), zmul(y, y)), zmul(z, z));
        return s.some((v) => Math.abs(v) > 30) && "값이 큼";
      },
      count: 9,
      // 세 수에 모두 -1을 곱한 것(곱이 같음), 차례를 바꾼 것, 켤레로 바꾼 것은 같은 문항이다.
      twin: (x, y, z) => {
        const ps = (u: Z, v: Z, w: Z) =>
          [zmul(u, v), zmul(v, w), zmul(w, u)]
            .map((p) => zt(p))
            .sort()
            .join("|");
        return least(ps(x, y, z), ps(flip(x), flip(y), flip(z)));
      },
    }),
    "two-sums-of-squares": more<[number, number, number, number]>({
      domain: "네 자연수는 1~6",
      when: "p²+q²=N인 자연수 순서쌍(p<q<60)이 꼭 두 개이고, 두 곱에서 그 둘이 나온다.",
      branch: "부호를 바꾼 곱의 허수부분이 음수 / 두 곱의 허수부분이 양수",
      load: "N 3600 미만",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), span(1, 6), span(1, 6)),
          "two-sums-of-squares",
        ),
      test(a, b, c, d) {
        const N = (a * a + b * b) * (c * c + d * d);
        // 검산이 60 미만의 q만 찾으므로 N은 3600 미만이어야 한다.
        if (N >= 3600) return "N이 큼";
        const hits = sumPairs(N);
        if (hits.length !== 2) return "순서쌍이 둘이 아님";
        const up = (t: Z) =>
          [Math.abs(t[0]), Math.abs(t[1])].sort((x, y) => x - y).join(",");
        const got = new Set([
          up(zmul([a, b], [c, d])),
          up(zmul([a, b], [c, -d])),
        ]);
        return !hits.every((h) => got.has(h.join(","))) && "곱에서 나오지 않음";
      },
      count: 9,
      twin: (a, b, c, d) => `${(a * a + b * b) * (c * c + d * d)}`,
    }),
    "repeated-rule-returns": more<[Z, number]>({
      domain: "처음 수의 두 부분은 ±1~3, 횟수는 13~60",
      when: "처음 수가 0, 1, -1, ±i가 아니어서 분모가 0이 되지 않는다.",
      branch: "나머지가 0 / 1 / 2 / 3",
      load: "횟수 60 이하",
      each: () =>
        spread(grid(zn(3), span(13, 60)), "repeated-rule-returns") as [
          Z,
          number,
        ][],
      count: 9,
      twin: (z, count) => `${least(zt(z), zt(flip(z)))}|${count % 4}`,
    }),
  },
  extra: x02Extra,
};
