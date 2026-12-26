import { eulReul, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, fracTex, m, mark, need, type Case } from "./shared";

/**
 * M2-126 — 상수 $a$, $b$ 가 든 연립방정식의 해가 무수히 많거나 없을 조건. 단답 · 객관식은 «해가 몇 개인가»를
 * 판단하고, 여기는 조건으로 상수를 구하는 과정을 쓴다. 비로 푸는 길과 한 식을 몇 배 하여 견주는 길이 모두 만점이다.
 * 해가 무수히 많은 꼴 둘, 해가 없는 꼴 둘. 비는 약분하지 않고 쓴다(4차 r15 검토).
 */
type Coef = number | "a" | "b";
type Eq = readonly [Coef, Coef, Coef];
type Kind = "inf" | "none";
type Spec = {
  kind: Kind;
  e1: Eq;
  e2: Eq;
  /** 한 식을 몇 배 하여 견주는 다른 풀이의 첫마디 */
  scale: string;
};
const SPECS: readonly Spec[] = [
  {
    kind: "inf",
    e1: [2, "a", 4],
    e2: [6, -9, "b"],
    scale: m`첫째 식의 양변에 $3$을 곱해 두 식의 $x$의 계수를 같게 한 뒤`,
  },
  {
    kind: "none",
    e1: ["a", 3, 5],
    e2: [8, 6, "b"],
    scale: m`첫째 식의 양변에 $2$를 곱해 두 식의 $y$의 계수를 같게 한 뒤`,
  },
  {
    kind: "inf",
    e1: ["a", "b", 10],
    e2: [3, -2, 5],
    scale: m`둘째 식의 양변에 $2$를 곱해 두 식의 상수항을 같게 한 뒤`,
  },
  {
    kind: "none",
    e1: [4, "a", 2],
    e2: [6, 9, "b"],
    scale: m`첫째 식에 $3$을, 둘째 식에 $2$를 곱해 두 식의 $x$의 계수를 같게 한 뒤`,
  },
];
const BRANCH = [
  "해가 무수히 많음 · 두 식에 상수가 하나씩",
  "해가 없음 · 계수의 상수와 상수항의 조건",
  "해가 무수히 많음 · 한 식에 상수 둘",
  "해가 없음 · y의 계수의 상수와 상수항의 조건",
];

function xTerm(c: Coef): string {
  if (typeof c === "string") return `${c}x`;
  return c === 1 ? "x" : c === -1 ? "-x" : `${c}x`;
}
function yTerm(c: Coef): string {
  if (typeof c === "string") return `+${c}y`;
  const abs = Math.abs(c);
  return `${c < 0 ? "-" : "+"}${abs === 1 ? "" : abs}y`;
}
const eqTex = ([x, y, c]: Eq) => `${xTerm(x)}${yTerm(y)}=${c}`;
const system = (s: Spec) =>
  m`\begin{cases}${eqTex(s.e1)}\\${eqTex(s.e2)}\end{cases}`;

function prompt(s: Spec): string {
  const cond = s.kind === "inf" ? "해가 무수히 많을" : "해가 없을";
  const ask =
    s.kind === "inf" ? m`$a$, $b$의 값을` : m`$a$의 값과 $b$의 조건을`;
  return m`$x$, $y$에 대한 연립방정식 $${system(s)}$의 ${cond} 때, 상수 ${ask} 구하고, 그 과정을 설명하시오.`;
}
const PATTERN =
  /^\$x\$, \$y\$에 대한 연립방정식 \$\\begin\{cases\}(.+)\\\\(.+)\\end\{cases\}\$의 해가 (무수히 많을|없을) 때, 상수 (?:\$a\$, \$b\$의 값을|\$a\$의 값과 \$b\$의 조건을) 구하고, 그 과정을 설명하시오\.$/;

function parseEq(t: string): Eq {
  const h = /^(-?\d*|[ab])x([+-](?:\d*|[ab]))y=(-?\d+|[ab])$/.exec(t);
  need(!!h);
  const num = (s: string): Coef =>
    s === "a" || s === "b"
      ? s
      : s === "" || s === "+"
        ? 1
        : s === "-"
          ? -1
          : Number(s);
  const y = h![2]!;
  const yc: Coef = y === "+a" || y === "+b" ? (y[1] as "a" | "b") : num(y);
  return [num(h![1]!), yc, num(h![3]!)];
}
function read(content: string): Spec {
  const g = PATTERN.exec(content);
  need(!!g);
  const kind: Kind = g![3] === "무수히 많을" ? "inf" : "none";
  const e1 = parseEq(g![1]!);
  const e2 = parseEq(g![2]!);
  const spec = { kind, e1, e2, scale: "" };
  need(content === prompt(spec));
  const letters = [...e1, ...e2].filter((c) => typeof c === "string");
  need(letters.length === 2 && letters.includes("a") && letters.includes("b"));
  return spec;
}

const val = (c: Coef, a: number, b: number) =>
  c === "a" ? a : c === "b" ? b : c;
const frac = (p: Coef, q: Coef) => m`\dfrac{${p}}{${q}}`;

/** 셋째 비가 아닌, 수만 있는 비(기준) — 상수가 든 비를 이것과 같다(다르다)고 놓아 푼다 */
function plan(s: Spec) {
  const pairs = [0, 1, 2].map((i) => [s.e1[i]!, s.e2[i]!] as const);
  const known = pairs.findIndex(
    ([p, q]) => typeof p === "number" && typeof q === "number",
  );
  if (known < 0) fail();
  const [kp, kq] = pairs[known] as [number, number];
  return { pairs, known, kp, kq };
}

/** 비 `p/q` 에서 문자 하나를 기준 kp/kq 로 푼다 — 교차곱 `q·kp = p·kq` */
function solvePair(p: Coef, q: Coef, kp: number, kq: number) {
  if (typeof p === "string" && typeof q === "number") {
    // p/q = kp/kq → kq·p = kp·q
    const rhs = kp * q;
    if (rhs % kq !== 0) fail();
    return { letter: p, value: rhs / kq, cross: m`${kq}${p}=${rhs}`, lead: kq };
  }
  if (typeof q === "string" && typeof p === "number") {
    // p/q = kp/kq → kp·q = kq·p
    const rhs = kq * p;
    if (rhs % kp !== 0) fail();
    return { letter: q, value: rhs / kp, cross: m`${kp}${q}=${rhs}`, lead: kp };
  }
  return fail();
}

function make(spec: Spec, i: number): Case {
  const { pairs, known, kp, kq } = plan(spec);
  const inf = spec.kind === "inf";
  const base = frac(kp, kq);
  const sol: Record<"a" | "b", ReturnType<typeof solvePair>> = {} as never;
  for (let j = 0; j < 3; j += 1) {
    if (j === known) continue;
    const [p, q] = pairs[j]!;
    const r = solvePair(p, q, kp, kq);
    sol[r.letter] = r;
  }
  const A = sol.a!;
  const B = sol.b!;
  if (!A || !B) fail();
  // 해가 없는 꼴은 상수항의 비가 b 를 품어야 한다 — 그 비만 «≠»
  const constHasB = pairs[2]![0] === "b" || pairs[2]![1] === "b";
  if (!inf && !constHasB) fail();
  const ratios = pairs.map(([p, q]) => frac(p, q));
  const chain = inf
    ? ratios.join("=")
    : m`${ratios[0]}=${ratios[1]}\ne ${ratios[2]}`;
  const eqA = m`${frac(...pairs.find(([p, q]) => p === "a" || q === "a")!)}=${base}`;
  const eqB = m`${frac(...pairs.find(([p, q]) => p === "b" || q === "b")!)}${inf ? "=" : "\\ne "}${base}`;
  const crossB = inf ? B.cross : B.cross.replace("=", "\\ne ");
  const answer = inf
    ? m`$a=${A.value}$, $b=${B.value}$`
    : m`$a=${A.value}$, $b\ne ${B.value}$`;
  // 교차곱을 바꾸어 곱한 실수의 값
  const [ap, aq] = pairs.find(([p, q]) => p === "a" || q === "a")!;
  const swapped =
    typeof ap === "string"
      ? (kq * (aq as number)) / kp
      : (kp * (ap as number)) / kq;
  const swappedTex = fracTex(Math.round(swapped * 1000), 1000);
  if (swapped === A.value) fail();
  const ra = (n: number) => (iGa(n) === "이" ? "이라" : "라");
  /** 분수는 분자를 끝에 읽는다 — `\dfrac{3}{2}` 는 «이분의 삼» */
  const lastRead = (tex: string) =>
    Number(/\\dfrac\{(-?\d+)\}/.exec(tex)?.[1] ?? /(-?\d+)$/.exec(tex)![1]);
  const lastConst = pairs[2]![0];
  const chainEnd = typeof lastConst === "number" ? lastConst : kp;
  const constHasLetter =
    typeof pairs[2]![0] === "string" || typeof pairs[2]![1] === "string";
  return {
    parameters: { kind: spec.kind, e1: [...spec.e1], e2: [...spec.e2] },
    branch: BRANCH[i]!,
    content: prompt(spec),
    answer,
    steps: [
      inf
        ? m`연립방정식의 해가 무수히 많으려면 두 일차방정식이 같은 식이 되어야 하므로 $x$의 계수의 비, $y$의 계수의 비, 상수항의 비가 모두 같아야 한다.`
        : m`연립방정식의 해가 없으려면 두 일차방정식의 $x$의 계수의 비와 $y$의 계수의 비는 같고 상수항의 비는 달라야 한다.`,
      m`곧 $${chain}$이다.`,
      m`$${eqA}$에서 $${A.cross}$, $a=${A.value}$이다.`,
      m`$${eqB}$에서 $${crossB}$, $b${inf ? "=" : "\\ne "}${B.value}$이다.`,
      inf
        ? m`따라서 $a=${A.value}$, $b=${B.value}$이다.`
        : m`따라서 $a=${A.value}$이고, $b$는 $${B.value}$${iGa(B.value) === "이" ? "이" : "가"} 아닌 수이다.`,
    ],
    methods: [
      mark(
        inf
          ? m`해가 무수히 많으려면 두 식이 같은 식이 되어 세 비가 모두 같아야 함을 밝혀 $${chain}$${eulReul(chainEnd)} 세운다.`
          : m`해가 없으려면 $x$, $y$의 계수의 비는 같고 상수항의 비는 달라야 함을 밝혀 $${chain}$${eulReul(chainEnd)} 세운다.`,
        inf
          ? m`세 비 가운데 두 비만 같다고 놓았다.`
          : m`계수의 비가 같다는 것만 쓰고 상수항의 비가 달라야 한다는 것을 쓰지 않았다.`,
        inf
          ? m`${spec.scale} 나머지 항의 계수도 모두 같아야 함을 써도 만점이다.`
          : m`${spec.scale} 남은 계수는 같고 상수항은 달라야 함을 써도 만점이다.`,
        inf
          ? constHasLetter
            ? m`상수항의 비를 견주지 않아 $b$의 값을 구하지 않았다.`
            : m`$x$의 계수의 비와 $y$의 계수의 비만 같다고 놓아 $a$와 $b$의 관계만 구했다.`
          : m`상수항의 비도 같다고 놓아 $b=${B.value}$${ra(B.value)} 했다.`,
      ),
      mark(
        inf
          ? m`비례식 $${eqA}$, $${eqB}$${eulReul(kp)} 각각 풀어 $a=${A.value}$, $b=${B.value}$${eulReul(B.value)} 구한다.`
          : m`비례식 $${eqA}$${eulReul(kp)} 풀어 $a=${A.value}$${eulReul(A.value)} 구하고, 상수항의 비가 달라야 하므로 $b\ne ${B.value}$임을 밝힌다.`,
        carry(
          m`비례식은 세웠으나 $a$, $b$ 가운데 하나를 구하는 계산에서 틀렸다.`,
        ),
        m`$a$의 값을 먼저 넣어 두 식을 견주어 $b$의 ${inf ? "값" : "조건"}을 구해도 된다.`,
        inf
          ? m`비례식을 바꾸어 곱해 $a=${swappedTex}$${ra(lastRead(swappedTex))} 했다.`
          : m`$b$의 조건을 쓰지 않고 $a=${A.value}$만 답했다.`,
      ),
    ],
  };
}

export const specialSystemReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-special-system-constants",
  grade: "중2",
  section: "해가 특수한 연립방정식",
  directSelectionOnly: true,
  title: "해가 무수히 많거나 없는 연립방정식의 상수 구하기",
  difficulty: "심화하",
  insight:
    "해가 무수히 많으면 두 식이 같은 식이라 세 비가 모두 같고, 해가 없으면 계수의 비는 같고 상수항의 비만 다르다는 것을 써서 상수의 값과 조건을 구한다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { kind, a, b } = search(read(content));
    return kind === "inf" ? m`$a=${a}$, $b=${b}$` : m`$a=${a}$, $b\ne ${b}$`;
  },
  methodEvidence(content) {
    const s = read(content);
    const pairs = [0, 1, 2].map((i) => frac(s.e1[i]!, s.e2[i]!));
    const { a, b } = search(s);
    return [
      [
        s.kind === "inf"
          ? pairs.join("=")
          : m`${pairs[0]}=${pairs[1]}\ne ${pairs[2]}`,
      ],
      s.kind === "inf" ? [m`a=${a}$`, m`b=${b}$`] : [m`a=${a}$`, m`b\ne ${b}$`],
    ];
  },
};

/** 발문만으로 — a, b 를 정수로 대어 두 직선이 평행(또는 일치)하는 값과 일치하게 하는 값을 찾는다 */
function search(s: Spec): { kind: Kind; a: number; b: number } {
  const det = (a: number, b: number) =>
    val(s.e1[0], a, b) * val(s.e2[1], a, b) -
    val(s.e2[0], a, b) * val(s.e1[1], a, b);
  const same = (a: number, b: number) =>
    det(a, b) === 0 &&
    val(s.e1[0], a, b) * val(s.e2[2], a, b) ===
      val(s.e2[0], a, b) * val(s.e1[2], a, b) &&
    val(s.e1[1], a, b) * val(s.e2[2], a, b) ===
      val(s.e2[1], a, b) * val(s.e1[2], a, b);
  const R = 60;
  if (s.kind === "inf") {
    const hits: [number, number][] = [];
    for (let a = -R; a <= R; a += 1)
      for (let b = -R; b <= R; b += 1) if (same(a, b)) hits.push([a, b]);
    need(hits.length === 1);
    return { kind: "inf", a: hits[0]![0], b: hits[0]![1] };
  }
  // 해가 없음: 두 직선이 평행한 a 하나, 그 a 에서 두 식이 일치하게 하는 b 하나를 뺀 나머지 b 전부
  const as: number[] = [];
  for (let a = -R; a <= R; a += 1)
    if ([1, 2, 3].every((b) => det(a, b) === 0)) as.push(a);
  need(as.length === 1);
  const a = as[0]!;
  const bad: number[] = [];
  for (let b = -R; b <= R; b += 1) if (same(a, b)) bad.push(b);
  need(bad.length === 1);
  return { kind: "none", a, b: bad[0]! };
}
