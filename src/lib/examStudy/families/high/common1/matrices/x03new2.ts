/**
 * HC10403 행렬의 곱셈 — 확장 판 x2의 새 유형 둘째 묶음(2026-12-25 이어받은 작업자).
 *
 * `x03new.ts`와 같은 기준이다. 유형마다 «결정적인 판단»이 하나씩 다르고, 한 유형은 열 문항까지다.
 * 곱의 정의 · 곱할 수 있는 크기 · 한 번씩 곱해 나가는 거듭제곱 · 표의 곱만 쓴다. 단위행렬 · 교환법칙 · 결합법칙 ·
 * 분배법칙 · 영행렬(HC10404)과 역행렬 · 행렬식(과목 밖)은 쓰지 않는다. 검산(check)은 발문의 글만 읽고 다른 길로 구한다.
 */
import { degree, eq, int, need, put, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM } from "./check";
import { wrongs } from "./kit";
import { FACTOR, PRODUCT_RULE, SUM_RULE } from "./names";
import { draw, mismatch, nonzero, span } from "./xkit34";

/* ── 심화상 · 객관식: A²의 성분 조건을 만족시키는 유한 범위의 행렬의 개수 ─────────── */

/**
 * A=(a, b; c, d)에서 A²=(a²+bc, b(a+d); c(a+d), d²+bc).
 * form 0: (1, 2) · (2, 1) 성분이 모두 0 → a+d=0(b, c는 아무 수) 또는 b=c=0(a+d≠0).
 * form 1: (1, 1)=(2, 2)이고 (1, 2) 성분이 0 → (a+d)(a-d)=0, b(a+d)=0 → a+d=0(b, c는 아무 수) 또는 a=d≠0, b=0(c는 아무 수).
 * form 2: (1, 1)=(2, 2)이고 (1, 2) · (2, 1) 성분이 모두 0 → a+d=0 또는 a=d≠0, b=c=0.
 * 성분은 lo 이상 hi 이하의 정수(lo<0<hi)이므로 0이 들어 있다.
 */
type SqArgs = [lo: number, hi: number, form: number, under: number];
const sqN = (lo: number, hi: number) => hi - lo + 1;
/** a+d=0인 (a, d)의 개수 */
const sqZ = (lo: number, hi: number) =>
  span(lo, hi).filter((a) => -a >= lo && -a <= hi).length;
function sqCount(lo: number, hi: number, form: number) {
  const [n, Z] = [sqN(lo, hi), sqZ(lo, hi)];
  const E = n - 1; // a=d≠0인 a
  return [Z * n * n + n * n - Z, Z * n * n + E * n, Z * n * n + E][form];
}
const SQ = {
  onlyTrace: "$a+d=0$인 경우만 세고 다른 경우를 빠뜨렸다.",
  onlyZero0: "$b=c=0$인 경우만 세고 $a+d=0$인 경우를 빠뜨렸다.",
  double0:
    "$b=c=0$인 경우를 셀 때 $a+d=0$인 $(a, d)$까지 넣어, 두 경우에 함께 드는 행렬을 두 번 세었다.",
  either0:
    "두 성분 가운데 하나만 $0$이어도 되는 것으로 보고, $a+d\\neq 0$일 때 $b=0$ 또는 $c=0$인 $(b, c)$를 세었다.",
  zeroPair:
    "$a+d=0$을 $a=d=0$으로 보아, $a+d=0$인 $(a, d)$를 $(0, 0)$ 하나로 세었다.",
  sumRule: "$a+d=0$인 경우에 $b$, $c$를 고르는 방법을 곱하지 않고 더하였다.",
  cFix1: "$a=d$인 경우에 $c$도 $0$이어야 한다고 보았다.",
  double12: "$a=d=0$인 행렬을 $a+d=0$인 경우와 $a=d$인 경우에서 두 번 세었다.",
  onlyEq: "$(a+d)(a-d)=0$에서 $a=d$인 경우만 보았다.",
  freeB1:
    "$a=d$인 경우에 $(1, 2)$ 성분 $2ab$가 $0$이 되는 조건을 보지 않고 $b$를 아무 수로 골랐다.",
  freeBC2:
    "$a=d$인 경우에 $(1, 2)$ 성분과 $(2, 1)$ 성분의 조건을 보지 않고 $b$, $c$를 아무 수로 골랐다.",
  either2:
    "$a=d\\neq 0$인 경우에 $b$, $c$ 가운데 하나만 $0$이면 되는 것으로 보았다.",
};
/** 잘못된 풀이마다 끝까지 센 값 */
function sqWrongs(
  lo: number,
  hi: number,
  form: number,
): Record<string, number> {
  const [n, Z] = [sqN(lo, hi), sqZ(lo, hi)];
  const E = n - 1;
  if (form === 0)
    return {
      [SQ.onlyTrace]: Z * n * n,
      [SQ.onlyZero0]: n * n,
      [SQ.double0]: Z * n * n + n * n,
      [SQ.either0]: Z * n * n + (n * n - Z) * (2 * n - 1),
      [SQ.zeroPair]: n * n + n * n - 1,
      [SQ.sumRule]: Z * 2 * n + n * n - Z,
    };
  if (form === 1)
    return {
      [SQ.onlyTrace]: Z * n * n,
      [SQ.cFix1]: Z * n * n + E,
      [SQ.double12]: Z * n * n + n * n,
      [SQ.onlyEq]: n * n + E * n,
      [SQ.sumRule]: Z * 2 * n + E * n,
      [SQ.freeB1]: Z * n * n + E * n * n,
    };
  return {
    [SQ.onlyTrace]: Z * n * n,
    [SQ.double12]: Z * n * n + E + 1,
    [SQ.onlyEq]: n * n + E,
    [SQ.sumRule]: Z * 2 * n + E,
    [SQ.freeBC2]: Z * n * n + E * n * n,
    [SQ.either2]: Z * n * n + E * (2 * n - 1),
  };
}
const SQ_HEAD = `네 성분이 모두 $@$ 이상 $@$ 이하의 정수인 행렬 $A=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$ 가운데`;
const SQ_PROMPT = [
  `${SQ_HEAD} 행렬 $A^2$의 $(1, 2)$ 성분과 $(2, 1)$ 성분이 모두 $0$인 것의 개수는?`,
  `${SQ_HEAD} 행렬 $A^2$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 서로 같고 $(1, 2)$ 성분이 $0$인 것의 개수는?`,
  `${SQ_HEAD} 행렬 $A^2$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 서로 같고 $(1, 2)$ 성분과 $(2, 1)$ 성분이 모두 $0$인 것의 개수는?`,
];
function sqItem(lo: number, hi: number, form: number, under: number) {
  const [n, Z] = [sqN(lo, hi), sqZ(lo, hi)];
  const E = n - 1;
  const v = sqCount(lo, hi, form);
  const zs = span(lo, hi).filter((a) => -a >= lo && -a <= hi);
  const zT = zs.map((a) => `$(${a}, ${-a + 0})$`).join(", ");
  const nz = span(lo, hi).filter((a) => a !== 0);
  const steps = [
    `$A^2=\\begin{pmatrix}a^2+bc&ab+bd\\\\ca+dc&cb+d^2\\end{pmatrix}$이므로 $A^2$의 $(1, 2)$ 성분은 $b(a+d)$, $(2, 1)$ 성분은 $c(a+d)$이다.`,
    ...(form
      ? [
          `$(1, 1)$ 성분과 $(2, 2)$ 성분이 같으면 $a^2+bc=cb+d^2$에서 $a^2-d^2=0$, 즉 $(a+d)(a-d)=0$이므로 $a+d=0$ 또는 $a=d$이다.`,
        ]
      : []),
    `$a+d=0$인 경우: $A^2$의 ${form ? "두 대각선 성분이 같고 " : ""}$(1, 2)$ 성분과 $(2, 1)$ 성분이 모두 $0$이므로 $b$, $c$는 아무 수나 된다. $a+d=0$인 $(a, d)$는 ${zT}의 $${Z}$가지이고 $b$, $c$는 각각 $${n}$가지이므로 곱의 법칙에 의하여 $${Z}\\times ${n}\\times ${n}=${Z * n * n}$가지이다.`,
    form === 0
      ? `$a+d\\neq 0$인 경우: $b(a+d)=0$, $c(a+d)=0$에서 $b=0$, $c=0$이다. $(a, d)$는 모두 $${n}\\times ${n}=${n * n}$가지 가운데 $a+d=0$인 $${Z}$가지를 뺀 $${n * n}-${Z}=${n * n - Z}$가지이다.`
      : form === 1
        ? `$a+d\\neq 0$인 경우: $a=d$이고 $a+d=2a\\neq 0$이므로 $a$는 $0$이 아닌 ${nz.map((a) => `$${a}$`).join(", ")}의 $${E}$가지이다. $b(a+d)=0$에서 $b=0$이고 $c$는 아무 수나 되므로 $${E}\\times ${n}=${E * n}$가지이다.`
        : `$a+d\\neq 0$인 경우: $a=d$이고 $a+d=2a\\neq 0$이므로 $a$는 $0$이 아닌 ${nz.map((a) => `$${a}$`).join(", ")}의 $${E}$가지이다. $b(a+d)=0$, $c(a+d)=0$에서 $b=c=0$이므로 $${E}$가지이다.`,
    `두 경우는 함께 일어나지 않으므로 합의 법칙에 의하여 구하는 개수는 $${Z * n * n}+${v - Z * n * n}=${v}$이다.`,
  ];
  const w = sqWrongs(lo, hi, form);
  return {
    branch: [
      "(1, 2) · (2, 1) 성분이 0",
      "대각선 성분이 같고 (1, 2) 성분이 0",
      "대각선 성분이 같고 (1, 2) · (2, 1) 성분이 0",
    ][form],
    form,
    slots: [`${lo}`, `${hi}`],
    answer: `$${v}$`,
    steps,
    wrong: wrongs(
      v,
      Object.entries(w).map(([why, x]) => [x, why] as const),
      under,
    ),
  };
}
const squareEntryCount = spec({
  key: "square-entry-zero-count",
  format: "객관식",
  difficulty: "심화상",
  title: "A²의 성분 조건을 만족시키는 정수 성분 행렬의 개수",
  ability: "reasoning",
  plan: "A²를 성분으로 계산해 대각선 밖의 성분을 b(a+d), c(a+d)로 묶고, a+d=0인지로 경우를 나누어 곱의 법칙으로 센 뒤 합의 법칙으로 더한다.",
  why: "대각선 밖의 두 성분이 같은 인수 a+d를 가진다는 것을 보고 a+d=0인지로 경우를 나누어야 하고, 대각선 성분의 조건 (a+d)(a-d)=0과 얽힌 두 경우가 겹치지 않게 세어야 한다.",
  concepts: [1, 3],
  pre: [FACTOR, PRODUCT_RULE, SUM_RULE],
  prompt: SQ_PROMPT,
  args: [],
  more: {
    domain:
      "성분의 범위 lo 이상 hi 이하(lo -1~-3, hi 1~4, 정수 일곱 개 이하), 묻는 조건 셋, 정답 자리 0~4",
    when: "범위에 0과 ±1이 들어 a+d=0인 (a, d)가 둘 이상이다. 잘못대로 센 서로 다른 오답이 넷 이상이고 정답 자리가 실제 오답으로 채워진다.",
    branch:
      "(1, 2) · (2, 1) 성분이 0 / 대각선 성분이 같고 (1, 2) 성분이 0 / 대각선 성분이 같고 (1, 2) · (2, 1) 성분이 0",
    load: "범위의 정수 일곱 개 이하",
    each: () =>
      draw(
        "x03n2-square-zero-count",
        4000,
        span(-3, -1),
        span(1, 4),
        [0, 1, 2],
        span(0, 4),
      ).map(([lo, hi, form, u]) => [lo, hi, form, u] as SqArgs),
    test: (lo: number, hi: number, form: number, u: number) => {
      if (sqN(lo, hi) > 7) return "범위가 넓음";
      const v = sqCount(lo, hi, form);
      const ws = [
        ...new Set(
          Object.values(sqWrongs(lo, hi, form)).filter((x) => x !== v),
        ),
      ];
      if (ws.length < 4) return "오답이 모자람";
      const small = ws.filter((x) => x < v).length;
      return (small < u || ws.length - small < 4 - u) && "정답 자리";
    },
    // A를 -A로 바꾸면(범위를 -hi 이상 -lo 이하로) 같은 계산이다.
    same: (lo: number, hi: number, form: number) => [
      `sqz:${form}:${Math.min(-lo, hi)},${Math.max(-lo, hi)}`,
    ],
    audit: (lo: number, hi: number, form: number, u: number) => {
      const w = sqWrongs(lo, hi, form);
      try {
        return mismatch(sqItem(lo, hi, form, u), (why) => w[why]);
      } catch (err) {
        return `만들 수 없음: ${(err as Error).message}`;
      }
    },
    count: 10,
  },
  make: (lo: number, hi: number, form: number, u: number) =>
    sqItem(lo, hi, form, u),
  check([l, h], form) {
    const [lo, hi] = [int(String(l)), int(String(h))];
    need(lo < 0 && hi > 0 && hi - lo <= 8, "범위를 읽지 못했습니다.");
    need([0, 1, 2].includes(form), "묻는 조건을 읽지 못했습니다.");
    // 성분을 모두 넣어 A²를 직접 곱해 본다. a+d=0인 행렬의 수를 따로 센다.
    let [count, traceZero] = [0, 0];
    for (let a = lo; a <= hi; a++)
      for (let b = lo; b <= hi; b++)
        for (let c = lo; c <= hi; c++)
          for (let d = lo; d <= hi; d++) {
            const sq = [
              a * a + b * c,
              a * b + b * d,
              c * a + d * c,
              c * b + d * d,
            ];
            const ok = [
              sq[1] === 0 && sq[2] === 0,
              sq[0] === sq[3] && sq[1] === 0,
              sq[0] === sq[3] && sq[1] === 0 && sq[2] === 0,
            ][form];
            if (!ok) continue;
            count++;
            if (a + d === 0) traceZero++;
          }
    return res(count, [eq("", traceZero), eq("", count - traceZero)]);
  },
});

/* ── 심화중 · 객관식: 곱의 두 대각선 성분으로 세운 연립이차부등식의 정수해 ──────────── */

/** 연립이차부등식(HC10230) */
const QUAD_SYSTEM_INEQ = "h1-02-30-c1";
/**
 * A=(x+α, p; q, x+δ), B=(x+β, u; v, x+ε)에서 AB의 (1, 1) 성분은 (x+α)(x+β)+pv, (2, 2) 성분은 qu+(x+δ)(x+ε)이다.
 * 두 식은 (x-r₁)(x-r₂), (x-t₁)(x-t₂)로 인수분해되게 고른다. 묻는 말(form): (1, 1) 성분의 부호 «음수 · 0 이하»와
 * (2, 2) 성분의 부호 «양수 · 0 이상 · 음수».
 */
type Q3 = [number, number, number];
const QS_FORMS: readonly (readonly [
  first: "<" | "<=",
  second: ">" | ">=" | "<",
])[] = [
  ["<", ">"],
  ["<=", ">"],
  ["<", ">="],
  ["<", "<"],
  ["<=", "<"],
];
const QS_FIRST = { "<": "음수이고", "<=": "$0$ 이하이고" } as const;
const QS_SECOND = { "<": "음수가", ">": "양수가", ">=": "$0$ 이상이" } as const;
const QS_PROMPT = QS_FORMS.map(
  ([f, s]) =>
    `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $(1, 1)$ 성분이 ${QS_FIRST[f]} $(2, 2)$ 성분이 ${QS_SECOND[s]} 되게 하는 정수 $x$의 개수는?`,
);
const qsAt = ([a, b, c]: Q3, x: number) => a * x * x + b * x + c;
const qsHolds = (v: number, rel: string) =>
  rel === "<" ? v < 0 : rel === "<=" ? v <= 0 : rel === ">" ? v > 0 : v >= 0;
/** 두 식이 묻는 부호를 함께 만족시키는 정수 x. 끝이 없으면 undefined */
function qsInts(
  f: Q3,
  g: Q3,
  r1: string,
  r2: string,
  both = true,
): number[] | undefined {
  const out: number[] = [];
  for (let x = -120; x <= 120; x++) {
    const ok = both
      ? qsHolds(qsAt(f, x), r1) && qsHolds(qsAt(g, x), r2)
      : qsHolds(qsAt(f, x), r1);
    if (ok) {
      if (Math.abs(x) === 120) return undefined;
      out.push(x);
    }
  }
  return out;
}
type QsArgs = [
  al: number,
  be: number,
  p: number,
  v: number,
  de: number,
  ep: number,
  q: number,
  u: number,
  form: number,
  under: number,
];
function qsPolys(
  al: number,
  be: number,
  p: number,
  v: number,
  de: number,
  ep: number,
  q: number,
  u: number,
) {
  return {
    f: [1, al + be, al * be + p * v] as Q3,
    g: [1, de + ep, de * ep + q * u] as Q3,
    // 곱하는 순서를 바꾼 BA의 (1, 1) · (2, 2) 성분
    fBA: [1, al + be, al * be + u * q] as Q3,
    gBA: [1, de + ep, de * ep + v * p] as Q3,
    // A의 제i행과 B의 제j행을 곱한 (1, 1) · (2, 2)
    fRow: [1, al + be, al * be + p * u] as Q3,
    gRow: [1, de + ep, de * ep + q * v] as Q3,
  };
}
const QS = {
  only1:
    "$(2, 2)$ 성분의 조건을 빠뜨리고 $(1, 1)$ 성분의 조건만 만족시키는 정수 $x$를 세었다.",
  flip2: "$(2, 2)$ 성분의 부등식을 풀 때 부등호의 방향을 거꾸로 하였다.",
  ba: "곱하는 순서를 바꾸어 $BA$의 $(1, 1)$ 성분과 $(2, 2)$ 성분으로 부등식을 세우고, 나머지는 바르게 풀었다.",
  rows: "$AB$의 $(i, i)$ 성분을 $A$의 제$i$행과 $B$의 제$i$행을 곱하여 더한 것으로 보고, 나머지는 바르게 풀었다.",
  strict: "두 부등식에서 등호가 들어가는지를 거꾸로 보았다.",
  union: "두 조건 가운데 하나만 만족시켜도 되는 것으로 보았다.",
};
const QS_FLIP = { "<": ">", "<=": ">=", ">": "<", ">=": "<=" } as const;
const QS_EQ = { "<": "<=", "<=": "<", ">": ">=", ">=": ">" } as const;
function qsWrongs(...a: QsArgs): Record<string, number | undefined> {
  const [, , , , , , , , form] = a;
  const P = qsPolys(
    ...(a.slice(0, 8) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ]),
  );
  const [r1, r2] = QS_FORMS[form];
  const n = (x: number[] | undefined) => x?.length;
  const un = (() => {
    const s1 = qsInts(P.f, P.g, r1, r2, false);
    const s2 = qsInts(P.g, P.f, r2, r1, false);
    if (!s1 || !s2) return undefined;
    return new Set([...s1, ...s2]).size;
  })();
  return {
    [QS.only1]: n(qsInts(P.f, P.g, r1, r2, false)),
    [QS.flip2]: n(qsInts(P.f, P.g, r1, QS_FLIP[r2])),
    [QS.ba]: n(qsInts(P.fBA, P.gBA, r1, r2)),
    [QS.rows]: n(qsInts(P.fRow, P.gRow, r1, r2)),
    [QS.strict]: n(qsInts(P.f, P.g, QS_EQ[r1], QS_EQ[r2])),
    [QS.union]: un,
  };
}
/** 정수 계수 이차식 x²+bx+c의 두 정수근(작은 것부터). 없으면 undefined */
function qsRoots([, b, c]: Q3): [number, number] | undefined {
  const D = b * b - 4 * c;
  if (D <= 0 || !Number.isInteger(Math.sqrt(D))) return undefined;
  const s = Math.sqrt(D);
  return [(-b - s) / 2, (-b + s) / 2];
}
const qsFac1 = (r: number) =>
  r === 0 ? "x" : r < 0 ? `(x+${-r})` : `(x-${r})`;
/** 두 근의 인수분해. 근 0의 인수 x를 앞에 쓴다. */
const qsFac2 = ([s, t]: [number, number]) =>
  t === 0 ? qsFac1(t) + qsFac1(s) : qsFac1(s) + qsFac1(t);
const qsLin = (k: number) => (k === 0 ? "x" : k < 0 ? `x-${-k}` : `x+${k}`);
/** 곱의 한 인수로 쓰는 x+k: k가 0이면 괄호 없이 */
const qsPar = (k: number) => (k === 0 ? "x" : `(${qsLin(k)})`);
const QS_ENTRY = [1, -1, 2, -2, 3, -3, 4, -4, 5, 6];
const qsPoly = ([, b, c]: Q3) =>
  `x^2${b ? `${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}x` : ""}${c ? `${c < 0 ? "-" : "+"}${Math.abs(c)}` : ""}`;
const qsWrap = (n: number) => (n < 0 ? `(${n})` : `${n}`);
/** 이차부등식 하나의 해 */
function qsSolveT(r: [number, number], rel: string) {
  const [s, t] = r;
  if (rel === "<") return `$${s}<x<${t}$`;
  if (rel === "<=") return `$${s}\\leq x\\leq ${t}$`;
  if (rel === ">") return `$x<${s}$ 또는 $x>${t}$`;
  return `$x\\leq ${s}$ 또는 $x\\geq ${t}$`;
}
/** 정수해의 모양: 두 조각 · 한 조각(앞 범위의 한쪽 끝) · 두 구간의 공통부분 */
function qsShape(xs: number[]) {
  const gaps = xs.filter((x, i) => i && x - xs[i - 1] > 1).length;
  return gaps;
}
function qsItem(...a: QsArgs) {
  const [al, be, p, v, de, ep, q, u, form, under] = a;
  const P = qsPolys(al, be, p, v, de, ep, q, u);
  const [r1, r2] = QS_FORMS[form];
  const xs = qsInts(P.f, P.g, r1, r2)!;
  const [R, T] = [qsRoots(P.f)!, qsRoots(P.g)!];
  const A = `\\begin{pmatrix}${qsLin(al)}&${p}\\\\${q}&${qsLin(de)}\\end{pmatrix}`;
  const B = `\\begin{pmatrix}${qsLin(be)}&${u}\\\\${v}&${qsLin(ep)}\\end{pmatrix}`;
  const rel = (r: string) =>
    r === "<" ? "<" : r === "<=" ? "\\leq " : r === ">" ? ">" : "\\geq ";
  const ints = xs.map((x) => `$${x}$`).join(", ");
  const steps = [
    `$AB$의 $(1, 1)$ 성분은 $A$의 제$1$행과 $B$의 제$1$열을 곱하여 더한 $${qsPar(al)}${qsPar(be)}+${qsWrap(p)}\\times ${qsWrap(v)}=${qsPoly(P.f)}=${qsFac2(R)}$이다.`,
    `$AB$의 $(2, 2)$ 성분은 $A$의 제$2$행과 $B$의 제$2$열을 곱하여 더한 $${qsWrap(q)}\\times ${qsWrap(u)}+${qsPar(de)}${qsPar(ep)}=${qsPoly(P.g)}=${qsFac2(T)}$이다.`,
    `$${qsFac2(R)}${rel(r1)}0$에서 ${qsSolveT(R, r1)}이고, $${qsFac2(T)}${rel(r2)}0$에서 ${qsSolveT(T, r2)}이다.`,
    `두 범위를 함께 만족시키는 정수 $x$는 ${ints}이므로 구하는 개수는 $${xs.length}$이다.`,
  ];
  const w = qsWrongs(...a);
  const gaps = qsShape(xs);
  return {
    branch:
      r2 === "<"
        ? "두 구간의 공통부분"
        : gaps
          ? "가운데를 뺀 두 범위"
          : "한쪽 끝이 겹친 범위",
    form,
    slots: [A, B],
    answer: `$${xs.length}$`,
    steps,
    wrong: wrongs(
      xs.length,
      // 정수해가 없다는 보기(0)는 쓰지 않는다.
      Object.entries(w).flatMap(([why, x]) =>
        x === undefined || x <= 0 ? [] : [[x, why] as const],
      ),
      under,
    ),
  };
}
/**
 * 두 근의 배치 (r₁, r₁+w₁), (t₁, t₁+w₂)와 묻는 말(form 0~2)마다 α · δ · 성분의 짝을 차례로 대어, 성분이 모두
 * 범위 안에 드는 첫 조합 하나를 돌려준다. 대어 보는 차례는 배치마다 돌려 같은 α가 몰리지 않게 한다.
 */
function qsOuter(): QsArgs[] {
  const out: QsArgs[] = [];
  const AL = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
  const pair = (g: number, k: number) => {
    const list = QS_ENTRY.filter(
      (p) => g % p === 0 && QS_ENTRY.includes(g / p),
    );
    return list.length ? list[k % list.length] : undefined;
  };
  let n = 0;
  for (let w1 = 2; w1 <= 9; w1++)
    for (let r1 = -6; r1 + w1 <= 8; r1++)
      for (let w2 = 1; w2 <= 9; w2++)
        for (let t1 = -8; t1 + w2 <= 8; t1++)
          for (let form = 0; form < QS_FORMS.length; form++) {
            n++;
            const [r2, t2] = [r1 + w1, t1 + w2];
            // 성분이 맞는 조합을 셋까지(발문에 정답과 같은 수가 보이는 조합은 고를 때 빠지므로 여럿을 둔다)
            const pick = (s: number, t: number, turn: number) => {
              const got: (readonly [number, number, number, number])[] = [];
              for (let i = 0; i < AL.length && got.length < 3; i++) {
                const al = AL[(i + turn) % AL.length];
                const be = -(s + t) - al;
                if (!be || Math.abs(be) > 5) continue;
                const pv = s * t - al * be;
                const p = pair(pv, turn + i);
                if (p) got.push([al, be, p, pv / p] as const);
              }
              return got;
            };
            const fs = pick(r1, r2, n);
            const gs = pick(t1, t2, n * 7 + 3);
            for (let i = 0; i < Math.min(fs.length, gs.length); i++) {
              const [f, g] = [fs[i], gs[(i + 1) % gs.length]];
              out.push([
                f[0],
                f[1],
                f[2],
                f[3],
                g[0],
                g[1],
                g[2],
                g[3],
                form,
                (n + i) % 5,
              ]);
            }
          }
  return out;
}
const productSystemIneq = spec({
  key: "product-diagonal-system-inequality",
  format: "객관식",
  difficulty: "심화중",
  title: "곱의 두 대각선 성분으로 세운 연립이차부등식의 정수해",
  ability: "reasoning",
  plan: "곱의 정의대로 AB의 (1, 1) 성분과 (2, 2) 성분을 x의 이차식으로 구해 인수분해하고, 두 이차부등식을 풀어 공통인 범위에서 정수를 센다.",
  why: "곱의 두 대각선 성분을 행과 열을 맞추어 이차식으로 세워야 하고, 두 이차부등식의 해의 공통부분을 등호가 들어가는지까지 따져 정수를 세어야 한다.",
  concepts: [1],
  pre: [QUAD_SYSTEM_INEQ, FACTOR],
  prompt: QS_PROMPT,
  args: [],
  more: {
    domain:
      "A=(x+α, p; q, x+δ), B=(x+β, u; v, x+ε)의 α · β · δ · ε ±5 이하, p · q · u · v ±1~6, 두 이차식의 근은 서로 다른 정수, 묻는 부호 다섯, 정답 자리 0~4",
    when: "두 대각선 성분이 서로 다른 두 정수근을 가지고, (2, 2) 성분의 조건이 범위를 실제로 줄인다. 등호를 넣는지 · 둘째 조건 · 부등호의 방향을 빠뜨린 풀이가 모두 정답과 다르다. 잘못대로 센 서로 다른 오답이 넷 이상이고 정답 자리가 실제 오답으로 채워진다.",
    branch: "가운데를 뺀 두 범위 / 한쪽 끝이 겹친 범위 / 두 구간의 공통부분",
    load: "정답 2~9, 근의 절댓값 8 이하",
    // 두 이차식의 근 (r₁, r₁+w₁), (t₁, t₁+w₂)와 α · δ · p · q를 고르면 β · v · ε · u가 정해진다.
    each: () => [
      // (2, 2) 성분이 양수 · 0 이상인 꼴(가운데를 뺀 두 범위 · 한쪽 끝이 겹친 범위)은 뽑기로는 서로 다른 근의 배치가
      // 몇 되지 않아, 근의 배치마다 α · δ를 차례로 대어 보아 성분이 맞는 첫 조합을 쓴다.
      ...qsOuter(),
      ...draw(
        "x03n2-product-system-ineq",
        200000,
        span(-6, 6),
        span(1, 9),
        span(-6, 6),
        span(1, 9),
        nonzero(5),
        nonzero(5),
        span(0, 11),
        span(0, 11),
        span(0, 4),
        span(0, 4),
      ).flatMap(([r1, w1, t1, w2, al, de, kp, kq, form, under]) => {
        const [r2, t2] = [r1 + w1, t1 + w2];
        const [be, ep] = [-(r1 + r2) - al, -(t1 + t2) - de];
        const [pv, qu] = [r1 * r2 - al * be, t1 * t2 - de * ep];
        // 곱이 pv인 두 성분 (p, v)를 6 이하의 수에서 차례로 고른다.
        const split = (g: number, k: number) => {
          const list = QS_ENTRY.filter(
            (p) => g % p === 0 && QS_ENTRY.includes(g / p),
          );
          return list.length ? list[k % list.length] : undefined;
        };
        const [p, q] = [split(pv, kp), split(qu, kq)];
        if (!p || !q || !be || !ep || Math.abs(be) > 5 || Math.abs(ep) > 5)
          return [];
        return [[al, be, p, pv / p, de, ep, q, qu / q, form, under] as QsArgs];
      }),
    ],
    test: (...a: QsArgs) => {
      const [al, be, p, v, de, ep, q, u, form, under] = a;
      const P = qsPolys(al, be, p, v, de, ep, q, u);
      const [R, T] = [qsRoots(P.f), qsRoots(P.g)];
      if (!R || !T) return "정수근이 아님";
      if ([...R, ...T].some((r) => Math.abs(r) > 8)) return "근이 큼";
      if (R.some((r) => T.includes(r))) return "같은 근";
      const [r1, r2] = QS_FORMS[form];
      const xs = qsInts(P.f, P.g, r1, r2);
      if (!xs || xs.length < 2 || xs.length > 9) return "정답";
      const w = qsWrongs(...a);
      const v0 = xs.length;
      for (const k of [QS.only1, QS.flip2, QS.strict])
        if (w[k] === v0) return "빠뜨려도 정답";
      const ws = [
        ...new Set(
          Object.values(w).filter(
            (x): x is number => x !== undefined && x !== v0 && x > 0,
          ),
        ),
      ];
      if (ws.length < 4) return "오답이 모자람";
      const small = ws.filter((x) => x < v0).length;
      return (small < under || ws.length - small < 4 - under) && "정답 자리";
    },
    // x를 x+t로 옮기거나 -x로 바꾼 것, 두 조건의 차례를 맞바꾼 것은 같은 연립부등식이다(조건마다 부등호와 두 근만 남긴다).
    // 검토 2026-12-25: x 를 -x 로 바꾸고 두 조건을 맞바꾼 두 문항(옛 168 · 171)이 다른 열쇠였다 — 부호와 맞바꿈을 함께 지운다.
    same: (...a: QsArgs) => {
      const [al, be, p, v, de, ep, q, u, form] = a;
      const P = qsPolys(al, be, p, v, de, ep, q, u);
      const [R, T] = [qsRoots(P.f), qsRoots(P.g)];
      if (!R || !T) return [];
      const [r1, r2] = QS_FORMS[form];
      const keys = [1, -1].map((t) => {
        const conds = [
          [r1, R],
          [r2, T],
        ].map(
          ([rel, rs]) =>
            [
              rel,
              (rs as number[]).map((r) => r * t).sort((x, y) => x - y),
            ] as const,
        );
        const m = Math.min(...conds.flatMap(([, rs]) => rs));
        return conds
          .map(([rel, rs]) => `${rel}${rs.map((r) => r - m).join(",")}`)
          .sort()
          .join("|");
      });
      return [`qsi:${keys.sort()[0]}`];
    },
    audit: (...a: QsArgs) => {
      const w = qsWrongs(...a);
      try {
        return mismatch(qsItem(...a), (why) => w[why]);
      } catch (err) {
        return `만들 수 없음: ${(err as Error).message}`;
      }
    },
    count: 10,
  },
  make: (...a: QsArgs) => qsItem(...a),
  check([a, b], form) {
    const P = mMul(readM(String(a)), readM(String(b)));
    const [f, g] = [P[0][0], P[1][1]];
    need(
      degree(f, "x") === 2 && degree(g, "x") === 2,
      "대각선 성분이 이차식이 아닙니다.",
    );
    const [r1, r2] = QS_FORMS[form];
    let n = 0;
    for (let x = -200; x <= 200; x++) {
      const [fv, gv] = [int(put(f, "x", x)), int(put(g, "x", x))];
      if (qsHolds(fv, r1) && qsHolds(gv, r2)) {
        need(Math.abs(x) < 200, "범위의 끝이 없습니다.");
        n++;
      }
    }
    return res(n, [eq("", f), eq("", g)]);
  },
});

/* ── 심화중 · 단답형: 네 수를 한 번씩 써서 만든 행렬의 제곱의 성분의 최댓값 · 최솟값 ─────── */

/** 네 수의 모든 배열 (a, b, c, d) */
const perms4 = (s: readonly number[]): number[][] => {
  const out: number[][] = [];
  const go = (rest: number[], acc: number[]) => {
    if (!rest.length) out.push(acc);
    rest.forEach((v, i) =>
      go([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, v]),
    );
  };
  go([...s], []);
  return out;
};
/** 묻는 식: A²의 (1, 1) 성분 a²+bc · (1, 2) 성분 b(a+d) · 두 대각선 성분의 합 a²+d²+2bc */
const AR_EXPR = [
  ([a, b, c]: number[]) => a * a + b * c,
  ([a, b, , d]: number[]) => b * (a + d),
  ([a, b, c, d]: number[]) => a * a + d * d + 2 * b * c,
];
const AR_ASK = [
  "$(1, 1)$ 성분",
  "$(1, 2)$ 성분",
  "$(1, 1)$ 성분과 $(2, 2)$ 성분의 합",
];
/** form = 식 × 2 + (0 최댓값, 1 최솟값) */
const arBest = (s: readonly number[], form: number, list = perms4(s)) => {
  const vs = list.map(AR_EXPR[form >> 1]);
  return form & 1 ? Math.min(...vs) : Math.max(...vs);
};
/** 잘못된 풀이: 같은 수를 여러 번 써도 되는 것으로 봄 · 한 자리부터 정하는 어림 */
function arSlips(s: readonly number[], form: number) {
  const rep: number[][] = [];
  for (const a of s)
    for (const b of s)
      for (const c of s) for (const d of s) rep.push([a, b, c, d]);
  const e = form >> 1;
  const min = form & 1;
  const byAbs = [...s].sort((p, q) => Math.abs(q) - Math.abs(p));
  const rest = (xs: number[]) => s.filter((v) => !xs.includes(v));
  // 어림: (1, 1)과 대각선의 합은 제곱되는 자리에 절댓값이 큰 수부터, (1, 2)는 b에 가장 큰(최솟값이면 가장 작은) 수를 넣고 나머지를 고른다.
  let greedy: number;
  if (e === 0) {
    const a = byAbs[0];
    const r = rest([a]);
    const bc = [r[0] * r[1], r[0] * r[2], r[1] * r[2]];
    greedy = a * a + (min ? Math.min(...bc) : Math.max(...bc));
  } else if (e === 1) {
    const b = min ? Math.min(...s) : Math.max(...s);
    const r = rest([b]);
    const sums = [r[0] + r[1], r[0] + r[2], r[1] + r[2]];
    greedy = b * (b > 0 === !min ? Math.max(...sums) : Math.min(...sums));
  } else {
    const [a, d] = [byAbs[0], byAbs[1]];
    const r = rest([a, d]);
    greedy = a * a + d * d + 2 * r[0] * r[1];
  }
  return { repeat: arBest(s, form, rep), greedy };
}
/** 해설: 한 자리의 값마다 나머지로 만드는 가장 좋은 값 */
function arItem(s: readonly number[], form: number) {
  const e = form >> 1;
  const min = form & 1;
  const word = min ? "최솟값" : "최댓값";
  const v = arBest(s, form);
  const pick = (vs: number[]) => (min ? Math.min(...vs) : Math.max(...vs));
  const rest = (xs: number[]) => s.filter((t) => !xs.includes(t));
  const w = (n: number) => (n < 0 ? `(${n})` : `${n}`);
  const steps: string[] = [];
  if (e === 0) {
    steps.push(
      `$A^2=\\begin{pmatrix}a^2+bc&ab+bd\\\\ca+dc&cb+d^2\\end{pmatrix}$이므로 $A^2$의 $(1, 1)$ 성분은 $a^2+bc$이다. $a$를 정하면 $d$는 이 식에 쓰이지 않으므로, 나머지 세 수 가운데 두 수를 $b$, $c$로 고른다.`,
    );
    for (const a of s) {
      const r = rest([a]);
      const pairs = [
        [r[0], r[1]],
        [r[0], r[2]],
        [r[1], r[2]],
      ];
      const best = pick(pairs.map(([x, y]) => x * y));
      const bp = pairs.find(([x, y]) => x * y === best)!;
      steps.push(
        `$a=${a}$일 때 $bc$의 ${word}은 $${w(bp[0])}\\times ${w(bp[1])}=${best}$이므로 $a^2+bc$의 ${word}은 $${w(a)}^2${best < 0 ? best : `+${best}`}=${a * a + best}$이다.`,
      );
    }
  } else if (e === 1) {
    steps.push(
      `$A^2=\\begin{pmatrix}a^2+bc&ab+bd\\\\ca+dc&cb+d^2\\end{pmatrix}$이므로 $A^2$의 $(1, 2)$ 성분은 $b(a+d)$이다. $b$를 정하면 $c$는 이 식에 쓰이지 않으므로, 나머지 세 수 가운데 두 수를 $a$, $d$로 고른다.`,
    );
    for (const b of s) {
      const r = rest([b]);
      const sums = [r[0] + r[1], r[0] + r[2], r[1] + r[2]];
      const best = pick(sums.map((t) => b * t));
      const t = best / b;
      steps.push(
        `$b=${b}$일 때 $a+d$는 ${[...new Set(sums)]
          .sort((p, q) => p - q)
          .map((x) => `$${x}$`)
          .join(
            ", ",
          )} 가운데 하나이므로 $b(a+d)$의 ${word}은 $${b}\\times ${w(t)}=${best}$이다.`,
      );
    }
  } else {
    steps.push(
      `$A^2=\\begin{pmatrix}a^2+bc&ab+bd\\\\ca+dc&cb+d^2\\end{pmatrix}$이므로 두 대각선 성분의 합은 $a^2+d^2+2bc$이다. $b$, $c$로 쓸 두 수를 정하면 나머지 두 수가 $a$, $d$이다.`,
    );
    const pairs: [number, number][] = [];
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) pairs.push([s[i], s[j]]);
    for (const [x, y] of pairs) {
      const [a, d] = rest([x, y]);
      const val = a * a + d * d + 2 * x * y;
      steps.push(
        `$b$, $c$가 $${x}$, $${y}$일 때 $${w(a)}^2+${w(d)}^2+2\\times ${w(x)}\\times ${w(y)}=${val}$이다.`,
      );
    }
  }
  steps.push(`따라서 구하는 ${word}은 $${v}$이다.`);
  return {
    branch: ["(1, 1) 성분", "(1, 2) 성분", "두 대각선 성분의 합"][e],
    form,
    slots: s.map(String),
    answer: `$${v}$`,
    steps,
  };
}
const AR_PROMPT = [0, 1, 2, 3, 4, 5].map(
  (f) =>
    `네 수 $@$, $@$, $@$, $@$를 한 번씩 모두 써서 행렬 $A=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$를 만들 때, 행렬 $A^2$의 ${AR_ASK[f >> 1]}의 ${f & 1 ? "최솟값" : "최댓값"}을 구하시오.`,
);
const arrangeSquare = spec({
  key: "arrangement-square-extreme",
  format: "단답형",
  difficulty: "심화중",
  title: "네 수를 한 번씩 써서 만든 행렬의 제곱의 성분의 최댓값과 최솟값",
  ability: "reasoning",
  plan: "A²의 묻는 성분을 a, b, c, d의 식으로 쓰고, 식에 따로 쓰이는 자리 하나의 값으로 경우를 나누어 나머지 수로 만드는 가장 큰(작은) 값을 견준다.",
  why: "묻는 성분을 곱의 정의로 식으로 세워야 하고, 음수가 섞여 제곱되는 자리와 곱해지는 자리가 서로 다투므로 한 자리부터 정하는 어림으로는 안 되고 경우를 모두 견주어야 한다.",
  concepts: [1, 3],
  pre: [PRODUCT_RULE],
  prompt: AR_PROMPT,
  args: [],
  more: {
    domain:
      "서로 다른 네 정수 -6~6(음수와 양수가 함께, 0은 쓰지 않는다), 묻는 식 셋 × 최댓값 · 최솟값",
    when: "같은 수를 여러 번 쓴 풀이와 한 자리부터 정하는 어림이 모두 정답과 다르다. 네 수 가운데 하나를 1만큼 바꾸어도 답이 바뀐다.",
    branch: "(1, 1) 성분 / (1, 2) 성분 / 두 대각선 성분의 합",
    load: "답의 절댓값 80 이하",
    each: () =>
      draw(
        "x03n2-arrange-square",
        20000,
        nonzero(6),
        nonzero(6),
        nonzero(6),
        nonzero(6),
        span(0, 5),
      ).flatMap(([a, b, c, d, form]) => {
        const s = [a, b, c, d].sort((p, q) => p - q);
        return new Set(s).size === 4 ? [[s, form] as [number[], number]] : [];
      }),
    test: (s: number[], form: number) => {
      if (!s.some((v) => v < 0) || !s.some((v) => v > 0)) return "부호가 한쪽";
      const v = arBest(s, form);
      if (Math.abs(v) > 80) return "답이 큼";
      const { repeat, greedy } = arSlips(s, form);
      if (repeat === v || greedy === v) return "빠뜨려도 정답";
      for (let i = 0; i < 4; i++)
        for (const t of [-1, 1]) {
          const next = s.map((x, j) => (j === i ? x + t : x));
          if (next[i] === 0 || new Set(next).size < 4) continue;
          if (arBest(next, form) === v) return "쓰이지 않는 수";
        }
      return false;
    },
    // 네 수의 부호를 모두 바꾸면 세 식의 값이 그대로이다.
    same: (s: number[], form: number) => {
      const k = (xs: number[]) => [...xs].sort((p, q) => p - q).join(",");
      return [`ars:${form}:${[k(s), k(s.map((v) => -v))].sort()[0]}`];
    },
    count: 10,
  },
  make: (s: number[], form: number) => arItem(s, form),
  check(slots, form) {
    const s = slots.map((t) => int(String(t)));
    need(s.length === 4 && new Set(s).size === 4, "네 수를 읽지 못했습니다.");
    need(form >= 0 && form < 6, "묻는 말을 읽지 못했습니다.");
    // 배열마다 A²을 곱의 정의대로 구해 묻는 성분을 견준다.
    let best: number | undefined;
    for (const [a, b, c, d] of perms4(s)) {
      const sq = [a * a + b * c, a * b + b * d, c * a + d * c, c * b + d * d];
      const val = [sq[0], sq[1], sq[0] + sq[3]][form >> 1];
      if (best === undefined || (form & 1 ? val < best : val > best))
        best = val;
    }
    return res(best!, [eq("", best!)]);
  },
});

export const x03new2: HighSpec[] = [
  squareEntryCount,
  productSystemIneq,
  arrangeSquare,
];
