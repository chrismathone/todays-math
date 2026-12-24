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
import { PRODUCT, PRODUCT_RULE } from "./names";
import { draw, span } from "./xkit";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 문자 앞의 계수: 1 · -1은 숫자를 쓰지 않는다. */
const co = (c: number) => (c === 1 ? "" : c === -1 ? "-" : `${c}`);

/* ── 심화하 · 단답형: AB=BA인 자연수 성분 행렬 B의 개수 ─────────────────── */

/**
 * A=(p, q; r, s), B=(x, y; z, w)에서 AB=BA는 qz=ry와 q(w-x)=(s-p)y 둘로 줄어든다((2, 1) · (2, 2) 성분은 이 둘에서 나온다).
 * y마다 z=ry/q, w-x=(s-p)y/q가 정해지고, w-x=δ인 (x, w)는 N-|δ|개다.
 */
type CRow = { y: number; z: number; d: number; why?: string };
function ccRows(q: number, r: number, dd: number, N: number): CRow[] {
  const out: CRow[] = [];
  for (let y = 1; y <= N; y++) {
    const z = (r * y) / q;
    const d = (dd * y) / q;
    let why: string | undefined;
    if (!Number.isInteger(z)) why = "z가 자연수가 아님";
    else if (z < 1 || z > N) why = "z가 범위 밖";
    else if (!Number.isInteger(d)) why = "w-x가 정수가 아님";
    else if (Math.abs(d) >= N) why = "w-x가 너무 큼";
    out.push({ y, z, d, why });
  }
  return out;
}
const ccCount = (rows: CRow[], N: number) =>
  rows.filter((t) => !t.why).reduce((s, t) => s + N - Math.abs(t.d), 0);
/** 잘못 센 풀이들(흔한 오류 · 거름에 쓴다). 키는 풀이의 이름. */
function ccSlips(q: number, r: number, dd: number, N: number): Record<string, number> {
  const rows = ccRows(q, r, dd, N);
  const ok = rows.filter((t) => !t.why);
  return {
    // z의 범위(N 이하)를 보지 않았다.
    zRange: rows
      .filter((t) => t.why === "z가 범위 밖" || !t.why)
      .filter((t) => Number.isInteger(t.d) && Math.abs(t.d) < N)
      .reduce((s, t) => s + N - Math.abs(t.d), 0),
    // w-x가 정수인지 보지 않고 y를 골랐다(정수가 아닌 δ도 N-|δ|를 내림해 셈).
    dInt: rows
      .filter((t) => !t.why || t.why === "w-x가 정수가 아님")
      .reduce((s, t) => s + Math.max(0, N - Math.ceil(Math.abs(t.d))), 0),
    // 차가 δ인 (x, w)를 N개로 셌다.
    allN: ok.length * N,
    // (1, 1) 성분의 조건 하나만 써서 z만 정하고 x, w는 아무거나 골랐다.
    oneEq: rows.filter((t) => Number.isInteger(t.z) && t.z >= 1 && t.z <= N).length * N * N,
  };
}
const CC_PROMPT = `두 행렬 $A=@$, $B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}$가 $AB=BA$를 만족시킬 때, 순서쌍 $(x, y, z, w)$의 개수를 구하시오. (단, $x$, $y$, $z$, $w$는 $@$ 이하의 자연수이다.)`;
const lin = (a: number, u: string, b: number, v: string) => {
  const t = (c: number, s: string, first: boolean) =>
    `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${s}`;
  if (!a) return t(b, v, true);
  if (!b) return t(a, u, true);
  return `${t(a, u, true)}${t(b, v, false)}`;
};
function ccItem(p: number, q: number, r: number, s: number, N: number) {
  const dd = s - p;
  const rows = ccRows(q, r, dd, N);
  const ok = rows.filter((t) => !t.why);
  const v = ccCount(rows, N);
  const A = [
    [p, q],
    [r, s],
  ];
  const frac = (a: number, b: number, u: string) => {
    const g = gcd(a, b) * Math.sign(b);
    const [n, d] = [a / g, b / g];
    if (d === 1) return `${n === 1 ? "" : n === -1 ? "-" : n}${u}`;
    return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n) === 1 ? "" : Math.abs(n)}${u}}{${d}}`;
  };
  const bad = rows.filter((t) => t.why);
  const badText = (why: string, f: (t: CRow) => string) => {
    const list = bad.filter((t) => t.why === why);
    return list.length ? [`${list.map((t) => `$y=${t.y}$`).join(", ")}일 때는 ${f(list[0])}`] : [];
  };
  const reject = [
    ...badText("z가 자연수가 아님", () => "$z$가 자연수가 아니다"),
    ...badText("z가 범위 밖", () => `$z$가 $${N}$보다 크다`),
    ...badText("w-x가 정수가 아님", () => "$w-x$가 정수가 아니다"),
    ...badText("w-x가 너무 큼", () => `$|w-x|$가 $${N}$ 이상이어서 $x$, $w$를 고를 수 없다`),
  ];
  const steps = [
    `$AB=\\begin{pmatrix}${lin(p, "x", q, "z")}&${lin(p, "y", q, "w")}\\\\${lin(r, "x", s, "z")}&${lin(r, "y", s, "w")}\\end{pmatrix}$, $BA=\\begin{pmatrix}${lin(p, "x", r, "y")}&${lin(q, "x", s, "y")}\\\\${lin(p, "z", r, "w")}&${lin(q, "z", s, "w")}\\end{pmatrix}$이다.`,
    `$(1, 1)$ 성분을 견주면 $${co(q)}z=${co(r)}y$이므로 $z=${frac(r, q, "y")}$이고, $(1, 2)$ 성분을 견주면 $${co(q)}(w-x)=${co(dd)}y$이므로 $w-x=${frac(dd, q, "y")}$이다. $(2, 1)$ 성분과 $(2, 2)$ 성분을 견준 식은 이 두 식에서 나오므로 새 조건이 아니다.`,
    `$x$, $y$, $z$, $w$는 $${N}$ 이하의 자연수이므로 $z$는 $${N}$ 이하의 자연수이고 $w-x$는 정수이어야 한다. ${reject.length ? `${reject.join(". ")}.` : ""}`.trim(),
    ...ok.map(
      (t) =>
        `$y=${t.y}$일 때 $z=${t.z}$, $w-x=${t.d}$이다. ${
          t.d === 0
            ? `$w=x$인 $(x, w)$는 $${N}$가지이다.`
            : `$w-x=${t.d}$인 $${N}$ 이하의 두 자연수 $(x, w)$는 $${N}-${Math.abs(t.d)}=${N - Math.abs(t.d)}$가지이다.`
        }`,
    ),
    `따라서 구하는 순서쌍의 개수는 $${ok.length > 1 ? `${ok.map((t) => N - Math.abs(t.d)).join("+")}=` : ""}${v}$이다.`,
  ];
  const reasons = new Set(bad.map((t) => t.why));
  return {
    branch:
      reasons.has("z가 범위 밖") && reasons.has("w-x가 정수가 아님")
        ? "z의 범위와 w-x가 정수인지로 거름"
        : reasons.has("z가 범위 밖")
          ? "z의 범위로 y를 거름"
          : "w-x가 정수인 y만",
    slots: [mat(A), `${N}`],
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
  plan: "AB=BA의 성분을 견주어 z와 w-x를 y로 나타내고, y마다 z와 w-x가 조건에 맞는지 따져 (x, w)의 개수를 더한다.",
  why: "네 성분의 등식 가운데 독립인 것이 둘뿐임을 알아야 하고, y마다 z의 범위 · w-x가 정수인지 · 차가 정해진 (x, w)의 개수를 함께 따져야 한다.",
  concepts: [1],
  pre: [PRODUCT, PRODUCT_RULE],
  prompt: CC_PROMPT,
  args: [],
  more: {
    domain: "A=(p, q; r, s)의 q · r 같은 부호 1~6, p · s ±8 이하(p≠s), N 3~9",
    when: "조건에 맞는 y가 둘 이상이고 맞지 않는 y가 하나 이상이다. z의 범위 · w-x가 정수인지 · (x, w)의 개수를 빠뜨린 풀이와 하나의 등식만 쓴 풀이가 모두 정답과 다르다. 개수는 4~40.",
    branch: "z의 범위로 y를 거름 / w-x가 정수인 y만 / z의 범위와 w-x가 정수인지로 거름",
    load: "개수 4~40",
    each: () =>
      draw("x04n-commuting-count", 120000, span(-8, 8), span(1, 6), span(1, 6), span(-8, 8), [1, -1], span(3, 9)).map(
        ([p, q, r, s, sg, N]) => [p, sg * q, sg * r, s, N] as [number, number, number, number, number],
      ),
    test: (p: number, q: number, r: number, s: number, N: number) => {
      if (p === s) return "p=s";
      const dd = s - p;
      const rows = ccRows(q, r, dd, N);
      const ok = rows.filter((t) => !t.why);
      const v = ccCount(rows, N);
      if (ok.length < 2 || ok.length === N) return "갈래";
      if (v < 4 || v > 40) return "개수";
      if (!ok.some((t) => t.d !== 0)) return "w=x뿐";
      const slips = ccSlips(q, r, dd, N);
      // 늘 쓰이는 판단(차가 정해진 (x, w)의 개수 · 둘째 등식)과, 거른 y가 있는 판단은 빠뜨리면 답이 달라야 한다.
      const reasons = new Set(rows.map((t) => t.why));
      const need2 = [
        slips.allN,
        slips.oneEq,
        ...(reasons.has("z가 범위 밖") ? [slips.zRange] : []),
        ...(reasons.has("w-x가 정수가 아님") ? [slips.dInt] : []),
      ];
      if (need2.includes(v)) return "빠뜨려도 정답";
      if (!reasons.has("z가 범위 밖") && !reasons.has("w-x가 정수가 아님")) return "거르는 판단이 없음";
      // 발문의 수 하나를 바꾸어도 개수와 해설의 (z, w-x)가 그대로이면 그 수가 쓰이지 않는다.
      const sig = (a: number[]) => {
        const [pp, qq, rr, ss, nn] = a;
        if (!qq) return "x";
        const rs = ccRows(qq, rr, ss - pp, nn).filter((t) => !t.why);
        return `${ccCount(ccRows(qq, rr, ss - pp, nn), nn)}|${rs.map((t) => `${t.z},${t.d}`).join(";")}`;
      };
      const base = sig([p, q, r, s, N]);
      for (let i = 0; i < 5; i++)
        for (const step of [-1, 1]) {
          const a = [p, q, r, s, N];
          a[i] += step;
          if (sig(a) === base) return "쓰이지 않는 수";
        }
      return false;
    },
    // A를 -1배, A에 단위행렬의 실수배를 더함, 전치(B도 전치), q · r · s-p를 함께 배수로 바꿈은 같은 계산이다.
    // N만 바꾼 것도 z · w-x를 y로 나타낸 꼴이 같아 같은 문항으로 본다.
    same: (p: number, q: number, r: number, s: number) => {
      const g = gcd(gcd(q, r), s - p);
      const [a, b, d] = [Math.abs(q / g), Math.abs(r / g), Math.abs((s - p) / g)];
      return [`ccn:${Math.min(a, b)},${Math.max(a, b)},${d}`];
    },
    count: 10,
  },
  make: (p: number, q: number, r: number, s: number, N: number) => ccItem(p, q, r, s, N),
  check([a, n]) {
    const A = readM(String(a)).map((row) => row.map((e) => int(e)));
    const N = int(String(n));
    need(N > 0 && N <= 9, "발문을 읽지 못했습니다.");
    const [[p, q], [r, s]] = A;
    let count = 0;
    const zs: number[] = [];
    const ds: number[] = [];
    for (let x = 1; x <= N; x++)
      for (let y = 1; y <= N; y++)
        for (let z = 1; z <= N; z++)
          for (let w = 1; w <= N; w++) {
            const AB = [p * x + q * z, p * y + q * w, r * x + s * z, r * y + s * w];
            const BA = [x * p + y * r, x * q + y * s, z * p + w * r, z * q + w * s];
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
      const d = ds.filter((k) => Math.floor(k / 100) === y).map((k) => (k % 100) - 50);
      need(new Set(d).size === 1, "w-x가 하나로 정해지지 않습니다.");
      return eq("w-x", d[0]);
    });
    return res(count, facts, diffs);
  },
});

export const x04new: HighSpec[] = [commutingCount];
