/**
 * 중학 보강 4차 — 중2-1 함수 · 연립방정식의 그래프 (midU).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M2-124 | 일차함수의 그래프의 성질 | 부호 조건 · 지나는 사분면으로 a, b 의 부호를 정한 뒤 다른 직선 <보기> |
 * | M2-126 | 해가 특수한 연립방정식 | 해가 한 쌍 · 없음 · 무수히 많음 <보기> |
 * | M2-128 | 일차함수의 그래프와 기울기 | 원점을 지나는 직선이 삼각형 · 직사각형과 만나는 기울기의 정수 |
 * | M2-118 | 일차함수의 그래프와 연립방정식의 해 | 이어 붙인 직사각형의 둘레 두 식 → 두 그래프의 교점 |
 *
 * <보기> 판정은 midR 의 judgeFrom 을 쓴다(보기 다섯의 짜임 가드 그대로). 유형마다 다수결이 정답인 문항을
 * 조금 섞는다(r14 검토). 다른 두 유형은 실수 셋 이하의 단답이다.
 */
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, lin, type Named } from "./midKit";
import { judgeFrom, type Pair, type Stmt } from "./midR";
import { elimLine, finish, fracTex, isInt } from "./midS";
import { midGapEntry } from "./shared";

// ───────────────────────── M2-124 부호로 정한 뒤 다른 직선 ─────────────────────────

const sgnWord = (v: number) => (v > 0 ? "양수" : "음수");
/** y = m x + c (m ≠ 0, c ≠ 0) 가 지나는 사분면 */
const quads = (m: number, c: number): number[] =>
  m > 0 ? (c > 0 ? [1, 2, 3] : [1, 3, 4]) : c > 0 ? [1, 2, 4] : [2, 3, 4];
type F = (a: number, b: number) => number;
type Line = {
  tex: string;
  mTex: string;
  cTex: string;
  m: F;
  c: F;
  /** «−가 붙은 식의 부호를 바꾸지 않음» 의 기울기 · y절편 */
  neg?: { m?: F; c?: F };
  /** «곱의 부호를 앞 문자의 부호로 봄» 의 기울기 · y절편 */
  prod?: { m?: F; c?: F };
};
const LINES = {
  ba: { tex: "y=bx+a", mTex: "b", cTex: "a", m: (_a, b) => b, c: (a) => a },
  abNb: {
    tex: "y=abx-b",
    mTex: "ab",
    cTex: "-b",
    m: (a, b) => a * b,
    c: (_a, b) => -b,
    neg: { c: (_a, b) => b },
    prod: { m: (a) => a },
  },
  NaAb: {
    tex: "y=-ax+ab",
    mTex: "-a",
    cTex: "ab",
    m: (a) => -a,
    c: (a, b) => a * b,
    neg: { m: (a) => a },
    prod: { c: (a) => a },
  },
  aNab: {
    tex: "y=ax-ab",
    mTex: "a",
    cTex: "-ab",
    m: (a) => a,
    c: (a, b) => -a * b,
    neg: { c: (a, b) => a * b },
    prod: { c: (a) => -a },
  },
  NbNa: {
    tex: "y=-bx-a",
    mTex: "-b",
    cTex: "-a",
    m: (_a, b) => -b,
    c: (a) => -a,
    neg: { m: (_a, b) => b, c: (a) => a },
  },
} satisfies Record<string, Line>;
type LineKey = keyof typeof LINES;
/** x 절편을 약분한 식 — y=0 을 넣어 푼 값 */
const XINT: Record<LineKey, string> = {
  ba: "-\\dfrac{a}{b}",
  abNb: "\\dfrac{1}{a}",
  NaAb: "b",
  aNab: "b",
  NbNa: "-\\dfrac{a}{b}",
};
type Claim =
  | { q: number; pass: boolean; slip: "swap" | "quad" | "neg" | "prod" }
  | { dir: true }
  | { xint: true };
const SLIP_NAME = {
  swap: "기울기와 $y$절편을 바꿔 봄",
  quad: "제$2$사분면과 제$4$사분면을 바꿔 셈",
  neg: "$-$가 붙은 식의 부호를 바꾸지 않음",
  prod: "곱의 부호를 앞 문자의 부호로 봄",
  dir: "$y$절편의 부호로 기울어진 방향을 정함",
  xint: "$x$절편을 $y$절편으로 봄",
} as const;
const qList = (qs: number[]) => qs.join(", ");

function lineStmt(key: LineKey, cl: Claim): Stmt {
  const L: Line = LINES[key];
  const why0 = (a: number, b: number) =>
    `기울기 $${L.mTex}$는 ${sgnWord(L.m(a, b))}, $y$절편 $${L.cTex}$는 ${sgnWord(L.c(a, b))}이므로`;
  const head = `일차함수 $${L.tex}$의 그래프는`;
  if ("dir" in cl)
    return {
      text: `${head} 오른쪽 위로 향하는 직선이다.`,
      truth: (a, b) => L.m(a, b) > 0,
      slip: (a, b) => L.c(a, b) > 0,
      slipName: SLIP_NAME.dir,
      why: (a, b) =>
        `기울기 $${L.mTex}$는 ${sgnWord(L.m(a, b))}이므로 오른쪽 ${L.m(a, b) > 0 ? "위" : "아래"}로 향한다.`,
    };
  if ("xint" in cl)
    return {
      text: `${head} $x$축과 $x$좌표가 양수인 점에서 만난다.`,
      truth: (a, b) => -L.c(a, b) / L.m(a, b) > 0,
      slip: (a, b) => L.c(a, b) > 0,
      slipName: SLIP_NAME.xint,
      why: (a, b) =>
        `$y=0$을 대입하면 $x=${XINT[key]}$이고, 이 값은 ${sgnWord(-L.c(a, b) / L.m(a, b))}이다.`,
    };
  const { q, pass, slip } = cl;
  const has = (m: number, c: number, k: number) =>
    quads(m, c).includes(k) === pass;
  const alt = (which: "neg" | "prod", a: number, b: number) => {
    const s = L[which];
    if (!s) throw new Error(`${L.tex} 에 «${which}» 실수가 없다`);
    return [(s.m ?? L.m)(a, b), (s.c ?? L.c)(a, b)] as const;
  };
  return {
    text: `${head} 제$${q}$사분면을 ${pass ? "지난다" : "지나지 않는다"}.`,
    truth: (a, b) => has(L.m(a, b), L.c(a, b), q),
    slip: (a, b) =>
      slip === "swap"
        ? has(L.c(a, b), L.m(a, b), q)
        : slip === "quad"
          ? has(L.m(a, b), L.c(a, b), q === 2 ? 4 : q === 4 ? 2 : q)
          : has(...alt(slip, a, b), q),
    slipName: SLIP_NAME[slip],
    why: (a, b) =>
      `${why0(a, b)} 그래프는 제$${qList(quads(L.m(a, b), L.c(a, b)))}$사분면을 지난다.`,
  };
}

/** a, b 의 부호 — 조건 머리말 · 사실 줄 */
type Signs = { sa: 1 | -1; sb: 1 | -1 };
const COND = {
  /** ab<0, a>b → a>0, b<0 */
  pn: {
    head: "$ab<0$, $a>b$",
    facts:
      "$ab<0$이므로 $a$, $b$의 부호가 다르고, $a>b$이므로 $a>0$, $b<0$이다.",
    sa: 1,
    sb: -1,
  },
  /** ab>0, a+b<0 → 둘 다 음수 */
  nn: {
    head: "$ab>0$, $a+b<0$",
    facts:
      "$ab>0$이므로 $a$, $b$의 부호가 같고, $a+b<0$이므로 $a<0$, $b<0$이다.",
    sa: -1,
    sb: -1,
  },
  /** ab<0, a<b → a<0, b>0 */
  np: {
    head: "$ab<0$, $a<b$",
    facts:
      "$ab<0$이므로 $a$, $b$의 부호가 다르고, $a<b$이므로 $a<0$, $b>0$이다.",
    sa: -1,
    sb: 1,
  },
} satisfies Record<string, { head: string; facts: string } & Signs>;
/** y = ax + b 가 지나는 사분면으로 */
const PASS = {
  pn: { qs: [1, 3, 4], sa: 1, sb: -1 },
  nn: { qs: [2, 3, 4], sa: -1, sb: -1 },
  np: { qs: [1, 2, 4], sa: -1, sb: 1 },
} satisfies Record<string, { qs: number[] } & Signs>;
const MAG = [0.5, 2, 3];
const pairsOf = ({ sa, sb }: Signs): Pair[] =>
  MAG.flatMap((x) => MAG.map((y) => [sa * x, sb * y] as const));

type QuadRow = {
  form: "cond" | "pass";
  sign: keyof typeof COND;
  stmts: readonly (readonly [LineKey, Claim])[];
  core: keyof typeof SLIP_NAME;
  at: number;
  vote?: boolean;
};

function quadFrom(row: QuadRow): Built {
  const stmts = row.stmts.map(([k, c]) => lineStmt(k, c));
  const s = row.form === "cond" ? COND[row.sign] : PASS[row.sign];
  const head =
    row.form === "cond"
      ? `두 상수 $a$, $b$에 대하여 ${COND[row.sign].head}일 때,`
      : `일차함수 $y=ax+b$의 그래프가 제$${qList(PASS[row.sign].qs)}$사분면을 지날 때,`;
  const facts =
    row.form === "cond"
      ? COND[row.sign].facts
      : `그래프가 제$${qList(PASS[row.sign].qs)}$사분면을 지나므로 기울기 $a$는 ${sgnWord(s.sa)}, $y$절편 $b$는 ${sgnWord(s.sb)}이다.`;
  return judgeFrom({
    key: `quad|${row.form}|${row.sign}|${row.stmts.map(([k, c]) => `${k}:${JSON.stringify(c)}`).join(";")}`,
    tag: row.form,
    head,
    tail: row.form === "pass" ? " (단, $a$, $b$는 상수이다.)" : "",
    facts,
    pairs: pairsOf(s),
    stmts,
    core: SLIP_NAME[row.core],
    at: row.at,
    vote: row.vote,
  });
}

const QUAD_ROWS: readonly QuadRow[] = [
  {
    form: "cond",
    sign: "pn",
    stmts: [
      ["aNab", { q: 2, pass: true, slip: "neg" }],
      ["NbNa", { q: 3, pass: false, slip: "swap" }],
      ["NaAb", { q: 3, pass: false, slip: "prod" }],
      ["ba", { dir: true }],
    ],
    core: "swap",
    at: 1,
  },
  {
    form: "cond",
    sign: "nn",
    stmts: [
      ["abNb", { q: 2, pass: true, slip: "quad" }],
      ["NaAb", { xint: true }],
      ["NbNa", { q: 1, pass: true, slip: "neg" }],
      ["aNab", { q: 3, pass: true, slip: "prod" }],
    ],
    core: "neg",
    at: 4,
    vote: true,
  },
  {
    form: "cond",
    sign: "np",
    stmts: [
      ["aNab", { q: 1, pass: true, slip: "neg" }],
      ["NbNa", { q: 2, pass: false, slip: "swap" }],
      ["ba", { q: 2, pass: true, slip: "quad" }],
      ["NaAb", { xint: true }],
    ],
    core: "neg",
    at: 5,
  },
  {
    form: "pass",
    sign: "pn",
    stmts: [
      ["aNab", { q: 4, pass: false, slip: "quad" }],
      ["NbNa", { q: 3, pass: true, slip: "swap" }],
      ["abNb", { q: 1, pass: false, slip: "neg" }],
      ["NaAb", { q: 1, pass: true, slip: "prod" }],
    ],
    core: "neg",
    at: 2,
  },
  {
    form: "pass",
    sign: "nn",
    stmts: [
      ["abNb", { q: 2, pass: true, slip: "neg" }],
      ["aNab", { q: 3, pass: false, slip: "prod" }],
      ["NbNa", { q: 4, pass: false, slip: "quad" }],
      ["NaAb", { xint: true }],
    ],
    core: "neg",
    at: 3,
    vote: true,
  },
  {
    form: "pass",
    sign: "np",
    stmts: [
      ["aNab", { q: 1, pass: false, slip: "neg" }],
      ["ba", { q: 4, pass: false, slip: "quad" }],
      ["NaAb", { dir: true }],
      ["NbNa", { q: 2, pass: false, slip: "swap" }],
    ],
    core: "swap",
    at: 1,
  },
];
export const QUAD_CATALOG = fixedCatalog(QUAD_ROWS, quadFrom);

// ───────────────────────── M2-131 축 위에서 만나는 두 직선 ─────────────────────────

/**
 * 두 일차함수 y=ax+b, y=cx+d 의 그래프가 x축(또는 y축) 위의 한 점에서 만나고, 그 점의 좌표와
 * a, c 의 부호가 주어지면 b, d 의 부호와 관계가 정해진다. 문자가 넷이라 judgeFrom 의 (a, b) 자리에는
 * 넣어 볼 값 묶음의 번호를 넣는다.
 */
type V4 = { a: number; b: number; c: number; d: number };
type AxisRow = {
  /** x — x축 위에서 만남(x절편이 같다) · y — y축 위에서 만남(y절편이 같다) */
  form: "x" | "y";
  sa: 1 | -1;
  sc: 1 | -1;
  /** 만나는 점의 좌표(x 또는 y)의 부호 */
  s0: 1 | -1;
  stmts: readonly AxisClaim[];
  core: keyof typeof AXIS_SLIP;
  at: number;
  vote?: boolean;
};
type Term = string;
type AxisClaim =
  | { prod: Term; lt: boolean; slip: "tsign" | "prod" }
  | { eq: true }
  | { xint: "a" | "c"; pos: boolean }
  | {
      line: readonly [Term, Term];
      q: number;
      pass: boolean;
      slip: "swap" | "quad";
    };
const AXIS_SLIP = {
  tsign: "$x$절편의 부호를 $y$절편의 부호로 봄",
  prod: "곱의 부호를 앞 문자의 부호로 봄",
  sameY: "$x$축 위에서 만나는 것을 $y$절편이 같은 것으로 봄",
  xfrac: "$x$절편을 구할 때 $-$를 빠뜨림",
  swap: "기울기와 $y$절편을 바꿔 봄",
  quad: "제$2$사분면과 제$4$사분면을 바꿔 셈",
} as const;
/** 문자의 곱(앞에 − 하나까지) — ab · -c · d */
const termVal = (t: Term, v: V4): number => {
  const neg = t.startsWith("-");
  const body = neg ? t.slice(1) : t;
  let p = 1;
  for (const ch of body) p *= v[ch as keyof V4];
  return neg ? -p : p;
};
const AXIS_MAG = [0.5, 2, 3];
function axisVals(row: Pick<AxisRow, "form" | "sa" | "sc" | "s0">): V4[] {
  const out: V4[] = [];
  for (const m1 of AXIS_MAG)
    for (const m2 of AXIS_MAG)
      for (const m3 of AXIS_MAG) {
        const a = row.sa * m1;
        const c = row.sc * m2;
        if (a === c) continue;
        const t = row.s0 * m3;
        out.push(
          row.form === "x"
            ? { a, b: -a * t, c, d: -c * t }
            : { a, b: t, c, d: t },
        );
      }
  return out;
}
function axisStmt(row: AxisRow, cl: AxisClaim, V: V4[]): Stmt {
  const at = (i: number) => V[i]!;
  const sg = (x: number) => (x > 0 ? "양수" : "음수");
  if ("prod" in cl) {
    const t = cl.prod;
    const want = (x: number) => (cl.lt ? x < 0 : x > 0);
    const slipVal = (v: V4) => {
      if (cl.slip === "prod")
        return (
          termVal(t.replace(/^-/, "").slice(0, 1), v) *
          (t.startsWith("-") ? -1 : 1)
        );
      // x절편의 부호(= 만나는 점의 부호)를 b, d 의 부호로
      const w = { ...v, b: row.s0, d: row.s0 };
      return termVal(t, w);
    };
    const letters = t.replace(/^-/, "").split("");
    return {
      text: `$${t}${cl.lt ? "<" : ">"}0$이다.`,
      truth: (i) => want(termVal(t, at(i))),
      slip: (i) => want(slipVal(at(i))),
      slipName: AXIS_SLIP[cl.slip],
      why: (i) =>
        `${letters.map((ch) => `$${ch}$는 ${sg(at(i)[ch as keyof V4])}`).join(", ")}이므로 $${t}$는 ${sg(termVal(t, at(i)))}이다.`,
    };
  }
  if ("eq" in cl) {
    if (row.form !== "x") throw new Error("ad=bc 는 x축 위에서 만날 때");
    return {
      text: "$ad=bc$이다.",
      truth: (i) => {
        const v = at(i);
        return Math.abs(v.a * v.d - v.b * v.c) < 1e-9;
      },
      // y절편이 같다고 보면 b=d 이고, a≠c 이므로 ad≠bc
      slip: (i) => {
        const v = at(i);
        return Math.abs(v.a * v.b - v.b * v.c) < 1e-9;
      },
      slipName: AXIS_SLIP.sameY,
      why: () =>
        "$b=-ak$, $d=-ck$이므로 $ad=a\\times(-ck)=-ack$, $bc=(-ak)\\times c=-ack$이다. 곧 $ad=bc$이다.",
    };
  }
  if ("xint" in cl) {
    const [m, k] =
      cl.xint === "a" ? (["a", "b"] as const) : (["c", "d"] as const);
    const want = (x: number) => (cl.pos ? x > 0 : x < 0);
    return {
      text: `일차함수 $y=${m}x+${k}$의 그래프의 $x$절편은 ${cl.pos ? "양수" : "음수"}이다.`,
      truth: (i) => want(-at(i)[k] / at(i)[m]),
      slip: (i) => want(at(i)[k] / at(i)[m]),
      slipName: AXIS_SLIP.xfrac,
      why: (i) =>
        `$y=0$을 대입하면 $x=-\\dfrac{${k}}{${m}}$이고, $${m}$는 ${sg(at(i)[m])}, $${k}$는 ${sg(at(i)[k])}이므로 이 값은 ${sg(-at(i)[k] / at(i)[m])}이다.`,
    };
  }
  const [M, C] = cl.line;
  const tex = `y=${M}x${C.startsWith("-") ? C : `+${C}`}`;
  const has = (m: number, c: number) => quads(m, c).includes(cl.q) === cl.pass;
  const q24 = (qs: number[]) => qs.map((q) => (q === 2 ? 4 : q === 4 ? 2 : q));
  return {
    text: `일차함수 $${tex}$의 그래프는 제$${cl.q}$사분면을 ${cl.pass ? "지난다" : "지나지 않는다"}.`,
    truth: (i) => has(termVal(M, at(i)), termVal(C, at(i))),
    slip: (i) => {
      const m = termVal(M, at(i));
      const c = termVal(C, at(i));
      if (cl.slip === "swap") return has(c, m);
      return q24(quads(m, c)).includes(cl.q) === cl.pass;
    },
    slipName: AXIS_SLIP[cl.slip],
    why: (i) =>
      `기울기 $${M}$는 ${sg(termVal(M, at(i)))}, $y$절편 $${C}$는 ${sg(termVal(C, at(i)))}이므로 그래프는 제$${qList(quads(termVal(M, at(i)), termVal(C, at(i))))}$사분면을 지난다.`,
  };
}
function axisFrom(row: AxisRow): Built {
  const V = axisVals(row);
  const ineq = (n: string, s: number) => `$${n}${s > 0 ? ">" : "<"}0$`;
  const where = row.form === "x" ? "$x$축" : "$y$축";
  const coord = row.form === "x" ? "$x$좌표" : "$y$좌표";
  const head = `두 일차함수 $y=ax+b$, $y=cx+d$의 그래프가 ${where} 위의 한 점에서 만나고, 그 점의 ${coord}는 ${row.s0 > 0 ? "양수" : "음수"}이다. ${ineq("a", row.sa)}, ${ineq("c", row.sc)}일 때,`;
  const sg = (x: number) => (x > 0 ? "양수" : "음수");
  const facts =
    row.form === "x"
      ? `두 그래프가 $x$축 위의 점 $(k,\\,0)$에서 만난다고 하면 $k$는 ${sg(row.s0)}이고, $ak+b=0$, $ck+d=0$이므로 $b=-ak$, $d=-ck$이다. 따라서 $b$는 ${sg(-row.sa * row.s0)}, $d$는 ${sg(-row.sc * row.s0)}이다.`
      : `두 그래프가 $y$축 위의 점 $(0,\\,m)$에서 만난다고 하면 $m$은 ${sg(row.s0)}이고, 두 그래프의 $y$절편이 모두 $m$이므로 $b=d=m$이다. 따라서 $b$, $d$는 모두 ${sg(row.s0)}이다.`;
  return judgeFrom({
    key: `axis|${row.form}|${row.sa},${row.sc},${row.s0}|${row.stmts.map((s) => JSON.stringify(s)).join(";")}`,
    tag: row.form,
    head,
    tail: " (단, $a$, $b$, $c$, $d$는 상수이다.)",
    facts,
    pairs: V.map((_, i) => [i, 0] as const),
    stmts: row.stmts.map((s) => axisStmt(row, s, V)),
    core: AXIS_SLIP[row.core],
    at: row.at,
    vote: row.vote,
  });
}

/** «ad=bc» 는 x축 꼴의 두 줄에만 — 늘 참인 문장이 모든 문항에 서지 않게 */
const AXIS_ROWS: readonly AxisRow[] = [
  {
    form: "x",
    sa: 1,
    sc: -1,
    s0: 1,
    stmts: [
      { line: ["-d", "a"], q: 3, pass: false, slip: "swap" },
      { prod: "ab", lt: true, slip: "prod" },
      { prod: "bcd", lt: true, slip: "tsign" },
      { eq: true },
    ],
    core: "tsign",
    at: 2,
  },
  {
    form: "x",
    sa: -1,
    sc: 1,
    s0: -1,
    stmts: [
      { eq: true },
      { line: ["ab", "a"], q: 2, pass: true, slip: "quad" },
      { prod: "cd", lt: true, slip: "tsign" },
      { line: ["bd", "d"], q: 2, pass: true, slip: "swap" },
    ],
    core: "sameY",
    at: 4,
    vote: true,
  },
  {
    form: "x",
    sa: 1,
    sc: 1,
    s0: 1,
    stmts: [
      { line: ["cd", "ac"], q: 3, pass: false, slip: "swap" },
      { prod: "bd", lt: false, slip: "prod" },
      { line: ["ac", "-b"], q: 4, pass: true, slip: "quad" },
      { prod: "cd", lt: true, slip: "tsign" },
    ],
    core: "tsign",
    at: 5,
  },
  {
    form: "y",
    sa: 1,
    sc: -1,
    s0: -1,
    stmts: [
      { line: ["cd", "-a"], q: 2, pass: false, slip: "quad" },
      { line: ["cd", "c"], q: 3, pass: true, slip: "swap" },
      { prod: "ad", lt: false, slip: "prod" },
      { xint: "a", pos: false },
    ],
    core: "xfrac",
    at: 1,
  },
  {
    form: "y",
    sa: -1,
    sc: -1,
    s0: 1,
    stmts: [
      { xint: "c", pos: true },
      { prod: "bc", lt: false, slip: "prod" },
      { line: ["d", "b"], q: 2, pass: true, slip: "quad" },
      { line: ["cd", "-c"], q: 2, pass: false, slip: "swap" },
    ],
    core: "prod",
    at: 3,
    vote: true,
  },
  {
    form: "y",
    sa: 1,
    sc: -1,
    s0: 1,
    stmts: [
      { line: ["ab", "-c"], q: 2, pass: false, slip: "quad" },
      { line: ["ab", "-b"], q: 3, pass: true, slip: "swap" },
      { prod: "bc", lt: true, slip: "prod" },
      { xint: "a", pos: false },
    ],
    core: "swap",
    at: 5,
  },
];
export const AXIS_CATALOG = fixedCatalog(AXIS_ROWS, axisFrom);

// ───────────────────────── M2-126 해가 특수한 연립방정식 ─────────────────────────

type Sys = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
];
type Kind = "one" | "none" | "inf";
const KIND_WORD: Record<Kind, string> = {
  one: "해가 한 쌍뿐이다",
  none: "해가 없다",
  inf: "해가 무수히 많다",
};
const kindOf = ([[p1, q1, r1], [p2, q2, r2]]: Sys): Kind =>
  p1 * q2 !== q1 * p2
    ? "one"
    : p1 * r2 === r1 * p2 && q1 * r2 === r1 * q2
      ? "inf"
      : "none";
const sysTex = ([[p1, q1, r1], [p2, q2, r2]]: Sys) =>
  `\\begin{cases}${lin([
    [p1, "x"],
    [q1, "y"],
  ])}=${r1}\\\\${lin([
    [p2, "x"],
    [q2, "y"],
  ])}=${r2}\\end{cases}`;
/** 비는 지면의 계수를 그대로 — 약분하지도 부호를 옮기지도 않는다(학생이 계수를 그대로 찾아 읽게) */
const dfr = (n: number, d: number) => `\\dfrac{${n}}{${d}}`;
const SYS_SLIP = {
  /** 상수항의 비를 따지지 않음 — 계수의 비가 같으면 «무수히 많다» */
  konst: {
    name: "상수항의 비를 따지지 않음",
    kind: (s: Sys): Kind => (kindOf(s) === "one" ? "one" : "inf"),
  },
  /** 계수의 비가 같으면 상수항을 안 보고 «해가 없다» — konst 의 거울 */
  noneOnly: {
    name: "계수의 비만 같으면 해가 없다고 봄",
    kind: (s: Sys): Kind => (kindOf(s) === "one" ? "one" : "none"),
  },
  /** 부호를 무시하고 비를 견줌 */
  sign: {
    name: "부호를 무시하고 비를 견줌",
    kind: (s: Sys): Kind =>
      kindOf(s.map((e) => e.map(Math.abs)) as unknown as Sys),
  },
  /** 계수의 비가 같으면 해가 한 쌍이라고 봄(조건을 거꾸로) */
  flip: {
    name: "계수의 비가 같을 때를 해가 한 쌍인 경우로 봄",
    kind: (s: Sys): Kind => (kindOf(s) === "one" ? "inf" : "one"),
  },
  /** $x$의 계수와 상수항의 비만 견줌 */
  xonly: {
    name: "$x$의 계수와 상수항의 비만 견줌",
    kind: ([[p1, , r1], [p2, , r2]]: Sys): Kind =>
      p1 * r2 === r1 * p2 ? "inf" : "one",
  },
} as const;
type SysStmt = {
  sys: Sys;
  claim: Kind;
  slip: keyof typeof SYS_SLIP;
  ab?: readonly [number, number];
};

function sysStmt({ sys, claim, slip, ab }: SysStmt): Stmt {
  const k = kindOf(sys);
  const [[p1, q1, r1], [p2, q2, r2]] = sys;
  const why =
    k === "one"
      ? `$${dfr(p1, p2)}\\ne${dfr(q1, q2)}$이므로 해가 한 쌍뿐이다.`
      : k === "inf"
        ? `$${dfr(p1, p2)}=${dfr(q1, q2)}=${dfr(r1, r2)}$이므로 해가 무수히 많다.`
        : `$${dfr(p1, p2)}=${dfr(q1, q2)}\\ne${dfr(r1, r2)}$이므로 해가 없다.`;
  return {
    text: ab
      ? `$a=${ab[0]}$, $b=${ab[1]}$이면 ${KIND_WORD[claim]}.`
      : `연립방정식 $${sysTex(sys)}$는 ${KIND_WORD[claim]}.`,
    truth: () => k === claim,
    slip: () => SYS_SLIP[slip].kind(sys) === claim,
    slipName: SYS_SLIP[slip].name,
    why: () => why,
  };
}

/**
 * plain — 문장마다 연립방정식이 다르다.
 * param — 연립방정식 $ax+q_1y=r_1$, $p_2x+q_2y=b$ 하나에 문장마다 $a$, $b$ 의 값을 넣는다(tpl = [q1, r1, p2, q2]).
 */
type SysIn = {
  sys?: Sys;
  ab?: readonly [number, number];
  claim: Kind;
  slip: keyof typeof SYS_SLIP;
};
type SysRow = {
  form: "plain" | "param";
  tpl?: readonly [number, number, number, number];
  stmts: readonly SysIn[];
  core: keyof typeof SYS_SLIP;
  at: number;
  vote?: boolean;
};
const tplSys = (
  [q1, r1, p2, q2]: readonly [number, number, number, number],
  [a, b]: readonly [number, number],
): Sys => [
  [a, q1, r1],
  [p2, q2, b],
];
const CONST_PAIRS: Pair[] = [
  [1, 1],
  [1, 1],
  [1, 1],
  [1, 1],
];

function sysFrom(row: SysRow): Built {
  const stmts: SysStmt[] = row.stmts.map((s) => {
    if (row.form === "param") {
      if (!row.tpl || !s.ab || s.sys)
        throw new Error("param 줄은 tpl 과 a, b 값만");
      return { ...s, sys: tplSys(row.tpl, s.ab), ab: s.ab };
    }
    if (!s.sys || s.ab) throw new Error("plain 줄은 연립방정식만");
    return { ...s, sys: s.sys };
  });
  for (const s of stmts)
    for (const e of s.sys)
      if (e.some((v) => v === 0))
        throw new Error("계수 · 상수항에 0 을 두지 않는다");
  // r15 검토 — 네 연립방정식이 한 경우면 «그 경우만 알면» 풀린다
  if (stmts.length === 4 && new Set(stmts.map((s) => kindOf(s.sys))).size < 2)
    throw new Error("네 연립방정식이 모두 같은 경우다");
  const head =
    row.form === "param"
      ? `$x$, $y$에 대한 연립방정식 $\\begin{cases}ax${lin([[row.tpl![0], "y"]]).replace(/^(?!-)/, "+")}=${row.tpl![1]}\\\\${lin(
          [
            [row.tpl![2], "x"],
            [row.tpl![3], "y"],
          ],
        )}=b\\end{cases}$에 대하여`
      : "$x$, $y$에 대한 연립방정식의 해에 대하여";
  return judgeFrom({
    key: `sys|${row.form}|${row.tpl ?? ""}|${stmts.map((s) => `${s.sys.flat()}:${s.claim}:${s.slip}`).join(";")}`,
    tag: row.form,
    head,
    tail: row.form === "param" ? " (단, $a$, $b$는 상수이다.)" : "",
    facts:
      "두 일차방정식의 $x$의 계수의 비, $y$의 계수의 비, 상수항의 비를 견준다.",
    pairs: CONST_PAIRS,
    stmts: stmts.map(sysStmt),
    core: SYS_SLIP[row.core].name,
    at: row.at,
    vote: row.vote,
  });
}

/**
 * r15 검토 — 세 결론(한 쌍 · 없음 · 무수히)마다 참인 문장과 거짓인 문장이 유형 안에 다 있다.
 * 해가 무수히 많은 연립방정식은 여섯 문항 가운데 다섯에 있고, 그것을 «해가 없다»고 한 거짓 문장도 있다.
 * 한 문항에서 같은 결론을 셋 이상 주장하지 않는다.
 */
const SYS_ROWS: readonly SysRow[] = [
  {
    form: "plain",
    stmts: [
      {
        sys: [
          [4, 5, 2],
          [-12, -15, -6],
        ],
        claim: "none",
        slip: "noneOnly",
      },
      {
        sys: [
          [4, 5, 3],
          [-4, -5, -3],
        ],
        claim: "inf",
        slip: "flip",
      },
      {
        sys: [
          [3, 1, 1],
          [-3, -1, -2],
        ],
        claim: "none",
        slip: "xonly",
      },
      {
        sys: [
          [-3, 1, 3],
          [6, -2, -7],
        ],
        claim: "inf",
        slip: "konst",
      },
    ],
    core: "konst",
    at: 3,
  },
  {
    form: "plain",
    stmts: [
      {
        sys: [
          [4, 2, 4],
          [12, 6, 12],
        ],
        claim: "inf",
        slip: "flip",
      },
      {
        sys: [
          [-3, 1, 3],
          [3, 1, -2],
        ],
        claim: "one",
        slip: "sign",
      },
      {
        sys: [
          [1, 3, -2],
          [-3, -9, 6],
        ],
        claim: "none",
        slip: "noneOnly",
      },
      {
        sys: [
          [4, 3, 2],
          [-12, -9, -3],
        ],
        claim: "inf",
        slip: "konst",
      },
    ],
    core: "konst",
    at: 1,
    vote: true,
  },
  {
    form: "plain",
    stmts: [
      {
        sys: [
          [-1, -1, 1],
          [-3, -3, 2],
        ],
        claim: "none",
        slip: "xonly",
      },
      {
        sys: [
          [1, 1, -3],
          [-1, 1, 3],
        ],
        claim: "inf",
        slip: "sign",
      },
      {
        sys: [
          [-1, 5, 2],
          [2, -10, -4],
        ],
        claim: "one",
        slip: "flip",
      },
      {
        sys: [
          [2, -3, -2],
          [-2, 3, 2],
        ],
        claim: "inf",
        slip: "noneOnly",
      },
    ],
    core: "xonly",
    at: 5,
  },
  {
    form: "param",
    tpl: [4, 6, 3, 6],
    stmts: [
      { ab: [3, 6], claim: "one", slip: "xonly" },
      { ab: [-2, -18], claim: "none", slip: "sign" },
      { ab: [2, 9], claim: "inf", slip: "flip" },
      { ab: [2, 6], claim: "none", slip: "konst" },
    ],
    core: "flip",
    at: 4,
  },
  {
    form: "param",
    tpl: [-2, 3, 4, -4],
    stmts: [
      { ab: [-2, -6], claim: "one", slip: "sign" },
      { ab: [2, 3], claim: "inf", slip: "konst" },
      { ab: [2, -3], claim: "none", slip: "xonly" },
      { ab: [-2, -18], claim: "inf", slip: "flip" },
    ],
    core: "flip",
    at: 2,
    vote: true,
  },
  {
    form: "param",
    tpl: [3, -6, 2, 6],
    stmts: [
      { ab: [1, -12], claim: "inf", slip: "flip" },
      { ab: [-1, -3], claim: "one", slip: "sign" },
      { ab: [1, -2], claim: "none", slip: "konst" },
      { ab: [-12, 1], claim: "one", slip: "xonly" },
    ],
    core: "konst",
    at: 5,
  },
];
export const SYS_CATALOG = fixedCatalog(SYS_ROWS, sysFrom);

// ───────────────────────── M2-128 원점을 지나는 직선과 도형 ─────────────────────────

type P = readonly [number, number];
type TriRow = { form: "tri"; A: P; B: P; C: P };
type RectRow = { form: "rect"; lo: P; hi: P };
const ptTex = (n: string, [x, y]: P) => `$\\mathrm{${n}}(${x},\\,${y})$`;
const intsIn = (lo: number, hi: number, open = false) => {
  let n = 0;
  for (let k = Math.ceil(lo - 1e-9); k <= Math.floor(hi + 1e-9); k++)
    if (!open || (k > lo + 1e-9 && k < hi - 1e-9)) n += 1;
  return n;
};

function slopeRangeFrom(row: TriRow | RectRow): Built {
  const pts: P[] =
    row.form === "tri"
      ? [row.A, row.B, row.C]
      : [row.lo, [row.hi[0], row.lo[1]], row.hi, [row.lo[0], row.hi[1]]];
  if (pts.some(([x, y]) => x <= 0 || y <= 0))
    throw new Error("꼭짓점은 제1사분면에");
  const s = pts.map(([x, y]) => y / x);
  const lo = Math.min(...s);
  const hi = Math.max(...s);
  if (!isInt(lo) && !isInt(hi))
    throw new Error("끝 하나는 정수여야 끝을 뺀 실수가 갈린다");
  const ans = intsIn(lo, hi);
  const inv = pts.map(([x, y]) => x / y);
  const named: Named[] =
    row.form === "tri"
      ? [
          {
            name: "기울기를 $x$좌표를 $y$좌표로 나눈 값으로 봄",
            v: intsIn(Math.min(...inv), Math.max(...inv)),
          },
          { name: "범위의 끝 값을 빼고 셈", v: intsIn(lo, hi, true) },
        ]
      : [
          {
            name: "주어진 두 꼭짓점만 지나는 기울기로 범위를 정함",
            v: intsIn(Math.min(s[0]!, s[2]!), Math.max(s[0]!, s[2]!)),
          },
          { name: "범위의 끝 값을 빼고 셈", v: intsIn(lo, hi, true) },
        ];
  const content =
    row.form === "tri"
      ? `좌표평면 위의 세 점 ${ptTex("A", row.A)}, ${ptTex("B", row.B)}, ${ptTex("C", row.C)}에 대하여 삼각형 $\\mathrm{ABC}$와 일차함수 $y=ax$의 그래프가 만나도록 하는 정수 $a$의 개수를 구하시오.`
      : `좌표평면 위의 직사각형 $\\mathrm{ABCD}$의 네 변은 좌표축에 평행하고, 대각선의 양 끝점은 ${ptTex("A", row.lo)}, ${ptTex("C", row.hi)}이다. 직사각형 $\\mathrm{ABCD}$와 일차함수 $y=ax$의 그래프가 만나도록 하는 정수 $a$의 개수를 구하시오.`;
  const names = row.form === "tri" ? ["A", "B", "C"] : ["A", "B", "C", "D"];
  const slopeTex = (v: number) => fracTex(v);
  const ordered = pts.map((p, i) => ({ n: names[i]!, p, v: s[i]! }));
  const loP = ordered.find((o) => o.v === lo)!;
  const hiP = ordered.find((o) => o.v === hi)!;
  const sol = [
    ...(row.form === "rect"
      ? [
          `나머지 두 꼭짓점은 ${ptTex("B", pts[1]!)}, ${ptTex("D", pts[3]!)}이다.`,
        ]
      : []),
    `$y=ax$의 그래프는 원점을 지나고, 점 $(p,\\,q)$를 지나면 $a=\\dfrac{q}{p}$이다.`,
    `각 꼭짓점을 지날 때의 $a$의 값은 ${ordered.map((o) => `$\\mathrm{${o.n}}$: $${slopeTex(o.v)}$`).join(", ")}이다.`,
    `그래프가 도형과 만나려면 점 $\\mathrm{${hiP.n}}$를 지날 때와 점 $\\mathrm{${loP.n}}$를 지날 때 사이에 있어야 하므로 $${slopeTex(lo)}\\le a\\le ${slopeTex(hi)}$이다.`,
    `따라서 정수 $a$는 $${Math.ceil(lo - 1e-9)}$부터 $${Math.floor(hi + 1e-9)}$까지 $${ans}$개이다.`,
  ];
  // 가장 작은 쪽을 구하지 않고 1 부터 센 값 — 정답과 다를 때만 이름을 붙인다
  const firstName = named[0]!.name;
  const fromOne = Math.floor(hi + 1e-9);
  if (fromOne !== ans && named.every((x) => x.v !== fromOne))
    named.push({
      name: "가장 작은 기울기를 구하지 않고 $1$부터 셈",
      v: fromOne,
    });
  // 실수로 «0개»가 나오는 이름은 오답으로 쓸모가 없다 — 핵심이 아니면 뺀다
  for (let i = named.length - 1; i >= 0; i--)
    if (named[i]!.v <= 0) named.splice(i, 1);
  // 핵심 실수 — 꼴의 첫 실수, 그것이 빠졌으면 «1 부터 셈»(r15 검토가 짚은 지름길)
  const core = (
    named.find((x) => x.name === firstName) ??
    named.find((x) => x.v === fromOne) ??
    named[0]!
  ).name;
  return finish(
    `srange|${row.form}|${pts.flat()}`,
    `srange|${pts.flat()}`,
    row.form,
    ans,
    named,
    core,
    content,
    sol,
  );
}

const SRANGE_ROWS: readonly (TriRow | RectRow)[] = [
  // r15 검토 — 넷은 가장 작은 기울기가 1 보다 커서 두 끝을 다 구해야 맞고, 그 가운데 둘은 한 끝이 정수가 아니다
  { form: "tri", A: [1, 5], B: [2, 4], C: [3, 9] },
  { form: "tri", A: [2, 3], B: [1, 4], C: [3, 6] },
  { form: "tri", A: [1, 6], B: [2, 1], C: [6, 5] },
  { form: "rect", lo: [1, 4], hi: [2, 9] },
  { form: "rect", lo: [2, 5], hi: [4, 12] },
  { form: "rect", lo: [1, 3], hi: [3, 7] },
];
export const SRANGE_CATALOG = fixedCatalog(SRANGE_ROWS, slopeRangeFrom);

// ───────────────────────── M2-118 이어 붙인 직사각형 → 두 그래프의 교점 ─────────────────────────

type TileRow = {
  form: "two" | "three";
  x: number;
  y: number;
  /** pq · 또는 up+vq 의 계수 [u, v] */
  ask: "pq" | readonly [number, number];
};
const askTex = (ask: TileRow["ask"]) =>
  ask === "pq"
    ? "pq"
    : lin([
        [ask[0], "p"],
        [ask[1], "q"],
      ]);
/** up+vq 에 p, q 를 넣은 식 — 2\times 9+4 · 6+2\times 5 */
const subTex = ([u, v]: readonly [number, number], p: number, q: number) => {
  const term = (c: number, n: number) =>
    Math.abs(c) === 1 ? `${n}` : `${Math.abs(c)}\\times ${n}`;
  return `${u < 0 ? "-" : ""}${term(u, p)}${v < 0 ? "-" : "+"}${term(v, q)}`;
};

function tileFrom(row: TileRow): Built {
  const n = row.form === "two" ? 2 : 3;
  const { x, y, ask } = row;
  if (x <= y) throw new Error("가로가 세로보다 길다");
  const P1 = 2 * (n * x + y);
  const P2 = 2 * (x + n * y);
  const val = (p: number, q: number) =>
    ask === "pq" ? p * q : ask[0] * p + ask[1] * q;
  const ans = val(x, y);
  const half = "둘레를 가로와 세로의 길이의 합으로 셈";
  const swap = "가로로 붙인 것과 세로로 붙인 것을 바꿔 봄";
  // r15 검토 — pq 는 두 식을 바꿔도 같아 그 실수를 못 가른다. 다른 값을 묻는 줄은 바꾼 값이 달라야 한다
  if (ask !== "pq" && val(y, x) === ans)
    throw new Error("두 식을 바꿔도 답이 같다");
  const core = ask === "pq" ? half : swap;
  const named: Named[] =
    ask === "pq"
      ? [
          { name: half, v: val(2 * x, 2 * y) },
          { name: "교점의 $x$좌표만 답함", v: x },
        ]
      : [
          { name: swap, v: val(y, x) },
          { name: half, v: val(2 * x, 2 * y) },
        ];
  const word = n === 2 ? "두" : "세";
  const content = `가로의 길이가 $x$ cm, 세로의 길이가 $y$ cm인 직사각형 ${word} 장을 겹치지 않게 가로로 나란히 이어 붙인 도형의 둘레의 길이는 $${P1}$ cm이고, 세로로 나란히 이어 붙인 도형의 둘레의 길이는 $${P2}$ cm이다. 두 둘레의 길이를 각각 $x$, $y$에 대한 일차방정식으로 나타낼 때, 두 일차방정식의 그래프의 교점의 좌표를 $(p,\\,q)$라 하자. $${askTex(ask)}$의 값을 구하시오.`;
  const sol = [
    `가로로 이어 붙이면 가로의 길이가 $${n}x$ cm, 세로의 길이가 $y$ cm인 직사각형이 되므로 $2(${n}x+y)=${P1}$, 곧 $${n}x+y=${P1 / 2}$이다.`,
    `세로로 이어 붙이면 가로의 길이가 $x$ cm, 세로의 길이가 $${n}y$ cm인 직사각형이 되므로 $2(x+${n}y)=${P2}$, 곧 $x+${n}y=${P2 / 2}$이다.`,
    `두 일차방정식의 그래프의 교점의 좌표는 연립방정식의 해와 같다.`,
    elimLine([n, 1, P1 / 2], [1, n, P2 / 2]),
    `교점의 좌표는 $(${x},\\,${y})$이므로 $p=${x}$, $q=${y}$이다.`,
    ask === "pq"
      ? `따라서 $pq=${x}\\times ${y}=${ans}$이다.`
      : `따라서 $${askTex(ask)}=${subTex(ask, x, y)}=${ans}$이다.`,
  ];
  return finish(
    `tile|${row.form}|${x}|${y}|${ask}`,
    `tile|${n}|${x}|${y}`,
    row.form,
    ans,
    named,
    core,
    content,
    sol,
  );
}

const TILE_ROWS: readonly TileRow[] = [
  // r15 검토 — pq 는 하나, 나머지는 두 식을 바꾸면 답이 달라지는 값(p-q 에 몰리지 않게)
  { form: "two", x: 7, y: 3, ask: "pq" },
  { form: "two", x: 9, y: 4, ask: [2, 1] },
  { form: "two", x: 6, y: 5, ask: [1, 2] },
  { form: "three", x: 10, y: 3, ask: [1, -1] },
  { form: "three", x: 5, y: 2, ask: [2, -1] },
  { form: "three", x: 11, y: 4, ask: [1, 3] },
];
export const TILE_CATALOG = fixedCatalog(TILE_ROWS, tileFrom);

/** 시험용 */
export const MID_U_TEST = {
  axisFrom,
  axisVals,
  quadFrom,
  sysFrom,
  slopeRangeFrom,
  tileFrom,
  kindOf,
  quads,
  lineStmt,
};

export const GAP2_MID_U: TypeEntry[] = [
  midGapEntry(
    "중2",
    "일차함수의 그래프와 연립방정식의 해",
    "M2-118",
    "이어 붙인 직사각형의 둘레 두 식과 그래프의 교점",
    TILE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 그래프의 성질",
    "M2-124",
    "부호로 정한 상수로 다른 직선의 성질 판단",
    QUAD_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "해가 특수한 연립방정식",
    "M2-126",
    "해가 한 쌍 · 없음 · 무수히 많음 판단",
    SYS_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 그래프와 기울기",
    "M2-128",
    "원점을 지나는 직선이 도형과 만나는 정수 기울기",
    SRANGE_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "일차함수의 그래프의 성질",
    "M2-131",
    "축 위에서 만나는 두 직선의 계수 판단",
    AXIS_CATALOG.pick,
  ),
];
