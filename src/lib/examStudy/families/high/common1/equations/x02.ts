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
import { reline, remark, retext, rewrong } from "../../more";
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
  lessDone,
  mismatch,
  pairUp,
  reboxWhy,
  same,
  seatsFor,
  spreadOut,
  together,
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
/** 실수배(부호 포함)를 걷어 낸 복소수의 꼴: 두 부분을 최대공약수로 나누고 앞의 0이 아닌 부분을 양수로 둔다. */
function shape([a, b]: Z): string {
  const g = gcd(Math.abs(a), Math.abs(b)) || 1;
  const s = (a || b) < 0 ? -1 : 1;
  return `${(s * a) / g},${(s * b) / g}`;
}
/**
 * 분수 n/w의 꼴: 분자와 분모를 저마다 실수배로 바꾼 것, 모두 켤레로 바꾼 것을 같은 열쇠로 본다(HC10202 검토 — 23 · 46,
 * 45 · 50, 47 · 공개 15, 85 · 91 처럼 같은 분수의 배수 · 부호 · 켤레).
 */
const fracKey = (n: Z, w: Z) =>
  least(`${shape(n)}/${shape(w)}`, `${shape(flip(n))}/${shape(flip(w))}`);
/**
 * 분수의 꼴을 둘로 나눈다. quotient-standard-form과 make-denominator-real은 계산이 같아(검토 23 · 46, 30 · 51) 같은
 * 분수가 두 유형에 함께 서지 않게 한쪽씩 맡는다.
 */
/**
 * 곱하거나 나누는 수의 방향: 실수배 · 켤레 · 두 부분의 맞바꿈(i를 곱하고 켤레)을 걷어 낸 꼴. 문자가 든 수와 곱하거나 나누어
 * 실수나 순허수가 되는 문항은 이 방향이 같으면 k와 답이 같은 비로 바뀔 뿐이다(HC10202 검토 76 · 78, 77 · 79 · 81 · 84,
 * 80 · 82, 97 · 99, 96 · 101 · 공개 53, 95 · 공개 54).
 */
const way = ([c, d]: Z) =>
  least(shape([c, d]), shape([c, -d]), shape([d, c]), shape([d, -c]));
const half = (n: Z, w: Z) =>
  [...fracKey(n, w)].reduce((t, c) => t + c.charCodeAt(0), 0) % 2;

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
      // 두 갈래 모두 «실수배의 합과 차» 한 판단이다(HC10202 검토 1~9). 다섯까지.
      count: 5,
      // 괄호 앞의 실수와 괄호 안을 함께 바꾸어 곱이 같은 것, 두 항의 차례를 바꾼 것은 같은 문항이다.
      // 모든 수에 함께 실수배 · 부호 · i배 · 켤레를 건 것도 같다(검토 공통 결정).
      twin: (u, z, v, w) => {
        const [P, Q] = [zmul([u, 0], z), zmul([v, 0], w)];
        const [A, B] = [zt(P), zt(Q)];
        return [
          least(`${A}|${B}`, `${B}|${A}`),
          least(together([P, Q]), together([Q, P])),
        ];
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
      // 두 수에 함께 실수배 · 부호 · i배 · 켤레를 건 것도 같다(검토 공통 결정).
      twin: (z, w, v) => {
        const m = zmul(z, w);
        return [
          `${m[0]}|${Math.abs(m[1])}|${v * Math.sign(m[1])}`,
          least(together([z, w], v), together([w, z], v)),
        ];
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
        // 분자가 실수이면 한 단계로 끝나 표시보다 쉽다(검토 24).
        if (!zmul(q, w)[1]) return "분자가 실수";
        if (half(zmul(q, w), w)) return "make-denominator-real이 맡는 분수";
        return zmul(q, w).some((v) => Math.abs(v) > 30) && "분자가 큼";
      },
      // 판단이 같은 한 묶음이다(검토 23~31). 다섯까지.
      count: 5,
      // 분자와 분모를 저마다 실수배로 바꾼 것, 모두 켤레로 바꾼 것은 같은 분수다(검토 23 · 46, 30 · 51 — 공개 문항까지 견준다).
      // 분자나 분모에 ±1, ±i를 곱한 것(부호 · 실수부분과 허수부분의 맞바꿈)도 같다(검토 공통 결정 — 19 · 20).
      twin: (q, w) => [fracKey(zmul(q, w), w), same([zmul(q, w), w])],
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
      // 판단이 같은 한 묶음이다(검토 32~40). 다섯까지.
      count: 5,
      // 제곱하는 수에 -1을 곱한 것(제곱이 같음), 모든 수를 켤레로 바꾼 것은 같은 문항이다.
      twin: (z, v, w) => {
        const s = zmul(z, z);
        return [
          least(
            key(z, v, w),
            key(neg(z), v, w),
            key(flip(z), v, flip(w)),
            key(flip(neg(z)), v, flip(w)),
          ),
          // 같은 제곱을 되풀이하지 않는다(검토 34 · 40 — (3+3i)²을 함께 씀).
          `제곱|${least(zt(s), zt(flip(s)))}`,
          // 모든 수에 함께 실수배 · 부호 · i배 · 켤레를 건 것도 같다(검토 공통 결정).
          together([z, w], v),
        ];
      },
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
      // 두 수에 함께 실수배 · 부호 · i배를 건 것도 같다(검토 공통 결정).
      twin: (z, w) => [
        least(key(z, w), key(flip(z), flip(w))),
        together([z, w]),
      ],
      // 기준 3에 «같지 않은 까닭»의 결론을 넣고, «허수부분끼리의 곱»을 «i가 있는 두 항의 곱»으로 고친다(HC10202 검토 54~58).
      patch(item, z, w) {
        const [ac, bd] = [z[0] * w[0], z[1] * w[1]];
        const m0 = ac - bd;
        let it = retext(
          item,
          "그런데 두 허수부분에서 나온 항도",
          "그런데 $i$가 있는 두 항의 곱도",
        );
        const full = (it.steps[3] as readonly string[])[0];
        it = remark(
          it,
          3,
          0,
          `${full} 이 수가 두 실수부분의 곱에 더해지므로 $zw$의 실수부분은 두 실수부분의 곱과 같지 않다.`,
        );
        it = remark(
          it,
          3,
          1,
          "$i$가 있는 두 항의 곱이 실수가 됨은 밝혔으나 그 수가 실수부분에 더해진다는 것을 쓰지 않았다.",
        );
        it = remark(it, 3, 3, "$i$가 있는 두 항의 곱을 허수라고 하였다.");
        it = remark(
          it,
          2,
          1,
          "네 항으로 전개했으나 $i^2$을 $-1$로 바꾸어 정리하지 못했다.",
        );
        // 부분 점수는 덜 한 상태로 적는다(검토 34~38).
        it = remark(
          it,
          1,
          1,
          "두 부분 가운데 한 부분의 차는 바르게 구했으나 다른 부분의 차를 틀렸다.",
        );
        return reline(
          it,
          4,
          `곧 $zw$의 실수부분은 $${ac}${-bd < 0 ? -bd : `+${-bd}`}=${m0}$이다.`,
        );
      },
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
        if (!half(z, w)) return "quotient-standard-form이 맡는 분수";
        // 몫의 한 부분이 0이면 «한 부분만 분모로 나누었다»는 오류로도 답이 나온다(검토 45 · 50).
        if (!q[0] || !q[1]) return "몫의 한 부분이 0";
        return z.some((v) => Math.abs(v) > 30) && "분자가 큼";
      },
      // 판단이 같은 한 묶음이다(검토 45~53). 다섯까지.
      count: 5,
      // 같은 분수의 실수배 · 부호 · 켤레는 같은 문항이다(검토 45 · 50, 47 · 공개 15). 분자나 분모에 ±1, ±i를 곱한
      // 것도 같다(검토 공통 결정 — 30 · 33, 30 · 31).
      twin: (q, w) => [fracKey(zmul(q, w), w), same([zmul(q, w), w])],
      // 부분 점수는 덜 한 상태로 적고, 순허수 분모의 대안은 발문이 정한 i를 곱한 채로 둔다(HC10202 검토 45~53).
      patch(item, _q, w) {
        let it = remark(
          item,
          1,
          1,
          "분모를 전개했으나 $i^2$을 $-1$로 바꾸어 실수로 정리하지 못했다.",
        );
        if (!w[0])
          it = remark(
            it,
            1,
            2,
            "$i^2=-1$을 바로 넣어 분모의 값을 구해도 된다.",
          );
        it = remark(
          it,
          2,
          1,
          "분자에 같은 수를 곱했으나 전개를 끝내지 못했다.",
        );
        return remark(
          it,
          3,
          1,
          "분모가 실수인 분수로 고쳤으나 $a+bi$ 꼴로 나누어 쓰지 못했다.",
        );
      },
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
        // 한 분수의 몫이 실수이면(분자가 분모의 실수배) 그 분수는 바로 나와 표시보다 쉽고, 해설에 «+(2)»가 찍힌다
        // (HC10202 검토 64 · 66 · 69 · 70).
        if (!q[1] || !r[1]) return "한 분수의 몫이 실수";
        return (
          !seatable("sum-of-two-quotients", 5, [q, w, r, v]) &&
          "서로 다른 오답이 넷이 아님"
        );
      },
      // 판단이 같은 한 묶음이다(검토 63~71). 다섯까지.
      count: 5,
      // 두 분수 각각의 실수배 · 부호, 두 분수의 차례, 모든 수의 켤레는 같은 문항이다(검토 64 · 67, 66 · 67).
      twin: (q, w, r, v) => {
        const one = (n: Z, d: Z) => `${shape(n)}/${shape(d)}`;
        const pair = (a: string, b: string) => [a, b].sort().join("+");
        const [z, u] = [zmul(q, w), zmul(r, v)];
        return [
          least(
            pair(one(z, w), one(u, v)),
            pair(one(flip(z), flip(w)), one(flip(u), flip(v))),
          ),
          // 한 분수만 같아도 같은 계산을 되풀이한다(검토 66 · 67 — 분수 하나를 그대로 함께 씀).
          `한 분수|${fracKey(z, w)}`,
          `한 분수|${fracKey(u, v)}`,
          // 분자나 분모에 ±1, ±i를 곱한 분수도 같은 계산이다(검토 공통 결정).
          `한 분수|${same([z, w])}`,
          `한 분수|${same([u, v])}`,
        ];
      },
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
        // 답의 두 부분의 크기가 같으면(±2±2i) 답끼리 부호 · 켤레만 달라진다(마지막 재검토 HC10202 2 — 59 · 62 · 63).
        if (Math.abs(z[0]) === Math.abs(z[1]))
          return "답의 두 부분의 크기가 같음";
        const c = zmul(D, z);
        if (c.some((t) => Math.abs(t) > 30)) return "더하는 수가 큼";
        return (
          !(c[0] > 0 || (c[0] === 0 && c[1] > 0)) && "더하는 수가 음수로 시작"
        );
      },
      // 판단이 같은 한 묶음이다(검토 85~93). 다섯까지.
      count: 5,
      // 정리하면 z=(더하는 수)/(A-B)이다. 이 분수의 실수배 · 부호 · 켤레는 같은 문항이다(검토 85 · 91).
      // 분자나 분모에 ±1, ±i를 곱한 것도 같다(검토 공통 결정 — 공개 48 · 63, 60 · 61). z로 모은 꼴 (A-B)z=c로 견주므로
      // 우변의 계수가 실수인지 순허수인지는 가르지 않는다(마지막 재검토 HC10202 2 — (-2+3i)z=10-2i와 (6-4i)z=20+4i).
      twin: (A, B, z) => {
        const D = zsub(A, B);
        return [fracKey(zmul(D, z), D), same([zmul(D, z), D])];
      },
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
        // 곱하는 수가 1±i의 실수배이면 k의 크기가 주어진 수와 같아 부호만 정하면 된다(검토 76~84 난도).
        if (Math.abs(c) === Math.abs(d)) return "곱하는 수가 1±i의 실수배";
        return (eul(k) !== "를" || eul(r) !== "을") && "조사";
      },
      // 판단이 같은 한 묶음이다(검토 76~84). 곱하는 수의 방향이 공개 판과 겹치지 않고, 두 갈래가 공개 판과 합쳐 절반을
      // 넘지 않는 데까지 셋.
      count: 3,
      // 곱하는 수의 방향이 같으면 k와 답이 같은 비로 바뀔 뿐이다. 문자가 어느 부분에 있는지도 i를 곱하면 맞바뀐다.
      twin: (_type, _m, w) => way(w),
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
      // 판단이 같은 한 묶음이다(검토 94~102). 나누는 수의 방향이 공개 판과 겹치지 않고, 두 갈래가 공개 판과 합쳐 절반을
      // 넘지 않는 데까지 셋.
      count: 3,
      // 나누는 수의 방향이 같으면 k와 답이 같은 비로 바뀔 뿐이다(공개 문항까지 견준다).
      twin: (_type, _m, w) => way(w),
      // 기준 1의 대안(ti로 놓는 풀이)을 기준 2, 3에도 짝지어 넣고, 부분 점수를 만점과 갈리게 쓴다(검토 94~102).
      patch(item) {
        let it = remark(
          item,
          1,
          1,
          "분자를 전개했으나 실수부분과 허수부분으로 나누어 정리하지 못했다.",
        );
        it = remark(
          it,
          2,
          1,
          "실수부분이 $0$이라는 식은 세웠으나 $k$를 바르게 구하지 못했다.",
        );
        it = remark(
          it,
          2,
          2,
          "실수부분 전체를 분수로 쓴 뒤 $0$으로 놓아도 된다. 주어진 수를 $ti$($t$는 실수)로 놓았다면 양변에 분모를 곱한 식의 두 부분을 견주어 $t$와 $k$를 구해도 된다.",
        );
        it = remark(
          it,
          3,
          1,
          "$k$의 값을 허수부분에 넣었으나 순허수를 끝까지 구하지 못했다.",
        );
        return remark(
          it,
          3,
          2,
          "$k$의 값을 처음 분수에 넣어 다시 나누어도 된다. $ti$로 놓아 풀었다면 $t$가 $0$이 아님을 확인하고 $ti$를 써도 된다.",
        );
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
      // 두 수에 함께 실수배 · 부호 · i배를 건 것도 같다(검토 공통 결정).
      twin: (x, y, k) => [
        least(
          key(x, y, k),
          key(y, x, k),
          key(flip(x), flip(y), k),
          key(flip(y), flip(x), k),
        ),
        least(together([x, y], k), together([y, x], k)),
      ],
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(
          retext(
            item,
            /^(\$[^$]+\$[을를]) 합과 곱으로 나타냈다\.$/,
            "$1 합과 곱으로 나타냈으나 구할 식을 합과 곱으로 바르게 고치지 못했다.",
          ),
          [
            [
              "합과 곱 가운데 하나를 바르게 구했다.",
              "합과 곱 가운데 하나만 바르게 구하고 다른 하나를 틀렸다.",
            ],
            [
              "합의 제곱을 바르게 구했다.",
              "합의 제곱은 바르게 구했으나 식의 값을 바르게 구하지 못했다.",
            ],
          ],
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
      // 보기의 수는 (이차식의 상수항)+(나머지)이다. 설명이 그 값에 이르게 고친다(HC10202 검토 117 · 119 · 121 · 123 ⑤).
      patch: (item, z, m, rest) =>
        rewrong(
          keepAmong(4)(item, z, m, rest),
          "이차식의 값을 $0$이 아닌 상수항으로 보았다.",
          "이차식과 몫의 곱을 이차식의 상수항으로 잘못 보고 나머지에 더했다.",
        ),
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
      // 오답 설명에 어느 계산의 결과를 무엇으로 잘못 보았는지 적는다(HC10202 검토 125~133).
      patch: (item, ...t) => {
        const [a, b, c, d, e] = t;
        const [s, m] = [zmul(a, a), zmul(b, c)];
        const N = size(e);
        const q = zmul(d, flip(e)).map((v) => v / N) as unknown as Z;
        const why = (i: number, saidTrue: boolean) =>
          i === 0
            ? saidTrue
              ? `$(${zt(a)})^2$을 계산하면 $${zt(s)}$로 허수인데 음의 실수로 보았다.`
              : `$(${zt(a)})^2$을 계산하면 $${zt(s)}$로 음의 실수인데 아니라고 보았다.`
            : i === 1
              ? saidTrue
                ? `곱 $${zt(m)}$의 허수부분이 $0$이 아닌데 실수로 보았다.`
                : "곱을 정리하면 허수부분이 $0$인데 실수가 아니라고 보았다."
              : saidTrue
                ? `몫 $${zt(q)}$의 실수부분이 $0$이 아닌데 순허수로 보았다.`
                : `몫 $${zt(q)}$의 실수부분이 $0$이고 허수부분이 $0$이 아닌데 순허수가 아니라고 보았다.`;
        return reboxWhy(item, judgeOk(t), why, t);
      },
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
      // 곱하거나 나누는 수와 몫에 저마다 ±1, ±i를 곱하거나 실수배한 것도 같은 문항이다(검토 공통 결정 — 공개 76 · 115,
      // 공개 77 · 117, 공개 80 · 120).
      // 곱셈과 나눗셈의 방향만 반대인 것도 같은 수가 나와 한쪽의 답이 다른 쪽 발문에 있다. 그래서 방향은 가르지 않고,
      // 곱하거나 나누는 수와 처음 수로도 견준다(마지막 재검토 HC10202 — 116 · 공개 80, 117 · 123).
      twin: (form, w, q) => [
        least(key(form, w, q), key(form, flip(w), flip(q))),
        same([w, q]),
        `처음|${same([w, zmul(q, w)])}`,
      ],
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
      // 더하여 없애는 갈래와 빼어 없애는 갈래를 다른 판단으로 보아 갈래마다 다섯 이하이다(총괄 결정 1).
      count: 9,
      // 두 답의 부호를 함께 바꾼 것(우변의 부호만 바뀜)은 같은 문항이다.
      // 두 답에 함께 실수배 · i배 · 켤레를 건 것도 같다(검토 공통 결정).
      twin: (z, w, k) => [
        least(key(z, w, k), key(neg(z), neg(w), k)),
        together([z, w], k),
      ],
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
      test(A, z) {
        const c = zmul(A, z);
        // 우변의 계수가 실수나 순허수이면 발문과 해설에 «(13)z», «z-(13)»이 찍힌다(HC10202 검토 161).
        if (!c[0] || !c[1]) return "우변의 계수가 실수나 순허수";
        return c.some((v) => Math.abs(v) > 30) && "계수가 큼";
      },
      // 판단이 같은 한 묶음이다(검토 160~168). 두 계수에 ±1, ±i를 곱한 것까지 막으면(검토 공통 결정) 공개 다섯과 합쳐
      // 갈래마다 절반을 넘지 않는 데까지 셋이 남는다.
      count: 3,
      // 0이 아닌 해는 (우변의 계수)/(z²의 계수)이다. 이 분수의 실수배 · 부호 · 켤레는 같은 문항이다(검토 160 · 164).
      // 두 계수에 저마다 ±1, ±i를 곱한 것도 같다(검토 공통 결정 — 공개 81 · 126, 공개 83 · 124).
      twin: (A, z) => [fracKey(zmul(A, z), A), same([zmul(A, z), A])],
      // 발문이 묻는 «옳지 않은 까닭»을 기준 1에 넣는다(검토 160~168). 공개한 검산의 중간값이 기준 둘에 맞춰져 있어
      // 기준을 더하지 않고 까닭을 기준 1의 만점 조건으로 묶는다. 까닭을 쓰지 않으면 부분 점수이다.
      patch(item, _A, z) {
        const steps = [...item.steps];
        const why = steps[0] as string;
        const one = steps[1] as readonly string[];
        steps[1] = [
          `${why} ${one[0]}`,
          // 까닭만 밝히고 두 경우를 세우지 않은 풀이도 부분 점수이다(검토 124~128).
          "$z$로 나누면 $z=0$인 값을 잃는다는 까닭과 $zw=0$에서 나눈 두 경우 가운데 하나만 밝혔다.",
          `$z=0$을 처음 등식에 넣어 성립함을 보이고 그 값이 $z$로 나눈 식에서는 나오지 않음을 밝힌 뒤, $z=0$인 경우와 $z$가 $0$이 아닌 경우로 나누어 풀어도 된다.`,
          `곱이 $0$일 때 두 수가 모두 $0$이라고 하였다.`,
        ] as unknown as (typeof steps)[number];
        steps[0] = `민서의 풀이는 $z=${zt(z)}$ 하나만 얻는다.`;
        return remark(
          { ...item, steps },
          2,
          1,
          "나눗셈의 식은 세웠으나 분모를 실수로 고쳐 계산을 끝내지 못했다.",
        );
      },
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
        // 우변의 한 부분이 0이면 그 부분의 식의 부호를 모두 바꾸어도 같은 식이 된다(검토 174 · 175 · 180).
        if (!s[0] || !s[1]) return "우변이 실수나 순허수";
        return s.some((t) => Math.abs(t / N) > 20) && "우변이 큼";
      },
      // 판단이 같은 한 묶음이다(검토 173~181). 열쇠가 공개 판과 겹치지 않고, 두 갈래가 공개 판과 합쳐 절반을 넘지 않는
      // 데까지 셋이었다. 두 분모에 ±1, ±i를 곱한 것까지 막으면(검토 공통 결정 — 133 · 134) 하나가 남는다.
      count: 1,
      // 첫 분모의 방향, 둘째 분모를 얻는 법, x와 y의 비(차례 · 부호 포함)가 같으면 배수 · 부호 · 켤레만 다른 같은 문항이다
      // (검토 176 · 178, 174 · 180).
      // 두 분모에 저마다 ±1, ±i를 곱한 것도 같다: 1-i와 -1-i는 1+i와 1-i를 맞바꾸어 부호를 바꾼 것이다(검토 공통 결정
      // — 133 · 134).
      twin: (z, w, x, y) => [
        `${w[0] === z[0] ? "켤레" : "맞바꿈"}|${way(z)}|${least(shape([x, y]), shape([y, x]))}`,
        same([z, w], least(shape([x, y]), shape([y, x]))),
      ],
      // 흔한 오류를 값이 달라지는 것으로 좁힌다(검토 175 · 132~134 — x의 항만 부호를 바꾸면 두 분모의 맞바꿈과 같아진다).
      // 부분 점수는 덜 한 상태로 적는다(검토 132~134).
      patch: (item) =>
        lessDone(
          remark(item, 2, 3, "허수부분의 식에서 우변의 부호를 바꾸어 썼다."),
          [
            [
              "한 분수의 분모를 실수로 고쳤다.",
              "한 분수의 분모는 실수로 고쳤으나 다른 분수의 분모를 고치지 못했다.",
            ],
            [
              "한 부분의 식을 바르게 세웠다.",
              "한 부분의 식은 바르게 세웠으나 다른 부분의 식을 틀렸다.",
            ],
            [
              "한 문자의 값을 바르게 구했다.",
              "한 문자의 값은 바르게 구했으나 다른 문자의 값을 구하지 못했다.",
            ],
          ],
        ),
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
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 늘린 셋이 배수 · 부호만 다른 같은 문항이어서(HC10202 검토 182 · 183 ·
      // 184) 하나만 둔다.
      count: 1,
      // 답 z의 실수배 · 부호 · 켤레는 같은 문항이다(곱하는 수만 다르거나 z를 -1.5배한 것).
      twin: (s, [a, b]) => {
        const x = (b * s) / a;
        return least(shape([x, s]), shape([x, -s]));
      },
      // 오답 설명이 그 보기의 값에 이르게 고친다(검토 182 ③, 183 ③, 184 ⑤).
      patch: (item, s, w) =>
        rewrong(
          keepAmong(4)(item, s, w),
          "허수부분의 부호를 반대로 읽었다.",
          "두 부분을 바르게 구하고, 합을 구할 때 허수부분의 부호를 반대로 썼다.",
        ),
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
      // 두 부분을 맞바꾼 것(제곱의 실수부분의 부호만 바뀜)도 같은 문항이다(HC10202 검토 198 · 199).
      // 실수배한 것도 같다(검토 공통 결정).
      twin: ([a, b]) => same([[a, b]]),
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
      // z에 i를 곱한 것 · 실수배까지 막으면(검토 공통 결정) ±1~4에서는 둘만 남아 ±1~5로 넓혔다.
      domain: "z의 두 부분은 ±1~5, 분자의 배수 k는 ±1~3",
      when: "z의 두 부분이 0이 아니고 절댓값이 다르다(z²의 실수부분이 0이면 풀이의 «q+0»이 남는다).",
      branch: "실수부분이 양수 / 실수부분이 음수",
      load: "분자의 절댓값 75 이하",
      each: () =>
        spread(
          grid(zn(5), [-3, -2, -1, 1, 2, 3]),
          "reciprocal-from-quadratic-relation",
        ) as [Z, number][],
      test(z, k) {
        if (Math.abs(z[0]) === Math.abs(z[1])) return "z²이 순허수";
        // 분자가 q(k=1)이면 -(z+p)가 그대로 답이어서 «분자의 수를 맞추지 않았다»대로 해도 정답이 된다(마지막 재검토 HC10202 3).
        if (k === 1) return "분자가 q와 같음";
        return Math.abs(k * size(z)) > 75 && "분자가 큼";
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 5,
      // 분자의 배수 k는 답을 같은 배로 바꿀 뿐이다. z의 부호 · 켤레만 다른 것도 같은 문항이다(HC10202 검토 212 · 216 ·
      // 공개 117, 213 · 공개 116, 214 · 공개 118, 215 · 공개 120).
      // z의 실수배, i를 곱한 것(두 부분의 자리와 부호)도 같다(검토 공통 결정 — 161 · 공개 117, 162 · 163, 159 · 공개 119).
      twin: (z) => same([z]),
      // 부분 점수는 덜 한 상태로 적는다(검토 159~163).
      patch: (item) =>
        lessDone(item, [
          [
            "한 실수의 값을 바르게 구했다.",
            "한 실수의 값은 바르게 구했으나 다른 실수의 값을 구하지 못했다.",
          ],
          [
            "등식을 $z$로 묶어 상수를 우변으로 옮겼다.",
            "등식을 $z$로 묶어 상수를 우변으로 옮겼으나 양변을 $z$로 나누지 못했다.",
          ],
          [
            "$z$의 값을 일차식에 바르게 넣었다.",
            "$z$의 값을 일차식에 넣었으나 분자의 수를 곱하여 답을 구하지 못했다.",
          ],
        ]),
    }),
    "real-or-pure-quotient-with-size": more<[number, Z, number]>({
      domain: "나누는 수의 두 부분은 ±1~7, 실수배 k는 2, 3",
      when: "제곱의 합이 200 이하이다. k가 1이면 답이 분모(또는 분모에 i를 곱한 수) 그대로여서 두지 않는다(HC10202 검토 204 · 206).",
      branch: "나눈 결과가 순허수 / 나눈 결과가 실수",
      load: "제곱의 합 200 이하",
      each: () =>
        spread(
          grid([0, 1], zn(7), [2, 3]),
          "real-or-pure-quotient-with-size",
        ) as [number, Z, number][],
      test: (_form, w, k) => k * k * size(w) > 200 && "제곱의 합이 큼",
      // 갈래마다(공개 판 포함) 절반을 넘지 않는 데까지 다섯.
      count: 5,
      // 답은 ±k·w(실수) 또는 ±k·iw(순허수)이다. k는 배수일 뿐이고, 켤레와 i를 곱한 것(실수 ↔ 순허수)도 같은 판단이다.
      // 나누는 수의 방향이 같으면 같은 문항이다(검토 203 · 208, 205 · 공개 115, 206 · 공개 111, 209 · 공개 113).
      twin: (_form, w) => way(w),
      // 흔한 오류를 값이 달라지는 것으로 바꾼다(검토 204 · 206 · 209 · 211 — «실수임을 쓰지 않음»은 값이 같다).
      // 부분 점수는 덜 한 상태로 적는다(검토 154~158).
      patch: (item, form) =>
        lessDone(
          form
            ? item
            : remark(item, 1, 3, "두 부분을 견줄 때 $b$의 부호를 틀렸다."),
          [
            [
              "양변에 분모를 곱한 식을 세웠다.",
              "양변에 분모를 곱한 식은 세웠으나 두 부분을 견주어 $a$, $b$를 $k$로 나타내지 못했다.",
            ],
            [
              "한 문자에 대한 식으로 바르게 고쳤다.",
              "한 문자에 대한 식으로 고쳤으나 그 문자의 제곱의 값을 구하지 못했다.",
            ],
            [
              "한 부호의 값을 바르게 구했다.",
              "한 부호의 값은 바르게 구했으나 다른 부호의 값을 구하지 못했다.",
            ],
          ],
        ),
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
        // 두 수가 서로 실수배이면 두 곱이 같거나 배수여서 바로 줄어든다(검토 237 · 239 · 240 · 242 난도).
        if (
          shape(x) === shape(y) ||
          shape(y) === shape(z) ||
          shape(z) === shape(x)
        )
          return "두 수가 실수배";
        return s.some((v) => Math.abs(v) > 30) && "값이 큼";
      },
      // 판단이 같은 한 묶음이다(검토 237~245). 다섯까지.
      count: 5,
      // 세 수에 모두 -1을 곱한 것(곱이 같음), 차례를 바꾼 것, 켤레로 바꾼 것은 같은 문항이다. 세 제곱이 같은 것(곱의
      // 자리와 부호만 다름)도 같은 문항이다(검토 244 · 공개 137, 240 · 242).
      twin: (x, y, z) => {
        const ps = (u: Z, v: Z, w: Z) =>
          [zmul(u, v), zmul(v, w), zmul(w, u)]
            .map((p) => zt(p))
            .sort()
            .join("|");
        const sq = (u: Z, v: Z, w: Z) =>
          [u, v, w]
            .map((p) => zt(zmul(p, p)))
            .sort()
            .join("|");
        return [
          least(ps(x, y, z), ps(flip(x), flip(y), flip(z))),
          `제곱|${least(sq(x, y, z), sq(flip(x), flip(y), flip(z)))}`,
        ];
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
      // 판단이 같은 한 묶음이다(검토 255~263). 다섯까지.
      count: 5,
      // 두 순서쌍을 함께 나누는 수로 나눈 N이 같으면 답이 같은 배로 바뀐 같은 문항이다(검토 258 · 공개 146, 263 · 공개 149,
      // 261 · 262).
      twin: (a, b, c, d) => {
        const N = (a * a + b * b) * (c * c + d * d);
        const g = sumPairs(N)
          .flat()
          .reduce((t, v) => gcd(t, v), 0);
        return `${g ? N / (g * g) : N}`;
      },
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(item, [
          [
            "곱을 네 항으로 바르게 전개했다.",
            "곱을 네 항으로 전개했으나 실수부분과 허수부분으로 바르게 나누지 못했다.",
          ],
          [
            "두 제곱을 바르게 전개했다.",
            "두 제곱을 전개했으나 $(a^2+b^2)(c^2+d^2)$으로 정리하지 못했다.",
          ],
          [
            "주어진 수를 두 복소수의 두 부분으로 바르게 놓았다.",
            "주어진 수를 두 복소수의 두 부분으로 놓았으나 곱의 두 부분을 바르게 구하지 못했다.",
          ],
          [
            "허수부분의 부호를 바꾸어도 제곱의 합이 같음을 알았다.",
            "허수부분의 부호를 바꾸어도 제곱의 합이 같음은 알았으나 다른 순서쌍을 구하지 못했다.",
          ],
        ]),
    }),
    "repeated-rule-returns": more<[Z, number]>({
      // 두 부분의 크기가 같은 처음 수를 빼고 두 부분의 비로 묶으면 ±1~3에서는 모자라, 한 부분이 ±4, ±5인 수를 뒤에
      // 더한다(앞 후보의 차례는 그대로).
      domain:
        "처음 수의 두 부분은 ±1~3(모자라면 한 부분이 ±4, ±5인 수), 횟수는 13~60",
      when: "처음 수가 0, 1, -1, ±i가 아니어서 분모가 0이 되지 않는다.",
      branch: "나머지가 0 / 1 / 2 / 3",
      load: "횟수 60 이하",
      each: () => [
        ...(spread(grid(zn(3), span(13, 60)), "repeated-rule-returns") as [
          Z,
          number,
        ][]),
        ...(spread(
          grid(
            zn(4).filter(([a, b]) => Math.max(Math.abs(a), Math.abs(b)) === 4),
            span(13, 60),
          ),
          "repeated-rule-returns-4",
        ) as [Z, number][]),
        ...(spread(
          grid(
            zn(5).filter(([a, b]) => Math.max(Math.abs(a), Math.abs(b)) === 5),
            span(13, 60),
          ),
          "repeated-rule-returns-5",
        ) as [Z, number][]),
      ],
      test(z, count) {
        // 남는 횟수가 0이면 발문의 «처음의 수로 돌아온다»만으로 답이 나온다(HC10202 검토 246 · 250).
        if (count % 4 === 0) return "남는 횟수가 0";
        // 두 부분의 크기가 같은 처음 수(-3+3i, -2+2i, -1-i)는 서로 실수배여서 같은 문항이 된다(마지막 재검토 HC10202 1).
        if (Math.abs(z[0]) === Math.abs(z[1])) return "두 부분의 크기가 같음";
        // «나머지 대신 몫을 횟수로 썼다»대로 해도 같은 결과가 나오면 오류가 갈리지 않는다(검토 248 · 250~254).
        return Math.floor(count / 4) % 4 === count % 4 && "몫으로 세어도 같음";
      },
      // 남는 횟수(1, 2, 3)마다 셋이다(총괄 결정 1 — 남는 횟수를 다른 갈래로 본다).
      count: 9,
      // 처음 수가 같거나 켤레이면 횟수만 다른 같은 계산이다(검토 251 · 252). 바꾸는 계산을 f라 하면 f(f(z))=-1/z이어서
      // 남는 횟수가 2이면 처음 수의 실수배 · 부호 · i배도 같은 계산이다(검토 공통 결정 — 194 · 197 · 공개 144). 남는 횟수가
      // 홀수이면 f(-z)=1/f(z), f(f(f(z)))=-f(-z)이므로 처음 수의 부호를 바꾼 것과 남는 횟수 1, 3을 바꾼 것이 같다(189 · 190,
      // 191 · 193, 192 · 공개 145).
      // 남는 횟수가 홀수여도 처음 수의 실수배 · 두 부분의 맞바꿈은 같은 문항으로 본다(마지막 재검토 HC10202 1 — -3+3i와
      // -2+2i, «이 유형에 없는 비»). 그래서 두 갈래 모두 처음 수를 `same`으로 묶는다.
      twin: (z, count) => [
        least(zt(z), zt(flip(z))),
        `${count % 4 === 2 ? "2" : "홀수"}|${same([z])}`,
      ],
      // 발문이 요구한 «네 번 하면 처음의 수로 돌아옴»을 기준 1에 넣고, 처음의 수로 직접 네 번 계산한 풀이를 대안으로 둔다
      // (검토 246~254).
      patch(item) {
        const steps = [...item.steps];
        const back = steps[2] as string;
        const one = steps[1] as readonly string[];
        steps[1] = [
          `${one[0]} ${back}`,
          "두 번 한 결과는 구했으나 네 번 하면 처음의 수로 돌아옴을 보이지 않았다.",
          `${one[2]} 처음의 수를 넣어 네 번을 차례로 계산하여 처음의 수로 돌아옴을 보여도 된다.`,
          // 공개 판의 «분모에서 1+z를 뺄 때 z의 부호를 바꾸지 않았다»대로 하면 분모가 0이 되어 값이 없다. 값이 나오는
          // 잘못으로 바꾼다(마지막 재검토 HC10202 4).
          "분모를 $(1+z)-(1-z)$로 거꾸로 빼어 두 번 한 결과를 $\\dfrac{1}{z}$로 구했다.",
        ] as unknown as (typeof steps)[number];
        // 풀이는 다섯 줄 이상이어야 한다. 옮긴 자리에는 이어 주는 말을 둔다.
        steps[2] = "그러므로 이 계산의 결과는 네 번마다 처음부터 되풀이된다.";
        // 부분 점수는 덜 한 상태로 적는다(검토 189~197).
        return lessDone({ ...item, steps }, [
          [
            "횟수를 $4$로 나누는 식을 세웠다.",
            "횟수를 $4$로 나누는 식은 세웠으나 남는 횟수를 바르게 구하지 못했다.",
          ],
          [
            "남은 횟수만큼 계산하는 식을 세웠다.",
            "남은 횟수만큼 계산하는 식은 세웠으나 그 결과를 바르게 구하지 못했다.",
          ],
        ]);
      },
    }),
  },
  extra: x02Extra,
};
