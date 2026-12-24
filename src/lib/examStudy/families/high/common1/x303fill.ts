/**
 * HC10303 조합 — 확장 판의 새 구조 둘째 묶음(경우의 수 단원 3,000 계획, 2026-12-24).
 *
 * 공개한 30유형 · 첫 묶음 18(`x303extra.ts`)과 결정적인 판단이 다른 것만 둔다. 앞 단원(다항식, 방정식과 부등식)의
 * 판단이 세는 법을 가르는 통합 유형, 실생활 상황, 조건을 거꾸로 묻는 것, 틀린 풀이를 고치는 것, 표를 읽는 것을
 * 고루 둔다. 유형마다 열 문항까지이고, 열 문항이면 갈래가 셋 이상이다.
 *
 * 저작은 `counting/kit.ts`의 도구로 값을 실제로 계산하고, 검산은 발문의 수만 읽어 모든 경우를 늘어놓아 센다
 * (공식을 쓰지 않는다 — 복소수는 곱해 나가고, 부등식은 수직선의 점을 하나씩 넣어 본다).
 *
 * 쓰지 않는 것: 조 나누기(HC10304), 같은 것이 있는 순열의 공식, 중복조합, 이항정리, 확률, 여사건이라는 말,
 * 도형의 방정식(공통수학2). 사람은 A, B, D로 부른다(C는 조합의 기호와 헷갈린다).
 */
import { res } from "../check";
import { seat } from "../more";
import { more, spec, type HighSpec } from "../spec";
import {
  count,
  fresh,
  int,
  need,
  picks,
  range,
  tuples,
} from "./counting/check";
import { C, cEq, cT, placed, row, startOf, type At } from "./counting/kit";
import {
  COLLINEAR,
  COMBINATION,
  DIVISOR_COUNT,
  NUMBER_LINE_UP,
  PRODUCT_RULE,
  QUAD_FACTOR,
  ROADS,
  SUM_RULE,
} from "./counting/names";
import { span, spread } from "./grid";

/** 앞 단원의 개념(`curriculum.ts`의 차례) */
const I_POWER = "h1-02-04-c2";
const PURE_IMAG = "h1-02-01-c4";
const NUM_FACTOR = "h1-01-11-c6";
const LIN_SYS_HAS = "h1-02-24-c2";
const QUAD_INEQ = "h1-02-26-c1";
const ROOTS_EQ = "h1-02-10-c1";
const COMMON_ROOT = "h1-02-20-c3";
const LIN_SYS = "h1-02-23-c4";
const POLY_EXPAND = "h1-01-02-c1";
const SYS_FACTOR = "h1-02-20-c1";
/** 두 목록의 모든 짝 */
const grid2 = (as: readonly number[], bs: readonly number[]) =>
  as.flatMap((a) => bs.map((b) => [a, b] as [number, number]));

/** 조합의 수의 열쇠: n개에서 r개와 n-r개를 고르는 것은 같은 수 */
const cKey = (n: number, r: number) => `C${n},${Math.min(r, n - r)}`;
/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다(`x303extra.ts`와 같음). */
const withAt = <T extends readonly unknown[]>(
  list: readonly T[],
  salt: string,
) =>
  spread(list, salt).flatMap((args) => {
    const s = seat(args);
    return [0, 1, 2, 3, 4].map(
      (i) => [...args, ((s + i) % 5) + 1] as [...T, number],
    );
  });
/** 잘못된 풀이의 값이 정답과 같으면 그 조건을 쓰지 않는다. */
const strict = (v: number, slips: readonly (readonly [number, string])[]) =>
  slips.filter(([x]) => x !== v);
/** 조합의 수의 성질을 한 번만 적는다(검토 65 ~ 74 — 같은 식을 앞뒤로 바꾸어 두 번 적었다). */
const RULE_LINE = `이웃한 두 조합의 수의 합은 ${"$"}{}_{n-1}\\mathrm{C}_{r-1}+{}_{n-1}\\mathrm{C}_{r}={}_{n}\\mathrm{C}_{r}${"$"}로 합칠 수 있다.`;
/** 0 이 되는 조합의 수는 곱에서 뺀다: `{}_{2}\mathrm{C}_{3}` 같은 것을 쓰지 않는다. */
const cOr0 = (n: number, r: number) => (n < r ? 0 : C(n, r));
/** 1부터 n까지에서 4로 나눈 나머지가 r인 수의 개수 */
const mod4 = (n: number, r: number) =>
  range(1, n).filter((k) => k % 4 === r).length;
/**
 * 1부터 n까지에서 네 수를 골라 i의 거듭제곱의 합이 순허수가 되는 고르기: 1 · -1이 나오지 않는 것 x, 하나씩 나오는
 * 것 y, 그리고 빼야 하는 합이 0인 고르기 zero.
 */
function pureFour(n: number) {
  const [n0, n1, n2, n3] = [0, 1, 2, 3].map((r) => mod4(n, r));
  const x = C(n1 + n3, 4) - C(n1, 2) * C(n3, 2);
  const y = n0 * n2 * (C(n1, 2) + C(n3, 2));
  const zero = C(n0, 2) * C(n2, 2) + n0 * n1 * n2 * n3 + C(n1, 2) * C(n3, 2);
  return { x, y, zero };
}
/**
 * 1부터 n까지에서 네 수를 골라 i의 거듭제곱의 합이 0이 아닌 실수가 되는 고르기의 수 — «순허수»를 «0이 아닌 실수»로
 * 거꾸로 읽은 셈. 상한이 짝수이면 나머지 0 · 2 인 수와 1 · 3 인 수가 같은 짝이 되어 순허수의 수와 같다(HC10303 재검토
 * 145 · 148 · 151 — 상한 12 · 14 · 10 에서 60 · 125 · 26).
 */
const realFour = (n: number) =>
  picks(range(1, n), 4).filter((t) => {
    const re = t.reduce((s, k) => s + [1, 0, -1, 0][k % 4]!, 0);
    const im = t.reduce((s, k) => s + [0, 1, 0, -1][k % 4]!, 0);
    return im === 0 && re !== 0;
  }).length;
/** 수의 목록을 «$4$, $8$»처럼 적는다. */
const numsT = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
/**
 * 1부터 n까지를 «같은 무리에서 고른 두 수만 제곱의 차가 m의 배수»가 되도록 나눈 무리. 소수 m이면 나머지 0 과
 * 나머지 r · m-r 을 합친 무리, 4이면 홀수 · 짝수, 8이면 홀수 · 4로 나눈 나머지가 0 · 2인 짝수, 6이면 홀짝과
 * «3의 배수인가»로 가른 네 무리.
 */
function sqClasses(n: number, m: number) {
  const xs = range(1, n);
  if (m === 4)
    return {
      sizes: [
        xs.filter((x) => x % 2).length,
        xs.filter((x) => x % 2 === 0).length,
      ],
      names: ["홀수", "짝수"],
    };
  if (m === 6)
    return {
      sizes: [
        xs.filter((x) => x % 2 && x % 3 === 0).length,
        xs.filter((x) => x % 2 && x % 3).length,
        xs.filter((x) => x % 6 === 0).length,
        xs.filter((x) => x % 2 === 0 && x % 3).length,
      ],
      names: [
        "$3$의 배수인 홀수",
        "$3$의 배수가 아닌 홀수",
        "$6$의 배수",
        "$3$의 배수가 아닌 짝수",
      ],
    };
  if (m === 8)
    return {
      sizes: [
        xs.filter((x) => x % 2).length,
        xs.filter((x) => x % 4 === 0).length,
        xs.filter((x) => x % 4 === 2).length,
      ],
      names: ["홀수", "$4$의 배수", "$4$로 나눈 나머지가 $2$인 수"],
    };
  const half = (m - 1) / 2;
  return {
    sizes: [
      xs.filter((x) => x % m === 0).length,
      ...range(1, half).map(
        (r) => xs.filter((x) => x % m === r || x % m === m - r).length,
      ),
    ],
    names: [
      `$${m}$의 배수`,
      ...range(1, half).map(
        (r) => `$${m}$로 나눈 나머지가 $${r}$ 또는 $${m - r}$인 수`,
      ),
    ],
  };
}
/** 소인수와 지수 */
function exps(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2, m = n; m > 1; p++)
    if (m % p === 0) {
      let e = 0;
      while (m % p === 0) {
        m /= p;
        e++;
      }
      out.push([p, e]);
    }
  return out;
}
/** 자리의 숫자가 커지는(down 이면 작아지는, 0을 쓸 수 있다) k자리 수 전부, 작은 수부터 */
function monotone(k: number, down: boolean): number[] {
  const digits = down ? range(0, 9) : range(1, 9);
  return picks(digits, k)
    .map((t) => Number((down ? [...t].reverse() : t).join("")))
    .filter((x) => String(x).length === k)
    .sort((a, b) => a - b);
}
/**
 * 수 x보다 작은 같은 꼴의 수를 높은 자리부터 덩어리로 센다. 자리 at 에서 앞 자리까지 같고 이 자리의 숫자가 digit
 * 인 수의 개수는 남은 자리의 숫자를 고르는 조합의 수이다.
 */
function blocks(x: number, down: boolean) {
  const d = String(x).split("").map(Number);
  const k = d.length;
  return d.map((di, at) => {
    const left = k - at - 1;
    const prev = at === 0 ? (down ? 10 : 0) : d[at - 1];
    // 이 자리에 올 수 있는 숫자 가운데 di보다 작은 것
    const cands = down
      ? range(at === 0 ? 1 : 0, di - 1).filter((c) => c < prev)
      : range(prev + 1, di - 1);
    const terms = cands
      .map((c) => {
        const pool = down ? c : 9 - c; // 남은 자리에 쓸 수 있는 숫자의 개수
        const value = cOr0(pool, left);
        return {
          digit: c,
          value,
          text: left === 0 ? "1" : `${cT(pool, left)}=${value}`,
        };
      })
      .filter((t) => t.value > 0)
      .map((t) => ({
        ...t,
        text: t.text.replace(
          /^(\{\}_\{\d+\}\\mathrm\{C\}_\{\d+\})=(\d+)$/,
          (all, c, v) => (v === "1" && /C_\{0\}/.test(c) ? "1" : all),
        ),
      }));
    return { at, terms, total: terms.reduce((s, t) => s + t.value, 0) };
  });
}
/** x가 같은 꼴의 수 가운데 작은 쪽에서 몇 번째인가 */
const rankOf = (x: number, down: boolean) =>
  blocks(x, down).reduce((s, b) => s + b.total, 0) + 1;
/** 문제 고르기에서 조건을 만족시키는, 배점이 낮은 문제의 개수 */
function snackXs(
  form: number,
  a: number,
  k: number,
  b: number,
  m: number,
  r: number,
  lo: number,
  hi: number,
) {
  return range(Math.max(0, r - m), Math.min(k, r)).filter((x) => {
    const z = a * x + b * (r - x);
    return form === 0 ? z <= hi : form === 1 ? z >= lo : lo <= z && z <= hi;
  });
}
/**
 * 문제 고르기의 조건: [발문 틀, 낮은 배점, 문제 수, 높은 배점, 문제 수, 고르는 개수, 아래 끝, 위 끝]. 경계가 답을 가르도록 두 끝을
 * 모두 실제로 나오는 합으로 둔다(검토 89 · 90 · 95 — 배점의 차가 2이면 «넘는 합보다 1 작은 값»이 나오지 않아 «이하»를
 * «미만»으로 읽어도 답이 같았다. 배점의 차가 1이면 두 값이 같아 조건이 그대로다). 위 끝이 있는 꼴(«이하» · «이상 이하»)은
 * 배점의 차가 1일 때만 쓴다. 차가 2 이상이면 나오는 위 끝에 1을 더한 합이 나오지 않아, 위 끝을 1 늘려도 답이 같다(`steady`).
 */
const SNACKS: [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
][] = (() => {
  const out: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ][] = [];
  for (const a of [1, 2])
    for (const b of [3, 4, 5])
      for (const k of span(3, 6))
        for (const m of span(3, 6))
          for (const r of [3, 4]) {
            if (r > k + m) continue;
            const xs = range(Math.max(0, r - m), Math.min(k, r));
            const sums = xs.map((x) => a * x + b * (r - x));
            for (let i = 1; i < xs.length - 1; i++) {
              // «이하»: x가 xs[i] 이상인 것(합이 작은 쪽)이 남도록 위 끝을 sums[i] 로
              if (b - a === 1) out.push([0, a, k, b, m, r, 0, sums[i]]);
              // «이상»: 합이 sums[i] 이상
              out.push([1, a, k, b, m, r, sums[i], 0]);
              if (b - a === 1 && i + 1 < xs.length - 1)
                out.push([2, a, k, b, m, r, sums[i + 1], sums[i]]);
            }
          }
  return out;
})();
/** 세 수의 최대공약수(양수) */
const gcd3 = (...xs: number[]) => {
  const g = (p: number, q: number): number =>
    q === 0 ? Math.abs(p) : g(q, p % q);
  return xs.reduce((s, x) => g(s, x), 0);
};
/** 제곱해도 n의 약수인 수 */
const squareDivisors = (n: number) =>
  range(1, n).filter((d) => n % (d * d) === 0);
/**
 * 소인수가 둘 · 셋 · 넷이고 약수가 48개 이하인 수, 지수의 묶음마다 하나. 한 수가 다른 수를 나누면 발문이 «배수만
 * 다른 것»으로 읽혀 고르지 않으므로(`Taken`), 어느 두 수도 서로 나누지 않게 소인수를 골랐다.
 */
const DIVISOR_NUMBERS = [
  63, 104, 100, 80, 392, 96, 216, 144, 165, 84, 120, 180, 210, 780,
];

export const x303Fill: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "i-power-sum-of-chosen",
    format: "객관식",
    difficulty: "심화하",
    title: "고른 수를 지수로 하는 허수단위의 거듭제곱의 합",
    ability: "reasoning",
    plan: "$i$의 거듭제곱의 값이 지수를 $4$로 나눈 나머지로 정해짐을 써서 수를 나머지에 따라 네 무리로 나누고, 실수부분이나 허수부분이 지워지는 무리의 개수를 경우로 나누어 무리마다 조합의 수를 곱한다.",
    why: "허수단위의 거듭제곱의 순환(HC10204)과 실수 · 순허수의 구별(HC10201)로 «어느 무리에서 몇 개를 고르나»를 정한 뒤 경우를 둘이나 셋으로 나누어 조합의 수를 곱하고 더한다. 순허수는 네 수를 골라, 합이 $0$이 되는 고르기를 빼는 판단까지 든다.",
    concepts: [2, 1],
    pre: [I_POWER, PURE_IMAG, SUM_RULE, PRODUCT_RULE],
    prompt: [
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 세 수를 고를 때, 고른 세 수를 $a$, $b$, $c$라 하면 $i^{a}+i^{b}+i^{c}$의 값이 실수가 되는 경우의 수는? (단, $i=\\sqrt{-1}$)`,
      // 세 수의 합은 허수부분이 저절로 0이 아니어서 «순허수»의 둘째 조건이 쓰이지 않는다(HC10303 검토 116 · 119 · 122).
      // 네 수를 골라 합이 0인 고르기를 빼게 한다.
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 네 수를 고를 때, 고른 네 수를 $a$, $b$, $c$, $d$라 하면 $i^{a}+i^{b}+i^{c}+i^{d}$의 값이 순허수가 되는 경우의 수는? (단, $i=\\sqrt{-1}$)`,
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 네 수를 고를 때, 고른 네 수를 $a$, $b$, $c$, $d$라 하면 $i^{a}+i^{b}+i^{c}+i^{d}=0$이 되는 경우의 수는? (단, $i=\\sqrt{-1}$)`,
    ],
    args: [],
    more: more<[number, number, At]>({
      domain:
        "실수(세 수): 1부터 7~15까지, 순허수 · 합이 0(네 수): 1부터 8~14까지",
      when: "네 무리가 모두 두 개 이상이다(세 수는 7 이상, 네 수는 8 이상). 순허수는 경우마다 고르기가 있다(1부터 8까지이면 1, -1이 나오지 않는 순허수가 없다).",
      branch: "실수 / 순허수 / 네 수의 합이 0",
      load: "고르는 경우 1001가지 이하",
      each: () =>
        withAt(
          [0, 1, 2].flatMap((form) =>
            span(form === 0 ? 7 : 8, form === 0 ? 15 : 14).map(
              (n) => [form, n] as [number, number],
            ),
          ),
          "i-power-sum-of-chosen",
        ) as [number, number, At][],
      test: (form, n) =>
        form === 1 &&
        ((pureFour(n).x === 0 && "1, -1이 나오지 않는 순허수가 없음") ||
          (realFour(n) === pureFour(n).x + pureFour(n).y &&
            "순허수와 0이 아닌 실수를 바꿔 읽어도 같음")),
      twin: (form, n) =>
        `${["three", "pure4", "four"][form]}:${[0, 1, 2, 3].map((r) => mod4(n, r)).join(",")}`,
      same: (form, n) => [`ipow:${form === 0 ? 3 : 4}:${n}:${form}`],
      count: 10,
    }),
    make(form: number, n: number, at: At) {
      const [n0, n1, n2, n3] = [0, 1, 2, 3].map((r) => mod4(n, r));
      const ofR = (r: number) => range(1, n).filter((k) => k % 4 === r);
      // 한 개뿐인 무리는 «$4$ 하나»로 적는다(검토 115 · 122).
      const ofT = (r: number) =>
        ofR(r).length === 1
          ? `$${ofR(r)[0]}$ 하나`
          : `${numsT(ofR(r))}의 $${ofR(r).length}$개`;
      const groups = `$4$로 나눈 나머지가 $0$인 수는 ${ofT(0)}, $1$인 수는 ${ofT(1)}, $2$인 수는 ${ofT(2)}, $3$인 수는 ${ofT(3)}이다.`;
      const values = `$i^{k}$의 값은 $k$를 $4$로 나눈 나머지가 $0$, $1$, $2$, $3$일 때 차례로 $1$, $i$, $-1$, $-i$이다.`;
      if (form === 1) {
        // 네 수의 합이 순허수: 1과 -1이 같은 개수이고 i와 -i의 개수가 다르다.
        const { x, y, zero } = pureFour(n);
        const v = x + y;
        const imag = n1 + n3;
        const slips: [number, string][] = [
          [
            v + zero,
            `허수부분이 $0$이 아닌지 확인하지 않아 합이 $0$인 경우 $${zero}$가지까지 세어 $${v}+${zero}=${v + zero}$로 구했다.`,
          ],
          [x, `$1$과 $-1$이 하나씩 나오는 경우를 빠뜨려 $${x}$로 구했다.`],
          [y, `$1$, $-1$이 나오지 않는 경우를 빠뜨려 $${y}$로 구했다.`],
          [
            x + n0 * n2 * C(n1, 2),
            `$1$과 $-1$이 하나씩 나올 때 남은 두 수가 모두 $-i$인 경우를 빠뜨려 $${x}+${n0}\\times ${n2}\\times ${C(n1, 2)}=${x + n0 * n2 * C(n1, 2)}$로 구했다.`,
          ],
          [
            v + C(n1, 2) * C(n3, 2),
            `$1$, $-1$이 나오지 않는 경우에서 $i$와 $-i$가 두 개씩인 $${C(n1, 2) * C(n3, 2)}$가지를 빼지 않아 $${v}+${C(n1, 2) * C(n3, 2)}=${v + C(n1, 2) * C(n3, 2)}$로 구했다.`,
          ],
          [
            x + n0 * n2 * C(imag, 2),
            `$1$과 $-1$이 하나씩 나올 때 남은 두 수를 $i$, $-i$가 되는 $${imag}$개 가운데에서 아무렇게나 골라 $${x}+${n0}\\times ${n2}\\times ${C(imag, 2)}=${x + n0 * n2 * C(imag, 2)}$로 구했다.`,
          ],
          [
            24 * v,
            `고르는 차례까지 구별해 $${v}\\times 24=${24 * v}$로 구했다.`,
          ],
          [
            C(n, 4) - v,
            `순허수가 되지 않는 경우를 세어 $${cT(n, 4)}-${v}=${C(n, 4) - v}$로 구했다.`,
          ],
        ];
        return {
          branch: "순허수",
          form,
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `${values} ${groups}`,
            `네 값의 합이 순허수이려면 실수부분이 $0$이고 허수부분이 $0$이 아니어야 한다. 실수부분이 $0$이려면 $1$과 $-1$이 같은 개수 나와야 하고, 허수부분이 $0$이 아니려면 $i$와 $-i$의 개수가 달라야 한다. $1$과 $-1$이 두 개씩이면 $i$, $-i$가 나오지 않아 합이 $0$이므로, $1$, $-1$이 나오지 않는 경우와 하나씩 나오는 경우뿐이다.`,
            `$1$, $-1$이 나오지 않는 경우는 나머지가 $1$ 또는 $3$인 수 $${imag}$개 가운데에서 네 수를 고르는 $${cEq(imag, 4)}$가지에서 $i$와 $-i$가 두 개씩인 $${cT(n1, 2)}\\times ${cT(n3, 2)}=${C(n1, 2) * C(n3, 2)}$가지를 빼어 $${C(imag, 4)}-${C(n1, 2) * C(n3, 2)}=${x}$가지이다.`,
            `$1$과 $-1$이 하나씩 나오는 경우는 그 두 수를 고르는 $${n0}\\times ${n2}$가지마다 남은 두 수가 모두 $i$이거나 모두 $-i$이어야 하므로 $${cT(n1, 2)}+${cT(n3, 2)}=${C(n1, 2) + C(n3, 2)}$가지씩, 모두 $${n0}\\times ${n2}\\times ${C(n1, 2) + C(n3, 2)}=${y}$가지이다.`,
            `두 경우는 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${x}+${y}=${v}$이다.`,
          ],
          wrong: placed(v, strict(v, slips), at),
        };
      }
      if (form === 2) {
        const a = C(n0, 2) * C(n2, 2);
        const b = n0 * n1 * n2 * n3;
        const c = C(n1, 2) * C(n3, 2);
        const v = a + b + c;
        // 빠뜨린 경우의 오답은 네 수를 고르는 조건을 지킨 것부터 보기에 쓴다(검토 117 · 120 — 두 수만 고른 값을 뺐다).
        const slips: [number, string][] = [
          [
            a + b,
            `나머지가 $1$인 수 두 개와 $3$인 수 두 개를 고르는 경우 $${c}$가지를 빠뜨려 $${a}+${b}=${a + b}$로 구했다.`,
          ],
          [
            a + c,
            `나머지가 $0$, $1$, $2$, $3$인 수를 하나씩 고르는 경우 $${b}$가지를 빠뜨려 $${a}+${c}=${a + c}$로 구했다.`,
          ],
          [
            24 * v,
            `고르는 차례까지 구별해 $${v}\\times 24=${24 * v}$로 구했다.`,
          ],
          [
            C(n, 4) - v,
            `합이 $0$이 되지 않는 경우를 세어 $${cT(n, 4)}-${v}=${C(n, 4) - v}$로 구했다.`,
          ],
          [a, `$1$과 $-1$이 두 개씩인 경우만 세어 $${a}$로 구했다.`],
          [
            C(n0 * n2 + n1 * n3, 2),
            `서로 지워지는 두 수의 짝이 $${n0}\\times ${n2}+${n1}\\times ${n3}=${n0 * n2 + n1 * n3}$개라 보고 그 가운데 두 짝을 골라 $${cT(n0 * n2 + n1 * n3, 2)}=${C(n0 * n2 + n1 * n3, 2)}$로 구했다. 이렇게 하면 한 수를 두 짝이 함께 쓰는 것까지 센다.`,
          ],
        ];
        return {
          branch: "네 수의 합이 0",
          form,
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `${values} ${groups}`,
            `네 값의 합이 $0$이려면 실수부분과 허수부분이 모두 $0$이어야 하므로, $1$과 $-1$이 같은 개수, $i$와 $-i$가 같은 개수 나와야 한다. 네 수이므로 ($1$ 두 개, $-1$ 두 개), ($1$, $i$, $-1$, $-i$ 하나씩), ($i$ 두 개, $-i$ 두 개)의 세 경우뿐이다.`,
            `각 경우의 수는 $${cT(n0, 2)}\\times ${cT(n2, 2)}=${a}$, $${n0}\\times ${n1}\\times ${n2}\\times ${n3}=${b}$, $${cT(n1, 2)}\\times ${cT(n3, 2)}=${c}$이다.`,
            `세 경우는 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${a}+${b}+${c}=${v}$이다.`,
          ],
          wrong: placed(v, strict(v, slips), at),
        };
      }
      // 세 수의 합이 실수: 허수부분이 지워지려면 i와 -i의 개수가 같다.
      const [keep, kill1, kill2] = [n0 + n2, n1, n3];
      const x = C(keep, 3);
      const y = kill1 * kill2 * keep;
      const v = x + y;
      const slips: [number, string][] = [
        [
          x,
          `$i$와 $-i$가 하나씩 나오는 경우를 빠뜨려 $${cT(keep, 3)}=${x}$로 구했다.`,
        ],
        [y, `$1$ 또는 $-1$만 나오는 경우를 빠뜨려 $${y}$로 구했다.`],
        [6 * v, `고르는 차례까지 구별해 $${v}\\times 6=${6 * v}$로 구했다.`],
        [
          C(n, 3) - v,
          `실수가 되지 않는 경우를 세어 $${cT(n, 3)}-${v}=${C(n, 3) - v}$로 구했다.`,
        ],
        [
          x + kill1 * kill2 * (n - 2),
          // 검토 114 ③: 나머지 한 수로 무엇을 또 고른 것을 세었는지 적는다.
          `$i$와 $-i$를 하나씩 고른 뒤 나머지 한 수를 남은 $${n - 2}$개 가운데에서 골라, 나머지 한 수로 $i$나 $-i$를 또 고른 것까지 세어 $${x}+${kill1}\\times ${kill2}\\times ${n - 2}=${x + kill1 * kill2 * (n - 2)}$로 구했다.`,
        ],
        [
          x + C(kill1 + kill2, 2) * keep,
          `$i$와 $-i$가 나오는 수 가운데에서 아무 두 수를 골라 $${x}+${cT(kill1 + kill2, 2)}\\times ${keep}=${x + C(kill1 + kill2, 2) * keep}$로 구했다.`,
        ],
        [
          x + kill1 + kill2 + keep,
          `곱의 법칙 대신 합의 법칙을 써서 $${x}+${kill1}+${kill2}+${keep}=${x + kill1 + kill2 + keep}$로 구했다.`,
        ],
        [
          cOr0(n0, 3) + n1 * n3 * n0,
          `$i^{k}$가 실수인 것을 $k$가 $4$의 배수일 때뿐이라 보아 $${n0 >= 3 ? `${cT(n0, 3)}+` : ""}${n1}\\times ${n3}\\times ${n0}=${cOr0(n0, 3) + n1 * n3 * n0}$로 구했다.`,
        ],
      ];
      return {
        branch: "실수",
        form,
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `${values} ${groups}`,
          `세 값의 합이 실수이려면 허수부분이 $0$이어야 하므로 $i$와 $-i$가 같은 개수 나와야 한다. 세 수이므로 $i$, $-i$가 모두 나오지 않는 경우와 하나씩 나오는 경우뿐이다.`,
          `$i$, $-i$가 나오지 않는 경우는 나머지가 $0$ 또는 $2$인 수 $${keep}$개 가운데에서 세 수를 고르는 $${cEq(keep, 3)}$가지이다.`,
          `$i$와 $-i$가 하나씩 나오는 경우는 $${kill1}\\times ${kill2}\\times ${keep}=${y}$가지이다.`,
          `두 경우는 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${x}+${y}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([s], form) {
      fresh();
      const n = int(s);
      need(n >= 7 && n <= 15, "조건이 알맞지 않습니다.");
      // i를 k번 곱한 값 [실수부분, 허수부분]
      const pow = (k: number) => {
        let z = [1, 0];
        for (let j = 0; j < k; j++) z = [-z[1], z[0]];
        return z;
      };
      const sum = (t: readonly number[]) =>
        t.map(pow).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
      if (form === 2) {
        const all = picks(range(1, n), 4);
        return res(
          count(all, (t) => sum(t)[0] === 0 && sum(t)[1] === 0),
          [mod4(n, 0) * mod4(n, 1) * mod4(n, 2) * mod4(n, 3)],
        );
      }
      if (form === 1) {
        // 네 수의 합이 순허수인 고르기와, 그 가운데 1 · -1이 나오지 않는 것
        const all = picks(range(1, n), 4);
        const pure = (t: number[]) => sum(t)[0] === 0 && sum(t)[1] !== 0;
        return res(count(all, pure), [
          count(all, (t) => pure(t) && t.every((k) => k % 2 === 1)),
        ]);
      }
      const all = picks(range(1, n), 3);
      return res(
        count(all, (t) => sum(t)[1] === 0),
        [picks(range(1, mod4(n, 0) + mod4(n, 2)), 3).length],
      );
    },
  }),
  spec({
    key: "square-difference-multiple",
    format: "단답형",
    difficulty: "심화하",
    title: "두 수의 제곱의 차가 배수가 되도록 고르기",
    ability: "reasoning",
    plan: "큰 수의 제곱에서 작은 수의 제곱을 뺀 값을 두 수의 합과 차의 곱으로 인수분해해 «어떤 두 수끼리 짝이 되나»를 나머지로 정하고, 짝이 되는 수끼리의 무리마다 두 수를 고르는 조합의 수를 더한다.",
    why: "인수분해를 이용한 수의 성질(HC10111)로 조건을 «나머지가 같거나 더해서 나누어떨어짐»으로 바꾼 뒤, 수를 무리로 나누어 무리마다 조합의 수를 구하는 두 걸음이다.",
    concepts: [2, 1],
    pre: [NUM_FACTOR, SUM_RULE],
    prompt: `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고를 때, 큰 수의 제곱에서 작은 수의 제곱을 뺀 값이 $@$의 배수가 되는 경우의 수를 구하시오.`,
    args: [],
    more: more<[number, number]>({
      // 4의 배수는 홀짝만 보면 되어 쉬워 뺐다(HC10303 검토 143 · 147 · 150). 6의 배수는 홀짝과 3으로 나눈 나머지를 함께 본다.
      domain: "1부터 10~20까지, 배수 3 · 5 · 7 · 8 · 6",
      when: "나머지가 0인 무리(소수일 때)나 짝수 무리에 수가 두 개 이상이다. 6의 배수는 6의 배수가 두 개 이상이다.",
      branch: "홀수인 소수의 배수 / 8의 배수 / 6의 배수",
      load: "두 수 고르기 190가지 이하",
      each: () =>
        spread(
          [3, 5, 7, 4, 8, 6].flatMap((m) =>
            span(10, 20)
              .filter((n) => (m % 2 ? n >= 2 * m : m === 6 ? n >= 12 : true))
              .map((n) => [n, m] as [number, number]),
          ),
          "square-difference-multiple",
        ),
      test: (n, m) => m === 4 && "홀짝만 보면 되는 4의 배수",
      twin: (n, m) => `${m}:${sqClasses(n, m).sizes.join(",")}`,
      same: (n, m) => [`sqd:${m}:${n}`],
      count: 10,
    }),
    make(n: number, m: number) {
      const { sizes, names } = sqClasses(n, m);
      const parts = sizes.map((s) => cOr0(s, 2));
      const v = parts.reduce((a, b) => a + b, 0);
      const each = sizes
        .map((s, i) =>
          s >= 2
            ? `${names[i]} $${s}$개에서 두 수를 고르는 경우는 $${cEq(s, 2)}$가지`
            : `${names[i]}는 $${s}$개라 두 수를 고를 수 없다`,
        )
        .join(", ");
      const kept = parts.filter((p) => p > 0);
      const reason =
        m % 2
          ? `$${m}$은 소수이므로 두 수의 곱 $(a+b)(a-b)$가 $${m}$의 배수이면 $a+b$나 $a-b$가 $${m}$의 배수이다. 곧 두 수를 $${m}$로 나눈 나머지가 같거나, 두 나머지를 더하면 $${m}$이 되어야 한다.`
          : m === 4
            ? `$a$와 $b$의 홀짝이 다르면 $a+b$와 $a-b$가 모두 홀수라 곱도 홀수이다. 홀짝이 같으면 $a+b$와 $a-b$가 모두 짝수라 곱이 $4$의 배수이다. 곧 두 수의 홀짝이 같아야 한다.`
            : m === 6
              ? `곱 $(a+b)(a-b)$가 $6$의 배수이려면 $2$의 배수이고 $3$의 배수이어야 한다. $a$와 $b$의 홀짝이 다르면 $a+b$와 $a-b$가 모두 홀수라 곱이 홀수이고, 홀짝이 같으면 곱이 짝수이다. 또 $3$은 소수이므로 곱이 $3$의 배수이면 $a+b$나 $a-b$가 $3$의 배수, 곧 두 수를 $3$으로 나눈 나머지가 같거나 두 나머지의 합이 $3$이다. 나머지가 $1$, $2$인 수끼리는 언제나 그렇고, 나머지가 $0$인 수는 나머지가 $0$인 수하고만 그렇다. 곧 두 수의 홀짝이 같고, 둘 다 $3$의 배수이거나 둘 다 $3$의 배수가 아니어야 한다.`
              : `$a$와 $b$의 홀짝이 다르면 곱이 홀수이다. 둘 다 홀수이면 $a+b$와 $a-b$가 모두 짝수이다. 두 짝수의 합 $2a$는 $4$의 배수가 아니므로 둘 가운데 꼭 하나만 $4$의 배수이고, 곱은 $8$의 배수이다. 둘 다 짝수이면 $a=2u$, $b=2w$라 할 때 곱이 $4(u+w)(u-w)$이므로 $u$, $w$의 홀짝이 같아야 한다. 곧 두 수가 모두 홀수이거나, $4$로 나눈 나머지가 같은 짝수이어야 한다.`;
      return {
        branch:
          m % 2
            ? "홀수인 소수의 배수"
            : m === 4
              ? "4의 배수"
              : m === 6
                ? "6의 배수"
                : "8의 배수",
        slots: [n, m],
        answer: `$${v}$`,
        steps: [
          `고른 두 수를 $a$, $b$ ($a>b$)라 하면 $a^{2}-b^{2}=(a+b)(a-b)$이다.`,
          reason,
          `그러므로 수를 ${names.map((t, i) => `${t} $${sizes[i]}$개`).join(", ")}로 나누면, 같은 무리에서 고른 두 수만 조건을 만족시킨다.`,
          `${each}이다.`,
          `두 수를 어느 무리에서 고르는지에 따른 경우들은 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${kept.length > 1 ? `${kept.join("+")}=` : ""}${v}$이다.`,
        ],
      };
    },
    check([s, t]) {
      fresh();
      const [n, m] = [int(s), int(t)];
      need(
        n >= 10 && n <= 20 && [3, 4, 5, 6, 7, 8].includes(m),
        "조건이 알맞지 않습니다.",
      );
      const all = picks(range(1, n), 2);
      const v = count(all, ([b, a]) => (a * a - b * b) % m === 0);
      // 두 수가 모두 홀수(4 · 8)이거나 모두 배수(소수)이거나 모두 3의 배수인 홀수(6)인 고르기의 수
      const first = count(all, ([b, a]) =>
        m === 6
          ? [a, b].every((x) => x % 2 === 1 && x % 3 === 0)
          : m % 2
            ? a % m === 0 && b % m === 0
            : a % 2 === 1 && b % 2 === 1,
      );
      return res(v, [first]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "two-choosers-make-inequalities",
    format: "객관식",
    difficulty: "심화중",
    title: "두 사람이 고른 수로 만든 연립부등식의 해",
    ability: "reasoning",
    plan: "두 사람이 고른 네 수(같을 수 있다)의 크기 차례로 연립부등식의 해가 있는지를 바꾸어 말한 뒤, 서로 다른 수가 네 개 · 세 개 · 두 개인 경우로 나누어 조합의 수를 센다.",
    why: "연립일차부등식이 해를 가질 조건(HC10224)이나 이차부등식의 해(HC10226)로 «해가 없다»를 끝점의 크기 차례로 바꾸고, 끝점이 같은지 다른지에 따라 경우를 나누어 고르는 수의 개수를 정한다.",
    concepts: [2, 1],
    pre: [LIN_SYS_HAS, QUAD_INEQ, SUM_RULE, PRODUCT_RULE],
    prompt: [
      `A와 B가 각각 $1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고른다. A가 고른 두 수를 $p$, $q$ $(p<q)$, B가 고른 두 수를 $r$, $s$ $(r<s)$라 할 때, 연립부등식 $\\begin{cases} p\\le x\\le q \\\\ r\\le x\\le s \\end{cases}$가 해를 가지는 경우의 수는? (단, A와 B는 같은 두 수를 고를 수도 있다.)`,
      `A와 B가 각각 $1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고른다. A가 고른 두 수를 $p$, $q$ $(p<q)$, B가 고른 두 수를 $r$, $s$ $(r<s)$라 할 때, 연립부등식 $\\begin{cases} p<x<q \\\\ r<x<s \\end{cases}$가 해를 가지는 경우의 수는? (단, A와 B는 같은 두 수를 고를 수도 있다.)`,
      `A와 B가 각각 $1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고른다. A가 고른 두 수를 $p$, $q$, B가 고른 두 수를 $r$, $s$라 할 때, 연립부등식 $\\begin{cases} (x-p)(x-q)\\le 0 \\\\ (x-r)(x-s)>0 \\end{cases}$의 해가 없는 경우의 수는? (단, A와 B는 같은 두 수를 고를 수도 있다.)`,
      // 아래 둘은 A와 B가 같은 두 수를 골라도 답에 들지 않아(해가 있거나 둘이다) «같은 두 수를 고를 수도» 단서를 두지 않는다.
      `A와 B가 각각 $1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고른다. A가 고른 두 수를 $p$, $q$, B가 고른 두 수를 $r$, $s$라 할 때, 연립부등식 $\\begin{cases} (x-p)(x-q)\\le 0 \\\\ (x-r)(x-s)\\ge 0 \\end{cases}$의 해가 없는 경우의 수는?`,
      `A와 B가 각각 $1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고른다. A가 고른 두 수를 $p$, $q$, B가 고른 두 수를 $r$, $s$라 할 때, 연립부등식 $\\begin{cases} (x-p)(x-q)\\le 0 \\\\ (x-r)(x-s)\\ge 0 \\end{cases}$의 해가 오직 하나인 경우의 수는?`,
    ],
    args: [],
    more: more<[number, number, At]>({
      domain: "1부터 5~9까지",
      when: "네 수를 고를 수 있다(5 이상).",
      branch:
        "닫힌 두 범위 / 열린 두 범위 / 이차부등식 > / 이차부등식 ≥ / 해가 오직 하나",
      load: "두 사람의 고르기 1296가지 이하",
      each: () =>
        withAt(
          [0, 1, 2, 3, 4].flatMap((form) =>
            span(5, 9).map((n) => [form, n] as [number, number]),
          ),
          "two-choosers-make-inequalities",
        ) as [number, number, At][],
      twin: (form, n) => `${form}:${n}`,
      same: (form, n) => [`ineq2:${form}:${n}`],
      count: 10,
    }),
    make(form: number, n: number, at: At) {
      const [c4, c3, c2] = [C(n, 4), C(n, 3), C(n, 2)];
      const T = c2 * c2;
      const pick = `A와 B가 두 수를 고르는 경우는 각각 $${cEq(n, 2)}$가지이므로 모두 $${c2}\\times ${c2}=${T}$가지이다.`;
      const four = `서로 다른 네 수를 고르는 경우는 $${cEq(n, 4)}$가지`;
      const three = `서로 다른 세 수를 고르는 경우는 $${cEq(n, 3)}$가지`;
      if (form <= 1) {
        const open = form === 1;
        const none = 2 * c4 + (open ? 2 * c3 : 0);
        const v = T - none;
        // 끝점을 잘못 본 값을 먼저 보기에 쓴다(HC10303 검토 193 · 196 · 198 — «빼지 않음»보다 판단이 드러난다).
        const slips: [number, string][] = [
          open
            ? [
                T - 2 * c4,
                `끝점이 같을 때($q=r$ 또는 $s=p$)도 해가 있다고 보아 $${T}-${2 * c4}=${T - 2 * c4}$로 구했다.`,
              ]
            : [
                T - 2 * c4 - 2 * c3,
                `끝점이 같을 때($q=r$ 또는 $s=p$)도 해가 없다고 보아 $${T}-${2 * c4}-${2 * c3}=${T - 2 * c4 - 2 * c3}$로 구했다.`,
              ],
          [
            T - c4,
            open
              ? `$q<r$인 경우만 빼고 나머지 세 경우를 빠뜨려 $${T}-${c4}=${T - c4}$로 구했다.`
              : `$q<r$인 경우만 빼고 $s<p$인 경우를 빠뜨려 $${T}-${c4}=${T - c4}$로 구했다.`,
          ],
          [T, `해가 없는 경우를 빼지 않아 $${T}$로 구했다.`],
          [none, `해가 없는 경우의 수 $${none}$을 답으로 썼다.`],
          [
            c2 * (c2 - 1) - none,
            `A와 B가 같은 두 수를 고르는 경우를 빼어 전체를 $${c2}\\times ${c2 - 1}=${c2 * (c2 - 1)}$가지로 보고 $${c2 * (c2 - 1)}-${none}=${c2 * (c2 - 1) - none}$로 구했다.`,
          ],
        ];
        return {
          branch: open ? "열린 두 범위" : "닫힌 두 범위",
          form,
          slots: [n],
          answer: `$${v}$`,
          steps: [
            pick,
            open
              ? `$p<x<q$와 $r<x<s$의 공통부분이 없는 것은 $q\\le r$이거나 $s\\le p$일 때이다. 끝점이 같아도($q=r$) 그 수는 두 부등식을 모두 만족시키지 않으므로 해가 없다.`
              : `$p\\le x\\le q$와 $r\\le x\\le s$의 공통부분이 없는 것은 $q<r$이거나 $s<p$일 때이다. 끝점이 같으면($q=r$) 그 수가 해이므로 해가 있다.`,
            `$q<r$이면 $p<q<r<s$이므로 서로 다른 네 수를 고르고 작은 두 수를 A에게, 큰 두 수를 B에게 주면 정해진다. ${four}이고, $s<p$인 경우도 같은 수이다.${
              open
                ? ` $q=r$이면 $p<q<s$이므로 ${three}이고, $s=p$인 경우도 같은 수이다.`
                : ""
            }`,
            `그러므로 해가 없는 경우는 $${open ? `${2 * c4}+${2 * c3}=${none}` : `${c4}\\times 2=${none}`}$가지이고, 구하는 경우의 수는 $${T}-${none}=${v}$이다.`,
          ],
          wrong: placed(v, strict(v, slips), at),
        };
      }
      // 이차부등식: A의 해는 p ≤ x ≤ q(작은 수를 p라 한다), B의 해는 x < r 또는 x > s(≥이면 등호 포함)
      const strictB = form === 2;
      const v = form === 2 ? c4 + 2 * c3 + c2 : form === 3 ? c4 : 2 * c3;
      const slips: [number, string][] =
        form === 2
          ? [
              [c4, `끝점이 같은 경우를 빠뜨려 $${cT(n, 4)}=${c4}$로 구했다.`],
              [
                c4 + 2 * c3,
                `A와 B가 같은 두 수를 고르는 경우를 빠뜨려 $${c4}+${2 * c3}=${c4 + 2 * c3}$로 구했다.`,
              ],
              [
                c4 + c3 + c2,
                `끝점 하나가 같은 경우를 한쪽($r=p$)만 세어 $${c4}+${c3}+${c2}=${c4 + c3 + c2}$로 구했다.`,
              ],
              [
                2 * c4 + 2 * c3,
                `B의 해를 $r<x<s$로 잘못 보아 두 범위가 겹치지 않는 경우를 세어 $${2 * c4}+${2 * c3}=${2 * c4 + 2 * c3}$로 구했다.`,
              ],
              [T - v, `해가 있는 경우를 세어 $${T}-${v}=${T - v}$로 구했다.`],
            ]
          : form === 3
            ? [
                [
                  c4 + 2 * c3 + c2,
                  `B의 부등식의 등호를 빠뜨려 끝점이 같은 경우까지 더해 $${c4}+${2 * c3}+${c2}=${c4 + 2 * c3 + c2}$로 구했다.`,
                ],
                [
                  c4 + c2,
                  `A와 B가 같은 두 수를 고르면 해가 없다고 보아 $${c4}+${c2}=${c4 + c2}$로 구했다.`,
                ],
                [
                  2 * c4,
                  `B의 해를 $r\\le x\\le s$로 잘못 보아 두 범위가 겹치지 않는 경우를 세어 $${c4}\\times 2=${2 * c4}$로 구했다.`,
                ],
                [
                  c4 + 2 * c3,
                  `끝점 하나가 같으면 해가 없다고 보아 $${c4}+${2 * c3}=${c4 + 2 * c3}$로 구했다.`,
                ],
                [
                  T - c4,
                  `해가 있는 경우를 세어 $${T}-${c4}=${T - c4}$로 구했다.`,
                ],
                ...(c4 > 1
                  ? ([
                      [
                        24 * c4,
                        `네 수를 늘어놓는 차례까지 구별해 $${c4}\\times 24=${24 * c4}$로 구했다.`,
                      ],
                    ] as [number, string][])
                  : []),
              ]
            : [
                [
                  c3,
                  `$p=r$인 경우만 세고 $q=s$인 경우를 빠뜨려 $${cT(n, 3)}=${c3}$으로 구했다.`,
                ],
                [
                  2 * c3 + c2,
                  `$p=r$, $q=s$일 때도 해가 하나라 보아 $${2 * c3}+${c2}=${2 * c3 + c2}$로 구했다.`,
                ],
                [
                  4 * c3,
                  `끝점이 같은 두 경우를 A와 B를 바꾸어 한 번 더 세어 $${2 * c3}\\times 2=${4 * c3}$로 구했다.`,
                ],
                [
                  T - 2 * c3,
                  `해가 하나가 아닌 경우를 세어 $${T}-${2 * c3}=${T - 2 * c3}$로 구했다.`,
                ],
              ];
      return {
        branch:
          form === 2
            ? "이차부등식 >"
            : form === 3
              ? "이차부등식 ≥"
              : "해가 오직 하나",
        form,
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `A가 고른 두 수 가운데 작은 수를 $p$, 큰 수를 $q$라 하고, B가 고른 두 수 가운데 작은 수를 $r$, 큰 수를 $s$라 하여도 경우의 수는 같다. 이때 $(x-p)(x-q)\\le 0$의 해는 $p\\le x\\le q$이고, $(x-r)(x-s)${strictB ? ">" : "\\ge "}0$의 해는 $x${strictB ? "<" : "\\le "}r$ 또는 $x${strictB ? ">" : "\\ge "}s$이다.`,
          form === 2
            ? `해가 없는 것은 $p\\le x\\le q$가 $r\\le x\\le s$ 안에 모두 들 때, 곧 $r\\le p$이고 $q\\le s$일 때이다.`
            : form === 3
              ? `해가 없는 것은 $p\\le x\\le q$가 $r<x<s$ 안에 모두 들 때, 곧 $r<p$이고 $q<s$일 때이다. 끝점이 같으면 그 수가 해이다.`
              : `$p\\le x\\le q$와 $x\\le r$의 공통부분은 $p\\le r$일 때 $p\\le x\\le r$와 $p\\le x\\le q$ 가운데 짧은 쪽이므로, 한 점이 되려면 $p=r$이어야 한다. 같은 까닭으로 $x\\ge s$와의 공통부분이 한 점이려면 $q=s$이어야 한다. $p=r$이고 $q=s$이면 해가 $p$, $q$의 두 개이다. $p=r$이고 $q>s$이면 $s\\le x\\le q$도 해이고, $q=s$이고 $p<r$이면 $p\\le x\\le r$도 해이다. 그러므로 해가 오직 하나인 것은 $p=r$, $q<s$이거나 $q=s$, $r<p$일 때이다.`,
          form === 2
            ? `$r<p<q<s$이면 ${four}, $r=p<q<s$이면 ${three}, $r<p<q=s$인 경우도 $${c3}$가지, $r=p$이고 $q=s$이면 서로 다른 두 수를 고르는 $${cEq(n, 2)}$가지이다.`
            : form === 3
              ? `$r<p<q<s$이므로 ${four}이고, 고른 네 수 가운데 가운데의 두 수를 A에게, 바깥의 두 수를 B에게 주면 정해진다.`
              : `$p=r<q<s$이면 ${three}이고, $r<p<q=s$인 경우도 같은 수이다.`,
          `따라서 구하는 경우의 수는 $${form === 2 ? `${c4}+${c3}+${c3}+${c2}=${v}` : form === 3 ? `${v}` : `${c3}\\times 2=${v}`}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([s], form) {
      fresh();
      const n = int(s);
      need(n >= 5 && n <= 9, "조건이 알맞지 않습니다.");
      const pairs = picks(range(1, n), 2);
      // 수직선 위의 점을 0.25 간격으로 넣어 본다(끝점이 자연수이므로 길이가 있는 범위는 점을 셋 이상 품는다).
      const xs = range(0, 4 * (n + 1)).map((k) => k / 4);
      const sols = ([p, q]: number[], [r, t]: number[]) =>
        xs.filter((x) =>
          form === 0
            ? p <= x && x <= q && r <= x && x <= t
            : form === 1
              ? p < x && x < q && r < x && x < t
              : (x - p) * (x - q) <= 0 &&
                (form === 2 ? (x - r) * (x - t) > 0 : (x - r) * (x - t) >= 0),
        ).length;
      let v = 0;
      for (const a of pairs)
        for (const b of pairs) {
          const k = sols(a, b);
          if (form <= 1 ? k > 0 : form === 4 ? k === 1 : k === 0) v++;
        }
      return res(v, [
        form === 4
          ? picks(range(1, n), 3).length
          : picks(range(1, n), form === 2 ? 2 : 4).length,
      ]);
    },
  }),
  spec({
    key: "common-root-of-chosen-equations",
    format: "단답형",
    difficulty: "심화중",
    title: "고른 두 근으로 만든 이차방정식 가운데 공통인 근을 가지는 두 방정식",
    ability: "reasoning",
    plan: "이차항의 계수가 1인 이차방정식은 두 근으로 하나 정해지므로 방정식을 «두 근의 고르기»로 바꾸고, 서로 다른 두 방정식은 두 근을 모두 공유할 수 없으므로 공통인 근 하나를 고른 뒤 남은 근을 고르는 조합으로 센다.",
    why: "두 수를 근으로 하는 이차방정식(HC10210)과 두 이차방정식의 공통인 근(HC10220)을 «근의 집합이 겹친다»로 바꾸고, 공통인 근이 하나뿐임을 밝혀 두 번 세지 않게 해야 한다.",
    concepts: [2, 1],
    pre: [ROOTS_EQ, COMMON_ROOT, PRODUCT_RULE],
    prompt: [
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 골라 그 두 수를 근으로 하고 이차항의 계수가 $1$인 이차방정식을 모두 만들었다. 만든 방정식 가운데 서로 다른 두 방정식을 고를 때, 두 방정식이 공통인 근을 가지는 경우의 수를 구하시오.`,
      `$1$부터 $@$까지의 자연수 가운데에서 두 수를 골라(같은 수를 두 번 골라도 된다) 그 두 수를 근으로 하고 이차항의 계수가 $1$인 이차방정식을 모두 만들었다. 만든 방정식 가운데 서로 다른 두 방정식을 고를 때, 두 방정식이 공통인 근을 가지는 경우의 수를 구하시오.`,
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 골라 그 두 수를 근으로 하고 이차항의 계수가 $1$인 이차방정식을 모두 만들었다. 만든 방정식 가운데 서로 다른 두 방정식을 고를 때, 두 방정식이 공통인 근을 가지지 않는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, number]>({
      domain: "1부터 4~12까지",
      when: "방정식이 셋 이상이다.",
      branch: "서로 다른 두 근 / 중근도 포함 / 공통인 근이 없음",
      load: "방정식 78개 이하",
      each: () =>
        spread(
          [0, 1, 2].flatMap((form) =>
            span(form === 1 ? 4 : 5, 12).map(
              (n) => [form, n] as [number, number],
            ),
          ),
          "common-root-of-chosen-equations",
        ),
      twin: (form, n) => `${form}:${n}`,
      same: (form, n) => [`croot:${form}:${n}`],
      count: 10,
    }),
    make(form: number, n: number) {
      const E = form === 1 ? C(n, 2) + n : C(n, 2);
      const share = form === 1 ? n * C(n, 2) : n * C(n - 1, 2);
      const v = form === 2 ? C(E, 2) - share : share;
      const others = form === 1 ? n : n - 1;
      return {
        branch:
          form === 0
            ? "서로 다른 두 근"
            : form === 1
              ? "중근도 포함"
              : "공통인 근이 없음",
        form,
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `이차항의 계수가 $1$이고 두 근이 $\\alpha$, $\\beta$인 이차방정식은 $(x-\\alpha)(x-\\beta)=0$ 하나뿐이므로, 방정식 하나는 두 근의 고르기 하나와 같다. ${
            form === 1
              ? `서로 다른 두 수를 고르는 $${cEq(n, 2)}$가지와 같은 수를 두 번 고르는 $${n}$가지를 더해 방정식은 $${E}$개이다.`
              : `방정식은 $${cEq(n, 2)}$개이다.`
          }`,
          `서로 다른 두 방정식은 두 근이 모두 같을 수 없으므로, 공통인 근이 있으면 그 근은 하나뿐이다. 그러므로 공통인 근을 먼저 고르고 그 근을 가지는 방정식 두 개를 고르면 두 번 세지 않는다.`,
          `공통인 근을 $k$라 하면 $k$를 근으로 하는 방정식은 나머지 근이 ${
            form === 1
              ? `$1$부터 $${n}$까지의 $${n}$개 가운데 하나(같은 $k$도 된다)`
              : `$k$가 아닌 $${n - 1}$개 가운데 하나`
          }이므로 $${others}$개이고, 그 가운데 두 개를 고르는 경우는 $${cEq(others, 2)}$가지이다. $k$는 $${n}$가지이므로 공통인 근을 가지는 두 방정식은 $${n}\\times ${C(others, 2)}=${share}$가지이다.`,
          form === 2
            ? `방정식 $${E}$개 가운데 두 개를 고르는 경우는 $${cEq(E, 2)}$가지이므로, 공통인 근을 가지지 않는 경우의 수는 $${C(E, 2)}-${share}=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([s], form) {
      fresh();
      const n = int(s);
      need(n >= 4 && n <= 12, "조건이 알맞지 않습니다.");
      // 방정식 x^2 - bx + c = 0 을 계수 [b, c]로 만들고, 같은 방정식은 하나로 본다.
      const roots =
        form === 1
          ? [...picks(range(1, n), 2), ...range(1, n).map((k) => [k, k])]
          : picks(range(1, n), 2);
      const eqs = [
        ...new Map(
          roots.map(([a, b]) => [`${a + b},${a * b}`, [a + b, a * b]]),
        ).values(),
      ];
      // 두 식을 빼면 (b2-b1)x = c2-c1 이다. 그 x가 첫 식을 만족시키는지 정수로 따진다.
      const common = ([b1, c1]: number[], [b2, c2]: number[]) => {
        if (b1 === b2) return false;
        const [num, den] = [c2 - c1, b2 - b1];
        return num * num - b1 * num * den + c1 * den * den === 0;
      };
      const pairs = picks(eqs, 2);
      const v = count(pairs, ([e, f]) =>
        form === 2 ? !common(e, f) : common(e, f),
      );
      return res(v, [
        form === 2
          ? pairs.length
          : picks(range(1, form === 1 ? n : n - 1), 2).length,
      ]);
    },
  }),

  /* ── 심화상 ── */
  spec({
    key: "divisor-pairs-product-divides",
    format: "서술형",
    difficulty: "심화상",
    title: "곱도 약수가 되도록 약수 두 개 고르기",
    ability: "reasoning",
    plan: "두 약수의 곱이 약수가 되는 조건을 소인수의 지수의 합으로 바꾸어 순서를 구별한 고르기(같은 수 포함)를 곱의 법칙으로 세고, 같은 수를 두 번 고른 것을 뺀 뒤 순서를 지우려고 2로 나눈다.",
    why: "약수의 개수(HC10301)의 지수 판단을 «지수의 합이 넘지 않는다»로 넓히고, 서로 다른 두 수의 고르기는 순서를 생각하지 않는다는 조합의 판단과 같은 수를 고른 경우를 가르는 판단이 함께 든다.",
    concepts: [2, 1],
    pre: [DIVISOR_COUNT, PRODUCT_RULE],
    prompt: `자연수 $@$의 양의 약수 가운데에서 서로 다른 두 수를 고를 때, 고른 두 수의 곱도 이 수의 약수가 되는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number]>({
      domain: "소인수가 둘 · 셋 · 넷인 자연수(약수 48개 이하)",
      when: "소인수의 지수가 정해지면 답이 정해지므로 지수의 묶음마다 하나만 쓴다.",
      branch: "소인수 두 개 / 소인수 세 개 / 소인수 네 개",
      load: "약수 48개 이하",
      each: () =>
        spread(
          DIVISOR_NUMBERS.map((n) => [n] as [number]),
          "divisor-pairs-product-divides",
        ),
      twin: (n) =>
        exps(n)
          .map((e) => e[1])
          .sort()
          .join(","),
      same: (n) => [
        `dpair:${exps(n)
          .map((e) => e[1])
          .sort()
          .join(",")}`,
      ],
      count: 10,
    }),
    make(n: number) {
      const ex = exps(n);
      const T = ex.reduce((s, [, e]) => (s * (e + 1) * (e + 2)) / 2, 1);
      const E = ex.reduce((s, [, e]) => s * (Math.floor(e / 2) + 1), 1);
      const tau = ex.reduce((s, [, e]) => s * (e + 1), 1);
      const v = (T - E) / 2;
      const form = ex
        .map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`))
        .join("\\times ");
      const vars = ["x", "y", "z", "w"].slice(0, ex.length);
      const d = (k: number) =>
        ex.map(([p], i) => `${p}^{${vars[i]}_{${k}}}`).join("\\times ");
      const pairsT = ex.map(([, e]) => ((e + 1) * (e + 2)) / 2);
      const halfT = ex.map(([, e]) => Math.floor(e / 2) + 1);
      // 첫 약수의 지수를 0부터 e까지 하나씩 정해 둘째 약수의 지수를 센다(검토 283 ~ 292 — 순서쌍의 개수 공식을 쓰지 않는다).
      const sumList = (e: number) => range(0, e).map((k) => e - k + 1);
      const perPrime = ex
        .map(
          ([p, e], i) =>
            `$${p}$의 지수는 $${vars[i]}_{1}=${range(0, e).join("$, $")}$일 때 $${vars[i]}_{2}$가 차례로 $${sumList(e).join("$, $")}$가지라 $${sumList(e).join("+")}=${((e + 1) * (e + 2)) / 2}$가지`,
        )
        .join(", ");
      // 직접 늘어놓기: 작은 수 a마다 n/a의 약수 가운데 a보다 큰 것
      const ds = range(1, n).filter((x) => n % x === 0);
      const smalls = ds.filter((a) =>
        ds.some((b) => b > a && n % (a * b) === 0),
      );
      const per = smalls.map(
        (a) => ds.filter((b) => b > a && n % (a * b) === 0).length,
      );
      const listing = `약수를 직접 늘어놓아 세면, 고른 두 수 가운데 작은 수를 $a$라 할 때 큰 수는 $\\dfrac{${n}}{a}$의 약수 가운데 $a$보다 큰 수이므로 $a=${smalls.join("$, $")}$일 때 차례로 $${per.join("$, $")}$개이고, 모두 더하면 $${per.join("+")}=${v}$가지이다.`;
      return {
        branch: ["소인수 두 개", "소인수 세 개", "소인수 네 개"][ex.length - 2],
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `$${n}=${form}$이므로 약수는 $${d(1)}$ ($${ex.map(([, e], i) => `0\\le ${vars[i]}_{1}\\le ${e}`).join("$, $")}$) 꼴이다.`,
          // 별책 풀이 높이(228.6mm): 까닭과 소인수마다의 셈은 배점 없는 풀이 줄에 두고, 채점 줄에는 결론과 그 값만 남긴다.
          `두 약수 $${d(1)}$, $${d(2)}$의 곱이 $${n}$의 약수이려면 소인수마다 지수의 합이 $${n}$의 소인수분해에서의 지수를 넘지 않아야 한다(${ex.map(([, e], i) => `$${vars[i]}_{1}+${vars[i]}_{2}\\le ${e}$`).join(", ")}). 같은 수를 두 번 고르는 것도 넣고 고르는 차례를 구별하여 첫 약수의 지수마다 둘째 약수의 지수를 세면 ${perPrime}이다.`,
          row(
            // 재검토 331 ~ 340: 1점 조건(«조건을 밝히지 않았다»)과 어긋나지 않게 만점 글에 지수의 합의 조건을 되살렸다.
            `소인수마다 지수의 합이 $${n}$의 지수를 넘지 않아야 하므로, 곱의 법칙에 의하여 순서쌍은 $${pairsT.join("\\times ")}=${T}$가지이다.`,
            `곱이 약수가 되는 조건을 지수의 합으로 바꾸었으나 순서쌍의 개수를 잘못 셌거나, 순서쌍의 개수를 구했으나 조건을 밝히지 않았다.`,
            startOf(
              `두 약수를 직접 늘어놓아도 된다. 고른 두 수 가운데 작은 수를 $a$, 큰 수를 $b$라 하면 $ab$가 $${n}$의 약수인 것은 $b$가 $\\dfrac{${n}}{a}$의 약수일 때이다.`,
              "직접 늘어놓기",
            ),
            [
              `지수의 합의 조건을 빠뜨려 소인수마다 $(e+1)^{2}$가지로 보고 $${ex.map(([, e]) => (e + 1) ** 2).join("\\times ")}=${tau * tau}$가지로 셌다.`,
              tau * tau,
            ],
            T,
          ),
          `이 가운데 같은 수를 두 번 고른 것은 $d\\times d$가 $${n}$의 약수인 $d$이므로, 소인수마다 지수를 두 배 해도 $${n}$의 소인수분해에서의 지수를 넘지 않아야 한다.`,
          row(
            `같은 수를 두 번 고른 순서쌍은 $${halfT.length === 1 ? halfT[0] : `${halfT.join("\\times ")}=${E}`}$가지이다.`,
            `같은 수를 두 번 고른 경우를 빼야 함은 밝혔으나 그 개수를 잘못 셌다.`,
            [
              `제곱해도 $${n}$의 약수인 수를 직접 찾으면 ${
                E === 1
                  ? "$1$ 하나뿐이다"
                  : `${squareDivisors(n)
                      .map((x) => `$${x}$`)
                      .join(", ")}의 $${E}$개이다`
              }. 두 약수를 직접 늘어놓을 때는 작은 수와 큰 수를 정해 세므로 같은 수를 두 번 고른 것이 처음부터 들지 않는다.`,
              E,
            ],
            // 검토 283 · 286 · 288 · 292: 끝까지 계산하면 자연수가 아닌 값이 되는 오류(약수 모두를 뺌)를 바꾸었다.
            [
              `서로 다른 두 수를 고른다는 조건을 빠뜨려, 같은 수를 두 번 고른 것까지 넣어 $\\dfrac{${T}+${E}}{2}=${(T + E) / 2}$가지로 셌다.`,
              (T + E) / 2,
            ],
            E,
          ),
          // 별책 높이(재검토 뒤 다시 잼): 까닭은 배점 없는 줄에, 채점 줄에는 나눈 값만.
          `서로 다른 두 수를 고르는 것은 차례를 생각하지 않는다.`,
          row(
            `순서를 구별한 $${T}-${E}=${T - E}$가지를 $2$로 나누어 $${v}$가지이다.`,
            `차례를 지우려고 $2$로 나누어야 함은 밝혔으나 나눈 값을 잘못 구했다.`,
            [
              `차례를 먼저 지우면 같은 수를 고른 $${E}$가지는 한 번씩, 나머지는 두 번씩 세어져 있으므로 $\\dfrac{${T}+${E}}{2}=${(T + E) / 2}$가지에서 같은 수를 고른 $${E}$가지를 빼어 $${(T + E) / 2}-${E}=${v}$가지이다. ${listing}`,
              v,
            ],
            [
              `고르는 차례를 생각하지 않아야 하는데 $${T}-${E}=${T - E}$를 그대로 답으로 썼다.`,
              T - E,
            ],
            v,
          ),
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([s]) {
      fresh();
      const n = int(s);
      need(n >= 2 && n <= 2000, "조건이 알맞지 않습니다.");
      const ds = range(1, n).filter((d) => n % d === 0);
      need(ds.length <= 48, "약수가 너무 많습니다.");
      let T = 0;
      for (const a of ds) for (const b of ds) if (n % (a * b) === 0) T++;
      const E = count(ds, (d) => n % (d * d) === 0);
      const v = count(picks(ds, 2), ([a, b]) => n % (a * b) === 0);
      return res(v, [T], [E], [v]);
    },
  }),
  spec({
    key: "monotone-number-rank",
    format: "단답형",
    // 검토의 총괄 결정으로 심화중에 둔다(덩어리를 세는 한 가지 판단의 되풀이).
    difficulty: "심화중",
    title: "자리의 숫자가 커지거나 작아지는 수의 차례",
    ability: "reasoning",
    plan: "자리의 숫자가 커지는(작아지는) 수는 쓸 숫자를 고르면 하나로 정해지므로, 높은 자리부터 주어진 수와 견주어 «앞 자리가 같고 이 자리의 숫자가 더 작은 수»의 개수를 자리마다 조합의 수로 세어 더한다.",
    why: "숫자를 고르는 것과 수가 일대일로 맞는다는 조합의 판단과, 높은 자리부터 견주어 덩어리로 세는 사전식 배열(HC10302)의 판단이 함께 들고, 덩어리가 셋 이상이다.",
    concepts: [1, 4],
    pre: [NUMBER_LINE_UP, SUM_RULE],
    prompt: [
      `각 자리의 숫자가 왼쪽부터 차례로 커지는 $@$자리 자연수를 작은 수부터 차례로 늘어놓을 때, $@$은 몇 번째 수인지 구하시오.`,
      `각 자리의 숫자가 왼쪽부터 차례로 작아지는 $@$자리 자연수를 작은 수부터 차례로 늘어놓을 때, $@$은 몇 번째 수인지 구하시오.`,
      `각 자리의 숫자가 왼쪽부터 차례로 커지는 $@$자리 자연수를 작은 수부터 차례로 늘어놓을 때, $@$번째 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, number, number]>({
      domain: "세 자리 · 네 자리, 앞에서 덩어리가 셋 이상 생기는 수",
      when: "주어진 수(또는 구하는 수) 앞에 자리마다 견주는 덩어리가 셋 이상 있다.",
      branch:
        "커지는 수의 차례 / 작아지는 수의 차례(0을 쓸 수 있다) / 차례로 수 구하기",
      load: "네 자리 수 9000개 이하",
      each: () =>
        spread(
          [0, 1, 2].flatMap((form) =>
            [3, 4].flatMap((k) =>
              monotone(k, form === 1)
                .filter(
                  (x) =>
                    blocks(x, form === 1).filter((b) => b.total > 0).length >=
                    3,
                )
                .map(
                  (x) =>
                    [form, k, form === 2 ? rankOf(x, false) : x] as [
                      number,
                      number,
                      number,
                    ],
                ),
            ),
          ),
          "monotone-number-rank",
        ),
      twin: (form, k, x) =>
        `${form}:${k}:${String(form === 2 ? monotone(k, false)[x - 1] : x)[0]}`,
      same: (form, k, x) => [`mrank:${form}:${k}:${x}`],
      count: 10,
    }),
    make(form: number, k: number, x: number) {
      const down = form === 1;
      const target = form === 2 ? monotone(k, false)[x - 1] : x;
      const bs = blocks(target, down);
      const rank = bs.reduce((s, b) => s + b.total, 0) + 1;
      const digits = String(target).split("").map(Number);
      const place = ["첫째", "둘째", "셋째", "넷째"];
      // 검토 261 ~ 270: «첫째 자리까지가 $2$로 같고»를 «첫째 자리가 $2$이고»로 적는다.
      const headOf = (at: number) =>
        at === 0
          ? ""
          : at === 1
            ? `첫째 자리가 $${digits[0]}$이고 `
            : `${place[at - 1]} 자리까지가 ${digits
                .slice(0, at)
                .map((d) => `$${d}$`)
                .join(", ")}로 같고 `;
      const skipped = (b: (typeof bs)[number]) => {
        const each = b.terms
          .map((t) => `${place[b.at]} 자리가 $${t.digit}$인 수는 $${t.text}$개`)
          .join(", ");
        return `${headOf(b.at)}${each}${b.terms.length > 1 ? `로 모두 $${b.terms.map((t) => t.value).join("+")}=${b.total}$개` : ""}이다.`;
      };
      const lines = bs.filter((b) => b.total > 0).map(skipped);
      // 차례로 수 구하기: 자리마다 그 숫자인 수를 더하면 처음으로 x개에 닿거나 넘는 것을 밝혀, 왜 그 자리에서 멈추는지
      // 적는다(검토 262 · 265 · 266 · 269).
      let before = 0;
      const search = (form === 2 ? bs : []).map((b) => {
        before += b.total;
        const left = k - b.at - 1;
        const d = digits[b.at];
        const lead = b.terms.length ? `${skipped(b)} ` : headOf(b.at);
        if (left === 0)
          return `${lead}${place[b.at]} 자리가 $${d}$인 수가 앞의 $${before}$개 다음인 $${before + 1}$번째 수이다.`;
        const cnt = C(9 - d, left);
        const meet = before
          ? `이고, 앞의 $${before}$개와 합하면 $${before}+${cnt}=${before + cnt}$개로`
          : "로";
        return `${lead}${place[b.at]} 자리가 $${d}$인 수는 $${cEq(9 - d, left)}$개${meet} $${x}$개 이상이므로 $${x}$번째 수의 ${place[b.at]} 자리는 $${d}$이다.`;
      });
      return {
        branch:
          form === 0
            ? "커지는 수의 차례"
            : form === 1
              ? "작아지는 수의 차례"
              : "차례로 수 구하기",
        form,
        slots: [k, x],
        answer: `$${form === 2 ? target : rank}$`,
        steps: [
          down
            ? `$0$부터 $9$까지의 숫자 가운데 서로 다른 $${k}$개를 고르면 큰 것부터 늘어놓아 수가 하나로 정해진다. $0$을 골라도 맨 끝 자리에 오므로 첫째 자리가 $0$이 되지 않는다. 그러므로 남은 자리의 숫자를 고르는 경우의 수는 조합의 수이다.`
            : `$1$부터 $9$까지의 숫자 가운데 서로 다른 $${k}$개를 고르면 작은 것부터 늘어놓아 수가 하나로 정해진다($0$은 첫째 자리에 올 수 없고, 다른 자리에 오면 앞 자리보다 작아 쓸 수 없다). 그러므로 남은 자리의 숫자를 고르는 경우의 수는 조합의 수이다.`,
          form === 2
            ? `작은 수부터 늘어놓으므로 높은 자리부터 숫자를 정해 가며, 앞에 오는 수의 개수를 세어 $${x}$번째가 어느 덩어리에 드는지 찾는다.`
            : `$${target}$보다 작은 수를 높은 자리부터 견주어 센다.`,
          ...(form === 2 ? search : lines),
          form === 2
            ? `그러므로 $${target}$ 앞에 오는 수는 $${bs
                .filter((b) => b.total > 0)
                .map((b) => b.total)
                .join(
                  "+",
                )}=${rank - 1}$개이고, $${target}$은 $${rank}$번째 수이다. 따라서 구하는 수는 $${target}$이다.`
            : `따라서 $${target}$보다 작은 수는 $${bs
                .filter((b) => b.total > 0)
                .map((b) => b.total)
                .join(
                  "+",
                )}=${rank - 1}$개이므로 $${target}$은 $${rank}$번째 수이다.`,
        ],
      };
    },
    check([s, t], form) {
      fresh();
      const [k, x] = [int(s), int(t)];
      need(k >= 3 && k <= 4, "조건이 알맞지 않습니다.");
      const down = form === 1;
      const ok = (v: number) => {
        const d = String(v).split("").map(Number);
        return d.every(
          (c, i) => i === 0 || (down ? d[i - 1] > c : d[i - 1] < c),
        );
      };
      const all = range(10 ** (k - 1), 10 ** k - 1).filter(ok);
      if (form === 2) {
        need(x >= 1 && x <= all.length, "그런 차례의 수가 없습니다.");
        const v = all[x - 1];
        return res(v, [count(all, (y) => String(y)[0] < String(v)[0])]);
      }
      need(
        ok(x) && String(x).length === k,
        "자리의 숫자가 조건에 맞지 않습니다.",
      );
      return res(all.indexOf(x) + 1, [
        count(all, (y) => String(y)[0] < String(x)[0]),
      ]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "colour-row-with-chosen-colours",
    format: "객관식",
    difficulty: "응용",
    title: "쓸 색을 고른 뒤 한 줄의 칸 칠하기",
    ability: "understanding",
    plan: "쓸 색을 조합으로 고르고, 고른 색으로 이웃한 칸이 다르게 칠하는 경우를 곱의 법칙으로 센 뒤 고른 색을 다 쓰지 않은 것을 뺀다.",
    why: "색칠하는 방법의 수(HC10301)에 «고른 색을 모두 쓴다»는 조건이 더해져, 색을 고르는 조합과 두 가지 색만 쓴 칠하기를 빼는 판단이 필요하다.",
    concepts: [2, 1],
    pre: [ROADS, PRODUCT_RULE],
    prompt: [
      `한 줄로 놓인 $@$개의 칸을 서로 다른 $@$가지 색 가운데 꼭 세 가지 색을 골라 그 세 가지 색을 모두 써서 칠하려고 한다. 이웃한 두 칸은 서로 다른 색으로 칠할 때, 칠하는 경우의 수는? (단, 한 칸에는 한 가지 색만 칠한다.)`,
      `한 줄로 놓인 $@$개의 칸을 서로 다른 $@$가지 색 가운데 세 가지 이하의 색을 써서 칠하려고 한다. 이웃한 두 칸은 서로 다른 색으로 칠할 때, 칠하는 경우의 수는? (단, 한 칸에는 한 가지 색만 칠한다.)`,
      `한 줄로 놓인 $@$개의 칸을 서로 다른 $@$가지 색 가운데 세 가지 이상의 색을 써서 칠하려고 한다. 이웃한 두 칸은 서로 다른 색으로 칠할 때, 칠하는 경우의 수는? (단, 한 칸에는 한 가지 색만 칠한다.)`,
    ],
    args: [],
    more: more<[number, number, number, At]>({
      domain: "칸 4~6개, 색 4~7가지",
      when: "색이 네 가지 이상이다(세 가지이면 «꼭 세 가지»와 «세 가지 이상»이 같다).",
      // 검토 46 · 47 · 50 · 53: «세 가지 이하»는 꼭 세 가지를 센 뒤 두 가지만 쓴 것을 따로 더하는 걸음이 하나 더 있어
      // 응용보다 어렵다. 그 꼴을 빼고(발문 둘째는 쓰지 않는다) 유형을 응용에 둔다. 빠진 자리의 정답 번호를 맞추려고
      // 다른 두 꼴에서 하나씩 더했다.
      branch: "꼭 세 가지 / 세 가지 이상",
      load: "칠하는 경우 117649가지 이하",
      each: () =>
        withAt(
          [0, 2].flatMap((form) =>
            span(4, 6).flatMap((m) =>
              span(4, 7).map((n) => [form, m, n] as [number, number, number]),
            ),
          ),
          "colour-row-with-chosen-colours",
        ) as [number, number, number, At][],
      twin: (form, m, n) => `${form}:${m}:${n}`,
      same: (form, m, n) => [`crow:${form}:${m}:${n}`],
      count: 8,
    }),
    make(form: number, m: number, n: number, at: At) {
      const f3 = 3 * 2 ** (m - 1);
      const each3 = f3 - 6;
      const exact = C(n, 3) * each3;
      const two = C(n, 2) * 2;
      const all = n * (n - 1) ** (m - 1);
      const v = form === 0 ? exact : form === 1 ? exact + two : all - two;
      const pow = (b: number, e: number) => `${b}^{${e}}`;
      const choose3 = `쓸 세 가지 색을 고르는 경우는 $${cEq(n, 3)}$가지이다.`;
      const with3 = `고른 세 가지 색으로 이웃한 칸이 다르게 칠하는 경우는 첫 칸이 $3$가지, 다음 칸부터 앞 칸과 다른 $2$가지씩이므로 $3\\times ${pow(2, m - 1)}=${f3}$가지이다. 이 가운데 두 가지 색만 쓴 것은 두 색을 고르는 $3$가지마다 두 색을 번갈아 칠하는 $2$가지씩 모두 $6$가지이므로, 세 가지 색을 모두 쓰는 경우는 $${f3}-6=${each3}$가지이다.`;
      const twoText = `두 가지 색만 쓰는 경우는 두 색을 고르는 $${cEq(n, 2)}$가지마다 번갈아 칠하는 $2$가지씩이므로 $${C(n, 2)}\\times 2=${two}$가지이다. 한 가지 색만 쓰면 이웃한 칸의 색이 같아지므로 그런 경우는 없다.`;
      const slips: [number, string][] =
        form === 0
          ? [
              [
                C(n, 3) * f3,
                `두 가지 색만 쓴 칠하기를 빼지 않아 $${C(n, 3)}\\times ${f3}=${C(n, 3) * f3}$로 구했다.`,
              ],
              [
                C(n, 3) * (f3 - 3),
                `두 가지 색만 쓴 칠하기를 두 색의 짝마다 한 가지로 보아 $${C(n, 3)}\\times (${f3}-3)=${C(n, 3) * (f3 - 3)}$으로 구했다.`,
              ],
              [
                all,
                `색을 고르지 않고 $${n}$가지 색으로 이웃한 칸만 다르게 칠해 $${n}\\times ${pow(n - 1, m - 1)}=${all}$로 구했다.`,
              ],
              [
                each3,
                `쓸 세 가지 색을 고르는 경우를 곱하지 않아 $${each3}$로 구했다.`,
              ],
              [
                C(n, 3) * (3 ** m - 3 * 2 ** m + 3),
                `이웃한 칸의 색이 달라야 한다는 조건을 빠뜨려 고른 세 가지 색을 모두 쓰는 칠하기를 $${pow(3, m)}-3\\times ${pow(2, m)}+3=${3 ** m - 3 * 2 ** m + 3}$가지로 보고 $${C(n, 3)}\\times ${3 ** m - 3 * 2 ** m + 3}=${C(n, 3) * (3 ** m - 3 * 2 ** m + 3)}$으로 구했다.`,
              ],
            ]
          : form === 1
            ? [
                [exact, `두 가지 색만 쓰는 경우를 빠뜨려 $${exact}$로 구했다.`],
                [
                  exact + two + n,
                  `한 가지 색만 쓰는 경우 $${n}$가지까지 더해 $${exact}+${two}+${n}=${exact + two + n}$으로 구했다.`,
                ],
                [
                  exact + C(n, 2),
                  `두 가지 색만 쓰는 경우를 두 색의 짝마다 한 가지로 보아 $${exact}+${C(n, 2)}=${exact + C(n, 2)}$로 구했다.`,
                ],
                [
                  C(n, 3) * f3,
                  `고른 세 가지 색으로 칠하는 $${f3}$가지에 두 가지 색만 쓴 것이 들어 있으므로 따로 더하지 않아도 된다고 보아 $${C(n, 3)}\\times ${f3}=${C(n, 3) * f3}$로 구했다.`,
                ],
                [
                  all,
                  `색의 가짓수를 따지지 않고 $${n}\\times ${pow(n - 1, m - 1)}=${all}$로 구했다.`,
                ],
              ]
            : [
                [all, `두 가지 색만 쓰는 경우를 빼지 않아 $${all}$로 구했다.`],
                [
                  all - C(n, 2),
                  `두 가지 색만 쓰는 경우를 두 색의 짝마다 한 가지로 보아 $${all}-${C(n, 2)}=${all - C(n, 2)}$로 구했다.`,
                ],
                [
                  all - two - n,
                  `한 가지 색만 쓰는 경우 $${n}$가지도 빼어 $${all}-${two}-${n}=${all - two - n}$으로 구했다.`,
                ],
                [
                  exact,
                  `꼭 세 가지 색을 쓰는 경우만 세어 $${exact}$로 구했다.`,
                ],
                [
                  n ** m - two,
                  `이웃한 칸의 색이 달라야 한다는 조건을 빠뜨려 $${pow(n, m)}-${two}=${n ** m - two}$로 구했다.`,
                ],
              ];
      return {
        branch: ["꼭 세 가지", "세 가지 이하", "세 가지 이상"][form],
        form,
        slots: [m, n],
        answer: `$${v}$`,
        steps:
          form === 2
            ? [
                `색의 가짓수를 따지지 않고 이웃한 칸이 다르게 칠하는 경우는 첫 칸이 $${n}$가지, 다음 칸부터 앞 칸과 다른 $${n - 1}$가지씩이므로 $${n}\\times ${pow(n - 1, m - 1)}=${all}$가지이다.`,
                twoText,
                `따라서 세 가지 이상의 색을 쓰는 경우의 수는 $${all}-${two}=${v}$이다.`,
              ]
            : [
                choose3,
                with3,
                `그러므로 꼭 세 가지 색을 쓰는 경우는 $${C(n, 3)}\\times ${each3}=${exact}$가지이다.`,
                ...(form === 1
                  ? [
                      twoText,
                      `따라서 세 가지 이하의 색을 쓰는 경우의 수는 $${exact}+${two}=${v}$이다.`,
                    ]
                  : [`따라서 구하는 경우의 수는 $${v}$이다.`]),
              ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([s, t], form) {
      fresh();
      const [m, n] = [int(s), int(t)];
      need(m >= 2 && m <= 6 && n >= 3 && n <= 7, "조건이 알맞지 않습니다.");
      const ways = tuples(range(1, m).map(() => range(1, n))).filter((w) =>
        w.every((c, i) => i === 0 || c !== w[i - 1]),
      );
      const used = (w: number[]) => new Set(w).size;
      const v = count(ways, (w) =>
        form === 0 ? used(w) === 3 : form === 1 ? used(w) <= 3 : used(w) >= 3,
      );
      return res(v, [form === 2 ? ways.length : picks(range(1, n), 3).length]);
    },
  }),
  spec({
    key: "score-sum-of-chosen-problems",
    format: "단답형",
    difficulty: "응용",
    title: "배점의 합의 범위가 정해진 문제 고르기",
    ability: "understanding",
    plan: "배점이 낮은 문제의 개수를 미지수로 놓아 배점의 합의 조건을 연립일차부등식으로 풀어 가능한 개수를 정하고, 개수마다 두 가지 배점의 문제에서 고르는 조합의 수를 곱해 더한다.",
    why: "연립일차부등식의 정수인 해(HC10223)로 «배점이 낮은 문제를 몇 개 고르나»를 먼저 정해야 조합의 수로 셀 경우가 정해진다.",
    concepts: [2, 1],
    pre: [LIN_SYS, SUM_RULE, PRODUCT_RULE],
    prompt: [
      `배점이 $@$점인 문제가 $@$개, 배점이 $@$점인 문제가 $@$개 있다. 이 가운데 서로 다른 문제 $@$개를 고를 때, 고른 문제의 배점의 합이 $@$점 이하가 되는 경우의 수를 구하시오.`,
      `배점이 $@$점인 문제가 $@$개, 배점이 $@$점인 문제가 $@$개 있다. 이 가운데 서로 다른 문제 $@$개를 고를 때, 고른 문제의 배점의 합이 $@$점 이상이 되는 경우의 수를 구하시오.`,
      `배점이 $@$점인 문제가 $@$개, 배점이 $@$점인 문제가 $@$개 있다. 이 가운데 서로 다른 문제 $@$개를 고를 때, 고른 문제의 배점의 합이 $@$점 이상 $@$점 이하가 되는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<
      [number, number, number, number, number, number, number, number]
    >({
      domain: "배점 1~2점과 3~5점, 문제 3~6개씩, 고르는 개수 3~4",
      when: "배점이 낮은 문제의 개수가 둘 이상 되고 모든 개수가 되지는 않는다. 경계의 값이 실제로 나오는 합이라 답을 가른다. 같은 셈을 쓰는 다른 유형(평행선 위의 점으로 만드는 삼각형 · 교사가 더 많게 뽑기)과 수까지 같은 조건은 쓰지 않는다(검토 90 · 91 · 96).",
      branch: "이하 / 이상 / 이상 이하",
      load: "문제 12개 이하",
      each: () => spread(SNACKS, "score-sum-of-chosen-problems"),
      twin: (form, a, k, b, m, r, lo, hi) =>
        `${form}:${a},${k},${b},${m},${r}:${snackXs(form, a, k, b, m, r, lo, hi).join(",")}`,
      same: (form, a, k, b, m, r, lo, hi) => [
        `snack:${form}:${a},${k},${b},${m},${r},${lo},${hi}`,
      ],
      count: 10,
    }),
    make(
      form: number,
      a: number,
      k: number,
      b: number,
      m: number,
      r: number,
      lo: number,
      hi: number,
    ) {
      const xs = snackXs(form, a, k, b, m, r, lo, hi);
      const terms = xs.map((x) => C(k, x) * C(m, r - x));
      const v = terms.reduce((s, t) => s + t, 0);
      const d = b - a;
      const total = `${a === 1 ? "" : a}x+${b}(${r}-x)=${b * r}-${d === 1 ? "" : d}x`;
      const cond =
        form === 0
          ? `$${b * r}-${d === 1 ? "" : d}x\\le ${hi}$에서 $${d === 1 ? "" : d}x\\ge ${b * r - hi}$`
          : form === 1
            ? `$${b * r}-${d === 1 ? "" : d}x\\ge ${lo}$에서 $${d === 1 ? "" : d}x\\le ${b * r - lo}$`
            : `$${lo}\\le ${b * r}-${d === 1 ? "" : d}x\\le ${hi}$에서 $${b * r - hi}\\le ${d === 1 ? "" : d}x\\le ${b * r - lo}$`;
      const pickT = (x: number) =>
        `${x === 0 ? "" : `${cT(k, x)}`}${x === 0 || x === r ? "" : "\\times "}${x === r ? "" : cT(m, r - x)}`;
      const ofX = xs
        .map((x, i) => `$x=${x}$이면 $${pickT(x)}=${terms[i]}$가지`)
        .join(", ");
      return {
        branch: ["이하", "이상", "이상 이하"][form],
        form,
        slots:
          form === 2
            ? [a, k, b, m, r, lo, hi]
            : [a, k, b, m, r, form === 0 ? hi : lo],
        answer: `$${v}$`,
        steps: [
          `배점이 $${a}$점인 문제를 $x$개 고르면 $${b}$점인 문제는 $${r}-x$개이고, 배점의 합은 $${total}$(점)이다.`,
          `${cond}이다. 또 고르는 개수는 $0\\le x\\le ${k}$, $0\\le ${r}-x\\le ${m}$이어야 하므로 이를 함께 만족시키는 정수 $x$는 ${xs.map((x) => `$${x}$`).join(", ")}이다.`,
          `같은 배점의 문제끼리도 고르는 차례를 생각하지 않으므로 ${ofX}이다.`,
          `따라서 구하는 경우의 수는 $${terms.length > 1 ? `${terms.join("+")}=` : ""}${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const [a, k, b, m, r, x, y] = slots.map(int);
      need(k + m <= 12 && r <= k + m, "조건이 알맞지 않습니다.");
      const items = [...range(1, k).map(() => a), ...range(1, m).map(() => b)];
      const all = picks(range(0, k + m - 1), r);
      const sum = (t: number[]) => t.reduce((s, i) => s + items[i], 0);
      const ok = (z: number) =>
        form === 0 ? z <= x : form === 1 ? z >= x : x <= z && z <= y;
      const good = all.filter((t) => ok(sum(t)));
      // 배점이 낮은 문제를 가장 적게 고른 경우의 수
      const least = Math.min(...good.map((t) => t.filter((i) => i < k).length));
      return res(good.length, [
        count(good, (t) => t.filter((i) => i < k).length === least),
      ]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "at-least-one-girl-backward",
    format: "서술형",
    // 검토의 총괄 결정으로 심화하에 둔다.
    difficulty: "심화하",
    title: "적어도 한 명이 뽑히는 경우의 수로 사람 수 구하기",
    ability: "reasoning",
    plan: "전체에서 여학생이 없는 경우를 빼어 남학생 수에 관한 식을 세우고, 다항식을 정리해 이차방정식을 풀어 자연수인 근을 고른다.",
    why: "«적어도 한 명»을 전체에서 빼는 셈으로 바꾸는 조합의 판단, 두 조합의 수의 차를 전개해 정리하는 다항식의 계산, 이차방정식의 근 가운데 자연수를 고르는 판단이 차례로 든다.",
    concepts: [2, 1],
    pre: [QUAD_FACTOR, POLY_EXPAND, COMBINATION],
    prompt: `남학생 몇 명과 여학생 $@$명으로 이루어진 모임에서 $3$명을 뽑을 때, 여학생이 적어도 한 명 뽑히는 경우의 수가 $@$이다. 이 모임의 남학생은 몇 명인지 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "여학생 2~4명, 남학생 4~12명",
      when: "남학생이 여학생보다 많다.",
      branch: "여학생 두 명 / 세 명 / 네 명",
      load: "16명 이하",
      each: () =>
        spread(
          [2, 3, 4].flatMap((g) =>
            span(4, 12)
              .filter((n) => n > g)
              .map((n) => [g, n] as [number, number]),
          ),
          "at-least-one-girl-backward",
        ),
      twin: (g, n) => `${g}:${n}`,
      same: (g, n) => [`girl3:${g}:${n}`],
      count: 10,
    }),
    make(g: number, n: number) {
      const V = C(n + g, 3) - C(n, 3);
      // 6V = (n+g)(n+g-1)(n+g-2) - n(n-1)(n-2) = A n^2 + B n + D
      const A = 3 * g;
      const B = 3 * g * g - 6 * g;
      const D = g * g * g - 3 * g * g + 2 * g;
      const k = gcd3(A, B, D - 6 * V);
      const [qa, qb, qd] = [A / k, B / k, (D - 6 * V) / k];
      // qa n^2 + qb n + qd = (n - n0)(qa n + e)
      const e = -qd / n;
      const poly = (x: number, y: number, z: number) =>
        `${x === 1 ? "" : x}n^{2}${y === 0 ? "" : `${y > 0 ? "+" : "-"}${Math.abs(y) === 1 ? "" : Math.abs(y)}n`}${z === 0 ? "" : `${z > 0 ? "+" : "-"}${Math.abs(z)}`}`;
      const lhs = poly(A, B, D);
      const factor = `(n-${n})(${qa === 1 ? "" : qa}n+${e})`;
      return {
        branch: ["여학생 두 명", "여학생 세 명", "여학생 네 명"][g - 2],
        slots: [g, V],
        answer: `$${n}$`,
        steps: [
          `여학생이 적어도 한 명 뽑히는 경우에는 여학생이 한 명, 두 명${g >= 3 ? ", 세 명" : ""} 뽑히는 경우가 모두 들어 있으므로, 남학생만 뽑히는 경우를 전체에서 빼면 한 번에 셀 수 있다.`,
          row(
            `남학생을 $n$명이라 하면 모두 $n+${g}$명이다. 여학생이 적어도 한 명 뽑히는 경우는 $3$명을 뽑는 모든 경우에서 남학생만 뽑히는 경우를 뺀 것이므로 $${cT(`n+${g}`, 3)}-${cT("n", 3)}=${V}$이다.`,
            `전체에서 남학생만 뽑는 경우를 빼야 함은 밝혔으나 식을 세우지 못했거나, 식을 세웠으나 까닭을 밝히지 않았다.`,
            [
              // 여학생이 두 명이면 세 명이 뽑히는 경우가 없다(검토 228 · 231 · 233 · 235).
              // 재검토 188 ~ 197: 모임 전체를 문자로 둔 식은 맞는 식이다 — 다른 풀이에 넣는다.
              `뽑힌 여학생의 수로 나누어 ${g >= 3 ? "한 명 · 두 명 · 세 명" : "한 명 · 두 명"}인 경우를 더하면 $${g}\\times ${cT("n", 2)}+${cT(g, 2)}\\times n${g >= 3 ? `+${cT(g, 3)}` : ""}=${V}$이다. 모임 전체를 $m$명이라 하면 남학생은 $m-${g}$명이므로 $${cT("m", 3)}-${cT(`m-${g}`, 3)}=${V}$로 세워도 된다.`,
              V,
            ],
            // 재검토 188 ~ 197(총괄 결정): 정한 문자와 세운 식이 어긋난 것을 이 기준의 오류로 둔다. 답은 n-g 로 끝난다.
            [
              `모임 전체를 $n$명이라 해 놓고 식은 남학생이 $n$명일 때의 식 $${cT(`n+${g}`, 3)}-${cT("n", 3)}=${V}$로 세워, 구한 $n=${n}$에서 여학생 수 $${g}$를 빼어 남학생을 $${n - g}$명이라 답했다.`,
              `C(n+${g},3)-C(n,3) · n-${g}`,
            ],
            V,
          ),
          row(
            `$\\dfrac{(n+${g})(n+${g - 1})${g === 2 ? "n" : `(n+${g - 2})`}}{6}-\\dfrac{n(n-1)(n-2)}{6}=${V}$에서 양변에 $6$을 곱해 전개하면 $${lhs}=${6 * V}$이다. 이를 정리하면 $${poly(qa, qb, qd)}=0$, $${factor}=0$이고, $n$은 자연수이므로 $n=${n}$이다.`,
            `식을 정리해 이차방정식을 세웠으나 풀지 못했거나, 근 가운데 자연수가 아닌 것을 버리지 않았다.`,
            [
              `$n$에 자연수를 차례로 넣으면 $${cT(`n+${g}`, 3)}-${cT("n", 3)}$의 값은 $n$이 커질수록 커지고, $n=${n}$일 때 $${cT(n + g, 3)}-${cT(n, 3)}=${C(n + g, 3)}-${C(n, 3)}=${V}$이므로 $n=${n}$이다. 모임 전체를 $m$명으로 둔 식이면 같은 방법으로 $m=${n + g}$을 얻고, 여기서 여학생 수 $${g}$를 빼어 남학생 수 $${n}$으로 답해야 한다.`,
              n,
            ],
            // 재검토 188 ~ 197: 모임 전체를 문자로 둔 식을 풀어 그 값을 남학생 수로 답한 것(답 n+g).
            [
              `모임 전체를 $m$명으로 두어 $${cT("m", 3)}-${cT(`m-${g}`, 3)}=${V}$을 풀고, 얻은 $m=${n + g}$을 남학생 수로 답했다.`,
              n + g,
            ],
            n,
          ),
          `$n=${n}$이면 $${n + g}$명에서 $3$명을 뽑는 $${cEq(n + g, 3)}$가지 가운데 남학생만 뽑는 것이 $${cEq(n, 3)}$가지이므로, 여학생이 적어도 한 명 뽑히는 경우는 $${C(n + g, 3)}-${C(n, 3)}=${V}$가지로 주어진 조건과 맞는다.`,
          `따라서 남학생은 $${n}$명이다.`,
        ],
      };
    },
    check([s, t]) {
      fresh();
      const [g, V] = [int(s), int(t)];
      need(g >= 2 && g <= 4, "조건이 알맞지 않습니다.");
      const ok = range(1, 14).filter(
        (n) =>
          count(picks(range(1, n + g), 3), (p) => p.some((x) => x > n)) === V,
      );
      need(ok.length === 1, "남학생의 수가 하나로 정해지지 않습니다.");
      return res(ok[0], [V], [ok[0]]);
    },
  }),

  /* ── 심화하 ── */
  spec({
    key: "fix-a-wrong-count",
    format: "서술형",
    difficulty: "심화하",
    title: "잘못 센 풀이를 찾아 바르게 세기",
    ability: "reasoning",
    plan: "주어진 풀이가 어떤 고르기를 여러 번 세었는지, 또는 조건에 맞지 않는 고르기를 세었는지 실제 경우로 밝혀 그 개수를 구하고, 조건에 맞는 고르기를 한 번씩만 세는 방법으로 다시 구한다.",
    why: "«먼저 하나를 뽑는다»나 «아무것이나 고른다»는 셈이 어느 고르기를 몇 번 세는지 따지는 판단과, 그 고르기를 빠짐없이 한 번씩 세는 경우 나누기가 함께 든다.",
    concepts: [2, 5],
    pre: [SUM_RULE, PRODUCT_RULE, COLLINEAR],
    prompt: [
      `남학생 $@$명과 여학생 $@$명 가운데에서 $3$명을 뽑을 때, 여학생이 적어도 한 명 뽑히는 경우의 수를 A는 다음과 같이 구했다.\n\n«여학생 가운데 한 명을 먼저 뽑는 경우가 $@$가지이고, 나머지 $@$명 가운데에서 $2$명을 뽑는 경우가 $@$가지이므로 구하는 경우의 수는 $@\\times @=@$이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 경우의 수를 바르게 구하시오.`,
      // 검토 167 · 170 · 173: 세 점 이상을 지나는 직선이 그 직선뿐임을 밝힌다(공개한 points-with-one-collinear-row 와 같은 말).
      `평면 위에 서로 다른 점 $@$개가 있고, 이 가운데 $@$개는 한 직선 위에 있다. 세 점 이상을 지나는 직선은 이 직선뿐일 때, 이 점들 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수를 A는 다음과 같이 구했다.\n\n«점 $@$개 가운데 세 점을 고르면 삼각형이 하나 정해지므로 삼각형의 개수는 ${"$"}{}_{@}\\mathrm{C}_{3}=@${"$"}이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 삼각형의 개수를 바르게 구하시오.`,
      `서로 평행한 직선 $@$개와, 이 직선들과 만나며 서로 평행한 직선 $@$개가 있다. 이 직선들로 만들어지는 평행사변형의 개수를 A는 다음과 같이 구했다.\n\n«직선 $@$개 가운데 네 개를 고르면 평행사변형이 하나 정해지므로 평행사변형의 개수는 ${"$"}{}_{@}\\mathrm{C}_{4}=@${"$"}이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 평행사변형의 개수를 바르게 구하시오.`,
    ],
    args: [],
    more: more<[number, number, number]>({
      domain:
        "남학생 4~8 · 여학생 3~5, 점 7~12(한 직선 위 4~9, 밖 3 이상), 평행선 3~9씩(합 12 이하)",
      when: "여학생이 셋 이상이라 «세 번 세어진 것»이 있다. 한 직선 위의 점이 넷 이상이다. 바르게 센 값의 셈이 공개 · 늘린 문항과 수까지 같은 조건은 쓰지 않는다(검토 165 · 166 · 171 · 172 · 174 — 시험이 지킨다).",
      branch:
        "먼저 한 명을 뽑아 여러 번 셈 / 한 직선 위의 세 점 / 같은 방향의 직선 셋 이상",
      load: "고르는 경우 495가지 이하",
      each: () =>
        spread(
          [
            ...grid2(span(4, 8), span(3, 5)).map(
              ([n, g]) => [0, n, g] as [number, number, number],
            ),
            // 재검토 203: 한 직선 위 7 ~ 9 를 열었다 — 4 ~ 6 의 남은 수는 모두 다른 문항과 셈이 같거나 맞바꾼 것이었다.
            ...grid2(span(7, 12), span(4, 9))
              .filter(([n, k]) => n - k >= 3)
              .map(([n, k]) => [1, n, k] as [number, number, number]),
            ...grid2(span(3, 9), span(3, 9))
              .filter(([p, q]) => p <= q && p + q <= 12)
              .map(([p, q]) => [2, p, q] as [number, number, number]),
          ],
          "fix-a-wrong-count",
        ),
      // 재검토 203: 한 직선 위의 점이 5개이면 5C3 = 5C2 라 세 점 대신 두 점을 고르는 수를 빼도 정답이 된다.
      // 직선 위와 밖의 점이 같은 수이면(12개 가운데 6개) 둘을 맞바꿔 읽어도 같은 값이다.
      test: (form, a, b) =>
        form === 1 &&
        ((C(b, 2) === C(b, 3) && "두 점을 고르는 수를 빼도 같음") ||
          (a === 2 * b && "직선 위와 밖의 점을 맞바꿔도 같음")),
      twin: (form, a, b) => `${form}:${a}:${b}`,
      // 바르게 센 값의 셈은 공개 유형(club-at-least-one · points-with-one-collinear-row ·
      // parallelograms-from-two-line-families)과 같지만 그 열쇠는 달지 않는다 — 둘째 묶음이 먼저 열쇠를 잡아
      // 앞 묶음의 늘린 문항 넷이 빠졌다(보고서 §14.4). 이 유형의 판단은 «틀린 풀이가 무엇을 몇 번 셌나»이다.
      same: (form, a, b) => [`fixw:${form}:${a}:${b}`],
      count: 10,
    }),
    make(form: number, a: number, b: number) {
      if (form === 0) {
        const [n, g] = [a, b];
        const rest = C(n + g - 1, 2);
        const W = g * rest;
        const N1 = g * C(n, 2);
        const N2 = C(g, 2) * n;
        const N3 = C(g, 3);
        const many = N2 + N3;
        const v = C(n + g, 3) - C(n, 3);
        return {
          branch: "먼저 한 명을 뽑아 여러 번 셈",
          form,
          slots: [n, g, g, n + g - 1, rest, g, rest, W],
          answer: `$${v}$`,
          steps: [
            `A의 풀이는 «먼저 뽑은 여학생»과 «나머지 두 명»을 구별하므로, 같은 세 명이라도 먼저 뽑은 여학생이 다르면 다른 것으로 센다.`,
            // 검토 165 ~ 174: 묻지 않은 «잘못 센 개수»를 만점의 조건에서 뺐다. 잘못된 점은 어떤 뽑기가 몇 번 세어지는지이다.
            // 재검토 205 · 208 · 211: 발문은 «잘못된 점»만 묻는다 — 몇 번 세어지는지는 만점의 조건에서 뺐다.
            row(
              `여학생이 $2$명 이상 뽑힌 경우가 잘못 세어졌다. 같은 세 명이라도 뽑힌 여학생 가운데 누구를 먼저 뽑았느냐에 따라 여러 번 세어진다.`,
              `같은 뽑기가 여러 번 세어진다고 밝혔으나 여학생이 $2$명 이상 뽑힌 경우가 그렇다는 것을 밝히지 않았다.`,
              [
                `예를 들어 여학생 두 명과 남학생 한 명을 뽑는 한 가지 뽑기는 A의 풀이에서 두 여학생 가운데 누구를 먼저 뽑았느냐에 따라 두 번 나오고, 여학생 세 명을 뽑는 한 가지 뽑기는 세 번 나온다.`,
                "두 번 · 세 번",
              ],
              [
                `여학생이 두 명 뽑힌 경우만 두 번 세어졌다고 보아, 여학생 세 명이 뽑힌 경우도 여러 번 세어진다는 것을 놓쳤다.`,
                "두 번 · 한 번",
              ],
              "두 번 · 세 번",
            ),
            row(
              `바르게 세려면 $3$명을 뽑는 모든 경우에서 남학생만 뽑는 경우를 빼면 되므로 $${cT(n + g, 3)}-${cT(n, 3)}=${C(n + g, 3)}-${C(n, 3)}=${v}$이다.`,
              `바른 방법을 세웠으나 계산이 틀렸거나, 답은 맞으나 방법을 밝히지 않았다.`,
              [
                `뽑힌 여학생이 한 명, 두 명, 세 명인 경우로 나누면 $${g}\\times ${cT(n, 2)}+${cT(g, 2)}\\times ${n}+${cT(g, 3)}=${N1}+${N2}+${N3}=${v}$이다.`,
                v,
              ],
              [
                `여러 번 세어진 경우 $${N2}+${N3}=${many}$가지를 한 번씩만 빼어 $${W}-${many}=${W - many}$로 구했다.`,
                W - many,
              ],
              v,
            ),
            `이때 A의 값 $${W}$는 여학생이 한 명인 $${N1}$가지를 한 번, 두 명인 $${N2}$가지를 두 번, 세 명인 $${N3}$가지를 세 번 더한 $${N1}+${2 * N2}+${3 * N3}=${W}$와 같다.`,
            `따라서 여학생이 적어도 한 명 뽑히는 경우의 수는 $${v}$이다.`,
          ],
        };
      }
      if (form === 1) {
        const [n, k] = [a, b];
        const W = C(n, 3);
        const bad = C(k, 3);
        const v = W - bad;
        const off = n - k;
        return {
          branch: "한 직선 위의 세 점",
          form,
          slots: [n, k, n, n, W],
          answer: `$${v}$`,
          steps: [
            `세 점이 한 직선 위에 있으면 그 세 점을 이어도 삼각형이 되지 않는다.`,
            row(
              `A는 한 직선 위에 있는 $${k}$개의 점 가운데 세 점을 고른 경우까지 삼각형으로 세었다. 이런 세 점은 한 직선 위에 있어 삼각형이 되지 않는다.`,
              // 재검토 203 · 206 · 209: «잘못되었다»는 발문이 이미 알려 준 말이다.
              `세 점을 고른 것 가운데 삼각형이 되지 않는 것이 있다고는 했으나 어떤 것인지 밝히지 않았다.`,
              [
                `예를 들어 한 직선 위의 점 가운데 세 점을 고르면 그 세 점은 선분 위에 늘어설 뿐 삼각형이 되지 않는데, A는 이것도 하나로 세었다.`,
                "한 직선 위의 세 점",
              ],
              [
                `한 직선 위의 점을 하나라도 쓴 고르기는 모두 삼각형이 되지 않는다고 보았다.`,
                "한 직선 위의 점 하나 이상",
              ],
              "한 직선 위의 세 점",
            ),
            row(
              `그러므로 A가 센 $${W}$가지에서 한 직선 위의 $${k}$개 가운데 세 점을 고르는 $${cEq(k, 3)}$가지를 빼면 삼각형의 개수는 $${W}-${bad}=${v}$이다.`,
              `잘못 센 것을 빼야 함은 밝혔으나 그 개수나 계산이 틀렸다.`,
              [
                `한 직선 위의 점을 몇 개 쓰는지로 나누면, 쓰지 않는 것 $${off >= 3 ? cT(off, 3) : "0"}$, 한 개 $${k}\\times ${cT(off, 2)}$, 두 개 $${cT(k, 2)}\\times ${off}$이므로 $${cOr0(off, 3)}+${k * C(off, 2)}+${C(k, 2) * off}=${v}$이다.`,
                v,
              ],
              // 재검토 203 · 206 · 209: «쓰지 않는 삼각형만 셈»은 기준 1 의 오류(점을 하나라도 쓰면 안 됨)를 이어 간 답이라
              // 한 번의 실수가 두 기준에 적혔다. 세 점 대신 두 점을 고르는 수를 뺀 것으로 바꾸었다.
              [
                `한 직선 위의 $${k}$개 가운데 세 점이 아니라 두 점을 고르는 $${cEq(k, 2)}$가지를 빼어 $${W}-${C(k, 2)}=${W - C(k, 2)}$로 구했다.`,
                W - C(k, 2),
              ],
              v,
            ),
            `한 직선 위에 있지 않은 세 점은 언제나 삼각형을 이루고, 고른 세 점이 다르면 삼각형도 다르다.`,
            `따라서 삼각형의 개수는 $${v}$이다.`,
          ],
        };
      }
      const [p, q] = [a, b];
      const W = C(p + q, 4);
      const v = C(p, 2) * C(q, 2);
      const bad = W - v;
      const parts = [cOr0(p, 4), C(p, 3) * q, cOr0(q, 4), C(q, 3) * p];
      // 재검토 204 · 207 · 210 · 212: 다른 풀이의 문장을 끊어 «무엇을 빼는지»와 «그 개수»를 따로 적었다.
      const partsT = [
        ...(p >= 4 ? [`처음 방향에서 네 개를 고르면 $${cT(p, 4)}$가지`] : []),
        `처음 방향에서 세 개와 다른 방향에서 한 개를 고르면 $${cT(p, 3)}\\times ${q}$가지`,
        ...(q >= 4 ? [`다른 방향에서 네 개를 고르면 $${cT(q, 4)}$가지`] : []),
        `다른 방향에서 세 개와 처음 방향에서 한 개를 고르면 $${cT(q, 3)}\\times ${p}$가지`,
      ].join(", ");
      return {
        branch: "같은 방향의 직선 셋 이상",
        form,
        slots: [p, q, p + q, p + q, W],
        answer: `$${v}$`,
        steps: [
          `평행사변형은 서로 평행한 두 쌍의 변으로 둘러싸이므로, 한 방향에서 두 직선, 다른 방향에서 두 직선을 골라야 하나 정해진다.`,
          row(
            `A는 같은 방향의 직선을 $3$개 이상 고른 경우까지 세었다. 이런 네 직선은 서로 평행한 두 쌍의 변을 이루지 않아 평행사변형을 만들지 않는다.`,
            `네 직선을 고른 것 가운데 평행사변형이 되지 않는 것이 있다고는 했으나 어떤 것인지 밝히지 않았다.`,
            [
              `예를 들어 처음 방향에서 세 직선, 다른 방향에서 한 직선을 고르면 평행사변형이 생기지 않는데, A는 이것도 하나로 세었다.`,
              "같은 방향의 직선 셋 이상",
            ],
            [
              `어느 한 방향에서 네 직선을 고른 경우만 평행사변형이 되지 않는다고 보았다.`,
              "한 방향의 직선 넷",
            ],
            "같은 방향의 직선 셋 이상",
          ),
          row(
            `바르게 세면 처음 방향에서 두 직선을 고르는 $${cEq(p, 2)}$가지와 다른 방향에서 두 직선을 고르는 $${cEq(q, 2)}$가지를 곱해 $${C(p, 2)}\\times ${C(q, 2)}=${v}$이다.`,
            `방향마다 두 직선을 골라야 함은 밝혔으나 계산이 틀렸다.`,
            [
              `A의 값에서 같은 방향의 직선을 셋 이상 고른 경우를 뺀다. ${partsT}이므로 모두 $${parts.filter((x) => x > 0).join("+")}=${bad}$가지이고, $${W}-${bad}=${v}$이다.`,
              v,
            ],
            [
              `두 방향의 고르기를 곱하지 않고 더해 $${C(p, 2)}+${C(q, 2)}=${C(p, 2) + C(q, 2)}$로 구했다.`,
              C(p, 2) + C(q, 2),
            ],
            v,
          ),
          `이때 A의 값 $${W}$에는 평행사변형이 되는 $${v}$가지 말고도 같은 방향의 직선을 셋 이상 고른 $${bad}$가지가 들어 있다. 고른 네 직선이 다르면 평행사변형도 다르므로 같은 평행사변형을 두 번 세지 않는다.`,
          `따라서 평행사변형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const xs = slots.map(int);
      if (form === 0) {
        const [n, g, g2, rest, c2, g3, c3, W] = xs;
        need(
          n <= 10 && g <= 6 && g2 === g && g3 === g && rest === n + g - 1,
          "풀이의 수가 발문과 맞지 않습니다.",
        );
        const people = range(1, n + g); // n보다 큰 번호가 여학생
        const girl = (x: number) => x > n;
        // A의 셈: (먼저 뽑은 여학생, 나머지 두 명)
        let byA = 0;
        for (const x of people.filter(girl))
          byA += picks(
            people.filter((y) => y !== x),
            2,
          ).length;
        need(
          c2 === picks(range(1, rest), 2).length && c3 === c2 && W === byA,
          "A의 계산이 발문과 맞지 않습니다.",
        );
        const all = picks(people, 3);
        const ok = all.filter((t) => t.some(girl));
        // A가 한 뽑기를 몇 번 세는가: 그 뽑기의 여학생 가운데 누구를 먼저 뽑았느냐의 수. 두 번 이상 세어지는 뽑기의
        // 여학생 수 가운데 가장 작은 것(«여학생이 2명 이상») — 재검토 205 · 208 · 211 뒤 만점 글에 횟수가 없다.
        const times = [...new Set(ok.map((t) => t.filter(girl).length))]
          .filter((x) => x > 1)
          .sort((x, y) => x - y);
        return res(ok.length, [times[0]!], [ok.length]);
      }
      if (form === 1) {
        const [n, k, n2, n3, W] = xs;
        need(
          n <= 14 &&
            k >= 3 &&
            k < n &&
            n2 === n &&
            n3 === n &&
            W === picks(range(1, n), 3).length,
          "A의 계산이 발문과 맞지 않습니다.",
        );
        // 1부터 k까지가 한 직선 위의 점이고, 그 밖의 세 점은 한 직선 위에 있지 않다.
        const all = picks(range(1, n), 3);
        const bad = all.filter((t) => t.every((x) => x <= k));
        // 삼각형이 되지 않는 고르기에 쓰인 점의 수(한 직선 위의 점)
        return res(
          all.length - bad.length,
          [new Set(bad.flat()).size],
          [all.length - bad.length],
        );
      }
      const [p, q, s1, s2, W] = xs;
      need(
        p + q <= 12 &&
          s1 === p + q &&
          s2 === p + q &&
          W === picks(range(1, p + q), 4).length,
        "A의 계산이 발문과 맞지 않습니다.",
      );
      // 1부터 p까지가 처음 방향, 나머지가 다른 방향의 직선
      const all = picks(range(1, p + q), 4);
      const good = count(all, (t) => t.filter((x) => x <= p).length === 2);
      // 평행사변형이 되지 않는 고르기에서 한 방향의 직선이 가장 적게 든 수
      const fewest = Math.min(
        ...all
          .map((t) => t.filter((x) => x <= p).length)
          .filter((c) => c !== 2)
          .map((c) => Math.max(c, 4 - c)),
      );
      return res(good, [fewest], [good]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "pascal-rule-chain-sum",
    format: "객관식",
    difficulty: "응용",
    title: "조합의 수의 성질을 거듭 써서 합 구하기",
    ability: "calculation",
    plan: "${}_{n}\\mathrm{C}_{r}={}_{n-1}\\mathrm{C}_{r-1}+{}_{n-1}\\mathrm{C}_{r}$를 거꾸로 써서 앞의 두 항을 하나로 합치기를 되풀이하고, 처음 항이 빠진 합이면 빠진 항들의 합을 같은 방법으로 구해 뺀다.",
    why: "조합의 수의 성질을 한 번 쓰는 것이 아니라 첫 항을 같은 꼴로 바꾸어 이어 붙이는 판단과, 빠진 앞부분을 다시 묶어 빼는 판단이 든다.",
    concepts: [3],
    pre: [COMBINATION],
    // 두 갈래가 한 발문 틀을 쓴다(틀이 둘이면 앞 틀이 뒤 틀의 발문도 읽는다). 검산이 r 의 차례로 갈래를 가린다.
    prompt: `${"$"}{}_{@}\\mathrm{C}_{@}+{}_{@}\\mathrm{C}_{@}+{}_{@}\\mathrm{C}_{@}+\\cdots+{}_{@}\\mathrm{C}_{@}${"$"}의 값은?`,
    args: [],
    more: more<[number, number, number, number, At]>({
      domain: "${}_{n}C_{r}$ 의 r 2~4, n 14 이하",
      when: "항이 넷 이상이다.",
      branch: "첫 항이 1인 합 / 첫 항이 1이 아닌 합 / r 도 늘어나는 합",
      load: "n 14 이하",
      each: () =>
        withAt(
          [
            ...grid2([2, 3, 4], span(7, 14)).map(
              ([r, n]) => [0, r, r, n] as [number, number, number, number],
            ),
            ...grid2([2, 3], span(9, 14)).flatMap(([r, n]) =>
              [r + 2, r + 3].map(
                (a) => [0, r, a, n] as [number, number, number, number],
              ),
            ),
            // 검토 66 · 70(끝 항이 둘 다 8 이라 답이 같았다)의 항을 늘리려고 k 를 7 까지 넓혔다.
            ...grid2([2, 3, 4], [4, 5, 6, 7]).map(
              ([m, k]) => [1, m, 0, k] as [number, number, number, number],
            ),
          ],
          "pascal-rule-chain-sum",
        ) as [number, number, number, number, At][],
      twin: (form, r, a, n) => `${form}:${r}:${a}:${n}`,
      same: (form, r, a, n) => [`pascal:${form}:${r}:${a}:${n}`],
      count: 10,
    }),
    make(form: number, r: number, a: number, n: number, at: At) {
      if (form === 1) {
        // m C 0 + (m+1) C 1 + ... + (m+k) C k = (m+k+1) C k
        const [m, k] = [r, n];
        const v = C(m + k + 1, k);
        const slips: [number, string][] = [
          [
            C(m + k, k),
            `마지막 항까지 합치고 $n$을 하나 덜 늘려 $${cT(m + k, k)}=${C(m + k, k)}$로 구했다.`,
          ],
          [
            C(m + k + 1, k + 1),
            `$r$까지 하나 늘려 $${cT(m + k + 1, k + 1)}=${C(m + k + 1, k + 1)}$로 구했다.`,
          ],
          [
            C(m + k + 1, k) - 1,
            `첫 항 $${cT(m, 0)}$을 $${cT(m + 1, 0)}$으로 바꾸지 않고 따로 빼어 $${C(m + k + 1, k)}-1=${C(m + k + 1, k) - 1}$로 구했다.`,
          ],
          [
            C(m + k + 2, k),
            `합치기를 한 번 더 해 $${cT(m + k + 2, k)}=${C(m + k + 2, k)}$로 구했다.`,
          ],
          [
            C(m + k + 2, k + 1),
            `$n$과 $r$을 모두 하나씩 더 늘려 $${cT(m + k + 2, k + 1)}=${C(m + k + 2, k + 1)}$로 구했다.`,
          ],
          [
            C(m + k, k) + C(m + k, k - 1) - 1,
            `마지막 두 항만 합쳐 $${cT(m + k, k)}+${cT(m + k, k - 1)}-1=${C(m + k, k) + C(m + k, k - 1) - 1}$로 구했다.`,
          ],
          [
            C(m + k + 1, k - 1),
            `$r$을 하나 줄여 $${cT(m + k + 1, k - 1)}=${C(m + k + 1, k - 1)}$로 구했다.`,
          ],
        ];
        return {
          branch: "r 도 늘어나는 합",
          slots: [m, 0, m + 1, 1, m + 2, 2, m + k, k],
          answer: `$${v}$`,
          steps: [
            RULE_LINE,
            `첫 항 $${cT(m, 0)}=1$을 같은 값의 $${cT(m + 1, 0)}$으로 바꾸면 $${cT(m + 1, 0)}+${cT(m + 1, 1)}=${cT(m + 2, 1)}$이다.`,
            `이어서 $${cT(m + 2, 1)}+${cT(m + 2, 2)}=${cT(m + 3, 2)}$, $\\cdots$와 같이 앞의 두 항을 차례로 합치면 마지막에 $${cT(m + k, k - 1)}+${cT(m + k, k)}=${cT(m + k + 1, k)}$이 된다.`,
            `따라서 구하는 값은 $${cEq(m + k + 1, k)}$이다.`,
          ],
          wrong: placed(v, strict(v, slips), at),
        };
      }
      // r C r? : a C r + (a+1) C r + ... + n C r = (n+1) C (r+1) - a C (r+1)
      const v = C(n + 1, r + 1) - (a > r ? C(a, r + 1) : 0);
      const head = a > r ? C(a, r + 1) : 0;
      const missing = range(r, a - 1)
        .map((j) => cT(j, r))
        .join("+");
      const slips: [number, string][] = [
        [
          C(n, r + 1) - (a > r ? cOr0(a - 1, r + 1) : 0),
          `$n$을 하나 덜 늘려 $${cT(n, r + 1)}${a > r ? `-${cT(a - 1, r + 1)}` : ""}=${C(n, r + 1) - (a > r ? cOr0(a - 1, r + 1) : 0)}$로 구했다.`,
        ],
        [
          C(n + 1, r) - (a > r ? C(a, r) : 0),
          `$r$을 늘리지 않아 $${cT(n + 1, r)}${a > r ? `-${cT(a, r)}` : ""}=${C(n + 1, r) - (a > r ? C(a, r) : 0)}$로 구했다.`,
        ],
        ...(a > r
          ? ([
              [
                C(n + 1, r + 1),
                `빠진 앞의 항 $${cT(r, r)}$부터 $${cT(a - 1, r)}$까지를 빼지 않아 $${cT(n + 1, r + 1)}=${C(n + 1, r + 1)}$로 구했다.`,
              ],
              [
                C(n + 1, r + 1) - C(a + 1, r + 1),
                `빠진 항의 합을 $${cT(a + 1, r + 1)}$로 보아 $${C(n + 1, r + 1)}-${C(a + 1, r + 1)}=${C(n + 1, r + 1) - C(a + 1, r + 1)}$로 구했다.`,
              ],
              [
                C(n + 1, r + 1) - cOr0(a - 1, r + 1),
                `빠진 항의 합을 $${cT(a - 1, r + 1)}$로 보아 $${C(n + 1, r + 1)}-${cOr0(a - 1, r + 1)}=${C(n + 1, r + 1) - cOr0(a - 1, r + 1)}$로 구했다.`,
              ],
              [
                C(n + 2, r + 1) - C(a, r + 1),
                `합치기를 한 번 더 해 $${cT(n + 2, r + 1)}-${cT(a, r + 1)}=${C(n + 2, r + 1) - C(a, r + 1)}$로 구했다.`,
              ],
            ] as [number, string][])
          : ([
              [
                C(n + 1, r + 1) - 1,
                `첫 항 $${cT(r, r)}$을 $${cT(r + 1, r + 1)}$로 바꾸지 않고 따로 빼어 $${C(n + 1, r + 1)}-1=${C(n + 1, r + 1) - 1}$로 구했다.`,
              ],
              [
                C(n + 2, r + 2),
                `$n$과 $r$을 모두 하나씩 더 늘려 $${cT(n + 2, r + 2)}=${C(n + 2, r + 2)}$로 구했다.`,
              ],
              [
                C(n + 2, r + 1),
                `합치기를 한 번 더 해 $n$만 하나 더 늘려 $${cT(n + 2, r + 1)}=${C(n + 2, r + 1)}$로 구했다.`,
              ],
              [
                C(n, r + 1) + C(n, r),
                `마지막 두 항만 합쳐 $${cT(n, r + 1)}+${cT(n, r)}=${C(n, r + 1) + C(n, r)}$로 구했다.`,
              ],
            ] as [number, string][])),
      ];
      return {
        branch: a > r ? "첫 항이 1이 아닌 합" : "첫 항이 1인 합",
        slots: [a, r, a + 1, r, a + 2, r, n, r],
        answer: `$${v}$`,
        steps: [
          RULE_LINE,
          // 검토 65 · 69 · 72: 빠진 앞의 항은 둘이나 셋이라 줄임표 없이 모두 적는다.
          a > r
            ? `앞에 $${missing}$를 더하면 첫 항이 $${cT(r, r)}$인 합이 된다. 첫 항 $${cT(r, r)}=1$을 $${cT(r + 1, r + 1)}$로 바꾸어 앞의 두 항을 차례로 합치면 $${missing}=${cT(a, r + 1)}$이고 $${cT(r, r)}+${cT(r + 1, r)}+\\cdots+${cT(n, r)}=${cT(n + 1, r + 1)}=${C(n + 1, r + 1)}$이다.`
            : `첫 항 $${cT(r, r)}=1$을 같은 값의 $${cT(r + 1, r + 1)}$로 바꾸면 $${cT(r + 1, r + 1)}+${cT(r + 1, r)}=${cT(r + 2, r + 1)}$이다.`,
          a > r
            ? `그러므로 구하는 합은 $${cT(n + 1, r + 1)}-${cT(a, r + 1)}=${C(n + 1, r + 1)}-${head}$이다.`
            : `이어서 $${cT(r + 2, r + 1)}+${cT(r + 2, r)}=${cT(r + 3, r + 1)}$, $\\cdots$와 같이 앞의 두 항을 차례로 합치면 마지막에 $${cT(n, r + 1)}+${cT(n, r)}=${cT(n + 1, r + 1)}$이 된다.`,
          `따라서 구하는 값은 $${a > r ? `${C(n + 1, r + 1)}-${head}=${v}` : cEq(n + 1, r + 1)}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check(slots) {
      fresh();
      const xs = slots.map(int);
      // 항마다 실제로 고르는 경우를 늘어놓아 센다.
      const ways = (n: number, r: number) => picks(range(1, n), r).length;
      const [a, r, a1, r1, a2, r2, n, r3] = xs;
      if (r === 0) {
        // n 과 r 가 함께 하나씩 늘어나는 합
        need(
          a1 === a + 1 &&
            r1 === 1 &&
            a2 === a + 2 &&
            r2 === 2 &&
            n === a + r3 &&
            r3 >= 4 &&
            n <= 14,
          "항이 차례로 늘어나지 않습니다.",
        );
        return res(
          range(0, r3).reduce((s, j) => s + ways(a + j, j), 0),
          [ways(n + 1, r3)],
        );
      }
      need(
        a1 === a + 1 &&
          a2 === a + 2 &&
          r1 === r &&
          r2 === r &&
          r3 === r &&
          n >= a + 3 &&
          n <= 14 &&
          a >= r,
        "항이 차례로 늘어나지 않습니다.",
      );
      return res(
        range(a, n).reduce((s, j) => s + ways(j, r), 0),
        [ways(n + 1, r + 1)],
      );
    },
  }),
  spec({
    key: "boys-girls-from-pair-counts",
    format: "단답형",
    difficulty: "응용",
    title: "두 명을 뽑는 경우의 수의 차로 남녀의 수를 정한 뒤 뽑기",
    ability: "reasoning",
    plan: "두 조합의 수의 차를 인수분해해 남학생과 여학생의 수의 차를 구하고, 합과 함께 연립방정식을 풀어 두 수를 정한 뒤 묻는 뽑기를 센다.",
    why: "${}_{x}\\mathrm{C}_{2}-{}_{y}\\mathrm{C}_{2}=\\dfrac{(x-y)(x+y-1)}{2}$로 인수분해해 연립이차방정식(HC10220)을 일차로 바꾸는 판단과, 정한 수로 조합의 수를 다시 쓰는 두 걸음이다.",
    concepts: [2, 1],
    pre: [SYS_FACTOR, NUM_FACTOR, PRODUCT_RULE],
    // 검토 75 · 77 · 78 · 79 · 81 · 82 · 84: «한 명씩» · «남녀가 모두»는 남녀를 바꾸어 읽어도 답이 같아, 어느 쪽이
    // 많은지 가리는 판단이 답에 드러나지 않았다. 남녀를 바꾸면 답이 바뀌는 물음으로 바꾸었다(둘째 꼴은 그대로).
    prompt: [
      `남학생과 여학생을 합하여 $@$명인 모임에서, 남학생 가운데 $2$명을 뽑는 경우의 수가 여학생 가운데 $2$명을 뽑는 경우의 수보다 $@$만큼 크다. 이 모임에서 $3$명을 뽑을 때 여학생이 적어도 한 명 뽑히는 경우의 수를 구하시오.`,
      `남학생과 여학생을 합하여 $@$명인 모임에서, 남학생 가운데 $2$명을 뽑는 경우의 수가 여학생 가운데 $2$명을 뽑는 경우의 수보다 $@$만큼 크다. 이 모임에서 남학생 $2$명과 여학생 $1$명을 뽑는 경우의 수를 구하시오.`,
      `남학생과 여학생을 합하여 $@$명인 모임에서, 남학생 가운데 $2$명을 뽑는 경우의 수가 여학생 가운데 $2$명을 뽑는 경우의 수보다 $@$만큼 크다. 이 모임에서 $3$명을 뽑을 때 남학생이 여학생보다 많이 뽑히는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, number, number]>({
      domain: "모임 7~16명, 남녀의 차 1 이상, 여학생 3명 이상",
      when: "여학생이 셋 이상이다. 남녀를 바꾸어 읽으면 답이 바뀐다. 첫째 꼴은 같은 셈(모두의 수와 남학생의 수)을 쓰는 다른 유형의 조건과 겹치지 않는다.",
      branch:
        "여학생이 적어도 한 명 / 남학생 두 명과 여학생 한 명 / 남학생이 더 많이",
      load: "16명 이하",
      each: () =>
        spread(
          [0, 1, 2].flatMap((form) =>
            grid2(span(7, 16), span(1, 8))
              .filter(([s, d]) => (s - d) % 2 === 0 && (s - d) / 2 >= 3)
              .map(([s, d]) => [form, s, d] as [number, number, number]),
          ),
          "boys-girls-from-pair-counts",
        ),
      twin: (form, s, d) => `${form}:${s}:${d}`,
      same: (form, s, d) => [`bgpair:${form}:${s}:${d}`],
      count: 10,
    }),
    make(form: number, s: number, d: number) {
      const [x, y] = [(s + d) / 2, (s - d) / 2];
      const D = (d * (s - 1)) / 2;
      const v =
        form === 0
          ? C(s, 3) - C(x, 3)
          : form === 1
            ? C(x, 2) * y
            : C(x, 3) + C(x, 2) * y;
      return {
        branch: [
          "여학생이 적어도 한 명",
          "남학생 두 명과 여학생 한 명",
          "남학생이 더 많이",
        ][form],
        form,
        slots: [s, D],
        answer: `$${v}$`,
        steps: [
          `남학생을 $x$명, 여학생을 $y$명이라 하면 $x+y=${s}$이고 $${cT("x", 2)}-${cT("y", 2)}=${D}$이다.`,
          `$${cT("x", 2)}-${cT("y", 2)}=\\dfrac{x(x-1)-y(y-1)}{2}=\\dfrac{(x^{2}-y^{2})-(x-y)}{2}=\\dfrac{(x-y)(x+y-1)}{2}$이므로 $\\dfrac{(x-y)\\times ${s - 1}}{2}=${D}$, 곧 $x-y=${d}$이다.`,
          `$x+y=${s}$와 연립하면 $x=${x}$, $y=${y}$이다.`,
          form === 0
            ? `$3$명을 뽑는 $${cEq(s, 3)}$가지에서 남학생만 $3$명 뽑는 $${cEq(x, 3)}$가지를 빼면 $${C(s, 3)}-${C(x, 3)}=${v}$이다.`
            : form === 1
              ? `남학생 $2$명을 뽑는 $${cEq(x, 2)}$가지와 여학생 $1$명을 뽑는 $${y}$가지를 곱해 $${C(x, 2)}\\times ${y}=${v}$이다.`
              : `$3$명 가운데 남학생이 여학생보다 많은 것은 남학생이 $3$명이거나 남학생 $2$명과 여학생 $1$명인 경우이다. 남학생 $3$명을 뽑는 경우는 $${cEq(x, 3)}$가지, 남학생 $2$명과 여학생 $1$명을 뽑는 경우는 $${cEq(x, 2)}$가지와 $${y}$가지를 곱해 $${C(x, 2)}\\times ${y}=${C(x, 2) * y}$가지이다. 두 경우는 동시에 일어나지 않으므로 합의 법칙에 의하여 $${C(x, 3)}+${C(x, 2) * y}=${v}$이다.`,
        ],
      };
    },
    check([a, b], form) {
      fresh();
      const [s, D] = [int(a), int(b)];
      need(s >= 4 && s <= 16, "조건이 알맞지 않습니다.");
      const two = (k: number) => picks(range(1, k), 2).length;
      const xs = range(0, s).filter((x) => two(x) - two(s - x) === D);
      need(xs.length === 1, "남학생의 수가 하나로 정해지지 않습니다.");
      const x = xs[0];
      const people = range(1, s); // x 이하가 남학생
      const boy = (p: number) => p <= x;
      const v =
        form === 0
          ? count(picks(people, 3), (t) => !t.every(boy))
          : form === 1
            ? count(picks(people, 3), (t) => t.filter(boy).length === 2)
            : count(picks(people, 3), (t) => t.filter(boy).length >= 2);
      return res(v, [x]);
    },
  }),
];
// 쓰지 않은 도구의 경고를 막는다(다음 유형이 쓴다).
void cKey;
void COMBINATION;
