/**
 * HC10404 행렬 곱셈의 성질 — 확장 판 x2의 새 유형(원장님 12-24 «경우의 수와 행렬을 각각 3,000으로»).
 *
 * `x03new.ts`와 같은 기준이다. 유형마다 «결정적인 판단»이 하나씩 다르고(보고서의 유형 표), 한 유형은 열 문항까지다.
 * 역행렬 · 행렬식(과목 밖)은 쓰지 않는다. 검산(check)은 발문의 글만 읽고 다른 길로 구한다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { readM } from "./check";
import { mat } from "./kit";
import { PRODUCT, PRODUCT_RULE, VIETA } from "./names";
import { draw, span } from "./xkit34";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 문자 앞의 계수: 1 · -1은 숫자를 쓰지 않는다. */
const co = (c: number) => (c === 1 ? "" : c === -1 ? "-" : `${c}`);

/* ── 심화하 · 단답형: AB=BA인 자연수 성분 행렬 B의 개수 ─────────────────── */

/**
 * A=(p, q; r, s), B=(x, y; z, w)에서 AB=BA는 qz=ry와 q(w-x)=(s-p)y 둘로 줄어든다((2, 1) · (2, 2) 성분은 이 둘에서 나온다).
 * y마다 z=ry/q, w-x=(s-p)y/q가 정해진다. x, y는 m 이하, z, w는 n 이하의 자연수라(검토 8 — 범위가 하나이면 w-x의
 * 부호를 거꾸로 써도 (x, w)의 개수가 같다), w-x=δ인 (x, w)의 개수는 1≤x≤m, 1≤x+δ≤n인 x의 개수다.
 */
type CRow = { y: number; z: number; d: number; why?: string };
/** w-x=d이고 x≤m, w≤n인 자연수 (x, w)의 개수와 x의 범위 */
const ccPairs = (d: number, m: number, n: number) => {
  const [lo, hi] = [Math.max(1, 1 - d), Math.min(m, n - d)];
  return { lo, hi, n: Math.max(0, hi - lo + 1) };
};
function ccRows(
  q: number,
  r: number,
  dd: number,
  m: number,
  n: number,
): CRow[] {
  const out: CRow[] = [];
  for (let y = 1; y <= m; y++) {
    const z = (r * y) / q;
    const d = (dd * y) / q;
    let why: string | undefined;
    if (!Number.isInteger(z)) why = "z가 자연수가 아님";
    else if (z < 1 || z > n) why = "z가 범위 밖";
    else if (!Number.isInteger(d)) why = "w-x가 정수가 아님";
    else if (!ccPairs(d, m, n).n) why = "w-x가 너무 큼";
    out.push({ y, z, d, why });
  }
  return out;
}
const ccCount = (rows: CRow[], m: number, n: number) =>
  rows.filter((t) => !t.why).reduce((s, t) => s + ccPairs(t.d, m, n).n, 0);
/** 잘못 센 풀이들(흔한 오류 · 거름에 쓴다). 키는 풀이의 이름. */
function ccSlips(
  q: number,
  r: number,
  dd: number,
  m: number,
  n: number,
): Record<string, number> {
  const rows = ccRows(q, r, dd, m, n);
  const ok = rows.filter((t) => !t.why);
  const sumBy = (list: CRow[], f: (t: CRow) => number) =>
    list.reduce((s, t) => s + f(t), 0);
  return {
    // w-x의 부호를 거꾸로 써서 x-w=δ로 셌다(검토 8).
    sign: sumBy(
      rows.filter(
        (t) =>
          Number.isInteger(t.z) &&
          t.z >= 1 &&
          t.z <= n &&
          Number.isInteger(t.d),
      ),
      (t) => ccPairs(-t.d, m, n).n,
    ),
    // z의 범위(n 이하)를 보지 않았다.
    zRange: sumBy(
      rows.filter(
        (t) => Number.isInteger(t.z) && t.z >= 1 && Number.isInteger(t.d),
      ),
      (t) => ccPairs(t.d, m, n).n,
    ),
    // w-x가 정수인지 보지 않고 y를 골랐다(정수가 아닌 δ는 올림한 차로 셈).
    dInt: sumBy(
      rows.filter((t) => !t.why || t.why === "w-x가 정수가 아님"),
      (t) => ccPairs(Math.ceil(t.d), m, n).n,
    ),
    // x를 고르면 w가 정해진다고 보고 w의 범위를 보지 않았다(y마다 m가지).
    allN: ok.length * m,
    // (1, 1) 성분의 조건 하나만 써서 z만 정하고 x, w는 아무거나 골랐다.
    oneEq:
      rows.filter((t) => Number.isInteger(t.z) && t.z >= 1 && t.z <= n).length *
      m *
      n,
    // 네 문자의 범위를 모두 m 이하로 보았다.
    oneRange: ccCount(ccRows(q, r, dd, m, m), m, m),
  };
}
const CC_PROMPT = `두 행렬 $A=@$, $B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}$가 $AB=BA$를 만족시킬 때, 순서쌍 $(x, y, z, w)$의 개수를 구하시오. (단, $x$, $y$는 $@$ 이하의 자연수이고, $z$, $w$는 $@$ 이하의 자연수이다.)`;
const lin = (a: number, u: string, b: number, v: string) => {
  const t = (c: number, s: string, first: boolean) =>
    `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${s}`;
  if (!a) return t(b, v, true);
  if (!b) return t(a, u, true);
  return `${t(a, u, true)}${t(b, v, false)}`;
};
function ccItem(
  p: number,
  q: number,
  r: number,
  s: number,
  m: number,
  n: number,
) {
  const dd = s - p;
  const rows = ccRows(q, r, dd, m, n);
  const ok = rows.filter((t) => !t.why);
  const v = ccCount(rows, m, n);
  const A = [
    [p, q],
    [r, s],
  ];
  const frac = (a: number, b: number, u: string) => {
    const g = gcd(a, b) * Math.sign(b);
    const [nn, d] = [a / g, b / g];
    if (d === 1) return `${nn === 1 ? "" : nn === -1 ? "-" : nn}${u}`;
    return `${nn < 0 ? "-" : ""}\\frac{${Math.abs(nn) === 1 ? "" : Math.abs(nn)}${u}}{${d}}`;
  };
  const bad = rows.filter((t) => t.why);
  const badText = (why: string, f: (t: CRow) => string) => {
    const list = bad.filter((t) => t.why === why);
    return list.length
      ? [`${list.map((t) => `$y=${t.y}$`).join(", ")}일 때는 ${f(list[0])}`]
      : [];
  };
  const reject = [
    ...badText("z가 자연수가 아님", () => "$z$가 자연수가 아니다"),
    ...badText("z가 범위 밖", () => `$z$가 $${n}$보다 크다`),
    ...badText("w-x가 정수가 아님", () => "$w-x$가 정수가 아니다"),
    ...badText("w-x가 너무 큼", () => `$x$, $w$를 범위 안에서 고를 수 없다`),
  ];
  const steps = [
    `$AB=\\begin{pmatrix}${lin(p, "x", q, "z")}&${lin(p, "y", q, "w")}\\\\${lin(r, "x", s, "z")}&${lin(r, "y", s, "w")}\\end{pmatrix}$, $BA=\\begin{pmatrix}${lin(p, "x", r, "y")}&${lin(q, "x", s, "y")}\\\\${lin(p, "z", r, "w")}&${lin(q, "z", s, "w")}\\end{pmatrix}$이다.`,
    // 계수 q 가 1 이면 견준 식이 곧 결론이라 한 번만 쓴다(검토 2026-12-25: «z=2y이므로 z=2y» 꼴).
    `$(1, 1)$ 성분을 견주면 ${q === 1 ? `$z=${frac(r, q, "y")}$` : `$${co(q)}z=${co(r)}y$이므로 $z=${frac(r, q, "y")}$`}이고, $(1, 2)$ 성분을 견주면 ${q === 1 ? `$w-x=${frac(dd, q, "y")}$` : `$${co(q)}(w-x)=${co(dd)}y$이므로 $w-x=${frac(dd, q, "y")}$`}이다. $(2, 1)$ 성분과 $(2, 2)$ 성분을 견준 식은 이 두 식에서 나오므로 새 조건이 아니다.`,
    `$y$는 $${m}$ 이하, $z$는 $${n}$ 이하의 자연수이고 $w-x$는 정수이어야 한다. ${reject.length ? `${reject.join(". ")}.` : ""}`.trim(),
    ...ok.map((t) => {
      const pr = ccPairs(t.d, m, n);
      const w = t.d === 0 ? "w=x" : t.d > 0 ? `w=x+${t.d}` : `w=x${t.d}`;
      const xs =
        pr.lo === pr.hi ? `$${pr.lo}$의` : `$${pr.lo}$부터 $${pr.hi}$까지의`;
      return `$y=${t.y}$일 때 $z=${t.z}$, $w-x=${t.d}$이다. $${w}$이고 $1\\leq x\\leq ${m}$, $1\\leq w\\leq ${n}$이므로 $x$는 ${xs} $${pr.n}$가지이다.`;
    }),
    `따라서 구하는 순서쌍의 개수는 $${ok.length > 1 ? `${ok.map((t) => ccPairs(t.d, m, n).n).join("+")}=` : ""}${v}$이다.`,
  ];
  const reasons = new Set(bad.map((t) => t.why));
  return {
    branch:
      reasons.has("z가 범위 밖") && reasons.has("w-x가 정수가 아님")
        ? "z의 범위와 w-x가 정수인지로 거름"
        : reasons.has("z가 범위 밖")
          ? "z의 범위로 y를 거름"
          : "w-x가 정수인 y만",
    slots: [mat(A), `${m}`, `${n}`],
    answer: `$${v}$`,
    steps,
  };
}
const commutingCount = spec({
  key: "commuting-natural-count",
  format: "단답형",
  difficulty: "심화하",
  title: "곱셈의 교환법칙이 성립하는 자연수 성분 행렬의 개수",
  ability: "problem_solving",
  plan: "AB=BA의 성분을 견주어 z와 w-x를 y로 나타내고, y마다 z와 w-x가 조건에 맞는지 따져, x와 w의 범위를 함께 만족시키는 (x, w)의 개수를 더한다.",
  why: "네 성분의 등식 가운데 독립인 것이 둘뿐임을 알아야 하고, y마다 z의 범위 · w-x가 정수인지 · 범위가 다른 x와 w에서 차가 정해진 (x, w)의 개수를 함께 따져야 한다.",
  concepts: [1],
  pre: [PRODUCT, PRODUCT_RULE],
  prompt: CC_PROMPT,
  args: [],
  more: {
    domain:
      "A=(p, q; r, s)의 q · r 같은 부호 1~8, p · s ±8 이하(p≠s), x · y의 범위 m과 z · w의 범위 n 3~9(m≠n)",
    when: "조건에 맞는 y가 둘 이상이고 맞지 않는 y가 하나 이상이다. w-x의 부호를 거꾸로 쓴 풀이(검토 8) · z의 범위 · w-x가 정수인지 · (x, w)의 개수를 빠뜨린 풀이와 하나의 등식만 쓴 풀이가 모두 정답과 다르다. 개수는 4~40.",
    branch:
      "z의 범위로 y를 거름 / w-x가 정수인 y만 / z의 범위와 w-x가 정수인지로 거름",
    load: "개수 4~40",
    each: () =>
      draw(
        "x04n-commuting-count2",
        400000,
        span(-8, 8),
        span(1, 8),
        span(1, 8),
        span(-8, 8),
        [1, -1],
        span(3, 9),
        span(3, 9),
      ).map(
        ([p, q, r, s, sg, m, n]) =>
          [p, sg * q, sg * r, s, m, n] as [
            number,
            number,
            number,
            number,
            number,
            number,
          ],
      ),
    test: (
      p: number,
      q: number,
      r: number,
      s: number,
      m: number,
      n: number,
    ) => {
      if (p === s) return "p=s";
      if (m === n) return "범위가 하나";
      const dd = s - p;
      const rows = ccRows(q, r, dd, m, n);
      const ok = rows.filter((t) => !t.why);
      const v = ccCount(rows, m, n);
      if (ok.length < 2 || ok.length === m) return "갈래";
      if (v < 4 || v > 40) return "개수";
      if (!ok.some((t) => t.d !== 0)) return "w=x뿐";
      const slips = ccSlips(q, r, dd, m, n);
      // 늘 쓰이는 판단(w-x의 부호 · 차가 정해진 (x, w)의 개수 · 둘째 등식)과, 거른 y가 있는 판단은 빠뜨리면 답이 달라야 한다.
      const reasons = new Set(rows.map((t) => t.why));
      const need2 = [
        slips.sign,
        slips.allN,
        slips.oneEq,
        ...(reasons.has("z가 범위 밖") ? [slips.zRange] : []),
        ...(reasons.has("w-x가 정수가 아님") ? [slips.dInt] : []),
      ];
      if (need2.includes(v)) return "빠뜨려도 정답";
      if (!reasons.has("z가 범위 밖") && !reasons.has("w-x가 정수가 아님"))
        return "거르는 판단이 없음";
      // 발문의 수 하나를 바꾸어도 개수와 해설의 (z, w-x)가 그대로이면 그 수가 쓰이지 않는다.
      const sig = (a: number[]) => {
        const [pp, qq, rr, ss, mm, nn] = a;
        if (!qq || mm < 1 || nn < 1) return "x";
        const all = ccRows(qq, rr, ss - pp, mm, nn);
        return `${ccCount(all, mm, nn)}|${all
          .filter((t) => !t.why)
          .map((t) => `${t.z},${t.d}`)
          .join(";")}`;
      };
      const base = sig([p, q, r, s, m, n]);
      for (let i = 0; i < 6; i++)
        for (const step of [-1, 1]) {
          const a = [p, q, r, s, m, n];
          a[i] += step;
          if (sig(a) === base) return "쓰이지 않는 수";
        }
      return false;
    },
    // A를 -1배, A에 단위행렬의 실수배를 더함, q · r · s-p를 함께 배수로 바꿈은 같은 계산이다(전치는 x · y와 z · w의
    // 범위가 맞바뀌지 않아 다른 계산이다). 범위만 바꾼 것도 z · w-x를 y로 나타낸 꼴이 같아 같은 문항으로 본다.
    same: (p: number, q: number, r: number, s: number) => {
      const g = gcd(gcd(q, r), s - p);
      const [a, b, d] = [
        Math.abs(q / g),
        Math.abs(r / g),
        Math.abs((s - p) / g),
      ];
      return [`ccn:${Math.min(a, b)},${Math.max(a, b)},${d}`];
    },
    count: 10,
  },
  make: (p: number, q: number, r: number, s: number, m: number, n: number) =>
    ccItem(p, q, r, s, m, n),
  check([a, mm, nn]) {
    const A = readM(String(a)).map((row) => row.map((e) => int(e)));
    const [m, n] = [int(String(mm)), int(String(nn))];
    need(m > 0 && m <= 9 && n > 0 && n <= 9, "발문을 읽지 못했습니다.");
    const [[p, q], [r, s]] = A;
    let count = 0;
    const zs: number[] = [];
    const ds: number[] = [];
    for (let x = 1; x <= m; x++)
      for (let y = 1; y <= m; y++)
        for (let z = 1; z <= n; z++)
          for (let w = 1; w <= n; w++) {
            const AB = [
              p * x + q * z,
              p * y + q * w,
              r * x + s * z,
              r * y + s * w,
            ];
            const BA = [
              x * p + y * r,
              x * q + y * s,
              z * p + w * r,
              z * q + w * s,
            ];
            if (AB.every((v, i) => v === BA[i])) {
              count++;
              if (!zs.includes(y * 100 + z)) zs.push(y * 100 + z);
              const key = y * 100 + (w - x) + 50;
              if (!ds.includes(key)) ds.push(key);
            }
          }
    // y마다 해설이 적는 z와 w-x(같은 y에서는 w-x가 하나로 정해진다).
    const facts = zs.map((k) => eq("z", k % 100));
    const diffs = [...new Set(ds.map((k) => Math.floor(k / 100)))].map((y) => {
      const d = ds
        .filter((k) => Math.floor(k / 100) === y)
        .map((k) => (k % 100) - 50);
      need(new Set(d).size === 1, "w-x가 하나로 정해지지 않습니다.");
      return eq("w-x", d[0]);
    });
    return res(count, facts, diffs);
  },
});

/* ── 심화중 · 단답형: A²=pA+qE인 정수 성분 행렬의 개수 ──────────────────── */

/**
 * A=(a, b; c, d)에서 A²=pA+qE는 b(a+d-p)=0, c(a+d-p)=0, a²+bc=pa+q, d²+bc=pd+q다.
 * a+d≠p이면 b=c=0이고 a, d는 t²-pt-q=0의 근이며 a+d≠p이므로 a=d — A=r₁E 또는 r₂E.
 * a+d=p이면 d=p-a이고 bc=q+pa-a²(둘째 대각 성분의 식은 같은 식이다).
 * 근은 r₁ · r₂로 고르고 p=r₁+r₂, q=-r₁r₂로 둔다.
 */
const pairsOf = (v: number, M: number) => {
  const out: [number, number][] = [];
  for (let b = -M; b <= M; b++)
    for (let c = -M; c <= M; c++) if (b * c === v) out.push([b, c]);
  return out;
};
type QRow = { a: number; d: number; v: number; n: number };
function quRows(p: number, q: number, M: number, free = false): QRow[] {
  const out: QRow[] = [];
  for (let a = -M; a <= M; a++) {
    const d = p - a;
    if (!free && Math.abs(d) > M) continue;
    const v = q + p * a - a * a;
    out.push({ a, d, v, n: pairsOf(v, M).length });
  }
  return out;
}
const quScalars = (r1: number, r2: number, M: number) =>
  [r1, r2].filter((r) => Math.abs(r) <= M);
const quCount = (r1: number, r2: number, M: number) =>
  quScalars(r1, r2, M).length +
  quRows(r1 + r2, -r1 * r2, M).reduce((s, t) => s + t.n, 0);
function quSlips(r1: number, r2: number, M: number): Record<string, number> {
  const [p, q] = [r1 + r2, -r1 * r2];
  const rows = quRows(p, q, M);
  const sc = quScalars(r1, r2, M).length;
  const trace = rows.reduce((s, t) => s + t.n, 0);
  return {
    // a+d≠p인 경우(단위행렬의 실수배)를 빠뜨렸다.
    noScalar: trace,
    // b=c=0인 행렬만 셌다(대각성분만 정함).
    diagOnly: sc + rows.filter((t) => t.v === 0).length,
    // d=p-a의 범위를 보지 않았다.
    dFree: sc + quRows(p, q, M, true).reduce((s, t) => s + t.n, 0),
    // bc=0인 (b, c)를 b=0인 것과 c=0인 것을 더해 b=c=0을 두 번 셌다.
    zeroDouble: sc + rows.reduce((s, t) => s + t.n + (t.v === 0 ? 1 : 0), 0),
    // a+d≠p이면 a, d가 서로 다른 두 근일 수 있다고 보았다(a=d를 놓침).
    mixed: sc + trace + (quScalars(r1, r2, M).length === 2 ? 2 : 0),
  };
}
/** pA+qE의 글 */
const peT = (p: number, q: number) => {
  const a = p ? `${p === 1 ? "" : p === -1 ? "-" : p}A` : "";
  const e = q
    ? `${q < 0 ? "-" : a ? "+" : ""}${Math.abs(q) === 1 ? "" : Math.abs(q)}E`
    : "";
  return `${a}${e}` || "O";
};
const pairT = (list: [number, number][]) =>
  list.map(([b, c]) => `(${b}, ${c})`).join(", ");
function quItem(r1: number, r2: number, M: number) {
  const [p, q] = [r1 + r2, -r1 * r2];
  const rows = quRows(p, q, M);
  const sc = quScalars(r1, r2, M);
  const v = quCount(r1, r2, M);
  const tT = `t^2${p ? `${p > 0 ? "-" : "+"}${Math.abs(p) === 1 ? "" : Math.abs(p)}t` : ""}${q ? `${q > 0 ? "-" : "+"}${Math.abs(q)}` : ""}`;
  const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
  const out = [r1, r2].filter((r) => Math.abs(r) > M);
  /** px (p=1이면 x, -1이면 -x, 0이면 빈 글) */
  const px = (x: string) =>
    p ? `${p === 1 ? "" : p === -1 ? "-" : p}${x}` : "";
  /** px+q (둘 다 0이면 0) */
  const aff = (x: string) => {
    const head = px(x);
    if (!q) return head || "0";
    return head ? `${head}${q > 0 ? "+" : ""}${q}` : `${q}`;
  };
  const minusP = p ? `${p > 0 ? "-" : "+"}${Math.abs(p)}` : "";
  const rE = (r: number) =>
    r === 0 ? "O" : r === 1 ? "E" : r === -1 ? "-E" : `${r}E`;
  const steps = [
    `$A^2=\\begin{pmatrix}a^2+bc&b(a+d)\\\\c(a+d)&d^2+bc\\end{pmatrix}$, $${peT(p, q)}=\\begin{pmatrix}${aff("a")}&${px("b") || "0"}\\\\${px("c") || "0"}&${aff("d")}\\end{pmatrix}$이므로 $(1, 2)$ 성분과 $(2, 1)$ 성분을 견주면 $b(a+d${minusP})=0$, $c(a+d${minusP})=0$이다.`,
    `$a+d\\neq ${p}$일 때 $b=c=0$이므로 $a^2=${aff("a")}$, $d^2=${aff("d")}$이다. 즉 $a$, $d$는 이차방정식 $${tT}=0$의 근 $${lo}$, $${hi}$ 가운데 하나이고, 두 근의 합이 $${p}$이므로 $a+d\\neq ${p}$에서 $a=d$이다. 따라서 ${
      // 발문에 E가 없으면(q=0) 단위행렬과 영행렬을 여기서 처음 쓴다(검토 6).
      q ? "" : "단위행렬 $E$와 영행렬 $O$에 대하여 "
    }$A=${rE(lo)}$ 또는 $A=${rE(hi)}$인데${
      out.length
        ? ` 성분의 절댓값이 $${M}$ 이하이어야 하므로 $A=${rE(sc[0])}$의 $1$가지이다.`
        : `, 두 행렬 모두 조건을 만족시키므로 $2$가지이다.`
    }`,
    `$a+d=${p}$일 때 $d=${p}-a$이고, $(1, 1)$ 성분의 식에서 $bc=-a^2${p ? `${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}a` : ""}${q ? `${q > 0 ? "+" : ""}${q}` : ""}$이다. $(2, 2)$ 성분의 식에 $d=${p}-a$를 넣어도 같은 식이 된다.`.replace(
      /\$d=0-a\$/g,
      "$d=-a$",
    ),
    ...(p
      ? [
          `$|a|\\leq ${M}$, $|d|\\leq ${M}$이어야 하므로 $a$는 ${rows.map((t) => `$${t.a}$`).join(", ")}이다.`,
        ]
      : [`$d=-a$이므로 $|a|\\leq ${M}$이면 $|d|\\leq ${M}$이다.`]),
    ...rows.map((t) => {
      const list = pairsOf(t.v, M);
      const head = `$a=${t.a}$일 때 $d=${t.d}$, $bc=${t.v}$이므로`;
      if (t.v === 0)
        return `${head} $b=0$ 또는 $c=0$이다. $|b|\\leq ${M}$, $|c|\\leq ${M}$인 이런 $(b, c)$는 $${2 * M + 1}+${2 * M + 1}-1=${t.n}$가지이다.`;
      return list.length
        ? `${head} $(b, c)$는 $${pairT(list)}$의 $${t.n}$가지이다.`
        : `${head} 절댓값이 $${M}$ 이하인 정수 $b$, $c$로는 만들 수 없다.`;
    }),
    `따라서 구하는 순서쌍의 개수는 $${[sc.length, ...rows.map((t) => t.n).filter(Boolean)].join("+")}=${v}$이다.`,
  ];
  const hasZero = rows.some((t) => t.v === 0);
  return {
    branch: `단위행렬의 실수배 ${sc.length}개 · ${hasZero ? "bc=0인 a가 있음" : "bc=0인 a가 없음"}`,
    // 발문에 E가 없으면 «E는 단위행렬이다»를 빼는 꼴(검토 6)
    form: q ? 0 : 1,
    slots: [peT(p, q), `${M}`],
    answer: `$${v}$`,
    steps,
  };
}
const squareRelation = spec({
  key: "square-relation-count",
  format: "단답형",
  difficulty: "심화중",
  title: "A²=pA+qE를 만족시키는 정수 성분 행렬의 개수",
  ability: "reasoning",
  plan: "A²=pA+qE의 성분을 견주어 b(a+d-p)=0, c(a+d-p)=0을 얻고, a+d가 p인지로 나누어 단위행렬의 실수배인 경우와 bc가 a로 정해지는 경우를 센다.",
  why: "대각선 밖의 성분의 식이 경우를 가르고, a+d≠p인 경우에는 이차방정식의 근과 근의 합의 판단이, a+d=p인 경우에는 d의 범위와 bc의 값에 맞는 (b, c)를 세는 판단이 함께 쓰인다.",
  concepts: [1],
  pre: [PRODUCT, VIETA, PRODUCT_RULE],
  prompt: [
    `행렬 $A=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$가 $A^2=@$를 만족시킬 때, 순서쌍 $(a, b, c, d)$의 개수를 구하시오. (단, $a$, $b$, $c$, $d$는 절댓값이 $@$ 이하인 정수이고, $E$는 단위행렬이다.)`,
    `행렬 $A=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$가 $A^2=@$를 만족시킬 때, 순서쌍 $(a, b, c, d)$의 개수를 구하시오. (단, $a$, $b$, $c$, $d$는 절댓값이 $@$ 이하인 정수이다.)`,
  ],
  args: [],
  more: {
    domain:
      "t²-pt-q=0의 서로 다른 두 정수근 r₁ · r₂(±5 이하, p=r₁+r₂, q=-r₁r₂), 성분의 절댓값 2 · 3 · 4 이하",
    when: "단위행렬의 실수배가 하나 이상 조건을 만족시킨다. a+d≠p인 경우 · b=c=0만 · 서로 다른 두 근으로 둔 대각 · d의 범위 · bc=0의 겹침을 놓친 풀이 가운데 이 조건에서 쓰이는 것이 모두 정답과 다르다. 개수 6~50.",
    branch: "단위행렬의 실수배 1개 · 2개 × bc=0인 a가 있음 · 없음",
    load: "a의 값 여섯 이하",
    each: () =>
      draw(
        "x04n-square-relation",
        4000,
        span(-5, 5),
        span(-5, 5),
        [2, 3, 4],
      ).map(([r1, r2, M]) => [r1, r2, M] as [number, number, number]),
    test: (r1: number, r2: number, M: number) => {
      if (r1 >= r2) return "근의 차례";
      const [p, q] = [r1 + r2, -r1 * r2];
      const sc = quScalars(r1, r2, M);
      if (!sc.length) return "단위행렬의 실수배가 없음";
      const rows = quRows(p, q, M);
      if (rows.length > 6) return "a가 많음";
      if (rows.filter((t) => t.n).length < 2) return "a의 갈래";
      const v = quCount(r1, r2, M);
      if (v < 6 || v > 50) return "개수";
      const sl = quSlips(r1, r2, M);
      const need2 = [
        sl.noScalar,
        sl.diagOnly,
        ...(sc.length === 2 ? [sl.mixed] : []),
      ];
      if (rows.some((t) => t.v === 0)) need2.push(sl.zeroDouble);
      if (p) need2.push(sl.dFree);
      if (need2.includes(v)) return "빠뜨려도 정답";
      // 경우가 얽히는가: d의 범위(p≠0)나 bc=0의 셈 가운데 하나는 쓰인다.
      if (!p && !rows.some((t) => t.v === 0)) return "얽히지 않음";
      return false;
    },
    // A를 -A로 바꾸면 p의 부호만 바뀐다(범위는 대칭). 관계식이 같고 범위만 다른 것도 같은 문항으로 본다.
    same: (r1: number, r2: number) => [`sqr:${Math.abs(r1 + r2)},${-r1 * r2}`],
    count: 10,
  },
  make: (r1: number, r2: number, M: number) => quItem(r1, r2, M),
  check([rel, m]) {
    const M = int(String(m));
    const text = String(rel).replace(/\s/g, "");
    let [p, q] = [0, 0];
    if (text !== "O")
      for (const [, sg, n, u] of text.matchAll(/([+-]?)(\d*)([AE])/g)) {
        const c = (sg === "-" ? -1 : 1) * (n ? Number(n) : 1);
        if (u === "A") p += c;
        else q += c;
      }
    need(M > 0 && M <= 4, "발문을 읽지 못했습니다.");
    let count = 0;
    const bcs: number[] = [];
    for (let a = -M; a <= M; a++)
      for (let b = -M; b <= M; b++)
        for (let c = -M; c <= M; c++)
          for (let d = -M; d <= M; d++) {
            const sq = [
              a * a + b * c,
              a * b + b * d,
              c * a + d * c,
              c * b + d * d,
            ];
            const rhs = [p * a + q, p * b, p * c, p * d + q];
            if (sq.every((x, i) => x === rhs[i])) {
              count++;
              if (a + d === p && !bcs.includes(b * c)) bcs.push(b * c);
            }
          }
    return res(
      count,
      bcs.map((x) => eq("bc", x)),
    );
  },
});

export const x04new: HighSpec[] = [commutingCount, squareRelation];
