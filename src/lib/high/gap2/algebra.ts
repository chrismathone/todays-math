/**
 * 고등 보강 2차 — 대수 18유형(수열 · 수열의 합 · 지수 · 귀납법). 그림이 드는 유형은 없다.
 *
 * 답을 먼저 정하고 발문을 짓는다. 시험(`gap2Algebra.test.ts`)은 발문 글자에서 수를 다시 읽어
 * 항을 하나씩 늘어놓거나(전수) 수치로 넣어 보는 다른 길로 답을 낸다.
 */
import type { Rng } from "../../elementary/types";
import {
  distractorsByValue,
  qAnswer,
  type Valued,
} from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import { eul, eun, ga, gwa } from "../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qSub,
  qTex,
  qValue,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  nz,
  pickOne,
  plusConst,
  randInt,
  withSign,
} from "../pick";
import { evalAt, linTex, mul, paren, polyTex, scale, sub, term } from "../poly";
import type { HighTypeEntry } from "../types";

const 대수 = "대수";
const SEQ = "$\\{a_{n}\\}$";
const at = (i: number | string) => `a_{${i}}`;
const sumTo = (n: number | string) => `S_{${n}}`;
const sigma = (from: number, to: number | string, body: string) =>
  `\\sum_{k=${from}}^{${to}}${body}`;

/** 거듭제곱 — 지수 1 은 안 쓰고, 음수 · 분수인 밑에는 괄호를 친다. */
function powTex(base: Q, n: number): string {
  const b =
    base.d !== 1
      ? `\\left(${qTex(base)}\\right)`
      : base.n < 0
        ? `(${base.n})`
        : String(base.n);
  if (n === 1) return base.d !== 1 ? qTex(base) : b;
  return `${b}^{${n}}`;
}
const qPow = (b: Q, n: number): Q => q(b.n ** n, b.d ** n);
/** `a+(n-1)d` 의 전개 */
const general = (a: number, d: number) => polyTex([a - d, d], "n");
/** `a` · `a+d` · `a+3d` */
const termAD = (i: number) =>
  linTex([
    [1, "a"],
    [i - 1, "d"],
  ]);

// ───────────────────────────── AL-002 두 조건으로 등차수열의 항 ─────────────────────────────

function arithTwoConditions(rng: Rng): GapBody {
  return attempt(() => {
    const d = pickOne(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const a = randInt(rng, -20, 25);
    const i = randInt(rng, 1, 6);
    const [j, k] = distinctInts(rng, 2, 12, 2, { exclude: [i] }).sort(
      (x, y) => x - y,
    ) as [number, number];
    // 한 항이 두 항의 한가운데면 같은 조건을 두 번 준 것이다.
    if (2 * i === j + k) return null;
    const m = randInt(rng, 3, 16);
    if ([i, j, k].includes(m) || 2 * m === j + k) return null;
    // a_i+a_m=a_j+a_k 이면 공차를 안 구해도 답이 나온다.
    if (i + m === j + k) return null;
    const v = (n: number) => a + (n - 1) * d;
    const W = v(j) + v(k);
    if (v(i) === 0 || W === 0 || a === 0) return null;
    const eq1 = i === 1 ? "" : `${termAD(i)}=${v(i)}`;
    const both = linTex([
      [2, "a"],
      [j + k - 2, "d"],
    ]);
    return {
      content: `등차수열 ${SEQ}에 대하여 $${at(i)}=${v(i)}$, $${at(j)}+${at(k)}=${W}$일 때, $${at(m)}$의 값을 구하시오.`,
      answer: numAnswer(v(m)),
      solution: [
        i === 1
          ? `공차를 $d$라 하면 $${at(j)}+${at(k)}=(${a}${term(j - 1, "d")})+(${a}${term(k - 1, "d")})=${2 * a}${term(j + k - 2, "d")}$`
          : `첫째항을 $a$, 공차를 $d$라 하면 $${at(i)}=${v(i)}$에서 $${eq1}$`,
        i === 1
          ? `$${2 * a}${term(j + k - 2, "d")}=${W}$이므로 $d=${d}$`
          : `$${at(j)}+${at(k)}=${W}$에서 $(${termAD(j)})+(${termAD(k)})=${W}$, 즉 $${both}=${W}$`,
        ...(i === 1 ? [] : [`두 식을 연립하여 풀면 $a=${a}$, $d=${d}$`]),
        `따라서 $${at(m)}=${a}+${m - 1}\\times ${paren(d)}=${v(m)}$`,
      ].join("\n"),
      difficulty: i === 1 ? "기본" : "응용",
      facts: { a, d, i, j, k, m },
    };
  });
}

// ───────────────────────────── AL-004 부분합 두 개 → 공비 → 합·항 ─────────────────────────────

function geomTwoSums(rng: Rng): GapBody {
  return attempt(() => {
    const p = pickOne(rng, [2, 3, 3, 3, 4, 4]);
    const r = pickOne(
      rng,
      p === 3 ? [q(2), q(3), q(-2), q(-3), q(1, 2)] : [q(2), q(3), q(1, 2)],
    );
    const geo = (n: number) => qDiv(qSub(qPow(r, n), q(1)), qSub(r, q(1)));
    const a =
      r.d === 1
        ? q(nz(rng, p === 3 ? -9 : 1, 15))
        : q(randInt(rng, 1, 6) * r.d ** (2 * p - 1));
    if (a.n > 200 || Math.abs(a.n) === 1) return null;
    const S = (n: number) => qMul(a, geo(n));
    const S1 = S(p).n;
    const S2 = S(2 * p);
    if (S(p).d !== 1 || S2.d !== 1 || Math.abs(S2.n) > 6000) return null;
    const askTerm = rng() < 0.35;
    const m = randInt(rng, p + 1, askTerm ? 2 * p + 1 : 3 * p);
    if (!askTerm && m === 2 * p) return null;
    const ans = askTerm ? qMul(a, qPow(r, m - 1)) : S(m);
    if (Math.abs(ans.n) > 9999 || ans.d > 16) return null;
    const rp = qPow(r, p);
    const frac = (n: number, lead = "a") => `\\dfrac{${lead}(r^{${n}}-1)}{r-1}`;
    const what = askTerm ? at(m) : sumTo(m);
    const cond = p % 2 === 0 ? "모든 항이 양수인" : "공비가 실수인";
    const by = `${a.n}\\times `;
    const rm = powTex(r, m);
    const calc = askTerm
      ? `${by}${powTex(r, m - 1)}`
      : r.d !== 1
        ? `${by}\\left\\{1-${rm}\\right\\}\\div \\left(1-${qTex(r)}\\right)`
        : r.n === 2
          ? `${by}(${rm}-1)`
          : r.n < 0
            ? `\\dfrac{${by}\\{${rm}-1\\}}{${r.n}-1}`
            : `\\dfrac{${by}(${rm}-1)}{${r.n}-1}`;
    return {
      content: `${cond} 등비수열 ${SEQ}의 첫째항부터 제$n$항까지의 합을 $S_{n}$이라 하자. $${sumTo(p)}=${S1}$, $${sumTo(2 * p)}=${S2.n}$일 때, $${what}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `첫째항을 $a$, 공비를 $r$이라 하면 $${sumTo(2 * p)}\\ne 2${sumTo(p)}$이므로 $r\\ne 1$이고, $${sumTo(p)}=${frac(p)}=${S1}$`,
        `$${sumTo(2 * p)}=${frac(2 * p)}=${frac(p)}\\times (r^{${p}}+1)=${S2.n}$`,
        `두 식에서 $r^{${p}}+1=${qTex(q(S2.n, S1))}$, 즉 $r^{${p}}=${qTex(rp)}$이고 ${p % 2 === 0 ? "$r>0$" : "$r$은 실수"}이므로 $r=${qTex(r)}$`,
        `이를 $${sumTo(p)}=${S1}$에 대입하면 $a=${qTex(a)}$`,
        `따라서 $${what}=${calc}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, m, S1, S2: S2.n, askTerm: Number(askTerm) },
    };
  }, 3000);
}

// ───────────────────────────── AL-005 등차중항과 등비중항 ─────────────────────────────

function twoMeans(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const mode = pickOne(rng, [0, 0, 1, 1, 2] as const);
    const line = (xs: readonly (string | number)[]) =>
      xs.map((x) => $(x)).join(", ");
    const inOrder = "이 순서대로";
    if (mode === 2) {
      // 등차중항으로 하나, 이어서 등비중항으로 나머지 하나
      const [p, s] = distinctInts(rng, 2, 24, 2) as [number, number];
      const a = 2 * p - s;
      const g = randInt(rng, 2, 18);
      if (a < 2 || a === g || (g * g) % a !== 0) return null;
      const b = (g * g) / a;
      if (b === a || b > 80) return null;
      return {
        content: `세 수 $a$, ${line([p, s])}${ga(String(s))} ${inOrder} 등차수열을 이루고, 세 수 $a$, $${g}$, $b$가 ${inOrder} 등비수열을 이룰 때, $a+b$의 값을 구하시오.`,
        answer: $(a + b),
        solution: [
          `$${p}$${eun(String(p))} $a$와 $${s}$의 등차중항이므로 $2\\times ${p}=a+${s}$에서 $a=${a}$`,
          `$${g}$${eun(String(g))} $a$와 $b$의 등비중항이므로 $${g}^{2}=ab$, 즉 $${a}b=${g * g}$에서 $b=${b}$`,
          `따라서 $a+b=${a}+${b}=${a + b}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { mode, a, b },
      };
    }
    const a = randInt(rng, 1, 20);
    const b = randInt(rng, 2, 20);
    if (a === b) return null;
    if (mode === 0) {
      // a, b, k 등차 · a, g, b 등비
      const k = 2 * b - a;
      const g = Math.sqrt(a * b);
      if (!Number.isInteger(g) || k <= 0) return null;
      const maxAsk = rng() < 0.4;
      // 2b²-kb-g²=0 의 다른 근
      const b2 = q(-g * g, 2 * b);
      const a2 = qSub(qMul(q(2), b2), q(k));
      const cut = gcd(gcd(2, k), g * g);
      const rest = (g * g) / cut / b;
      if (!Number.isInteger(rest)) return null;
      const quad = polyTex([(-g * g) / cut, -k / cut, 2 / cut], "b");
      const fact = `(b-${b})(${polyTex([rest, 2 / cut], "b")})=0`;
      return {
        content: `${maxAsk ? "실수" : "두 양수"} $a$, $b$에 대하여 세 수 $a$, $b$, $${k}$${ga(String(k))} ${inOrder} 등차수열을 이루고, 세 수 $a$, $${g}$, $b$가 ${inOrder} 등비수열을 이룰 때, $a+b$의 ${maxAsk ? "최댓값" : "값"}을 구하시오.`,
        answer: $(a + b),
        solution: [
          `$b$는 $a$와 $${k}$의 등차중항이므로 $2b=a+${k}$, 즉 $a=2b-${k}$`,
          `$${g}$${eun(String(g))} $a$와 $b$의 등비중항이므로 $ab=${g}^{2}=${g * g}$`,
          `$(2b-${k})b=${g * g}$에서 $${quad}=0$, $${fact}$`,
          maxAsk
            ? `$b=${b}$일 때 $a=${a}$이고, $b=${qTex(b2)}$일 때 $a=${qTex(a2)}$이다.`
            : `$b>0$이므로 $b=${b}$이고 $a=2\\times ${b}-${k}=${a}$`,
          `따라서 $a+b$의 ${maxAsk ? "최댓값" : "값"}은 $${a}+${b}=${a + b}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { mode, a, b, k, g, maxAsk: Number(maxAsk) },
      };
    }
    // k, a, b 등차 · a, b, g 등비
    const k = 2 * a - b;
    if (k <= 0 || (b * b) % a !== 0) return null;
    const g = (b * b) / a;
    if (g < 2 || g > 90) return null;
    // b² = g(k+b)/2 → 2b²-gb-gk=0
    const c = gcd(gcd(2, g), g * k);
    const other = (g * k) / c / b;
    if (!Number.isInteger(other)) return null;
    return {
      content: `두 양수 $a$, $b$에 대하여 세 수 $${k}$, $a$, $b$가 ${inOrder} 등차수열을 이루고, 세 수 $a$, $b$, $${g}$${ga(String(g))} ${inOrder} 등비수열을 이룰 때, $a+b$의 값을 구하시오.`,
      answer: $(a + b),
      solution: [
        `$a$는 $${k}$${gwa(String(k))} $b$의 등차중항이므로 $2a=${k}+b$, 즉 $a=\\dfrac{b+${k}}{2}$`,
        `$b$는 $a$와 $${g}$의 등비중항이므로 $b^{2}=${g}a$`,
        `$b^{2}=${g}\\times \\dfrac{b+${k}}{2}$에서 $${polyTex([(-g * k) / c, -g / c, 2 / c], "b")}=0$, $(b-${b})(${polyTex([other, 2 / c], "b")})=0$`,
        `$b>0$이므로 $b=${b}$이고 $a=\\dfrac{${b}+${k}}{2}=${a}$`,
        `따라서 $a+b=${a}+${b}=${a + b}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { mode, a, b, k, g },
    };
  }, 5000);
}

// ───────────────────────────── AL-017 같은 간격의 부분합 ─────────────────────────────

const BLOCK_RATIOS: readonly Q[] = [
  q(2),
  q(3),
  q(4),
  q(5),
  q(6),
  q(1, 2),
  q(1, 3),
  q(1, 4),
  q(2, 3),
  q(3, 2),
  q(3, 4),
];

function blockSums(rng: Rng): GapBody {
  return attempt(() => {
    const p = randInt(rng, 3, 10);
    const t = pickOne(rng, BLOCK_RATIOS);
    const A = randInt(rng, 1, 30) * t.d ** 2;
    if (A < 3 || A > 200) return null;
    const B = qMul(q(A), t).n;
    const C = qMul(q(B), t).n;
    if (B > 900 || C > 4000) return null;
    const mode = pickOne(rng, [0, 0, 1, 2] as const);
    const upTo = (n: number) => `첫째항부터 제$${n}$항까지의 합`;
    const block = (u: number, v: number) =>
      `제$${u}$항부터 제$${v}$항까지의 합`;
    const total = A + B + C;
    const ans = mode === 2 ? C : total;
    const second =
      mode === 1
        ? `${block(p + 1, 2 * p)}이 $${B}$`
        : `${upTo(2 * p)}이 $${A + B}$`;
    const want = mode === 2 ? block(2 * p + 1, 3 * p) : upTo(3 * p);
    return {
      content: `${upTo(p)}이 $${A}$, ${second}인 등비수열의 ${want}을 구하시오.`,
      answer: $(ans),
      solution: [
        `공비를 $r$이라 하면 ${block(p + 1, 2 * p)}은 ${upTo(p)}의 $r^{${p}}$배이다.`,
        mode === 1
          ? `$${A}r^{${p}}=${B}$에서 $r^{${p}}=${qTex(t)}$`
          : `${block(p + 1, 2 * p)}은 $${A + B}-${A}=${B}$이므로 $${A}r^{${p}}=${B}$에서 $r^{${p}}=${qTex(t)}$`,
        `같은 방법으로 ${block(2 * p + 1, 3 * p)}은 $${B}r^{${p}}=${B}\\times ${qTex(t)}=${C}$`,
        mode === 2
          ? `따라서 구하는 합은 $${C}$이다.`
          : `따라서 구하는 합은 $${mode === 1 ? `${A}+${B}` : A + B}+${C}=${total}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, A, B, C, mode },
    };
  });
}

// ───────────────────────────── AL-020 상수항이 있는 S_n ─────────────────────────────

/** `2(n-1)^{2}-3(n-1)+5` */
const shiftedSum = (A: number, B: number, C: number) =>
  `${coefPrefix(A)}(n-1)^{2}${B === 0 ? "" : term(B, "(n-1)")}${plusConst(C)}`;

function sumWithConstant(rng: Rng): GapBody {
  return attempt(() => {
    const A = pickOne(rng, [1, 1, 2, 2, 3, -1, -2]);
    const B = randInt(rng, -6, 8);
    const C = nz(rng, -6, 6);
    const more = distinctInts(rng, 3, 12, randInt(rng, 1, 3)).sort(
      (x, y) => x - y,
    );
    const a1 = A + B + C;
    if (a1 === 0) return null;
    const an = (n: number) => 2 * A * n + B - A;
    const terms = [a1, ...more.map(an)];
    if (terms.some((x) => x === 0)) return null;
    const ans = terms.reduce((s, x) => s + x, 0);
    const S = polyTex([C, B, A], "n");
    const line = polyTex([B - A, 2 * A], "n");
    const ask = [1, ...more].map(at).join("+");
    return {
      content: `수열 ${SEQ}의 첫째항부터 제$n$항까지의 합 $S_{n}$이 $S_{n}=${S}$일 때, $${ask}$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$a_{1}=S_{1}=${a1}$`,
        `$n\\ge 2$일 때, $a_{n}=S_{n}-S_{n-1}=(${S})-\\{${shiftedSum(A, B, C)}\\}=${line}$`,
        `$${line}$에 $n=1$을 대입한 값 $${an(1)}$${eun(String(an(1)))} $a_{1}=${a1}$${gwa(String(a1))} 다르므로 첫째항은 따로 구한 값을 써야 한다.`,
        `$n\\ge 2$일 때의 식에서 ${more.map((n) => `$${at(n)}=${an(n)}$`).join(", ")}`,
        `따라서 $${ask}=${terms.map((x, i) => (i === 0 ? String(x) : paren(x))).join("+")}=${ans}$`,
      ].join("\n"),
      difficulty: more.length >= 2 ? "심화하" : "응용",
      facts: { A, B, C, ans },
    };
  });
}

// ───────────────────────────── AL-026 두 항의 비 ─────────────────────────────

function geomRatio(rng: Rng): GapBody {
  return attempt(() => {
    const gap = randInt(rng, 2, 4);
    const r = pickOne(
      rng,
      gap === 3
        ? [q(2), q(3), q(-2), q(-3), q(1, 2), q(-1, 2)]
        : [q(2), q(3), q(5), q(1, 2), q(1, 3)],
    );
    const k = randInt(rng, 2, 6);
    const j = k + gap;
    const i = randInt(rng, 1, 5);
    const m = randInt(rng, 1, 9);
    // 비를 그대로 곱하면 답이 되는 자리는 공비를 안 구해도 된다.
    if (Math.abs(m - i) < 2 || (m - i) % gap === 0) return null;
    const V = randInt(rng, 2, 60);
    const step = qPow(r, Math.abs(m - i));
    const ans = m > i ? qMul(q(V), step) : qDiv(q(V), step);
    if (ans.d > 9 || Math.abs(ans.n) > 1000 || ans.n === ans.d) return null;
    if (V > 20 && (ans.d > 1 || V % r.d ** 2 !== 0)) return null;
    if (V > 20 && V % r.n !== 0) return null;
    const R = qPow(r, gap);
    const lhs = `\\dfrac{${at(j)}}{${at(k)}}`;
    const even = gap % 2 === 0;
    const link =
      m > i
        ? `$${at(m)}=${at(i)}r^{${m - i}}=${V}\\times ${powTex(r, m - i)}=${qTex(ans)}$`
        : `$${at(i)}=${at(m)}r^{${i - m}}$이므로 $${at(m)}=${V}\\div ${powTex(r, i - m)}=${qTex(ans)}$`;
    return {
      content: `${even ? "모든 항이 양수인" : "공비가 실수인"} 등비수열 ${SEQ}에 대하여 $${at(i)}=${V}$, $${lhs}=${qTex(R)}$일 때, $${at(m)}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `공비를 $r$이라 하면 $${at(j)}=${at(k)}r^{${gap}}$이므로 $${lhs}=r^{${gap}}$`,
        `$r^{${gap}}=${qTex(R)}$이고 ${even ? "모든 항이 양수이므로 $r>0$, 즉" : "$r$은 실수이므로"} $r=${qTex(r)}$`,
        `따라서 ${link}`,
      ].join("\n"),
      difficulty: "기본",
      facts: { i, j, k, m, V, rn: r.n, rd: r.d },
    };
  }, 3000);
}

// ───────────────────────────── AL-031 두 항이 주어진 등차수열 ─────────────────────────────

function arithTwoTerms(rng: Rng): GapBody {
  return attempt(() => {
    const d = pickOne(rng, [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const a = randInt(rng, -30, 40);
    const i = randInt(rng, 2, 6);
    const j = i + randInt(rng, 3, 9);
    const v = (n: number) => a + (n - 1) * d;
    if ([a, v(i), v(j)].includes(0) || a === d) return null;
    const mode = randInt(rng, 0, 3);
    const given =
      rng() < 0.5
        ? `제$${i}$항이 $${v(i)}$, 제$${j}$항이 $${v(j)}$인 등차수열 ${SEQ}`
        : `$${at(i)}=${v(i)}$, $${at(j)}=${v(j)}$인 등차수열 ${SEQ}`;
    const steps = [
      `공차를 $d$라 하면 $${at(j)}-${at(i)}=${j - i}d$이므로 $${j - i}d=${v(j)}-${paren(v(i))}=${v(j) - v(i)}$에서 $d=${d}$`,
      `$${at(i)}=a_{1}${term(i - 1, "d")}$이므로 $a_{1}=${v(i)}-${i === 2 ? "" : `${i - 1}\\times `}${paren(d)}=${a}$`,
    ];
    const facts = { a, d, i, j, mode };
    const gen = general(a, d);
    const genLine = `$a_{n}=${a}+(n-1)\\times ${paren(d)}=${gen}$`;
    if (mode === 0) {
      const m = randInt(rng, 10, 25);
      if (m === j) return null;
      return {
        content: `${given}에 대하여 $${at(m)}$의 값을 구하시오.`,
        answer: numAnswer(v(m)),
        solution: [
          ...steps,
          `따라서 $${at(m)}=${a}+${m - 1}\\times ${paren(d)}=${v(m)}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { ...facts, m },
      };
    }
    if (mode === 1) {
      const wrong: readonly (readonly [number, number])[] = [
        [a, d],
        [a - 2 * d, d],
        [a + d, d],
        [a - d, -d],
        [a + d, -d],
        [v(i) - d, d],
      ];
      // 값은 n=1000.5 에서의 값 — 서로 다른 일차식인지 가른다.
      const cands = wrong.map(([c, s]): Valued => [
        `a_{n}=${polyTex([c, s], "n")}`,
        c + s * 1000.5,
      ]);
      const distractors = distractorsByValue(
        rng,
        `a_{n}=${gen}`,
        a - d + d * 1000.5,
        cands,
      );
      if (!distractors) return null;
      return {
        content: `${given}의 일반항 $a_{n}$을 구하시오.`,
        answer: `$a_{n}=${gen}$`,
        distractors,
        solution: [...steps, `따라서 ${genLine}`].join("\n"),
        difficulty: "기본",
        facts,
      };
    }
    if (mode === 2) {
      const m = randInt(rng, j + 2, 40);
      return {
        content: `${given}에 대하여 $a_{m}=${v(m)}$${eul(String(v(m)))} 만족시키는 자연수 $m$의 값을 구하시오.`,
        answer: $(m),
        solution: [
          ...steps,
          `일반항은 ${genLine}`,
          `$${polyTex([a - d, d], "m")}=${v(m)}$에서 $m=${m}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { ...facts, m },
      };
    }
    // 처음으로 부호가 바뀌는 항
    if (a * d > 0 || a % d === 0) return null;
    const m = Math.floor(-a / d) + 2;
    if (m <= j + 1 || m > 40) return null;
    const cmp = d > 0 ? ">" : "<";
    return {
      content: `${given}에 대하여 $a_{n}${cmp}0$을 만족시키는 자연수 $n$의 최솟값을 구하시오.`,
      answer: $(m),
      solution: [
        ...steps,
        `일반항은 ${genLine}`,
        `$${gen}${cmp}0$에서 $n>${qTex(q(d - a, d))}$`,
        `따라서 자연수 $n$의 최솟값은 $${m}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { ...facts, m },
    };
  }, 2000);
}

// ───────────────────────────── AL-038 절댓값의 합 ─────────────────────────────

function absoluteSum(rng: Rng): GapBody {
  return attempt(() => {
    const d = pickOne(rng, [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const a = -Math.sign(d) * randInt(rng, 7, 50);
    if (a % d === 0) return null;
    const v = (n: number) => a + (n - 1) * d;
    const c = Math.floor(-a / d) + 1; // 부호가 바뀌기 직전의 항
    const N = randInt(rng, 9, 20);
    if (c < 3 || N - c < 3) return null;
    const s = Math.sign(a);
    const part = (u: number, w: number) => ((w - u + 1) * (v(u) + v(w))) / 2;
    const [P, R] = [part(1, c), part(c + 1, N)];
    const ans = Math.abs(P) + Math.abs(R);
    const two = rng() < 0.55;
    const i = randInt(rng, 2, 4);
    const j = i + randInt(rng, 3, 7);
    const given = two
      ? `$${at(i)}=${v(i)}$, $${at(j)}=${v(j)}$인 등차수열 ${SEQ}`
      : `첫째항이 $${a}$, 공차가 $${d}$인 등차수열 ${SEQ}`;
    const gen = general(a, d);
    const frac = (u: number, w: number) => {
      const inner = `${paren(v(u))}+${paren(v(w))}`;
      return `\\dfrac{${w - u + 1}${v(u) < 0 || v(w) < 0 ? `\\{${inner}\\}` : `(${inner})`}}{2}`;
    };
    const run = (u: number, w: number) =>
      w - u + 1 > 3
        ? `${at(u)}+${at(u + 1)}+\\cdots +${at(w)}`
        : Array.from({ length: w - u + 1 }, (_, x) => at(u + x)).join("+");
    const [first, second] = s > 0 ? ["양수", "음수"] : ["음수", "양수"];
    const lead = s > 0 ? "" : "-";
    return {
      content: `${given}에 대하여 $|a_{1}|+|a_{2}|+|a_{3}|+\\cdots +|a_{${N}}|$의 값을 구하시오.`,
      answer: $(ans),
      solution: [
        ...(two
          ? [
              `$${at(j)}-${at(i)}=${j - i}d=${v(j) - v(i)}$에서 공차는 $d=${d}$이고, 첫째항은 $${a}$이다.`,
            ]
          : []),
        `$a_{n}=${a}+(n-1)\\times ${paren(d)}=${gen}$이므로 $${gen}${s > 0 ? ">" : "<"}0$에서 $n<${qTex(q(d - a, d))}$`,
        `즉 첫째항부터 제$${c}$항까지는 ${first}, 제$${c + 1}$항부터는 ${second}이다.`,
        `구하는 값은 $${lead}(${run(1, c)})${s > 0 ? "-" : "+"}(${run(c + 1, N)})$`,
        `$${run(1, c)}=${frac(1, c)}=${P}$, $${run(c + 1, N)}=${frac(c + 1, N)}=${R}$`,
        `따라서 구하는 값은 $${Math.abs(P)}+${Math.abs(R)}=${ans}$`,
      ].join("\n"),
      difficulty: two ? "심화중" : "심화하",
      facts: { a, d, N, ans },
    };
  }, 2000);
}

// ───────────────────────────── AL-039 넣은 수의 개수 ─────────────────────────────

/** 등비수열만 낸다 — 공비를 주거나, 항 하나 · 두 항의 관계로 공비를 찾게 하거나, 넣은 수의 곱을 준다. */
function insertedCount(rng: Rng): GapBody {
  return attempt(() => {
    const kind = pickOne(rng, [
      "ratio",
      "root",
      "term",
      "link",
      "product",
      "product",
    ] as const);
    const intro = (x: number, y: number, what = "양수") =>
      `두 수 $${x}$${gwa(String(x))} $${y}$ 사이에 $n$개의 ${what}를 넣어 만든 수열 $${x}$, $a_{1}$, $a_{2}$, $a_{3}$, $\\cdots$, $a_{n}$, $${y}$${ga(String(y))} 이 순서대로`;
    if (kind === "product") {
      const p = pickOne(rng, [2, 2, 3, 5]);
      const [i, j] = distinctInts(rng, 1, p === 2 ? 7 : p === 3 ? 4 : 3, 2) as [
        number,
        number,
      ];
      const n = randInt(rng, 5, 20);
      const s = i + j;
      if ((s * n) % 2 !== 0 || s * n > 160) return null;
      const K = (s * n) / 2;
      const [x, y] = [p ** i, p ** j];
      const P = (e: number | string) => `${p}^{${e}}`;
      const one = (e: number) => (e === 1 ? String(p) : P(e));
      return {
        content: `${intro(x, y)} 등비수열을 이룬다. 넣은 $n$개의 수의 곱이 $${P(K)}$일 때, $n$의 값을 구하시오.`,
        answer: $(n),
        solution: [
          `양 끝에서 같은 거리에 있는 두 항의 곱은 모두 같으므로 $a_{1}a_{n}=a_{2}a_{n-1}=\\cdots =a_{n}a_{1}=${x}\\times ${y}$`,
          `$${x}\\times ${y}=${one(i)}\\times ${one(j)}=${P(s)}$이다.`,
          `넣은 $n$개의 수의 곱을 $P$라 하면 $P^{2}=(a_{1}a_{n})(a_{2}a_{n-1})\\cdots (a_{n}a_{1})=(${P(s)})^{n}=${P(`${s}n`)}$`,
          `$P=${P(K)}$이므로 $${P(`${s}n`)}=${P(2 * K)}$에서 $${s}n=${2 * K}$, 즉 $n=${n}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { n, x, y, p, K },
      };
    }
    const irr = kind === "root";
    const r = irr
      ? pickOne(rng, [q(2), q(3)]) // 공비는 √2 · √3
      : pickOne(
          rng,
          kind === "ratio"
            ? [q(2), q(3), q(-2), q(-3), q(1, 2), q(1, 3)]
            : [q(2), q(3), q(1, 2), q(1, 3)],
        );
    const n = randInt(rng, 4, irr ? 17 : 11);
    if (irr && n % 2 === 0) return null;
    const e = irr ? (n + 1) / 2 : n + 1;
    const x = randInt(rng, 2, 9) * (r.d === 1 ? 1 : r.d ** e);
    const y = qMul(q(x), qPow(r, e));
    if (y.d !== 1 || Math.abs(y.n) > 7000 || x > 7000) return null;
    const rTex = irr ? `\\sqrt{${r.n}}` : qTex(r);
    const rBase = irr
      ? `(${rTex})`
      : r.d !== 1
        ? `\\left(${rTex}\\right)`
        : paren(r.n);
    // 공비를 안 뒤의 풀이 — 끝수가 제(n+2)항이다.
    const finish = [
      `수열의 항은 처음 수와 마지막 수까지 모두 $(n+2)$개이므로 $${y.n}$${eun(String(y.n))} 제$(n+2)$항이다.`,
      `$${y.n}=${x}\\times ${rBase}^{n+1}$에서 $${rBase}^{n+1}=${qTex(qPow(r, e))}=${irr ? `${powTex(r, e)}=${rBase}^{${n + 1}}` : powTex(r, e)}$`,
      `$n+1=${n + 1}$이므로 $n=${n}$`,
    ];
    const facts = { n, x, y: y.n };
    if (kind === "ratio" || irr) {
      return {
        content: `${intro(x, y.n, "수")} 공비가 $${rTex}$인 등비수열을 이룰 때, $n$의 값을 구하시오.`,
        answer: $(n),
        solution: finish.join("\n"),
        difficulty: irr ? "응용" : "기본",
        facts,
      };
    }
    const R = (g: number) => qTex(qPow(r, g));
    if (kind === "term") {
      const i = randInt(rng, 2, 3);
      const v = qMul(q(x), qPow(r, i)).n;
      return {
        content: `${intro(x, y.n)} 등비수열을 이룬다. $${at(i)}=${v}$일 때, $n$의 값을 구하시오.`,
        answer: $(n),
        solution: [
          `공비를 $r$이라 하면 $${at(i)}$${eun(at(i))} 이 수열의 제$${i + 1}$항이므로 $${x}r^{${i}}=${v}$에서 $r^{${i}}=${R(i)}$`,
          `모든 항이 양수이므로 $r>0$, 즉 $r=${rTex}$`,
          ...finish,
        ].join("\n"),
        difficulty: "응용",
        facts,
      };
    }
    const k = randInt(rng, 1, 3);
    const gap = randInt(rng, 2, 3);
    // 관계식의 두 항이 넣은 수 안에 있어야 한다.
    if (k + gap > n) return null;
    return {
      content: `${intro(x, y.n)} 등비수열을 이룬다. $${at(k + gap)}=${R(gap)}${at(k)}$일 때, $n$의 값을 구하시오.`,
      answer: $(n),
      solution: [
        `공비를 $r$이라 하면 $${at(k + gap)}=${at(k)}r^{${gap}}$이므로 $r^{${gap}}=${R(gap)}$`,
        `모든 항이 양수이므로 $r>0$, 즉 $r=${rTex}$`,
        ...finish,
      ].join("\n"),
      difficulty: "응용",
      facts,
    };
  }, 5000);
}

// ───────────────────────────── AL-001 시그마의 성질 ─────────────────────────────

function sigmaLinear(rng: Rng): GapBody {
  return attempt(() => {
    const n = randInt(rng, 5, 20);
    const A = nz(rng, -12, 40);
    const B = nz(rng, -12, 40);
    if (A === B) return null;
    const p = randInt(rng, 2, 5);
    const s = pickOne(rng, [-5, -4, -3, -2, -1, 2, 3, 4]);
    const c = nz(rng, -6, 6);
    const T = p * A + s * B + c * n;
    if (T === 0) return null;
    const S = (body: string) => sigma(1, n, body);
    const [ak, bk] = ["a_{k}", "b_{k}"];
    const mix = linTex(
      [
        [p, ak],
        [s, bk],
      ],
      c,
    );
    const two = "두 수열 $\\{a_{n}\\}$, $\\{b_{n}\\}$에 대하여";
    const split = `${p}${S(ak)}${term(s, S(bk))}+${S(paren(c))}`;
    const mode = pickOne(rng, [0, 0, 1, 2] as const);
    const facts = { n, A, B, p, s, c, mode };
    if (mode === 0) {
      return {
        content: `${two} $${S(ak)}=${A}$, $${S(bk)}=${B}$일 때, $${S(`(${mix})`)}$의 값을 구하시오.`,
        answer: $(T),
        solution: [
          `$${S(`(${mix})`)}=${split}$`,
          `상수의 합은 $${S(paren(c))}=${paren(c)}\\times ${n}=${c * n}$`,
          `따라서 구하는 값은 $${p}\\times ${paren(A)}${s < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : `${Math.abs(s)}\\times `}${paren(B)}${plusConst(c * n)}=${T}$`,
        ].join("\n"),
        difficulty: "기본",
        facts,
      };
    }
    if (mode === 1) {
      return {
        content: `${two} $${S(ak)}=${A}$, $${S(`(${mix})`)}=${T}$일 때, $${S(bk)}$의 값을 구하시오.`,
        answer: $(B),
        solution: [
          `$${S(`(${mix})`)}=${split}=${T}$`,
          `$${S(ak)}=${A}$이고 $${S(paren(c))}=${paren(c)}\\times ${n}=${c * n}$이므로 $${p * A}${term(s, S(bk))}${plusConst(c * n)}=${T}$`,
          `$${term(s, S(bk), true)}=${s * B}$${s === 1 ? "" : `에서 $${S(bk)}=${B}$`}`,
        ].join("\n"),
        difficulty: "응용",
        facts,
      };
    }
    // 두 결합의 합에서 각각을 구한다
    const [U, W] = [A + B, A - B];
    if (U === 0 || Math.abs(s) === p) return null;
    return {
      content: `${two} $${S(`(${ak}+${bk})`)}=${U}$, $${S(`(${ak}-${bk})`)}=${W}$일 때, $${S(`(${mix})`)}$의 값을 구하시오.`,
      answer: $(T),
      solution: [
        `$${S(ak)}=X$, $${S(bk)}=Y$라 하면 $X+Y=${U}$, $X-Y=${W}$`,
        `두 식을 연립하여 풀면 $X=${A}$, $Y=${B}$`,
        `$${S(`(${mix})`)}=${linTex([
          [p, "X"],
          [s, "Y"],
        ])}+${S(paren(c))}$이고 $${S(paren(c))}=${paren(c)}\\times ${n}=${c * n}$`,
        `따라서 구하는 값은 $${p}\\times ${paren(A)}${s < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : `${Math.abs(s)}\\times `}${paren(B)}${plusConst(c * n)}=${T}$`,
      ].join("\n"),
      difficulty: "응용",
      facts,
    };
  });
}

// ───────────────────────────── AL-019 S_n → a_n → 부분분수 ─────────────────────────────

function partialFractions(rng: Rng): GapBody {
  return attempt(() => {
    const A = pickOne(rng, [1, 1, 2, 2, 3, 4]);
    const B = randInt(rng, 1 - A, 9);
    const N = randInt(rng, 6, 20);
    const an = (n: number) => 2 * A * n + B - A;
    const ans = q(N, an(1) * an(N + 1));
    if (ans.d > 400 || ans.d < 5) return null;
    const S = polyTex([0, B, A], "n");
    const ak = polyTex([B - A, 2 * A], "k");
    const ak1 = polyTex([B + A, 2 * A], "k");
    const wrap = (s: string) => (/[+-]/.test(s) ? `(${s})` : s);
    const one = (s: string | number) => `\\dfrac{1}{${s}}`;
    const sn1 = `${coefPrefix(A)}(n-1)^{2}${B === 0 ? "" : term(B, "(n-1)")}`;
    return {
      content: `수열 ${SEQ}의 첫째항부터 제$n$항까지의 합 $S_{n}$이 $S_{n}=${S}$일 때, $${sigma(1, N, one("a_{k}a_{k+1}"))}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `$a_{1}=S_{1}=${an(1)}$이고, $n\\ge 2$일 때 $a_{n}=S_{n}-S_{n-1}=(${S})-\\{${sn1}\\}=${polyTex([B - A, 2 * A], "n")}$`,
        `이 식에 $n=1$을 대입한 값이 $a_{1}$과 같으므로 모든 자연수 $n$에 대하여 $a_{n}=${polyTex([B - A, 2 * A], "n")}$`,
        `$${one("a_{k}a_{k+1}")}=${one(`${wrap(ak)}${wrap(ak1)}`)}=${one(2 * A)}\\left(${one(ak)}-${one(ak1)}\\right)$`,
        `$${sigma(1, N, one("a_{k}a_{k+1}"))}=${one(2 * A)}\\left\\{\\left(${one(an(1))}-${one(an(2))}\\right)+\\left(${one(an(2))}-${one(an(3))}\\right)+\\cdots +\\left(${one(an(N))}-${one(an(N + 1))}\\right)\\right\\}$`,
        `이웃한 항이 소거되므로 구하는 값은 $${one(2 * A)}\\left(${one(an(1))}-${one(an(N + 1))}\\right)=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { A, B, N },
    };
  }, 2000);
}

// ───────────────────────────── AL-041 분모의 유리화 ─────────────────────────────

function rationalizeSum(rng: Rng): GapBody {
  return attempt(() => {
    const m = pickOne(rng, [1, 1, 1, 2, 3, 5, 6, 7]);
    const u = randInt(rng, 1, 5);
    const w = u + randInt(rng, 1, 7);
    const [x, y] = [m * u * u, m * w * w];
    const d = pickOne(rng, [2, 3, 4, 5, 6, 7, 8]);
    if ((y - x) % d !== 0) return null;
    const N = (y - x) / d;
    if (N < 5 || N > 60) return null;
    const val = surd(0, w - u, m, d);
    const num = (c: Q): Valued => [
      surdTex(surd(0, c.n, m, c.d)),
      qValue(c) * Math.sqrt(m),
    ];
    const base = q(w - u, d);
    const V = m === 1 ? qTex(base) : surdTex(val);
    if (V === "1") return null;
    const gen = general(x, d);
    const seq =
      rng() < 0.6
        ? `첫째항이 $${x}$, 공차가 $${d}$인 등차수열 ${SEQ}`
        : `일반항이 $a_{n}=${gen}$인 수열 ${SEQ}`;
    const frac = "\\dfrac{1}{\\sqrt{a_{k}}+\\sqrt{a_{k+1}}}";
    const rt = (n: number) => {
      const s = Math.sqrt(n);
      return Number.isInteger(s) ? String(s) : surdTex(surd(0, 1, n));
    };
    const lines = [
      `$a_{k+1}-a_{k}=${d}$이므로 분모를 유리화하면 $${frac}=\\dfrac{\\sqrt{a_{k+1}}-\\sqrt{a_{k}}}{a_{k+1}-a_{k}}=\\dfrac{1}{${d}}(\\sqrt{a_{k+1}}-\\sqrt{a_{k}})$`,
    ];
    const facts = { x, d, N, m };
    if (rng() < 0.35) {
      return {
        content: `${seq}에 대하여 $${sigma(1, "n", frac)}=${V}$일 때, 자연수 $n$의 값을 구하시오.`,
        answer: $(N),
        solution: [
          ...lines,
          `이웃한 항이 소거되므로 $${sigma(1, "n", frac)}=\\dfrac{1}{${d}}(\\sqrt{a_{n+1}}-\\sqrt{a_{1}})=\\dfrac{1}{${d}}(\\sqrt{a_{n+1}}-${rt(x)})$`,
          `$\\dfrac{1}{${d}}(\\sqrt{a_{n+1}}-${rt(x)})=${V}$에서 $\\sqrt{a_{n+1}}=${rt(y)}$, 즉 $a_{n+1}=${y}$`,
          `$a_{n+1}=${polyTex([x, d], "n")}=${y}$이므로 $n=${N}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts,
      };
    }
    const distractors =
      m === 1
        ? undefined
        : distractorsByValue(rng, V, qValue(base) * Math.sqrt(m), [
            num(q(w - u)),
            num(q(w + u, d)),
            num(q(w - u + 1, d)),
            num(q(w - u, 2 * d)),
            num(q(w, d)),
            num(q(2 * (w - u), d)),
          ]);
    if (distractors === null) return null;
    return {
      content: `${seq}에 대하여 $${sigma(1, N, frac)}$의 값을 구하시오.`,
      answer: $(V),
      ...(distractors ? { distractors } : {}),
      solution: [
        ...lines,
        `$${sigma(1, N, frac)}=\\dfrac{1}{${d}}\\{(\\sqrt{a_{2}}-\\sqrt{a_{1}})+(\\sqrt{a_{3}}-\\sqrt{a_{2}})+\\cdots +(\\sqrt{a_{${N + 1}}}-\\sqrt{a_{${N}}})\\}=\\dfrac{1}{${d}}(\\sqrt{a_{${N + 1}}}-\\sqrt{a_{1}})$`,
        `$a_{1}=${x}$, $a_{${N + 1}}=${x}+${N}\\times ${d}=${y}$이므로 구하는 값은 $\\dfrac{1}{${d}}(${rt(y)}-${rt(x)})=${V}$`,
      ].join("\n"),
      difficulty: "응용",
      facts,
    };
  }, 3000);
}

// ───────────────────────────── AL-042 두 근의 제곱의 합 ─────────────────────────────

/** `∑_{k=1}^{n}(g k²+f k+e)` 의 계산식과 값 */
function squareSum(c: readonly number[], n: number): [string, number] {
  const [e = 0, f = 0, g = 0] = c;
  const v = (g * n * (n + 1) * (2 * n + 1)) / 6 + (f * n * (n + 1)) / 2 + e * n;
  const by = (k: number, body: string, first: boolean) =>
    k === 0 ? "" : term(k, Math.abs(k) === 1 ? body : `\\times ${body}`, first);
  const text = `${by(g, `\\dfrac{${n}\\times ${n + 1}\\times ${2 * n + 1}}{6}`, true)}${by(f, `\\dfrac{${n}\\times ${n + 1}}{2}`, false)}${by(e, String(n), false)}`;
  return [text, v];
}

function rootsSquareSum(rng: Rng): GapBody {
  return attempt(() => {
    const b = [pickOne(rng, [0, 0, 0, 1, -1, 2]), randInt(rng, 1, 3)];
    const c = [randInt(rng, -4, 5), pickOne(rng, [0, 1, 1, 2, 3, -1, -2])];
    if (c[0] === 0 && c[1] === 0) return null;
    const m = pickOne(rng, [1, 2, 3, 4]);
    const N = randInt(rng, 7, 12);
    for (let k = m; k <= N; k += 1) {
      const [bv, cv] = [evalAt(b, k), evalAt(c, k)];
      if (bv * bv - 4 * cv < 0 || cv === 0 || bv === 0) return null;
    }
    const P = sub(mul(b, b), scale(c, 2));
    const [allTex, all] = squareSum(P, N);
    const [headTex, head] = m === 1 ? ["", 0] : squareSum(P, m - 1);
    const ans = all - head;
    if (ans > 4000 || ans < 50) return null;
    // 앞부분의 합이 0 이면 «뺀다»는 걸음이 안 보인다.
    if (m > 1 && head === 0) return null;
    const bTex = polyTex(b, "k");
    const cTex = polyTex(c, "k");
    const pTex = polyTex(P, "k");
    const two = (s: string) =>
      /.[+-]/.test(s) || s.startsWith("-") ? `(${s})` : s;
    const eq = `x^{2}-${two(bTex) === "k" ? "k" : two(bTex)}x${withSign(cTex)}=0`;
    const sq = "\\alpha_{k}^{2}+\\beta_{k}^{2}";
    return {
      content: `자연수 $k$에 대하여 $x$에 대한 이차방정식 $${eq}$의 두 근을 $\\alpha_{k}$, $\\beta_{k}$라 할 때, $${sigma(m, N, `(${sq})`)}$의 값을 구하시오.`,
      answer: $(ans),
      solution: [
        `이차방정식의 근과 계수의 관계에서 $\\alpha_{k}+\\beta_{k}=${bTex}$, $\\alpha_{k}\\beta_{k}=${cTex}$`,
        `$${sq}=(\\alpha_{k}+\\beta_{k})^{2}-2\\alpha_{k}\\beta_{k}=(${bTex})^{2}-2${c[1] === 0 ? `\\times ${paren(c[0]!)}` : two(cTex) === cTex ? `\\times ${cTex}` : two(cTex)}=${pTex}$`,
        `$${sigma(1, N, `(${pTex})`)}=${allTex}=${all}$`,
        ...(m === 1
          ? [`따라서 구하는 값은 $${ans}$이다.`]
          : [
              m === 2
                ? `구하는 합에는 $k=1$일 때의 값이 들지 않는다. $k=1$일 때 $${pTex}$의 값은 $${head}$이다.`
                : `$${sigma(1, m - 1, `(${pTex})`)}=${headTex}=${head}$`,
              `따라서 구하는 값은 $${all}-${paren(head)}=${ans}$`,
            ]),
      ].join("\n"),
      difficulty: m === 1 ? "심화하" : "심화중",
      facts: { b0: b[0]!, b1: b[1]!, c0: c[0]!, c1: c[1]!, m, N },
    };
  }, 5000);
}

// ───────────────────────────── AL-010 거듭제곱근의 곱셈 ─────────────────────────────

const root = (n: number, body: string | number) =>
  n === 2 ? `\\sqrt{${body}}` : `\\sqrt[${n}]{${body}}`;
const isPower = (x: number, n: number) => Math.round(x ** (1 / n)) ** n === x;
/** `n`제곱인 약수(1 제외)를 가졌는가 */
const hasPowerFactor = (x: number, n: number) => {
  for (let t = 2; t ** n <= x; t += 1) if (x % t ** n === 0) return true;
  return false;
};
/** 곱이 `P` 인 두 수 — 둘 다 2 이상이고 `n`제곱수가 아니다. */
function splitProduct(
  rng: Rng,
  P: number,
  n: number,
): readonly [number, number] | null {
  const pairs: (readonly [number, number])[] = [];
  for (let x = 2; x <= 200 && x <= P / 2; x += 1) {
    const y = P / x;
    if (P % x !== 0 || y > 200 || x === y) continue;
    if (isPower(x, n) || isPower(y, n)) continue;
    pairs.push([x, y]);
  }
  return pairs.length === 0 ? null : pickOne(rng, pairs);
}

function rootProduct(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const n = pickOne(rng, [3, 3, 3, 4, 4, 5]);
    // 두 수를 한 번 곱하면 끝나는 꼴은 내지 않는다 — 나눗셈이나 동류항 계산이 더 붙는다.
    const mode = pickOne(rng, [1, 1, 2, 2, 3, 3] as const);
    if (mode === 1) {
      const t = randInt(rng, 2, n === 3 ? 10 : n === 4 ? 6 : 3);
      const C = randInt(rng, 2, 12);
      if (isPower(C, n)) return null;
      const pair = splitProduct(rng, t ** n * C, n);
      if (!pair || pair.includes(C)) return null;
      const [A, B] = pair;
      const expr = `${root(n, A)}\\times ${root(n, B)}\\div ${root(n, C)}`;
      return {
        content: `$${expr}$의 값을 구하시오.`,
        answer: $(t),
        solution: [
          `차수가 같은 거듭제곱근의 곱셈과 나눗셈은 근호 안의 수끼리 계산할 수 있다.`,
          `$${expr}=${root(n, `\\dfrac{${A}\\times ${B}}{${C}}`)}=${root(n, t ** n)}$`,
          `$${t ** n}=${t}^{${n}}$이므로 $${root(n, t ** n)}=${root(n, `${t}^{${n}}`)}=${t}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { n, t, A, B, C },
      };
    }
    const m = randInt(rng, 2, 15);
    if (hasPowerFactor(m, n) || (mode === 3 && isPower(m, 2))) return null;
    const s = pickOne(rng, mode === 2 ? [2, 2, 3] : [1, 1, 2, 2, 3]);
    const c = nz(rng, -6, 5);
    const total = s + c;
    if (total === 0 || total === 1) return null;
    const pair = splitProduct(rng, m * s ** n, n);
    if (!pair) return null;
    const [A, B] = pair;
    const R = root(n, m);
    const other = mode === 2 ? R : `\\sqrt{${root(n, m * m)}}`;
    const first = `${root(n, A)}\\times ${root(n, B)}`;
    const expr = `${first}${term(c, other)}`;
    const body = (k: number, x = m) => `${coefPrefix(k)}${root(n, x)}`;
    const val = (k: number, x = m) => k * x ** (1 / n);
    const cand = (k: number, x = m): Valued => [body(k, x), val(k, x)];
    const distractors = distractorsByValue(
      rng,
      body(total),
      val(total),
      [
        cand(s - c),
        cand(-total),
        cand(1 + c),
        cand(s ** 2 + c),
        cand(total + 1),
        cand(total - 1),
      ].filter(([, v]) => v !== 0),
    );
    if (!distractors) return null;
    return {
      content: `$${expr}$의 값을 구하시오.`,
      answer: $(body(total)),
      distractors,
      solution: [
        `$${first}=${root(n, `${A}\\times ${B}`)}=${root(n, A * B)}${s === 1 ? "" : `=${root(n, `${s}^{${n}}\\times ${m}`)}=${s}${R}`}$`,
        ...(mode === 3
          ? [`$${other}=${root(2 * n, m * m)}=${root(2 * n, `${m}^{2}`)}=${R}$`]
          : [`두 항은 모두 $${R}$의 배수이므로 동류항처럼 계산할 수 있다.`]),
        `따라서 $${expr}=${body(s)}${term(c, R)}=${body(total)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, m, s, c, A, B },
    };
  }, 5000);
}

// ───────────────────────────── AL-029 실수인 거듭제곱근의 개수 함수 ─────────────────────────────

/** 실수 `x` 의 `n`제곱근 중 실수인 것의 개수 */
const realRoots = (x: number, n: number) =>
  n % 2 === 1 ? 1 : x > 0 ? 2 : x === 0 ? 1 : 0;

function countFunction(rng: Rng): GapBody {
  return attempt(() => {
    const quad = rng() < 0.65;
    const g = quad
      ? [randInt(rng, -8, 30), -randInt(rng, 3, 11), 1]
      : pickOne(rng, [
          [randInt(rng, 5, 11), -1],
          [-randInt(rng, 4, 9), 1],
          [2 * randInt(rng, 2, 9) + 1, -2],
          [-2 * randInt(rng, 2, 8) - 1, 2],
        ]);
    const f = (n: number) => realRoots(evalAt(g, n), n);
    const N = randInt(rng, 8, 14);
    const evens: number[] = [];
    for (let n = 2; n <= N; n += 2) evens.push(n);
    const signs = new Set(evens.map((n) => Math.sign(evalAt(g, n))));
    // 짝수 자리에서 부호가 실제로 바뀌어야 «부호를 봤는가»를 묻는다.
    if (!signs.has(1) || !signs.has(-1) || g[0] === 0) return null;
    const upto = (n: number) => {
      let s = 0;
      for (let i = 2; i <= n; i += 1) s += f(i);
      return s;
    };
    const total = upto(N);
    // `10-n` · `7-2n` — 일차식의 계수가 음수면 상수를 앞에 쓴다.
    const gTex =
      g.length === 2 && g[1]! < 0
        ? `${g[0]}${term(g[1]!, "n")}`
        : polyTex(g, "n");
    const define = `$2$ 이상의 자연수 $n$에 대하여 $${gTex}$의 $n$제곱근 중에서 실수인 것의 개수를 $f(n)$이라 하자.`;
    const odds: number[] = [];
    for (let n = 3; n <= N; n += 2) odds.push(n);
    const evenLine = (list: readonly number[]) =>
      `$n=${list.join(", ")}$일 때 $${gTex}$의 값은 차례로 $${list.map((n) => evalAt(g, n)).join(", ")}$이므로 $f(n)$의 값은 차례로 $${list.map(f).join(", ")}$이다.`;
    const rules = [
      `$n$이 홀수이면 실수인 $n$제곱근은 항상 $1$개이므로 $f(3)=f(5)=f(7)=\\cdots =1$`,
      `$n$이 짝수이면 실수인 $n$제곱근은 $${gTex}>0$일 때 $2$개, $${gTex}=0$일 때 $1$개, $${gTex}<0$일 때 $0$개이다.`,
    ];
    const facts = { g0: g[0]!, g1: g[1]!, g2: g[2] ?? 0, N, total };
    if (rng() < 0.6) {
      const E = evens.reduce((s, n) => s + f(n), 0);
      return {
        content: `${define} $f(2)+f(3)+f(4)+\\cdots +f(${N})$의 값을 구하시오.`,
        answer: $(total),
        solution: [
          ...rules,
          evenLine(evens),
          `홀수인 $n$은 $${odds.length}$개이므로 홀수인 $n$에 대한 $f(n)$의 값의 합은 $${odds.length}$, 짝수인 $n$에 대한 $f(n)$의 값의 합은 $${E}$이다.`,
          `따라서 구하는 값은 $${odds.length}+${E}=${total}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { ...facts, find: 0 },
      };
    }
    const ks: number[] = [];
    for (let n = 2; n <= 60; n += 1) if (upto(n) === total) ks.push(n);
    if (ks[0]! < 6) return null;
    const last = ks[ks.length - 1]!;
    const shown: number[] = [];
    for (let n = 2; n <= last + 1; n += 2) shown.push(n);
    const many = ks.length > 1;
    const lo = ks[0]! - 1;
    return {
      content: `${define} $f(2)+f(3)+f(4)+\\cdots +f(k)=${total}$${eul(String(total))} 만족시키는 ${many ? "모든 자연수 $k$의 값의 합" : "자연수 $k$의 값"}을 구하시오.`,
      answer: $(ks.reduce((s, x) => s + x, 0)),
      solution: [
        ...rules,
        evenLine(shown),
        `$n=2$부터 차례로 더하면 $n=${lo}$까지의 합은 $${upto(lo)}$, ${ks.map((k) => `$n=${k}$까지의 합은 $${total}$`).join(", ")}, $n=${last + 1}$까지의 합은 $${upto(last + 1)}$이다.`,
        many
          ? `따라서 $k=${ks.join(", ")}$이므로 구하는 합은 $${ks.join("+")}=${ks.reduce((s, x) => s + x, 0)}$`
          : `따라서 $k=${ks[0]}$`,
      ].join("\n"),
      difficulty: "심화중",
      facts: { ...facts, find: 1 },
    };
  }, 3000);
}

// ───────────────────────────── AL-043 세제곱근 · 네제곱근의 개수 ─────────────────────────────

/** 근호나 거듭제곱이 든 수 — [지면, 값의 부호, 값을 풀어 쓴 글(없으면 빈 글)] */
type Num = readonly [string, 1 | -1, string];

function signedNumber(rng: Rng, s: 1 | -1): Num {
  const t = randInt(rng, 2, 6);
  const kind = randInt(rng, 0, 4);
  const plain = randInt(rng, 2, 30);
  if (kind === 0) return [s > 0 ? `${plain}` : `-${plain}`, s, ""];
  if (kind === 1) {
    return s > 0
      ? [root(2, t * t), 1, String(t)]
      : [`-${root(2, t * t)}`, -1, `-${t}`];
  }
  if (kind === 2) {
    return s > 0
      ? [root(3, t ** 3), 1, String(t)]
      : [root(3, -(t ** 3)), -1, `-${t}`];
  }
  if (kind === 3) {
    return s > 0
      ? [root(2, `(-${t})^{2}`), 1, String(t)]
      : [`(-${t})^{3}`, -1, `-${t ** 3}`];
  }
  const nonSquare = pickOne(rng, [2, 3, 5, 6, 7, 10]);
  return s > 0
    ? [root(2, nonSquare), 1, ""]
    : [`-${root(2, nonSquare)}`, -1, ""];
}

/** 여러 수의 세제곱근 · 네제곱근을 한꺼번에 센다 — 수마다 부호를 먼저 가려야 한다. */
function countOverList(rng: Rng): GapBody {
  return attempt(() => {
    const size = randInt(rng, 3, 5);
    const withZero = rng() < 0.45;
    const signs = Array.from({ length: size - Number(withZero) }, (): 1 | -1 =>
      rng() < 0.55 ? 1 : -1,
    );
    if (!signs.includes(1) || !signs.includes(-1)) return null;
    const nums: { tex: string; sign: number; value: string }[] = signs.map(
      (s) => {
        const [tex, sign, value] = signedNumber(rng, s);
        return { tex, sign, value };
      },
    );
    if (withZero)
      nums.splice(randInt(rng, 0, nums.length), 0, {
        tex: "0",
        sign: 0,
        value: "",
      });
    const plain = nums.map((z) => z.value || z.tex);
    if (new Set(plain).size < size) return null;
    // 값을 정리해야 부호가 보이는 수가 둘은 있어야 한다.
    const roots = nums.filter((z) => z.value !== "");
    if (roots.length < 2) return null;
    const pos = nums.filter((z) => z.sign > 0);
    const neg = nums.filter((z) => z.sign < 0);
    const b = 2 * pos.length + Number(withZero);
    const list = (xs: readonly { tex: string }[]) =>
      xs.map((z) => `$${z.tex}$`).join(", ");
    const name = { 3: "세", 4: "네", 5: "다섯" }[size];
    return {
      content: `${name} 수 ${list(nums)} 각각에 대하여 세제곱근 중에서 실수인 것의 개수를 구하여 모두 더한 값을 $a$, 네제곱근 중에서 실수인 것의 개수를 구하여 모두 더한 값을 $b$라 할 때, $a+b$의 값을 구하시오.`,
      answer: $(size + b),
      solution: [
        `근호와 거듭제곱을 정리하면 ${roots.map((z) => `$${z.tex}=${z.value}$`).join(", ")}이다.`,
        `실수의 세제곱근 중에서 실수인 것은 항상 $1$개이고 주어진 수는 $${size}$개이므로 $a=${size}$`,
        `네제곱근 중에서 실수인 것은 양수이면 $2$개, ${withZero ? "$0$이면 $1$개, " : ""}음수이면 없다.`,
        `양수는 ${list(pos)}의 $${pos.length}$개, 음수는 ${list(neg)}의 $${neg.length}$개이므로 $b=2\\times ${pos.length}${withZero ? "+1" : ""}=${b}$`,
        `따라서 $a+b=${size}+${b}=${size + b}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { size, pos: pos.length, zero: Number(withZero) },
    };
  });
}

function countRealRoots(rng: Rng): GapBody {
  if (rng() < 0.65) return countOverList(rng);
  return attempt(() => {
    const sign = (): 1 | -1 => (rng() < 0.5 ? 1 : -1);
    const NAMES = { 3: "세제곱근", 4: "네제곱근", 6: "여섯제곱근" } as const;
    const three = rng() < 0.6;
    const orders = three
      ? pickOne(rng, [
          [3, 4, 4],
          [3, 4, 6],
          [3, 3, 4],
        ] as const)
      : ([3, 4] as const);
    const nums = orders.map((n) => ({ n, x: signedNumber(rng, sign()) }));
    if (new Set(nums.map((z) => z.x[0])).size < nums.length) return null;
    // 근호가 든 수가 하나는 있어야 «먼저 값을 정리하는» 문항이 된다.
    if (!nums.some((z) => z.n !== 3 && z.x[0].includes("sqrt"))) return null;
    const counts = nums.map((z) => realRoots(z.x[1], z.n));
    const letters = ["a", "b", "c"];
    const ask = letters.slice(0, nums.length).join("+");
    const sum = counts.reduce<number>((s, x) => s + x, 0);
    return {
      content: `${nums
        .map(
          (z, i) =>
            `$${z.x[0]}$의 ${NAMES[z.n]} 중에서 실수인 것의 개수를 $${letters[i]}$`,
        )
        .join(", ")}라 할 때, $${ask}$의 값을 구하시오.`,
      answer: $(sum),
      solution: [
        ...nums.map((z, i) => {
          const value = z.x[2] === "" ? "" : `$${z.x[0]}=${z.x[2]}$이고 `;
          const cmp = z.x[1] > 0 ? "양수" : "음수";
          const why =
            z.n === 3
              ? `실수의 세제곱근 중에서 실수인 것은 항상 $1$개이므로`
              : `${cmp}의 ${NAMES[z.n]} 중에서 실수인 것은 ${z.x[1] > 0 ? "$2$개이므로" : "없으므로"}`;
          return `${value}${why} $${letters[i]}=${counts[i]}$`;
        }),
        `따라서 $${ask}=${counts.filter((x) => x > 0).length > 1 ? `${counts.filter((x) => x > 0).join("+")}=` : ""}${sum}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { sum, terms: nums.length },
    };
  });
}

// ───────────────────────────── AL-036 귀납적으로 정의된 수열 ─────────────────────────────

function recursiveTerm(rng: Rng): GapBody {
  return attempt(() => {
    const mode = randInt(rng, 0, 3);
    const p = pickOne(rng, [2, 3, 4, 5, -2]);
    const c = randInt(rng, -4, 5);
    const r =
      mode === 1
        ? pickOne(rng, [q(2), q(3), q(-2), q(1, 2), q(1, 3)])
        : q(pickOne(rng, [2, 3, -2]));
    const e = nz(rng, -5, 6);
    const M = randInt(rng, 4, 5);
    const a1 =
      r.d > 1 && mode === 1
        ? randInt(rng, 1, 5) * r.d ** (M - 2)
        : nz(rng, -3, 9);
    const lin = polyTex([c, p], "n");
    const rT = (body: string) =>
      r.d === 1 ? `${r.n}${body}` : `${qTex(r)}${body}`;
    // [관계식의 오른쪽, n 번째에서 다음 항, 그 계산식]
    const rule: {
      tex: string;
      next: (x: Q, n: number) => Q;
      calc: (x: Q, n: number) => string;
    } = [
      {
        tex: `a_{n}${withSign(lin)}`,
        next: (x: Q, n: number) => qAdd(x, q(p * n + c)),
        calc: (x: Q, n: number) => `${qTex(x)}${plusConst(p * n + c)}`,
      },
      {
        tex: `${rT("a_{n}")}${plusConst(e)}`,
        next: (x: Q) => qAdd(qMul(r, x), q(e)),
        calc: (x: Q) => `${qTex(r)}\\times ${par(x)}${plusConst(e)}`,
      },
      {
        tex: `${rT("a_{n}")}${term(e, "n")}`,
        next: (x: Q, n: number) => qAdd(qMul(r, x), q(e * n)),
        calc: (x: Q, n: number) =>
          `${qTex(r)}\\times ${par(x)}${plusConst(e * n)}`,
      },
      {
        tex: `-a_{n}${withSign(lin)}`,
        next: (x: Q, n: number) => qSub(q(p * n + c), x),
        calc: (x: Q, n: number) => `-${par(x)}${plusConst(p * n + c)}`,
      },
    ][mode]!;
    const xs: Q[] = [q(a1)];
    for (let n = 1; n < M; n += 1) xs.push(rule.next(xs[n - 1]!, n));
    if ((mode === 0 || mode === 3) && xs.some((_, n) => p * (n + 1) + c === 0))
      return null;
    if (xs.some((x) => x.n === 0 || Math.abs(x.n) > 700 || x.d > 27))
      return null;
    if (new Set(xs.map((x) => qTex(x))).size < M) return null;
    const pairAsk = M === 5 && rng() < 0.5;
    const i = randInt(rng, 2, 4);
    const ans = pairAsk ? qAdd(xs[i - 1]!, xs[M - 1]!) : xs[M - 1]!;
    if (ans.n === 0) return null;
    const ask = pairAsk ? `${at(i)}+${at(M)}` : at(M);
    // 두 항의 합으로 관계를 주는 꼴 — 학생이 다음 항으로 고쳐 쓴다.
    const rel = mode === 3 ? `a_{n+1}+a_{n}=${lin}` : `a_{n+1}=${rule.tex}`;
    return {
      content: `수열 ${SEQ}이 $a_{1}=${a1}$, $${rel}$ ($n=1, 2, 3, \\cdots$)을 만족시킬 때, $${ask}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `${mode === 3 ? `$a_{n+1}=${rule.tex}$이므로 이 식의` : "관계식의"} $n$에 $1$, $2$, $3$${M === 5 ? ", $4$" : ""}${M === 5 ? "를" : "을"} 차례로 대입한다.`,
        ...xs
          .slice(1)
          .map(
            (x, n) => `$${at(n + 2)}=${rule.calc(xs[n]!, n + 1)}=${qTex(x)}$`,
          ),
        pairAsk
          ? `따라서 $${ask}=${qTex(xs[i - 1]!)}+${par(xs[M - 1]!)}=${qTex(ans)}$`
          : `따라서 $${ask}$의 값은 $${qTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: pairAsk || mode === 2 || mode === 3 ? "응용" : "기본",
      facts: { mode, a1, M },
    };
  }, 3000);
}
/** 곱하거나 더할 때 음수 · 음의 분수에 괄호 */
const par = (x: Q): string =>
  x.n >= 0 ? qTex(x) : x.d === 1 ? `(${x.n})` : `\\left(${qTex(x)}\\right)`;

// ───────────────────────────── AL-037 제곱의 역수의 합 — 귀납법 빈칸 ─────────────────────────────

const blank = (name: "가" | "나" | "다") => `\\boxed{\\text{(${name})}}`;

type Induction = {
  /** 발문의 부등식 — `v` 는 `n` · `k` · `k+1` */
  ineq: (v: string) => string;
  /** (가)(나)(다)의 정답을 적은 글과 값 */
  p: Q;
  fTex: string;
  f: (k: number) => Q;
  gTex: string;
  g: (k: number) => Q;
  from: number;
  proof: string[];
  why: string[];
};

const sq = (v: string) => (v.length > 1 ? `(${v})^{2}` : `${v}^{2}`);
const inv = (s: string) => `\\dfrac{1}{${s}}`;

/** 1+1/4+…+1/n² < 2-1/n */
function upperBound(): Induction {
  const lhs = (v: string) =>
    `1+${inv("2^{2}")}+${inv("3^{2}")}+\\cdots +${inv(sq(v))}`;
  const lhsK = `${lhs("k")}+${blank("나")}`;
  return {
    ineq: (v) => `${lhs(v)}<2-${inv(v)}`,
    from: 2,
    p: q(5, 4),
    fTex: inv("(k+1)^{2}"),
    f: (k) => q(1, (k + 1) ** 2),
    gTex: inv("k(k+1)^{2}"),
    g: (k) => q(1, k * (k + 1) ** 2),
    proof: [
      `(ⅰ) $n=2$일 때, (좌변)$=${blank("가")}$, (우변)$=\\dfrac{3}{2}$이므로 부등식 ㉠이 성립한다.`,
      `(ⅱ) $n=k$ $(k\\ge 2)$일 때, 부등식 ㉠이 성립한다고 가정하면 $${lhs("k")}<2-${inv("k")}$`,
      `이 부등식의 양변에 $${blank("나")}$를 더하면 $${lhsK}<2-${inv("k")}+${blank("나")}$`,
      `이때 $\\left(2-${inv("k")}+${blank("나")}\\right)-\\left(2-${inv("k+1")}\\right)=-${blank("다")}<0$이므로 $${lhsK}<2-${inv("k+1")}$`,
    ],
    why: [
      `$n=2$일 때 좌변은 $1+${inv("2^{2}")}=\\dfrac{5}{4}$이므로 (가)는 $\\dfrac{5}{4}$`,
      `$n=k+1$일 때의 좌변을 만들려면 양변에 $${inv("(k+1)^{2}")}$${eul(inv("(k+1)^{2}"))} 더해야 하므로 $f(k)=${inv("(k+1)^{2}")}$`,
      `$-${inv("k")}+${inv("(k+1)^{2}")}+${inv("k+1")}=\\dfrac{-(k+1)^{2}+k+k(k+1)}{k(k+1)^{2}}=-${inv("k(k+1)^{2}")}$이므로 $g(k)=${inv("k(k+1)^{2}")}$`,
    ],
  };
}

/** 1/4+1/9+…+1/(n+1)² < 1-1/(n+1) */
function shiftedBound(): Induction {
  const lhs = (v: string) =>
    `${inv("2^{2}")}+${inv("3^{2}")}+\\cdots +${inv(v === "n" ? "(n+1)^{2}" : "(k+1)^{2}")}`;
  const lhsK = `${lhs("k")}+${blank("나")}`;
  return {
    ineq: (v) => `${lhs(v)}<1-${inv(`${v}+1`)}`,
    from: 1,
    p: q(1, 4),
    fTex: inv("(k+2)^{2}"),
    f: (k) => q(1, (k + 2) ** 2),
    gTex: inv("(k+1)(k+2)^{2}"),
    g: (k) => q(1, (k + 1) * (k + 2) ** 2),
    proof: [
      `(ⅰ) $n=1$일 때, (좌변)$=${blank("가")}$, (우변)$=\\dfrac{1}{2}$이므로 부등식 ㉠이 성립한다.`,
      `(ⅱ) $n=k$일 때, 부등식 ㉠이 성립한다고 가정하면 $${lhs("k")}<1-${inv("k+1")}$`,
      `이 부등식의 양변에 $${blank("나")}$를 더하면 $${lhsK}<1-${inv("k+1")}+${blank("나")}$`,
      `이때 $\\left(1-${inv("k+1")}+${blank("나")}\\right)-\\left(1-${inv("k+2")}\\right)=-${blank("다")}<0$이므로 $${lhsK}<1-${inv("k+2")}$`,
    ],
    why: [
      `$n=1$일 때 좌변은 $${inv("2^{2}")}=\\dfrac{1}{4}$이므로 (가)는 $\\dfrac{1}{4}$`,
      `$n=k+1$일 때 좌변의 마지막 항은 $${inv("(k+2)^{2}")}$이므로 $f(k)=${inv("(k+2)^{2}")}$`,
      `$-${inv("k+1")}+${inv("(k+2)^{2}")}+${inv("k+2")}=\\dfrac{-(k+2)^{2}+(k+1)+(k+1)(k+2)}{(k+1)(k+2)^{2}}=-${inv("(k+1)(k+2)^{2}")}$이므로 $g(k)=${inv("(k+1)(k+2)^{2}")}$`,
    ],
  };
}

/** 1+1/4+…+1/n² > 3n/(2n+1) */
function lowerBound(): Induction {
  const lhs = (v: string) =>
    `1+${inv("2^{2}")}+${inv("3^{2}")}+\\cdots +${inv(sq(v))}`;
  const lhsK = `${lhs("k")}+${blank("나")}`;
  const right = "\\dfrac{3k}{2k+1}";
  const next = "\\dfrac{3(k+1)}{2k+3}";
  const den = "(k+1)^{2}(2k+1)(2k+3)";
  return {
    ineq: (v) => `${lhs(v)}>\\dfrac{3${v}}{2${v}+1}`,
    from: 2,
    p: q(5, 4),
    fTex: inv("(k+1)^{2}"),
    f: (k) => q(1, (k + 1) ** 2),
    gTex: "k(k+2)",
    g: (k) => q(k * (k + 2)),
    proof: [
      `(ⅰ) $n=2$일 때, (좌변)$=${blank("가")}$, (우변)$=\\dfrac{6}{5}$이므로 부등식 ㉠이 성립한다.`,
      `(ⅱ) $n=k$ $(k\\ge 2)$일 때, 부등식 ㉠이 성립한다고 가정하면 $${lhs("k")}>${right}$`,
      `이 부등식의 양변에 $${blank("나")}$를 더하면 $${lhsK}>${right}+${blank("나")}$`,
      `이때 $\\left(${right}+${blank("나")}\\right)-${next}=\\dfrac{${blank("다")}}{${den}}>0$이므로 $${lhsK}>${next}$`,
    ],
    why: [
      `$n=2$일 때 좌변은 $1+${inv("2^{2}")}=\\dfrac{5}{4}$이므로 (가)는 $\\dfrac{5}{4}$`,
      `$n=k+1$일 때의 좌변을 만들려면 양변에 $${inv("(k+1)^{2}")}$${eul(inv("(k+1)^{2}"))} 더해야 하므로 $f(k)=${inv("(k+1)^{2}")}$`,
      `$${right}-${next}=-\\dfrac{3}{(2k+1)(2k+3)}$이므로 통분한 분자는 $(2k+1)(2k+3)-3(k+1)^{2}=k^{2}+2k$, 즉 $g(k)=k(k+2)$`,
    ],
  };
}

function inductionBlank(rng: Rng): GapBody {
  return attempt(() => {
    const kind = randInt(rng, 0, 2);
    const it = [upperBound, shiftedBound, lowerBound][kind]!();
    const [u, w] = [randInt(rng, 2, 9), randInt(rng, 2, 9)];
    const ask = randInt(rng, 0, 2);
    const [fu, gw] = [it.f(u), it.g(w)];
    const [askTex, ans] = (
      [
        [`p\\times f(${u})\\times g(${w})`, qMul(it.p, qMul(fu, gw))],
        [`\\dfrac{p\\times f(${u})}{g(${w})}`, qDiv(qMul(it.p, fu), gw)],
        [`\\dfrac{p\\times g(${w})}{f(${u})}`, qDiv(qMul(it.p, gw), fu)],
      ] as const
    )[ask]!;
    if (ans.d > 30 || ans.n > 150 || ans.n === ans.d) return null;
    const x = qTex(it.p);
    const flip = (z: Q) => qTex(qDiv(q(1), z));
    const calc = [
      `${x}\\times ${qTex(fu)}\\times ${qTex(gw)}`,
      `${x}\\times ${qTex(fu)}\\times ${flip(gw)}`,
      `${x}\\times ${qTex(gw)}\\times ${flip(fu)}`,
    ][ask]!;
    return {
      content: [
        `다음은 ${it.from === 1 ? "모든 자연수 $n$" : `$n\\ge ${it.from}$인 모든 자연수 $n$`}에 대하여 부등식`,
        `$${it.ineq("n")}$ $\\cdots$ ㉠`,
        "이 성립함을 수학적 귀납법으로 증명한 것이다.",
        ...it.proof,
        "즉 $n=k+1$일 때도 부등식 ㉠이 성립한다.",
        `(ⅰ), (ⅱ)에서 부등식 ㉠은 ${it.from === 1 ? "모든 자연수 $n$" : `$n\\ge ${it.from}$인 모든 자연수 $n$`}에 대하여 성립한다.`,
        `위의 (가)에 알맞은 수를 $p$, (나), (다)에 알맞은 식을 각각 $f(k)$, $g(k)$라 할 때, $${askTex}$의 값을 구하시오.`,
      ].join("\n"),
      answer: qAnswer(ans),
      solution: [
        ...it.why,
        `$p=${qTex(it.p)}$, $f(${u})=${qTex(fu)}$, $g(${w})=${qTex(gw)}$이므로 $${askTex}=${calc}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { kind, u, w, ask },
    };
  }, 3000);
}

// ───────────────────────────── 등록 ─────────────────────────────

const entry = (
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => GapBody,
) => gapEntry(대수, section, id, title, make);

export const GAP2_ALGEBRA: HighTypeEntry[] = [
  entry(
    "시그마의 뜻과 성질",
    "AL-001",
    "시그마의 성질을 이용한 합 계산",
    sigmaLinear,
  ),
  entry(
    "등차수열",
    "AL-002",
    "두 조건으로 등차수열의 항 구하기",
    arithTwoConditions,
  ),
  entry(
    "등비수열의 합",
    "AL-004",
    "부분합 두 개로 수열의 합·항 구하기",
    geomTwoSums,
  ),
  entry("등비수열", "AL-005", "등차중항과 등비중항의 연립", twoMeans),
  entry(
    "거듭제곱근의 성질과 계산",
    "AL-010",
    "거듭제곱근의 곱셈 계산",
    rootProduct,
  ),
  entry(
    "등비수열의 합",
    "AL-017",
    "등비수열의 구간별 부분합으로 다음 부분합 구하기",
    blockSums,
  ),
  entry(
    "여러 가지 수열의 합",
    "AL-019",
    "합의 식에서 일반항을 구해 부분분수로 합 구하기",
    partialFractions,
  ),
  entry(
    "등차수열의 합",
    "AL-020",
    "상수항이 있는 합의 식에서 항의 값 구하기",
    sumWithConstant,
  ),
  entry("등비수열", "AL-026", "두 항의 비로 등비수열의 항 구하기", geomRatio),
  entry(
    "거듭제곱근의 뜻",
    "AL-029",
    "실수인 거듭제곱근의 개수 함수의 합",
    countFunction,
  ),
  entry(
    "등차수열",
    "AL-031",
    "두 항이 주어진 등차수열의 다른 항 구하기",
    arithTwoTerms,
  ),
  entry(
    "수열의 귀납적 정의",
    "AL-036",
    "귀납적으로 정의된 수열의 항 구하기",
    recursiveTerm,
  ),
  entry(
    "수학적 귀납법",
    "AL-037",
    "제곱의 역수 합 부등식의 귀납법 빈칸",
    inductionBlank,
  ),
  entry("등차수열의 합", "AL-038", "등차수열 각 항의 절댓값의 합", absoluteSum),
  entry(
    "등비수열",
    "AL-039",
    "두 수 사이에 넣은 수의 개수 구하기",
    insertedCount,
  ),
  entry(
    "여러 가지 수열의 합",
    "AL-041",
    "등차수열 제곱근 합의 분모 유리화",
    rationalizeSum,
  ),
  entry(
    "자연수의 거듭제곱의 합",
    "AL-042",
    "이차방정식 두 근의 제곱의 합과 시그마",
    rootsSquareSum,
  ),
  entry(
    "거듭제곱근의 뜻",
    "AL-043",
    "실수인 세제곱근·네제곱근의 개수의 합",
    countRealRoots,
  ),
];
