/**
 * 중학 보강 4차 2차 — 중3-1 셋째 묶음 M3-135 ~ M3-137 (규칙 fix-mid2a · fix-mid3a).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례(검토 번호)다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(`midKit`). 넷이 안 되면 단답형만.
 *    핵심 실수(`core`)가 정답과 같으면 목록이 서지 않는다.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 * 🔴 단원의 도구(fix-mid3a 1 · 3 — 표는 `midH.ts` 머리) — M3-135 · M3-136 은 «근호를 포함한 식의 계산»
 *    (곱셈 · 나눗셈 · 근호 밖의 수 · 분모의 유리화), M3-137 은 «다항식의 곱셈»(곱셈 공식)까지만 쓴다.
 *    인수분해 · 근과 계수의 관계는 쓰지 않는다.
 * 🔴 보기의 크기 · 꼴이 물음과 맞아야 한다(fix-mid3a ②) — 보기는 모두 정답과 같은 꼴(같은 문자 · 같은 근호)이다.
 */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { eulReul } from "../m2Josa";
import type { TypeEntry } from "../types";
import {
  type Built,
  choose5,
  fixedCatalog,
  type Named,
  type Opt,
  type WrongOpt,
  wrongs4,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────────── 글 도우미 ─────────────────────────────

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));

/** c·body — c 가 ±1 이면 숫자를 안 쓴다. 첫 항이 아니면 + 를 붙인다. */
function coefTex(c: number, body: string, first: boolean): string {
  if (c === 0) return "";
  const sign = c < 0 ? "-" : first ? "" : "+";
  const abs = Math.abs(c);
  return `${sign}${abs === 1 && body ? "" : abs}${body}`;
}

/** p + q√r — 정수를 앞에 */
function surd(p: number, q: number, r: number): string {
  if (q === 0) return `${p}`;
  if (p === 0) return coefTex(q, `\\sqrt{${r}}`, true);
  return `${p}${coefTex(q, `\\sqrt{${r}}`, false)}`;
}

/** √N = k√s (s 에 제곱 인수 없음) */
function simp(N: number): [number, number] {
  let k = 1;
  let s = N;
  for (let f = 2; f * f <= s; f += 1)
    while (s % (f * f) === 0) {
      s /= f * f;
      k *= f;
    }
  return [k, s];
}

/** p/q 를 기약분수로 — 정수면 정수 */
function fracTex(p: number, q: number): string {
  if (q < 0) return fracTex(-p, -q);
  const g = gcd(p, q);
  const [a, b] = [p / g, q / g];
  if (b === 1) return `${a}`;
  return a < 0 ? `-\\dfrac{${-a}}{${b}}` : `\\dfrac{${a}}{${b}}`;
}

/** (num/den)·letter — 첫 항이 아니면 + 를 붙인다 */
function letterTerm(
  num: number,
  den: number,
  letter: string,
  first: boolean,
): string {
  const g = gcd(num, den);
  const [n, d] = [num / g, den / g];
  if (d === 1) return coefTex(n, letter, first);
  const sign = n < 0 ? "-" : first ? "" : "+";
  return Math.abs(n) === 1
    ? `${sign}\\dfrac{${letter}}{${d}}`
    : `${sign}\\dfrac{${Math.abs(n)}}{${d}}${letter}`;
}

/** √m + k 꼴 — 근호를 앞에 */
const rootPlus = (m: number, k: number) =>
  `\\sqrt{${m}}${k > 0 ? "+" : "-"}${Math.abs(k)}`;

/** 생성기 객관식의 뼈대 — 보기 다섯 · 핵심 실수 · 해설 끝 줄 */
function mcq(
  right: Opt,
  wrong: readonly WrongOpt[],
  seed: readonly number[],
  why: string,
) {
  const c = choose5(right, wrong, seed);
  if (!c) throw new Error(`보기가 모자란다: ${why}`);
  return c;
}

// ───────────────────────────── M3-135 문자로 둔 근호 · 대입 ─────────────────────────────

/**
 * 033 `neg` — $a<0$, $b<0$, $ab=K$ 일 때 $c_1a\sqrt{\frac{b}{a}}+c_2b\sqrt{\frac{a}{b}}$.
 * 음수 $a$ 는 $-\sqrt{a^{2}}$ 로 근호 안에 넣는다 — 부호를 안 붙이는 실수가 핵심. 오답이 셋뿐이라 단답형만.
 */
type NegRow = { tag: "neg"; c1: number; c2: number; K: number };
function negFrom({ c1, c2, K }: NegRow): Built {
  const t = c1 + c2;
  if (t === 0) throw new Error(`답이 0`);
  const [k, s] = simp(K);
  if (k === 1) throw new Error(`√K 가 간단히 되지 않는다`);
  const ans = -t * k * Math.sqrt(s);
  const ansTex = coefTex(-t * k, `\\sqrt{${s}}`, true);
  const v = (x: number) => x * k * Math.sqrt(s);
  const named: Named[] = [
    { name: "a, b 를 양수처럼 근호 안에 넣음", v: v(t) },
    { name: "앞 항에만 부호를 붙임", v: v(-c1 + c2) },
    { name: "뒤 항에만 부호를 붙임", v: v(c1 - c2) },
  ];
  const E = `${coefTex(c1, "a", true)}\\sqrt{\\dfrac{b}{a}}${coefTex(c2, "b", false)}\\sqrt{\\dfrac{a}{b}}`;
  return {
    key: `neg|${c1}|${c2}|${K}`,
    tag: "neg",
    answer: ans,
    named,
    core: ["a, b 를 양수처럼 근호 안에 넣음"],
    body: {
      content: `$a<0$, $b<0$이고 $ab=${K}$일 때, $${E}$의 값을 구하시오.`,
      answer: `$${ansTex}$`,
      distractors: [],
      solution: [
        `$a<0$, $b<0$이므로 $\\dfrac{b}{a}>0$, $\\dfrac{a}{b}>0$이고 $a=-\\sqrt{a^{2}}$, $b=-\\sqrt{b^{2}}$이다.`,
        `$a\\sqrt{\\dfrac{b}{a}}=-\\sqrt{a^{2}\\times\\dfrac{b}{a}}=-\\sqrt{ab}$, $b\\sqrt{\\dfrac{a}{b}}=-\\sqrt{b^{2}\\times\\dfrac{a}{b}}=-\\sqrt{ab}$이다.`,
        `따라서 주어진 식은 $${c1 === 1 ? "" : c1}(-\\sqrt{ab})${c2 < 0 ? "-" : "+"}${Math.abs(c2) === 1 ? "" : Math.abs(c2)}(-\\sqrt{ab})=${coefTex(-t, "\\sqrt{ab}", true)}=${coefTex(-t, `\\sqrt{${K}}`, true)}=${ansTex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c1, c2, K },
    },
  };
}

/**
 * 073 `sym` — $\sqrt{m}=a$, $\sqrt{n}=b$ 일 때 $\sqrt{t^{2}n}\pm\sqrt{0.\square}$ 를 $a$, $b$ 로.
 * 소수의 근호는 분모 100 의 근호 10 으로 꺼낸다 — 분모 100 을 그대로 꺼내는 실수가 핵심.
 */
type SymRow = {
  tag: "sym";
  m: number;
  n: number;
  /** √(s²m/100) = s·a/10 */
  s: number;
  /** √(t²n) = t·b */
  t: number;
  op: 1 | -1;
};
function symFrom({ m, n, s, t, op }: SymRow): Built {
  const dec = s * s * m;
  if (dec >= 100 || dec % 10 === 0) throw new Error(`소수가 아니다: ${dec}`);
  const decTex = `0.${String(dec).padStart(2, "0")}`;
  const A = Math.sqrt(m);
  const B = Math.sqrt(n);
  const opt = (tb: number, sa: [number, number], tex?: string): Opt => ({
    tex:
      tex ??
      `${coefTex(tb, "b", true)}${letterTerm(op * sa[0], sa[1], "a", false)}`,
    v: tb * B + (op * sa[0] * A) / sa[1],
  });
  const right = opt(t, [s, 10]);
  const wrong: WrongOpt[] = [
    { name: "분모 100 을 근호 밖으로 그대로 꺼냄", ...opt(t, [s, 100]) },
    {
      name: "근호 밖으로 꺼낼 때 제곱수를 그대로 꺼냄",
      ...opt(t * t, [s * s, 10]),
    },
    {
      name: "a 와 b 를 바꿔 씀",
      tex: `${coefTex(t, "a", true)}${letterTerm(op * s, 10, "b", false)}`,
      v: t * A + (op * s * B) / 10,
    },
    { name: "소수의 분모를 빠뜨림", ...opt(t, [s, 1]) },
  ];
  const c = mcq(right, wrong, [m, n, s, t, op], `sym ${m} ${n}`);
  const E = `\\sqrt{${t * t * n}}${op === 1 ? "+" : "-"}\\sqrt{${decTex}}`;
  const decVal = letterTerm(s, 10, "a", true);
  return {
    key: `sym|${m}|${n}|${s}|${t}|${op}`,
    tag: "sym",
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["분모 100 을 근호 밖으로 그대로 꺼냄"],
    body: {
      content: [
        `$\\sqrt{${m}}=a$, $\\sqrt{${n}}=b$일 때, 다음 식을 $a$, $b$를 사용하여 나타낸 것은?`,
        `$${E}$`,
        ...c.lines,
      ].join("\n"),
      answer: CHOICE_MARKS[c.at]!,
      solution: [
        `$\\sqrt{${t * t * n}}=\\sqrt{${t}^{2}\\times ${n}}=${t}\\sqrt{${n}}=${t}b$이다.`,
        `$\\sqrt{${decTex}}=\\sqrt{\\dfrac{${dec}}{100}}=\\dfrac{\\sqrt{${dec}}}{10}=\\dfrac{${s}\\sqrt{${m}}}{10}=${decVal}$이다.`,
        `따라서 주어진 식은 $${right.tex}$이고, 답은 ${CHOICE_MARKS[c.at]}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { m, n, s, t, op },
    },
  };
}

/**
 * 078 `mul` — $x=\sqrt{m}+k$ 일 때 $\sqrt{m}x-jx$ 를 분배해 정리한다.
 * 뒤 항 $-jx$ 를 풀 때 둘째 항의 부호를 안 바꾸는 실수가 핵심.
 */
type MulRow = { tag: "mul"; m: number; k: number; j: number };
function mulFrom({ m, k, j }: MulRow): Built {
  if (k === j) throw new Error(`답이 유리수`);
  const R = Math.sqrt(m);
  const o = (p: number, q: number): Opt => ({
    tex: surd(p, q, m),
    v: p + q * R,
  });
  const right = o(m - j * k, k - j);
  const wrong: WrongOpt[] = [
    { name: "−jx 를 풀 때 둘째 항의 부호를 안 바꿈", ...o(m + j * k, k - j) },
    { name: "√m×√m 을 √m 으로 계산", ...o(-j * k, 1 + k - j) },
    { name: "−j 를 √m 에만 곱함", ...o(m + k, k - j) },
    { name: "√m 을 k 에 곱하지 않음", ...o(m + k - j * k, -j) },
  ];
  const c = mcq(right, wrong, [m, k, j], `mul ${m} ${k} ${j}`);
  const jx = `${j === 1 ? "" : j}x`;
  return {
    key: `mul|${m}|${k}|${j}`,
    tag: "mul",
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["−jx 를 풀 때 둘째 항의 부호를 안 바꿈"],
    body: {
      content: [
        `$x=${rootPlus(m, k)}$일 때, $\\sqrt{${m}}x-${jx}$의 값은?`,
        ...c.lines,
      ].join("\n"),
      answer: CHOICE_MARKS[c.at]!,
      solution: [
        `$\\sqrt{${m}}x=\\sqrt{${m}}(${rootPlus(m, k)})=${surd(m, k, m)}$이다.`,
        `$${jx}=${j === 1 ? "" : j}(${rootPlus(m, k)})=${surd(j * k, j, m)}$이다.`,
        `따라서 $\\sqrt{${m}}x-${jx}=(${surd(m, k, m)})-(${surd(j * k, j, m)})=${right.tex}$이고, 답은 ${CHOICE_MARKS[c.at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { m, k, j },
    },
  };
}

/**
 * 082 `ratio` — $x=\sqrt{n}+\frac{k}{\sqrt{n}}$, $y=\sqrt{n}-\frac{k}{\sqrt{n}}$ 일 때 $\frac{x}{y}$.
 * 분모를 유리화해 $\frac{k}{\sqrt n}=\frac{k\sqrt n}{n}$ — $n$ 으로 나누지 않는 실수가 핵심.
 */
type RatioRow = { tag: "ratio"; n: number; k: number };
function ratioFrom({ n, k }: RatioRow): Built {
  if (k < 2 || k >= n) throw new Error(`k 의 범위`);
  const o = (p: number, q: number): Opt => ({ tex: fracTex(p, q), v: p / q });
  const right = o(n + k, n - k);
  const wrong: WrongOpt[] = [
    { name: "k/√n 을 k√n 으로(n 으로 안 나눔)", ...o(1 + k, 1 - k) },
    { name: "k/√n 을 √n/k 로", ...o(k + 1, k - 1) },
    { name: "x/y 대신 y/x 를 구함", ...o(n - k, n + k) },
    { name: "y 의 빼기를 더하기로 읽음", ...o(1, 1) },
  ];
  // x 는 양수 둘의 합, y 도 양수라 x/y > 1 — 1 이하의 보기는 풀지 않고 지워진다. 단답형만(fix-mid3b 5)
  const kn = `\\dfrac{${k}\\sqrt{${n}}}{${n}}`;
  return {
    key: `ratio|${n}|${k}`,
    tag: "ratio",
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["k/√n 을 k√n 으로(n 으로 안 나눔)"],
    body: {
      content: `$x=\\sqrt{${n}}+\\dfrac{${k}}{\\sqrt{${n}}}$, $y=\\sqrt{${n}}-\\dfrac{${k}}{\\sqrt{${n}}}$일 때, $\\dfrac{x}{y}$의 값을 구하시오.`,
      answer: `$${right.tex}$`,
      distractors: [],
      solution: [
        `$\\dfrac{${k}}{\\sqrt{${n}}}=\\dfrac{${k}\\times\\sqrt{${n}}}{\\sqrt{${n}}\\times\\sqrt{${n}}}=${kn}$이다.`,
        `$x=\\sqrt{${n}}+${kn}=\\dfrac{${n + k}\\sqrt{${n}}}{${n}}$, $y=\\sqrt{${n}}-${kn}=\\dfrac{${n - k}\\sqrt{${n}}}{${n}}$이다.`,
        `따라서 $\\dfrac{x}{y}=\\dfrac{${n + k}\\sqrt{${n}}}{${n}}\\div\\dfrac{${n - k}\\sqrt{${n}}}{${n}}=${right.tex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, k },
    },
  };
}

type RootLetterRow = NegRow | SymRow | MulRow | RatioRow;

// ───────────────────────────── M3-136 유리화한 수의 정수 부분과 소수 부분 ─────────────────────────────

/** √N 을 둘러싼 소수 d 자리 어림 — [아래, 위] (×10^d 한 정수) */
function bounds(N: number, d: number): [number, number] {
  const u = 10 ** d;
  const lo = Math.floor(Math.sqrt(N) * u);
  if (lo * lo >= N * u * u || (lo + 1) * (lo + 1) <= N * u * u)
    throw new Error(`어림이 어긋난다: ${N}`);
  return [lo, lo + 1];
}
const decOf = (x: number, d: number) => (x / 10 ** d).toFixed(d);

/**
 * 056 — $\frac{k}{\sqrt{p}-\sqrt{n}}$ 를 유리화하면 $f(\sqrt{p}+\sqrt{n})$ ($f=\frac{k}{p-n}$, 자연수).
 * 그 정수 부분 $a$ · 소수 부분 $b$ 로 $a-b$. 분모가 두 항인 유리화라 «다항식의 곱셈»에 둔다(fix-mid3b 1).
 * 두 근호의 정수 부분을 더해 정수 부분으로 삼는 실수가 핵심(두 소수 부분의 합이 1 을 넘는 줄만 쓴다).
 * `d1` 은 $k=1$, `dk` 는 $k=p-n\ge 2$, `dm` 은 $f\ge 2$ — 분자를 버리고 분모의 부호만 바꿔도 맞는 일이 없다(fix-mid3b 3).
 *
 * 보기: $a-b$ 는 양수이고 주어진 수보다 작다. 그 밖의 값(0 이하 · 주어진 수 이상)은 풀지 않고 지워진다 —
 * 그런 보기가 둘 이상이면 단답형만 낸다(fix-mid3b 4). «두 제곱근을 모두 올림»한 값은 늘 주어진 수보다 크고
 * «a+b» 는 주어진 수 그대로라, 지금 줄은 모두 단답형이다.
 */
type FracPartRow = {
  tag: "d1" | "dk" | "dm";
  n: number;
  p: number;
  /** 분자 — 없으면 p−n */
  k?: number;
  /** 정답 자리를 고르게 하는 씨앗(답과 무관) */
  salt?: number;
};
function fracPartFrom({ tag, n, p, k: k0, salt = 0 }: FracPartRow): Built {
  const k = k0 ?? p - n;
  const f = k / (p - n);
  if (p <= n || !Number.isInteger(f)) throw new Error(`f 가 자연수가 아니다`);
  const want = f >= 2 ? "dm" : k === 1 ? "d1" : "dk";
  if (tag !== want) throw new Error(`꼴이 다르다: ${tag} ≠ ${want}`);
  // 어림하는 두 수 — f√p = √(f²p)
  const P = f * f * p;
  const N = f * f * n;
  const X = Math.sqrt(P) + Math.sqrt(N);
  const A = Math.floor(X);
  const A2 = Math.floor(Math.sqrt(P)) + Math.floor(Math.sqrt(N));
  const A4 = Math.ceil(Math.sqrt(P)) + Math.ceil(Math.sqrt(N));
  // 어림: 소수 첫째 자리로 정수 부분이 갈리지 않으면 둘째 자리까지
  let d = 1;
  let bp = bounds(P, d);
  let bn = bounds(N, d);
  while (
    Math.floor((bp[0] + bn[0]) / 10 ** d) !==
    Math.floor((bp[1] + bn[1]) / 10 ** d - 1e-9)
  ) {
    d += 1;
    if (d > 3) throw new Error(`어림이 모자란다: ${n} ${p}`);
    bp = bounds(P, d);
    bn = bounds(N, d);
  }
  const rp = `\\sqrt{${p}}`;
  const rn = `\\sqrt{${n}}`;
  const conj = `${rp}+${rn}`;
  const fx = f === 1 ? "" : `${f}`;
  const sp = `${fx}${rp}`;
  const sn = `${fx}${rn}`;
  const both = `${sp}+${sn}`;
  const o = (v: number, tex: string): Opt => ({ v, tex });
  const right = o(2 * A - X, `${2 * A}-${sp}-${sn}`);
  // 분모를 (√p)²+(√n)² 으로 계산 — k(√p+√n)/(p+n)
  const g = gcd(k, p + n);
  const [kk, den] = [k / g, (p + n) / g];
  const Y = (kk * (Math.sqrt(p) + Math.sqrt(n))) / den;
  const A3 = Math.floor(Y);
  const yTex =
    den === 1
      ? `${kk === 1 ? "" : kk}(${conj})`
      : `\\dfrac{${kk === 1 ? conj : `${kk}(${conj})`}}{${den}}`;
  const wrong: WrongOpt[] = [
    {
      name: "두 근호의 정수 부분을 더해 정수 부분으로",
      ...o(2 * A2 - X, `${2 * A2}-${sp}-${sn}`),
    },
    { name: "a−b 대신 a+b 를 구함", ...o(X, both) },
    {
      name: "두 제곱근을 모두 올림해 더한 수를 정수 부분으로",
      ...o(2 * A4 - X, `${2 * A4}-${sp}-${sn}`),
    },
    {
      name: "분모를 (√p)²+(√n)² 으로 계산",
      ...o(2 * A3 - Y, A3 === 0 ? `-${yTex}` : `${2 * A3}-${yTex}`),
    },
  ];
  // 풀지 않고 지워지는 보기 — a−b 는 0 보다 크고 주어진 수보다 작다
  const gone = wrong.filter((w) => w.v <= 1e-9 || w.v >= X - 1e-9).length;
  const c =
    gone >= 2 ? null : mcq(right, wrong, [n, p, salt], `${tag} ${n} ${p}`);
  const frac = `\\dfrac{${k}}{${rp}-${rn}}`;
  const over = `\\dfrac{${k === 1 ? conj : `${k}(${conj})`}}{(${rp})^{2}-(${rn})^{2}}`;
  const tail =
    k === 1
      ? conj
      : f === 1
        ? `\\dfrac{${k}(${conj})}{${k}}=${conj}`
        : `\\dfrac{${k}(${conj})}{${p - n}}=${f}(${conj})=${both}`;
  const bLine = (M2: number, b: [number, number]) =>
    `$${decOf(b[0], d)}^{2}=${decOf(b[0] * b[0], 2 * d)}$, $${decOf(b[1], d)}^{2}=${decOf(b[1] * b[1], 2 * d)}$이므로 $${decOf(b[0], d)}<\\sqrt{${M2}}<${decOf(b[1], d)}$이다.`;
  const ask = `$${frac}$의 정수 부분을 $a$, 소수 부분을 $b$라 할 때, $a-b$의 값`;
  return {
    key: k0 === undefined ? `${tag}|${n}|${p}` : `${tag}|${n}|${p}|${k}`,
    tag,
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["두 근호의 정수 부분을 더해 정수 부분으로"],
    body: {
      content: c ? [`${ask}은?`, ...c.lines].join("\n") : `${ask}을 구하시오.`,
      answer: c ? CHOICE_MARKS[c.at]! : `$${right.tex}$`,
      ...(c ? {} : { distractors: [] }),
      solution: [
        `분모와 분자에 $${conj}$${eulReul(n)} 곱하면 $${frac}=${over}=${tail}$이다.`,
        ...(f === 1
          ? []
          : [
              `$${sp}=\\sqrt{${P}}$, $${sn}=\\sqrt{${N}}$이므로 $${both}=\\sqrt{${P}}+\\sqrt{${N}}$이다.`,
            ]),
        bLine(P, bp),
        bLine(N, bn),
        `두 부등식을 더하면 $${decOf(bp[0] + bn[0], d)}<${both}<${decOf(bp[1] + bn[1], d)}$이므로 $a=${A}$, $b=${both}-${A}$이다.`,
        `따라서 $a-b=${A}-(${both}-${A})=${right.tex}$${c ? `이고, 답은 ${CHOICE_MARKS[c.at]}이다.` : "이다."}`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, p, k, f, a: A, d, short: c ? 0 : 1 },
    },
  };
}

// ───────────────────────────── M3-137 곱셈 공식으로 식의 값 ─────────────────────────────

/**
 * 101 `val` — $x=\frac{d}{\sqrt{m}+c}$ ($d=m-c^{2}$) 를 유리화하면 $x=\sqrt{m}-c$.
 * $x+c=\sqrt{m}$ 을 제곱해 $x^{2}+2cx=m-c^{2}$ 로 $\alpha x^{2}+2\alpha cx+e$ 의 값.
 * 제곱할 때 $c^{2}$ 을 빠뜨리는 실수가 핵심.
 */
type ValRow = {
  tag: "val";
  m: number;
  c: number;
  al: number;
  e: number;
  /** 분자 — 없으면 m−c². 있으면 `valScaled`(fix-mid3b 3) */
  num?: number;
};
function valFrom(row: ValRow): Built {
  if (row.num !== undefined) return valScaled(row, row.num);
  const { m, c, al, e } = row;
  const d = m - c * c;
  if (d <= 0) throw new Error(`분자가 양수가 아니다`);
  const ans = al * d + e;
  const named: Named[] = [
    { name: "x+c=√m 을 제곱할 때 c² 을 빠뜨림", v: al * m + e },
    { name: "c² 을 옮길 때 부호를 바꾸지 않음", v: al * (m + c * c) + e },
    { name: "α 를 곱하지 않음", v: d + e },
    { name: "상수항 e 를 더하지 않음", v: al * d },
  ];
  const conj = rootPlus(m, -c);
  const lhs = `${al}x^{2}${coefTex(2 * al * c, "x", false)}${e > 0 ? "+" : "-"}${Math.abs(e)}`;
  const den = rootPlus(m, c);
  const quad = `x^{2}${coefTex(2 * c, "x", false)}`;
  return {
    key: `val|${m}|${c}|${al}|${e}`,
    tag: "val",
    answer: ans,
    named,
    core: ["x+c=√m 을 제곱할 때 c² 을 빠뜨림"],
    body: {
      content: `$x=\\dfrac{${d}}{${den}}$일 때, $${lhs}$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `분모와 분자에 $${conj}$${eulReul(Math.abs(c))} 곱하면 $x=\\dfrac{${d === 1 ? conj : `${d}(${conj})`}}{(\\sqrt{${m}})^{2}-${c * c}}=${conj}$이다.`,
        `$x${c > 0 ? "+" : "-"}${Math.abs(c)}=\\sqrt{${m}}$의 양변을 제곱하면 $${quad}+${c * c}=${m}$이므로 $${quad}=${d}$이다.`,
        `따라서 $${lhs}=${al}(${quad})${e > 0 ? "+" : "-"}${Math.abs(e)}=${al}\\times ${d}${e > 0 ? "+" : "-"}${Math.abs(e)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { m, c, al, e, d },
    },
  };
}

/**
 * `val` 의 분자가 m−c² 과 다른 줄 — $x=\frac{num}{\sqrt{m}+c}=\frac{h}{g}(\sqrt{m}-c)$ ($\frac{h}{g}$ 는 기약).
 * $gx+hc=h\sqrt{m}$ 을 제곱해 $g^{2}x^{2}+2ghcx=h^{2}(m-c^{2})$ 로 $\alpha g^{2}x^{2}+2\alpha ghcx+e$ 의 값.
 * 분자를 버리고 분모의 부호만 바꾸면($x=\sqrt{m}-c$) 값이 무리수가 되어 맞지 않는다(fix-mid3b 3).
 */
function valScaled({ m, c, al, e }: ValRow, num: number): Built {
  const D = m - c * c;
  if (D <= 0 || num <= 0) throw new Error(`분자 · 분모가 양수가 아니다`);
  if (num === D) throw new Error(`분자가 m−c² 이면 valFrom 의 꼴`);
  const gg = gcd(num, D);
  const [h, g] = [num / gg, D / gg];
  const S = h * h * D;
  const ans = al * S + e;
  const A2 = al * g * g;
  const B = 2 * al * g * h * c;
  // 분자를 버리고 x=√m−c 로 둔 값 — g²x²+2ghcx 의 무리수 부분 2gc(h−g)√m 이 남는다
  const x0 = Math.sqrt(m) - c;
  const named: Named[] = [
    { name: "x+c=√m 을 제곱할 때 c² 을 빠뜨림", v: al * h * h * m + e },
    {
      name: "c² 을 옮길 때 부호를 바꾸지 않음",
      v: al * h * h * (m + c * c) + e,
    },
    ...(al === 1 ? [] : [{ name: "α 를 곱하지 않음", v: S + e }]),
    { name: "상수항 e 를 더하지 않음", v: al * S },
    { name: "상수항 e 의 부호를 반대로", v: al * S - e },
    {
      name: "분자를 버리고 분모의 부호만 바꿈",
      v: A2 * x0 * x0 + B * x0 + e,
    },
  ];
  const conj = rootPlus(m, -c);
  const pm = (v: number) => `${v > 0 ? "+" : "-"}${Math.abs(v)}`;
  const quad = `${coefTex(g * g, "x^{2}", true)}${coefTex(2 * g * h * c, "x", false)}`;
  const lhs = `${coefTex(A2, "x^{2}", true)}${coefTex(B, "x", false)}${pm(e)}`;
  const den = rootPlus(m, c);
  const xTex =
    g === 1
      ? `${coefTex(h, `\\sqrt{${m}}`, true)}${pm(-h * c)}`
      : `\\dfrac{${h === 1 ? conj : `${h}(${conj})`}}{${g}}`;
  const gx = `${coefTex(g, "x", true)}${pm(h * c)}`;
  const hm = coefTex(h, `\\sqrt{${m}}`, true);
  return {
    key: `val|${m}|${c}|${al}|${e}|${num}`,
    tag: "val",
    answer: ans,
    named,
    core: ["x+c=√m 을 제곱할 때 c² 을 빠뜨림"],
    body: {
      content: `$x=\\dfrac{${num}}{${den}}$일 때, $${lhs}$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `분모와 분자에 $${conj}$${eulReul(Math.abs(c))} 곱하면 $x=\\dfrac{${num}(${conj})}{(\\sqrt{${m}})^{2}-${c * c}}=\\dfrac{${num}(${conj})}{${D}}=${xTex}$이다.`,
        `$${gx}=${hm}$의 양변을 제곱하면 $${quad}+${h * h * c * c}=${h * h * m}$이므로 $${quad}=${S}$이다.`,
        al === 1
          ? `따라서 $${lhs}=(${quad})${pm(e)}=${S}${pm(e)}=${ans}$이다.`
          : `따라서 $${lhs}=${al}(${quad})${pm(e)}=${al}\\times ${S}${pm(e)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { m, c, al, e, num, h, g },
    },
  };
}

/**
 * 089 `diff` — $(a\sqrt{m}+p)^{2}-(b\sqrt{m}+q)(b\sqrt{m}-q)$.
 * 완전제곱식의 가운데 항 $2ap\sqrt{m}$ 을 빠뜨리는 실수가 핵심.
 */
type DiffRow = {
  tag: "diff";
  a: number;
  p: number;
  b: number;
  q: number;
  m: number;
  /** 정답 자리를 고르게 하는 씨앗(답과 무관) */
  salt?: number;
};
function diffFrom({ a, p, b, q, m, salt = 0 }: DiffRow): Built {
  if (q <= 0) throw new Error(`q 는 양수`);
  const R = Math.sqrt(m);
  const o = (u: number, w: number): Opt => ({
    tex: surd(u, w, m),
    v: u + w * R,
  });
  const base = a * a * m + p * p - b * b * m + q * q;
  const right = o(base, 2 * a * p);
  const wrong: WrongOpt[] = [
    { name: "완전제곱식의 가운데 항을 빠뜨림", ...o(base, 0) },
    {
      name: "합차 곱의 q² 부호를 그대로 둠",
      ...o(base - 2 * q * q, 2 * a * p),
    },
    {
      name: "근호 앞의 수를 제곱하지 않음",
      ...o(a * m + p * p - b * m + q * q, 2 * a * p),
    },
    { name: "가운데 항의 2 를 빠뜨림", ...o(base, a * p) },
  ];
  const c = mcq(
    right,
    wrong,
    [a, p, b, q, m, salt],
    `diff ${a} ${p} ${b} ${q} ${m}`,
  );
  const ar = coefTex(a, `\\sqrt{${m}}`, true);
  const br = coefTex(b, `\\sqrt{${m}}`, true);
  const pT = `${p > 0 ? "+" : "-"}${Math.abs(p)}`;
  return {
    key: `diff|${a}|${p}|${b}|${q}|${m}`,
    tag: "diff",
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["완전제곱식의 가운데 항을 빠뜨림"],
    body: {
      content: [
        `$(${ar}${pT})^{2}-(${br}+${q})(${br}-${q})$${eulReul(q)} 간단히 한 것은?`,
        ...c.lines,
      ].join("\n"),
      answer: CHOICE_MARKS[c.at]!,
      solution: [
        `$(${ar}${pT})^{2}=(${ar})^{2}+2\\times ${a === 1 ? "" : a}\\sqrt{${m}}\\times ${p < 0 ? `(${p})` : p}+${p * p}=${surd(a * a * m + p * p, 2 * a * p, m)}$이다.`,
        `$(${br}+${q})(${br}-${q})=(${br})^{2}-${q * q}=${b * b * m - q * q}$이다.`,
        // 양수 하나는 괄호로 싸지 않는다 — 음수만(fix-mid3b 7)
        `따라서 주어진 식은 $(${surd(a * a * m + p * p, 2 * a * p, m)})-${b * b * m - q * q < 0 ? `(${b * b * m - q * q})` : b * b * m - q * q}=${right.tex}$이고, 답은 ${CHOICE_MARKS[c.at]}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { a, p, b, q, m },
    },
  };
}

// ───────────────────────────── 줄 ─────────────────────────────

/** 줄 하나로 문항을 짓는 함수들 — 시험이 부른다 */
export const MID_I_FROM = {
  negFrom,
  symFrom,
  mulFrom,
  ratioFrom,
  fracPartFrom,
  valFrom,
  diffFrom,
};

const ROOT_LETTER_ROWS: readonly RootLetterRow[] = [
  { tag: "neg", c1: 1, c2: 1, K: 12 },
  { tag: "neg", c1: 2, c2: -1, K: 18 },
  { tag: "neg", c1: 1, c2: 3, K: 20 },
  { tag: "sym", m: 2, n: 3, s: 2, t: 2, op: 1 },
  { tag: "sym", m: 2, n: 5, s: 3, t: 2, op: -1 },
  { tag: "sym", m: 3, n: 7, s: 3, t: 3, op: 1 },
  // j=1 이면 «−j 를 √m 에만 곱함»과 «둘째 항의 부호를 안 바꿈»이 같은 값 — j≥2
  { tag: "mul", m: 3, k: 4, j: 2 },
  { tag: "mul", m: 5, k: -1, j: 2 },
  { tag: "mul", m: 10, k: -2, j: 3 },
  { tag: "ratio", n: 5, k: 2 },
  { tag: "ratio", n: 7, k: 3 },
  { tag: "ratio", n: 11, k: 4 },
];
export const ROOT_LETTER_CATALOG = fixedCatalog(ROOT_LETTER_ROWS, (row) =>
  row.tag === "neg"
    ? negFrom(row)
    : row.tag === "sym"
      ? symFrom(row)
      : row.tag === "mul"
        ? mulFrom(row)
        : ratioFrom(row),
);

const FRAC_PART_ROWS: readonly FracPartRow[] = [
  // 두 근호의 소수 부분의 합이 1 을 넘는 줄만 — 핵심 실수가 정답과 갈린다. salt 는 정답 자리를 고르게
  { tag: "d1", n: 2, p: 3 },
  // 검토 91 · 87 · 94 — 분자가 p−n 과 달라 유리화를 건너뛰면 틀린다(fix-mid3b 3)
  { tag: "dm", n: 5, p: 7, k: 6, salt: 1 },
  { tag: "dm", n: 2, p: 5, k: 6, salt: 2 },
  { tag: "d1", n: 13, p: 14 },
  { tag: "d1", n: 22, p: 23 },
  { tag: "d1", n: 30, p: 31, salt: 9 },
  { tag: "dm", n: 2, p: 7, k: 10, salt: 3 },
  { tag: "dk", n: 3, p: 15, salt: 1 },
  { tag: "dk", n: 6, p: 14, salt: 5 },
  { tag: "dk", n: 7, p: 15 },
  { tag: "dk", n: 6, p: 15, salt: 4 },
  { tag: "dk", n: 14, p: 23, salt: 2 },
];
export const FRAC_PART_CATALOG = fixedCatalog(FRAC_PART_ROWS, fracPartFrom);

const POLY_ROWS: readonly (ValRow | DiffRow)[] = [
  { tag: "val", m: 5, c: 2, al: 2, e: -3 },
  { tag: "val", m: 10, c: 3, al: 3, e: 1 },
  { tag: "val", m: 7, c: 2, al: 2, e: 5 },
  // 검토 101 · 103 — 분자가 m−c² 과 달라 유리화를 건너뛰면 틀린다(fix-mid3b 3)
  { tag: "val", m: 10, c: -2, al: 1, e: -1, num: 3 },
  { tag: "val", m: 6, c: -2, al: 3, e: -4 },
  { tag: "val", m: 3, c: 1, al: 3, e: -5, num: 4 },
  { tag: "diff", a: 2, p: 1, b: 1, q: 3, m: 3 },
  { tag: "diff", a: 1, p: 3, b: 2, q: 1, m: 2, salt: 4 },
  { tag: "diff", a: 3, p: -1, b: 2, q: 1, m: 2, salt: 5 },
  { tag: "diff", a: 2, p: -3, b: 1, q: 4, m: 5 },
  { tag: "diff", a: 1, p: 2, b: 3, q: 1, m: 3, salt: 3 },
  { tag: "diff", a: 2, p: 1, b: 3, q: 2, m: 5 },
];
export const POLY_CATALOG = fixedCatalog(POLY_ROWS, (row) =>
  row.tag === "val" ? valFrom(row) : diffFrom(row),
);

export const GAP2_MID_I: TypeEntry[] = [
  midGapEntry(
    "중3",
    "근호를 포함한 식의 계산",
    "M3-135",
    "문자로 둔 근호와 무리수의 대입",
    ROOT_LETTER_CATALOG.pick,
  ),
  // 분모가 √p−√n 인 유리화는 «다항식의 곱셈»에서 배운다(fix-mid3b 1)
  midGapEntry(
    "중3",
    "다항식의 곱셈",
    "M3-136",
    "분모를 유리화한 수의 정수 부분과 소수 부분",
    FRAC_PART_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "다항식의 곱셈",
    "M3-137",
    "곱셈 공식으로 구하는 무리수 식의 값",
    POLY_CATALOG.pick,
  ),
];
