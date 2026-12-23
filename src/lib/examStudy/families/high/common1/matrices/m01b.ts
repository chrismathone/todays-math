/**
 * HC10401 행렬 — 심화하 · 심화중.
 *
 * 성분을 식으로 정한 행렬과 두 행렬이 서로 같을 조건에 앞 단원의 도구(절댓값, 판별식, 연립방정식, 항등식,
 * 이차함수의 최대와 최소, 경우의 수)를 겹쳐 판단할 것을 늘린다. 행렬의 연산은 쓰지 않는다.
 */
import {
  cells,
  coef,
  degree,
  E,
  eq,
  int,
  minus,
  n,
  need,
  put,
  type Q,
  rat,
  res,
  trySolve,
  type Sum,
  val,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { at, frT, linT, mat, row, sgn, wrap, wrongs } from "./kit";
import {
  ABS,
  ABS_EQUATION,
  DISCRIMINANT,
  FACTOR,
  IDENTITY,
  NO_SOLUTION,
  PRODUCT_RULE,
  QMAX,
  RANGE_EXTREME,
  SUBSTITUTE,
  SUM_RULE,
  SYSTEM,
  VALUE,
} from "./names";

const ints2 = (list: readonly Q[]) => list.map((v) => int(rat(v)));
/** «b>0», «a<b» 같은 조건 한 줄을 a, b 의 판정으로 읽는다. */
const condOf = (cond: string) => {
  const m = /^([ab])([<>])([ab]|-?\d+)$/.exec(cond);
  if (!m) throw new Error("조건을 읽을 수 없습니다.");
  return (a: number, b: number) => {
    const at = (t: string) => (t === "a" ? a : t === "b" ? b : Number(t));
    return m[2] === "<" ? at(m[1]) < at(m[3]) : at(m[1]) > at(m[3]);
  };
};
/** 검산 쪽: 성분의 식에 번호를 넣는다. */
const entry = (text: string, i: number, j: number): Sum =>
  E(text.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`));
/** 분수일 수 있는 값을 검산 쪽 값으로 */
const fr = (v: number): Sum => {
  for (let d = 1; d <= 200; d++) {
    const k = Math.round(v * d);
    if (Math.abs(k / d - v) < 1e-9) return n(k, d);
  }
  throw Error("분수가 아닙니다.");
};
/** 이차식 `ax^2+bx+c`의 꼭짓점 */
const vertex = (a: number, b: number, c: number) =>
  [-b / (2 * a), c - (b * b) / (4 * a)] as const;
/** 이차식 글. 계수 1은 쓰지 않는다. */
const quadT = (a: number, b: number, c: number, x = "x") =>
  [
    a === 0 ? "" : a === 1 ? `${x}^2` : a === -1 ? `-${x}^2` : `${a}${x}^2`,
    b === 0 ? "" : b === 1 ? `+${x}` : b === -1 ? `-${x}` : `${sgn(b)}${x}`,
    c === 0 ? "" : sgn(c),
  ]
    .join("")
    .replace(/^\+/, "") || "0";
/** `-(x-h)^2+k` 꼴. a는 음수 */
const peakT = (a: number, b: number, c: number, x = "x") => {
  const [h, k] = vertex(a, b, c);
  const lead = a === -1 ? "-" : `${frT(a)}`;
  const inner = h === 0 ? x : `(${x}${h > 0 ? "-" : "+"}${frT(Math.abs(h))})`;
  return `${lead}${inner}^2${k === 0 ? "" : k > 0 ? `+${frT(k)}` : frT(k)}`;
};

/** 분수일 수 있는 계수와 문자의 항을 이은 글. `-\frac{1}{2}x^2+3x+\frac{1}{2}k` */
const termsT = (list: readonly (readonly [number, string])[]) =>
  list
    .filter(([c]) => c !== 0)
    .map(([c, s], t) => {
      const body =
        s === ""
          ? frT(Math.abs(c))
          : Math.abs(c) === 1
            ? s
            : `${frT(Math.abs(c))}${s}`;
      return `${c < 0 ? "-" : t ? "+" : ""}${body}`;
    })
    .join("") || "0";

export const m01b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "equal-absolute-cases",
    format: "객관식",
    difficulty: "심화하",
    title: "절댓값이 든 성분과 두 행렬의 같을 조건",
    ability: "problem_solving",
    plan: "절댓값의 식에서 두 수의 후보를 각각 둘씩 구하고, 다른 성분의 조건에 맞는 짝만 고른다.",
    why: "두 문자의 후보가 각각 둘이라 네 짝을 모두 따져 다른 성분의 조건으로 하나를 골라야 한다.",
    concepts: [3],
    pre: [ABS_EQUATION, ABS],
    prompt: `두 실수 $x$, $y$에 대하여 두 행렬 $A=\\begin{pmatrix}|x@|&x+y\\\\@&|y@|\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\\\@&@\\end{pmatrix}$가 $A=B$를 만족시킬 때, $xy$의 값은?`,
    args: [
      [-4, 1, 4, 5, -1, 1, -4, 0],
      [3, 5, 3, 6, -1, 1, -3, 1],
      [3, 4, -1, 5, -1, 1, 1, 2],
      [2, 5, -3, 1, -1, 1, 4, 3],
      [1, 3, 1, 5, 1, 1, 2, 4],
    ] as [
      p: number,
      q: number,
      r: number,
      s: number,
      sx: number,
      sy: number,
      c: number,
      under: number,
    ][],
    make(
      p: number,
      q: number,
      r: number,
      s: number,
      sx: number,
      sy: number,
      c: number,
      under: number,
    ) {
      const xs = [p + q, p - q];
      const ys = [r + s, r - s];
      const x = p + sx * q;
      const y = r + sy * s;
      const t = x + y;
      const pairs = xs.flatMap((u) => ys.map((w) => [u, w] as const));
      need(
        pairs.filter(([u, w]) => u + w === t).length === 1,
        "합이 같은 짝이 둘 이상입니다.",
      );
      const v = x * y;
      const list: [number, string][] = pairs
        .filter(([u, w]) => u !== x || w !== y)
        .map(([u, w]) => [
          u * w,
          `$x=${u}$, $y=${w}$를 택하고 $x+y=${t}$인지 확인하지 않았다.`,
        ]);
      // 절댓값을 풀 때 한 경우만 생각하고 x+y로 다른 문자를 구한 것
      const only = xs[0] === x ? xs[1] : xs[0];
      list.push([
        only * (t - only),
        `$|x${sgn(-p)}|=${q}$에서 $x=${only}$만 생각하고 $x+y=${t}$로 $y$를 구했다.`,
      ]);
      return {
        branch: sx > 0 ? "x가 큰 값" : "x가 작은 값",
        slots: [sgn(-p), c, sgn(-r), q, t, c, s],
        answer: `$${v}$`,
        steps: [
          `같은 자리의 성분끼리 같으므로 $|x${sgn(-p)}|=${q}$, $x+y=${t}$, $|y${sgn(-r)}|=${s}$이다.`,
          `$|x${sgn(-p)}|=${q}$에서 $x${sgn(-p)}=${q}$ 또는 $x${sgn(-p)}=${-q}$이므로 $x=${xs[0]}$ 또는 $x=${xs[1]}$이다.`,
          `$|y${sgn(-r)}|=${s}$에서 $y${sgn(-r)}=${s}$ 또는 $y${sgn(-r)}=${-s}$이므로 $y=${ys[0]}$ 또는 $y=${ys[1]}$이다.`,
          `네 짝의 $x+y$는 ${pairs.map(([u, w]) => `$${u}+${wrap(w)}=${u + w}$`).join(", ")}이고, 이 가운데 $x+y=${t}$인 것은 $x=${x}$, $y=${y}$뿐이다.`,
          `따라서 $xy=${wrap(x)}\\times ${wrap(y)}=${v}$이다.`,
        ],
        wrong: wrongs(v, list, under),
      };
    },
    check([px, c1, ry, q, t, c2, s]) {
      need(int(E(c1)) === int(E(c2)), "같은 자리의 성분이 다릅니다.");
      const p = -int(E(px || "0"));
      const r = -int(E(ry || "0"));
      const roots = (center: number, k: number) =>
        k > 0 ? [center + k, center - k] : k === 0 ? [center] : [];
      const found = roots(p, int(E(q))).flatMap((x) =>
        roots(r, int(E(s)))
          .filter((y) => x + y === int(E(t)))
          .map((y) => [x, y] as const),
      );
      need(found.length === 1, "해가 하나가 아닙니다.");
      const [x, y] = found[0];
      return res(x * y, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "real-root-count-entries",
    format: "객관식",
    difficulty: "심화하",
    title: "서로 다른 실근의 개수로 정한 성분",
    ability: "understanding",
    plan: "성분마다 이차방정식의 판별식의 부호를 따져 서로 다른 실근의 개수를 정하고 모두 더한다.",
    why: "성분마다 판별식이 양수, 0, 음수인지 따로 판단해야 하고, 중근은 하나로 센다.",
    concepts: [2],
    pre: [DISCRIMINANT, VALUE],
    prompt: `$x$에 대한 이차방정식 $x^2-2px+q=0$의 서로 다른 실근의 개수를 $N(p, q)$라 하자. $@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=N(i, @)$일 때, 행렬 $A$의 모든 성분의 합은?`,
    args: [
      [2, 3, [2, 2], 0],
      [2, 3, [2, -3], 1],
      [2, 3, [3, -4], 2],
      [3, 2, [2, -2], 3],
      [3, 2, [4, 0], 4],
    ] as [m: number, cols: number, f: [number, number], under: number][],
    make(m: number, cols: number, [k, c]: [number, number], under: number) {
      const text = linT([0, k, c], "i", "j");
      const q = (j: number) => k * j + c;
      const D = (i: number, j: number) => i * i - q(j);
      const count = (f: (i: number, j: number) => number) => {
        let s = 0;
        for (let i = 1; i <= m; i++)
          for (let j = 1; j <= cols; j++) s += f(i, j);
        return s;
      };
      const N = (d: number) => (d > 0 ? 2 : d === 0 ? 1 : 0);
      const v = count((i, j) => N(D(i, j)));
      const zeros = count((i, j) => (D(i, j) === 0 ? 1 : 0));
      const line = (i: number) =>
        `제$${i}$행: ${Array.from({ length: cols }, (_, j) => {
          const d = D(i, j + 1);
          const c = q(j + 1);
          return c === 0 ? `$${i}^2=${d}$` : `$${i}^2-${wrap(c)}=${d}$`;
        }).join(", ")}`;
      return {
        branch: zeros ? "중근인 성분이 있음" : "중근인 성분이 없음",
        slots: [m, cols, text],
        answer: `$${v}$`,
        steps: [
          `$x^2-2px+q=0$의 판별식을 $D$라 하면 $\\frac{D}{4}=p^2-q$이고, 서로 다른 실근의 개수는 $\\frac{D}{4}$가 양수이면 $2$, $0$이면 $1$, 음수이면 $0$이다.`,
          `$a_{ij}$를 정하는 $\\frac{D}{4}$는 $${/^[^+-]+$/.test(text) ? `i^2-${text}` : `i^2-(${text})`}$이다.`,
          ...Array.from({ length: m }, (_, i) => `${line(i + 1)}이다.`),
          `따라서 $A=${mat(Array.from({ length: m }, (_, i) => Array.from({ length: cols }, (_, j) => N(D(i + 1, j + 1)))))}$이고, 모든 성분의 합은 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [
              count((i, j) => (D(i, j) >= 0 ? 2 : 0)),
              "중근을 서로 다른 두 실근으로 세었다.",
            ],
            [
              count((i, j) => (D(i, j) > 0 ? 2 : 0)),
              "판별식이 $0$인 경우를 실근이 없는 것으로 보았다.",
            ],
            [
              count((i, j) => N(i * i - 4 * q(j))),
              "$x$의 계수를 $-p$로 보고 판별식을 $p^2-4q$로 계산했다.",
            ],
            [count(() => 2), "허근까지 모두 세어 모든 성분을 $2$로 보았다."],
            [
              count((i, j) => (D(i, j) >= 0 ? 1 : 0)),
              "실근이 있으면 $1$, 없으면 $0$으로 적어 실근의 개수를 세지 않았다.",
            ],
            [
              count((i, j) => N(-D(i, j))),
              "판별식을 $q-p^2$으로 잘못 써서 부호를 거꾸로 판단했다.",
            ],
            [
              count((i, j) => N(j * j - (k * i + c))),
              "$a_{ij}$를 정하는 식에 $i$와 $j$를 바꾸어 넣었다.",
            ],
          ],
          under,
        ),
      };
    },
    check([m, c, text]) {
      const [r, s] = [int(E(m)), int(E(c))];
      need(
        r >= 1 && s >= 1 && r <= 3 && s <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      let v = 0;
      const facts = [];
      for (let i = 1; i <= r; i++)
        for (let j = 1; j <= s; j++) {
          const q = int(entry(text, i, j));
          const d = i * i - q;
          facts.push(
            eq(q === 0 ? `${i}^2` : `${i}^2-${q < 0 ? `(${q})` : q}`, d),
          );
          v += d > 0 ? 2 : d === 0 ? 1 : 0;
        }
      return res(v, facts);
    },
  }),
  spec({
    key: "equal-off-diagonal-max",
    format: "단답형",
    difficulty: "심화하",
    title: "(1, 2) 성분과 (2, 1) 성분이 같은 행렬의 식의 최댓값과 상수",
    ability: "problem_solving",
    plan: "두 성분이 같다는 식에서 한 문자를 다른 문자와 상수의 식으로 나타내고, 구하는 식을 완전제곱식으로 바꾸어 최댓값을 상수로 나타낸 뒤 주어진 값과 같게 놓는다.",
    why: "성분의 조건을 한 문자의 이차식으로 바꾸어 최댓값을 상수의 식으로 구하고, 그 값이 주어진 값과 같다는 조건으로 상수를 정해야 한다.",
    concepts: [1, 3],
    pre: [QMAX, SUBSTITUTE],
    prompt: `두 실수 $x$, $y$에 대하여 행렬 $A=\\begin{pmatrix}x&@\\\\@&y\\end{pmatrix}$의 $(1, 2)$ 성분과 $(2, 1)$ 성분이 같다. $@$의 최댓값이 $@$일 때, 상수 $k$의 값을 구하시오.`,
    args: [
      [
        [1, 0, 0, 1],
        [0, 3, 4, 0],
        [1, 1],
      ],
      [
        [1, 0, 0, 2],
        [0, 2, -6, 0],
        [2, 1],
      ],
      [
        [0, 2, 0, -1],
        [1, 0, -5, 0],
        [1, 1],
      ],
      [
        [1, 4, 0, 1],
        [0, 0, 6, 0],
        [3, 1],
      ],
      [
        [0, -3, 0, 1],
        [-1, 0, 1, 0],
        [1, 2],
      ],
    ] as [
      f12: [number, number, number, number],
      f21: [number, number, number, number],
      goal: [number, number],
    ][],
    make(
      f12: [number, number, number, number],
      f21: [number, number, number, number],
      [al, be]: [number, number],
    ) {
      // 성분 [x^2의 계수, x의 계수, 상수항, y의 계수]
      const show = ([a, b, c, d]: number[]) => {
        const xs = quadT(a, b, c);
        const yv =
          d === 0 ? "" : d === 1 ? "+y" : d === -1 ? "-y" : `${sgn(d)}y`;
        return a === 0 && b === 0 && c === 0
          ? yv.replace(/^\+/, "")
          : `${xs}${yv}`;
      };
      // (2, 1) 성분의 상수항이 상수 k이다.
      const k = f21[2];
      const showK = ([a, b, , d]: number[]) =>
        `${a || b ? `${quadT(a, b, 0)}+k` : "k"}${d === 0 ? "" : d === 1 ? "+y" : d === -1 ? "-y" : `${sgn(d)}y`}`;
      const [A2, A1] = [0, 1].map((t) => f21[t] - f12[t]);
      const dy = f12[3] - f21[3];
      need(dy !== 0, "y를 나타낼 수 없습니다.");
      // y = (A2 x^2 + A1 x + k - f12[2]) / dy
      const Y = [A2 / dy, A1 / dy, -f12[2] / dy, 1 / dy];
      const T = [be * Y[0], al + be * Y[1], be * Y[2], be * Y[3]];
      need(T[0] < 0, "최댓값이 없습니다.");
      const [h, base] = vertex(T[0], T[1], T[2]);
      const top = base + T[3] * k;
      const goal = linT([al, be, 0]);
      const kTerm = termsT([[T[3], "k"]]);
      const kSigned = kTerm.startsWith("-") ? kTerm : `+${kTerm}`;
      const maxT = termsT([
        [base, ""],
        [T[3], "k"],
      ]);
      return {
        branch: Number.isInteger(h)
          ? "꼭짓점의 x좌표가 정수"
          : "꼭짓점의 x좌표가 분수",
        slots: [show(f12), showK(f21), goal, frT(top)],
        answer: `$${k}$`,
        steps: [
          `$(1, 2)$ 성분과 $(2, 1)$ 성분이 같으므로 $${show(f12)}=${showK(f21)}$이다.`,
          `이 식을 $y$에 대하여 풀면 $y=${termsT([
            [Y[0], "x^2"],
            [Y[1], "x"],
            [Y[3], "k"],
            [Y[2], ""],
          ])}$이다.`,
          `따라서 $${goal}=${termsT([
            [T[0], "x^2"],
            [T[1], "x"],
            [T[3], "k"],
            [T[2], ""],
          ])}=${peakT(T[0], T[1], T[2])}${kSigned}$이다.`,
          `$x$는 모든 실수의 값을 가질 수 있고 그때마다 $y$가 하나로 정해지므로, $x=${frT(h)}$일 때 최댓값 $${maxT}$를 갖는다.`,
          `최댓값이 $${frT(top)}$이므로 $${maxT}=${frT(top)}$에서 $k=${k}$이다.`,
        ],
      };
    },
    check([f12, f21, goal, top]) {
      // (1, 2) 성분 - (2, 1) 성분 = (x, k의 식) + cy·y = 0
      const d = minus(E(f12), E(f21));
      const cy = num(coef(d, "y", 1));
      need(cy !== 0, "y를 나타낼 수 없습니다.");
      const g = E(goal);
      const [a, b] = [num(coef(g, "x", 1)), num(coef(g, "y", 1))];
      /** 상수 k일 때 구하는 식의 최댓값. 구하는 식은 x의 이차식이므로 세 점에서 계수를 구한다. */
      const peak = (k: number) => {
        const rest = put(put(d, "y", 0), "k", k);
        const y = (x: number) => -num(put(rest, "x", x)) / cy;
        const T = (x: number) => a * x + b * y(x);
        const [t0, t1, t2] = [T(0), T(1), T(-1)];
        const A2 = (t1 + t2) / 2 - t0;
        const A1 = (t1 - t2) / 2;
        need(A2 < 0, "최댓값이 없습니다.");
        return t0 - (A1 * A1) / (4 * A2);
      };
      // 최댓값은 k의 일차식이다.
      const [p0, p1] = [peak(0), peak(1)];
      need(p1 !== p0, "최댓값이 상수에 따라 바뀌지 않습니다.");
      const k = (num(E(top)) - p0) / (p1 - p0);
      return res(fr(k), [eq("k", fr(k))]);
    },
  }),
  spec({
    key: "equal-no-solution",
    format: "단답형",
    difficulty: "심화하",
    title: "두 행렬이 같게 되는 두 수가 없을 조건",
    ability: "reasoning",
    plan: "같은 자리의 성분으로 연립방정식을 세워 한 문자를 없애고, 남은 일차방정식의 계수가 0인 경우를 나누어 따진다.",
    why: "계수가 0이 되는 상수가 둘이고, 그 가운데 해가 없는 것과 해가 무수히 많은 것을 가려야 한다.",
    concepts: [3],
    pre: [NO_SOLUTION, SUBSTITUTE],
    prompt: `두 행렬 $A=\\begin{pmatrix}kx+y&@x+ky\\end{pmatrix}$, $B=\\begin{pmatrix}@&k@\\end{pmatrix}$에 대하여 $A=B$를 만족시키는 실수 $x$, $y$가 존재하지 않도록 하는 상수 $k$의 값을 구하시오.`,
    args: [
      [4, 3, 4],
      [9, 2, -3],
      [16, -1, -8],
      [25, -1, 10],
      [1, 4, -3],
    ] as [m: number, c: number, d: number][],
    make(m: number, c: number, d: number) {
      const s = Math.sqrt(m);
      need(Number.isInteger(s), "k가 정수가 아닙니다.");
      // k=±s 에서 0·x = k+d-kc
      const rest = (k: number) => k + d - k * c;
      const none = [s, -s].filter((k) => rest(k) !== 0);
      need(none.length === 1, "해가 없는 k가 하나가 아닙니다.");
      const k = none[0];
      const o = -k;
      const mx = m === 1 ? "x" : `${m}x`;
      // 우변 k+d-ck 를 정리한 (1-c)k+d
      const ck = 1 - c;
      need(ck !== 0, "우변이 k에 따라 바뀌지 않습니다.");
      const rhsT = termsT([
        [ck, "k"],
        [d, ""],
      ]);
      /** 정리한 우변에 수를 넣은 글 */
      const rhs = (t: number) =>
        `${ck === 1 ? `${t}` : ck === -1 ? `-${wrap(t)}` : `${ck}\\times ${wrap(t)}`}${sgn(d)}`;
      return {
        branch: k > 0 ? "양수인 k" : "음수인 k",
        slots: [m, c, sgn(d)],
        answer: `$${k}$`,
        steps: [
          `같은 자리의 성분끼리 같아야 하므로 $kx+y=${c}$, $${mx}+ky=k${sgn(d)}$이다.`,
          `첫째 식에서 $y=${c}-kx$를 둘째 식에 대입하면 $${mx}+k(${c}-kx)=k${sgn(d)}$, 곧 $(${m}-k^2)x=${rhsT}$이다.`,
          `$${m}-k^2\\neq 0$이면 $x$가 하나로 정해지고 $y$도 정해지므로 $x$, $y$가 존재한다.`,
          `$${m}-k^2=0$이면 $k=${s}$ 또는 $k=${-s}$이다. $k=${o}$이면 우변이 $${rhs(o)}=0$이 되어 모든 $x$가 식을 만족시키므로 해가 무수히 많다.`,
          `$k=${k}$이면 우변이 $${rhs(k)}=${rest(k)}$이 되어 $0\\times x=${rest(k)}$을 만족시키는 $x$가 없다. 따라서 구하는 $k$의 값은 $${k}$이다.`,
        ],
      };
    },
    check([m, c, d]) {
      const M = int(E(m || "1"));
      const [C, D] = [int(E(c)), int(E(d))];
      const found: number[] = [];
      for (let k = -40; k <= 40; k++) {
        // kx+y=C, Mx+ky=k+D 에 y=C-kx 를 넣으면 (M-k^2)x = k+D-kC
        if (M - k * k !== 0) continue;
        if (k + D - k * C !== 0) found.push(k);
      }
      need(
        Number.isInteger(Math.sqrt(M)) && found.length === 1,
        "k가 하나가 아닙니다.",
      );
      return res(found[0]);
    },
  }),
  spec({
    key: "equal-difference-of-squares",
    format: "서술형",
    difficulty: "심화하",
    title: "두 식을 더해 완전제곱식을 만드는 행렬의 같을 조건",
    ability: "reasoning",
    plan: "같은 자리의 성분으로 얻은 두 식을 더해 완전제곱식을 만들고, 두 경우마다 두 문자를 구한다.",
    why: "두 식을 더해야 완전제곱식이 보이고, 제곱근의 두 부호를 모두 따져야 한다.",
    concepts: [3],
    pre: [FACTOR, "m3-03-01-c7"],
    prompt: `두 행렬 $A=\\begin{pmatrix}x^2-xy&y^2-xy\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\end{pmatrix}$에 대하여 $A=B$를 만족시키는 두 실수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [6, 3],
      [12, 4],
      [10, 15],
      [-3, 12],
      [-8, 24],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const d = Math.sqrt(a + b);
      need(Number.isInteger(d) && d > 0, "제곱수가 아닙니다.");
      const sols = [d, -d].map((g) => [a / g, a / g - g] as const);
      need(sols.flat().every(Number.isInteger), "정수가 아닙니다.");
      const pairT = ([x, y]: readonly [number, number]) => `(${x}, ${y})`;
      const answer = sols.map((s) => `$(x, y)=${pairT(s)}$`).join(" 또는 ");
      const wrongY = sols.map(([x], i) => x + [d, -d][i]);
      return {
        branch: a > 0 ? "두 식의 값이 모두 양수" : "한 식의 값이 음수",
        slots: [a, b],
        answer,
        steps: [
          `같은 자리의 성분끼리 같아야 하므로 $x^2-xy=${a}$, $y^2-xy=${b}$이다.`,
          row(
            `두 식을 더하면 $x^2-2xy+y^2=${a + b}$, 곧 $(x-y)^2=${a + b}$이므로 $x-y=${d}$ 또는 $x-y=${-d}$이다.`,
            `두 식을 더해 완전제곱식을 만들었으나 $x-y$의 값을 하나만 구했다.`,
            [
              `$x(x-y)=${a}$, $-y(x-y)=${b}$에서 $x-y\\neq 0$이므로 두 식을 변끼리 나누면 $y=${frT(-b / a)}x$이고, 이를 첫째 식에 넣어 $x$를 구하면 $x-y=${d}$ 또는 $x-y=${-d}$이다.`,
              `${d};${-d}`,
            ],
            [`$(x-y)^2=${a + b}$에서 $x-y=${d}$만 생각했다.`, `${d}`],
            `${d};${-d}`,
          ),
          row(
            `$x-y=${d}$이면 $x(x-y)=${a}$에서 $x=${sols[0][0]}$, $y=x-${d}=${sols[0][1]}$이다. $x-y=${-d}$이면 $x=${sols[1][0]}$, $y=x+${d}=${sols[1][1]}$이다.`,
            `두 경우 가운데 한 경우의 $x$, $y$만 바르게 구했다.`,
            [
              `둘째 식 $-y(x-y)=${b}$에서 $y$를 먼저 구한 뒤 $x=y+(x-y)$로 구해도 된다.`,
              sols.map(pairT).join(";"),
            ],
            [
              `$y=x+(x-y)$로 잘못 옮겨 $y$를 ${wrongY.map((v) => `$${v}$`).join(", ")}로 구했다.`,
              sols.map(([x], i) => pairT([x, wrongY[i]])).join(";"),
            ],
            sols.map(pairT).join(";"),
          ),
          `두 순서쌍은 모두 $x^2-xy=${a}$, $y^2-xy=${b}$를 만족시킨다.`,
          `따라서 구하는 순서쌍은 ${answer}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [A, B] = [int(E(a)), int(E(b))];
      const s = A + B;
      need(s > 0, "실수인 해가 없습니다.");
      const d = Math.sqrt(s);
      need(Number.isInteger(d), "정수가 아닙니다.");
      const sols = [d, -d].map((g) => {
        const x = A / g;
        const y = x - g;
        need(Number.isInteger(x) && Number.isInteger(y), "정수가 아닙니다.");
        need(
          x * x - x * y === A && y * y - x * y === B,
          "식을 만족시키지 않습니다.",
        );
        return [x, y] as const;
      });
      return {
        answer: sols.map(([x, y]) => `$(x, y)=(${x}, ${y})$`).join(" 또는 "),
        facts: [[eq("(x-y)^2", s)], sols.map(([x]) => eq("x", x))],
      };
    },
  }),
  spec({
    key: "identity-coefficients",
    format: "서술형",
    difficulty: "심화하",
    title: "모든 실수에 대하여 같은 두 행렬",
    ability: "reasoning",
    plan: "모든 실수 x에 대하여 두 행렬이 같으면 같은 자리의 성분이 항등식이므로, 계수를 비교해 b를 없애고 c에 대한 이차방정식에서 두 후보를 구한 다음, 후보마다 a, b를 구해 주어진 조건으로 하나를 고른다.",
    why: "어느 한 등식도 c를 홀로 정하지 못해 두 성분의 등식을 함께 써서 이차방정식을 세워야 하고, 두 후보 모두 항등식을 만족시키므로 후보마다 a, b를 구해 조건을 따져야 한다.",
    concepts: [3],
    pre: [IDENTITY, FACTOR, "h1-01-07-c3"],
    idle: {
      slots: [2],
      why: "조건의 경계는 두 후보를 가르기만 하면 되므로, 두 후보의 값 사이에서 경계를 조금 옮겨도 고르는 후보는 같다.",
    },
    prompt: `모든 실수 $x$에 대하여 두 행렬 $A=\\begin{pmatrix}x^2+ax+b&bx\\end{pmatrix}$, $B=\\begin{pmatrix}(x@)(x+c)&(c^2@)x\\end{pmatrix}$가 서로 같고 $@$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, -2, "b>0"],
      [-4, 2, "a<0"],
      [-5, 2, "a<b"],
      [4, -1, "b>0"],
      [-2, 6, "b<0"],
    ] as [r: number, s: number, cond: string][],
    make(r: number, s: number, cond: string) {
      // (1, 1): a=c+p, b=pc · (1, 2): b=c^2+g → c^2-pc+g=0 의 두 근 r, s
      const p = r + s;
      const g = r * s;
      need(p !== 0 && g !== 0, "c의 두 후보가 갈리지 않습니다.");
      const pick = (c: number) => ({ c, a: c + p, b: p * c });
      const [R, S] = [pick(r), pick(s)];
      const holds = (w: { a: number; b: number }) => condOf(cond)(w.a, w.b);
      need(holds(R) && !holds(S), "조건이 후보 하나만 고르지 않습니다.");
      const { a, b } = R;
      const v = a + b + r;
      const cT = (k: number) => (k === 1 ? "c" : k === -1 ? "-c" : `${k}c`);
      const tT = (k: number) =>
        k === 1 ? "+c" : k === -1 ? "-c" : k > 0 ? `+${k}c` : `${k}c`;
      const [lo, hi] = [Math.min(r, s), Math.max(r, s)];
      return {
        branch: r > s ? "큰 근을 고름" : "작은 근을 고름",
        slots: [sgn(p), sgn(g), cond],
        answer: `$${v}$`,
        steps: [
          `모든 실수 $x$에 대하여 $A=B$이면 같은 자리의 성분이 $x$에 대한 항등식이다.`,
          row(
            `$(1, 1)$ 성분에서 $(x${sgn(p)})(x+c)=x^2+(c${sgn(p)})x${p === 1 ? "+c" : p === -1 ? "-c" : sgn(p) + "c"}$이므로 $a=c${sgn(p)}$, $b=${cT(p)}$이고, $(1, 2)$ 성분에서 $b=c^2${sgn(g)}$이다. 두 식에서 $b$를 없애면 $c^2${tT(-p)}${sgn(g)}=0$, $(c${sgn(-lo)})(c${sgn(-hi)})=0$이므로 $c=${lo}$ 또는 $c=${hi}$이다.`,
            `계수를 비교해 세 등식을 세웠으나 $c$에 대한 이차방정식을 세우거나 풀지 못했다.`,
            [
              `$${cT(p)}=c^2${sgn(g)}$을 근의 공식으로 풀어도 $c=${lo}$ 또는 $c=${hi}$이다.`,
              `${lo};${hi}`,
            ],
            [
              `$b$를 없앨 때 $${cT(p)}$를 옮기며 부호를 바꾸지 않아 $c^2${tT(p)}${sgn(g)}=0$으로 놓고 $c=${-hi}$ 또는 $c=${-lo}$를 얻었다.`,
              `${-hi};${-lo}`,
            ],
            `${lo};${hi}`,
          ),
          row(
            `$c=${r}$이면 $a=${R.a}$, $b=${R.b}$이고, $c=${s}$이면 $a=${S.a}$, $b=${S.b}$이다. 두 경우 모두 두 성분이 항등식이 되지만 $${cond}$를 만족시키는 것은 $c=${r}$일 때이므로 $c=${s}$인 경우는 버린다. 곧 $c=${r}$, $a=${a}$, $b=${b}$이다.`,
            `두 후보에 대한 $a$, $b$를 구했으나 조건 $${cond}$로 하나를 고르지 못했다.`,
            [
              `조건 $${cond}$를 $a=c${sgn(p)}$, $b=${cT(p)}$로 바꾸어 $c$의 범위로 나타낸 다음 두 후보 가운데 그 범위에 드는 것을 골라도 $c=${r}$, $a=${a}$, $b=${b}$이다.`,
              `${r};${a};${b}`,
            ],
            [
              `두 후보 가운데 조건 $${cond}$를 확인하지 않고 $c=${s}$를 골라 $a=${S.a}$, $b=${S.b}$로 놓았다.`,
              `${s};${S.a};${S.b}`,
            ],
            `${r};${a};${b}`,
          ),
          `이때 $A$와 $B$의 성분은 모두 $x^2${a === 0 ? "" : a === 1 ? "+x" : a === -1 ? "-x" : `${sgn(a)}x`}${sgn(b)}$, $${b === 1 ? "x" : b === -1 ? "-x" : `${b}x`}$로 서로 같다.`,
          `따라서 $a+b+c=${a}+${wrap(b)}+${wrap(r)}=${v}$이다.`,
        ],
      };
    },
    check([p, g, cond]) {
      const A1 = E("x^2+ax+b");
      const B1 = E(`(x${p})(x+c)`);
      const A2 = E("bx");
      const B2 = E(`(c^2${g})x`);
      const list = [
        ...cells(minus(A1, B1), ["x"]),
        ...cells(minus(A2, B2), ["x"]),
      ].filter((s) => s.size);
      // 어느 한 등식도 미지수 하나만 담지 않는다 — 한 식으로 c 가 바로 정해지는 지름길이 없다.
      for (const s of list)
        need(
          ["a", "b", "c"].filter((L) => degree(s, L) > 0).length >= 2,
          "한 등식으로 미지수 하나가 바로 정해집니다.",
        );
      const found: number[][] = [];
      for (let c = -30; c <= 30; c++) {
        const rest = list.map((s) => put(s, "c", c)).filter((s) => s.size);
        const out = trySolve(rest, ["a", "b"]);
        if (Array.isArray(out)) found.push([...ints2(out), c]);
      }
      // 조건 없이는 두 후보가 모두 항등식을 만족시킨다 — 갈라 따져야 한다.
      need(found.length === 2, "c의 후보가 둘이 아닙니다.");
      const kept = found.filter(([a, b]) => condOf(cond)(a, b));
      need(kept.length === 1, "조건이 후보 하나를 고르지 않습니다.");
      const [a, b, c] = kept[0];
      const [lo, hi] = [found[0][2], found[1][2]].sort((u, w) => u - w);
      return res(
        a + b + c,
        [eq("c", lo), eq("c", hi)],
        [eq("c", c), eq("a", a), eq("b", b)],
      );
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "equal-diagonal-natural-pairs",
    format: "객관식",
    difficulty: "심화중",
    title: "(1, 1) 성분과 (2, 2) 성분이 같은 행렬과 자연수의 순서쌍",
    ability: "problem_solving",
    plan: "두 성분이 같다는 식을 두 일차식의 곱이 상수인 꼴로 바꾸고, 곱이 그 상수인 정수의 짝마다 자연수 조건을 확인한다.",
    why: "식을 곱의 꼴로 바꾸어야 하고, 음수인 인수의 짝까지 따져 자연수 조건에 맞는 것만 세야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, "m1-01-02-c5"],
    prompt: `두 자연수 $x$, $y$에 대하여 행렬 $A=\\begin{pmatrix}xy&x\\\\y&@x+@y@\\end{pmatrix}$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 같을 때, 순서쌍 $(x, y)$의 개수는?`,
    args: [
      [8, 7, -14, 0],
      [5, 3, 19, 1],
      [2, 2, 8, 2],
      [5, 6, 10, 3],
      [7, 7, -19, 4],
    ] as [b: number, a: number, c: number, under: number][],
    make(b: number, a: number, c: number, under: number) {
      // xy = bx + ay + c  ⇔  (x-a)(y-b) = c + ab
      const N = c + a * b;
      need(N > 0, "곱이 양수가 아닙니다.");
      const divisors: number[] = [];
      for (let d = 1; d <= N; d++) if (N % d === 0) divisors.push(d, -d);
      const sols = divisors
        .map((d) => [d + a, N / d + b] as const)
        .filter(([x, y]) => x >= 1 && y >= 1);
      const zeroToo = divisors
        .map((d) => [d + a, N / d + b] as const)
        .filter(([x, y]) => x >= 0 && y >= 0).length;
      const pos = sols.filter(([x]) => x - a > 0);
      const neg = sols.filter(([x]) => x - a < 0);
      const v = sols.length;
      need(v >= 1, "순서쌍이 없습니다.");
      // 상수항을 옮길 때 부호를 반대로 한 것
      const countFor = (K: number, p: number, q: number) => {
        let k = 0;
        if (K !== 0)
          for (let d = -Math.abs(K); d <= Math.abs(K); d++)
            if (d && K % d === 0 && d + p >= 1 && K / d + q >= 1) k++;
        return k;
      };
      const N2 = c - a * b;
      const wrongN = countFor(N2, a, b);
      const noAB = countFor(c, a, b);
      const swapped = countFor(N, b, a);
      const listPairs = (list: readonly (readonly [number, number])[]) =>
        list.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
      // 두 수가 모두 음수이면 -(a-1) ≤ x-a ≤ -1, -(b-1) ≤ y-b ≤ -1 이다.
      const bound = (a - 1) * (b - 1);
      let negLine: string;
      if (neg.length) {
        negLine = `두 수가 모두 음수인 경우 $x-${a}\\geq ${1 - a}$, $y-${b}\\geq ${1 - b}$을 만족시키고 곱이 $${N}$인 짝은 ${neg
          .map(([x, y]) => `$(${x - a})\\times (${y - b})$`)
          .join(", ")}뿐이므로 순서쌍은 ${listPairs(neg)}이다.`;
      } else if (a === 1 || b === 1) {
        negLine = `두 수가 모두 음수인 경우는 $${a === 1 ? `x-1\\geq 0` : `y-1\\geq 0`}$이므로 없다.`;
      } else {
        need(bound < N, "음수인 짝이 없는 까닭을 크기로 말할 수 없습니다.");
        const span = (u: number, L: string) =>
          u === 2 ? `${L}-${u}=-1` : `${1 - u}\\leq ${L}-${u}\\leq -1`;
        negLine = `두 수가 모두 음수인 경우 $${span(a, "x")}$, $${span(b, "y")}$이므로 두 수의 곱은 많아야 $${a - 1}\\times ${b - 1}=${bound}$이고, $${bound}<${N}$이므로 이런 경우는 없다.`;
      }
      return {
        branch: neg.length
          ? "음수인 인수의 짝도 답이 됨"
          : "양수인 인수의 짝만 답이 됨",
        slots: [b, a, sgn(c)],
        answer: `$${v}$`,
        steps: [
          `$(1, 1)$ 성분과 $(2, 2)$ 성분이 같으므로 $xy=${b}x+${a}y${sgn(c)}$이다.`,
          `$xy-${b}x-${a}y+${a * b}=${N}$이므로 $(x-${a})(y-${b})=${N}$이다.`,
          `$x$, $y$가 자연수이므로 $x-${a}\\geq ${1 - a}$, $y-${b}\\geq ${1 - b}$인 정수이고, 두 수의 곱은 $${N}$이다.`,
          `두 수가 모두 양수인 경우 $x-${a}$는 $${N}$의 양의 약수이므로 순서쌍은 ${listPairs(pos)}이다.`,
          negLine,
          `따라서 순서쌍 $(x, y)$의 개수는 $${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [pos.length, "두 수가 모두 음수인 경우를 따지지 않았다."],
            [
              divisors.length,
              "자연수 조건을 따지지 않고 곱이 $" +
                N +
                "$인 정수의 짝을 모두 세었다.",
            ],
            [zeroToo, "$x$, $y$가 $0$일 때도 자연수로 보아 함께 셌다."],
            [
              // 곱이 0이 되면 순서쌍이 무수히 많아 개수가 나오지 않는다.
              N2 === 0 ? NaN : wrongN,
              `상수항을 옮길 때 부호를 잘못하여 $(x-${a})(y-${b})=${N2}$로 놓았다.`,
            ],
            [
              pos.length + divisors.filter((d) => d < 0 && d + a >= 1).length,
              "두 수가 모두 음수인 경우에 $x\\geq 1$만 확인하고 $y\\geq 1$은 확인하지 않았다.",
            ],
            [
              pos.length +
                divisors.filter((d) => d < 0 && N / d + b >= 1).length,
              "두 수가 모두 음수인 경우에 $y\\geq 1$만 확인하고 $x\\geq 1$은 확인하지 않았다.",
            ],
            [2 * v, "$x$와 $y$를 바꾼 순서쌍도 세었다."],
            [
              c === 0 ? NaN : noAB,
              `인수분해할 때 양변에 $${a * b}$를 더하지 않아 $(x-${a})(y-${b})=${c}$로 놓았다.`,
            ],
            [
              swapped,
              `묶을 때 두 수를 바꾸어 $(x-${b})(y-${a})=${N}$로 놓았다.`,
            ],
            [
              sols.filter(([x, y]) => Math.abs(x - a) <= Math.abs(y - b))
                .length,
              `$${N}$을 두 정수의 곱으로 나타낼 때 순서를 생각하지 않아 $1\\times ${N}$과 $${N}\\times 1$을 한 가지로 보았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([b, a, c]) {
      const [B, A0, C] = [int(E(b || "1")), int(E(a || "1")), int(E(c))];
      let v = 0;
      for (let x = 1; x <= 400; x++)
        for (let y = 1; y <= 400; y++) if (x * y === B * x + A0 * y + C) v++;
      need(v > 0, "순서쌍이 없습니다.");
      return res(v, [eq(`(x-${A0})(y-${B})`, C + A0 * B)]);
    },
  }),
  spec({
    key: "equal-pair-sums-count",
    format: "객관식",
    difficulty: "심화중",
    title: "성분의 합에 대한 조건을 만족시키는 행렬의 개수",
    ability: "problem_solving",
    plan: "두 성분의 합이 가질 수 있는 값마다 그 합을 만드는 순서쌍의 수를 세고, 조건이 묶는 두 합끼리 곱해 모두 더한다.",
    why: "합의 값에 따라 경우를 나누고 각 경우에서 곱의 법칙, 경우끼리는 합의 법칙을 써야 한다.",
    concepts: [1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `성분이 모두 집합 $\\{@\\}$의 원소인 $2\\times 2$ 행렬 $A$ 가운데 $@$를 만족시키는 것의 개수는? (단, $a_{ij}$는 행렬 $A$의 $(i, j)$ 성분이다.)`,
    args: [
      [
        [0, 2, 3],
        [
          [1, 1],
          [1, 2],
        ],
        [
          [2, 1],
          [2, 2],
        ],
        2,
        0,
      ],
      [
        [-1, 0, 1, 2],
        [
          [1, 2],
          [2, 1],
        ],
        [
          [1, 1],
          [2, 2],
        ],
        -1,
        1,
      ],
      [
        [1, 2, 4],
        [
          [1, 2],
          [2, 1],
        ],
        [
          [1, 1],
          [2, 2],
        ],
        0,
        2,
      ],
      [
        [0, 1, 2, 3],
        [
          [1, 2],
          [2, 1],
        ],
        [
          [1, 1],
          [2, 2],
        ],
        0,
        3,
      ],
      [
        [0, 1, 2],
        [
          [1, 1],
          [2, 1],
        ],
        [
          [1, 2],
          [2, 2],
        ],
        0,
        4,
      ],
    ] as [
      set: number[],
      left: [number, number][],
      right: [number, number][],
      shift: number,
      under: number,
    ][],
    make(
      set: number[],
      left: [number, number][],
      right: [number, number][],
      shift: number,
      under: number,
    ) {
      const N = new Map<number, number>();
      const U = new Map<number, number>();
      for (const p of set)
        for (const q of set) {
          N.set(p + q, (N.get(p + q) ?? 0) + 1);
          if (p <= q) U.set(p + q, (U.get(p + q) ?? 0) + 1);
        }
      const sums = [...N.keys()].sort((x, y) => x - y);
      const terms = sums
        .filter((s) => N.has(s - shift))
        .map((s) => [s, N.get(s)!, N.get(s - shift)!] as const);
      const v = terms.reduce((t, [, p, q]) => t + p * q, 0);
      const lt = left.map(([i, j]) => at("a", i, j)).join("+");
      const rt = right.map(([i, j]) => at("a", i, j)).join("+");
      const cond = `${lt}=${rt}${shift ? sgn(shift) : ""}`;
      const added = terms.reduce((t, [, p, q]) => t + p + q, 0);
      const unordered = sums
        .filter((s) => U.has(s - shift))
        .reduce((t, s) => t + U.get(s)! * U.get(s - shift)!, 0);
      const ignoreShift = sums.reduce((t, s) => t + N.get(s)! ** 2, 0);
      const ends =
        v - terms[0][1] * terms[0][2] - terms.at(-1)![1] * terms.at(-1)![2];
      return {
        branch: shift ? "두 합의 차가 정해짐" : "두 합이 같음",
        slots: [set.join(", "), cond],
        answer: `$${v}$`,
        steps: [
          `$${lt}$의 값을 $s$라 하면 조건에서 $${rt}=s${shift ? sgn(-shift) : ""}$이다.`,
          `집합의 두 원소로 합 $t$를 만드는 순서쌍의 수를 $N(t)$라 하면 ${sums.map((s) => `$N(${s})=${N.get(s)}$`).join(", ")}이다.`,
          `$s$의 값마다 두 쌍을 고르는 방법은 곱의 법칙에 따라 $N(s)\\times N(${shift ? `s${sgn(-shift)}` : "s"})$이다.`,
          `$s$의 값에 따라 ${terms.map(([s, p, q]) => `$N(${s})\\times N(${s - shift})=${p}\\times ${q}$`).join(", ")}이다.${sums
            .filter((s) => !N.has(s - shift))
            .map(
              (s) =>
                ` $s=${s}$이면 $N(${s - shift})=0$이므로 이런 경우는 없다.`,
            )
            .join("")}`,
          `따라서 합의 법칙에 따라 구하는 개수는 $${terms.map(([, p, q]) => `${p}\\times ${q}`).join("+")}=${v}$이다.`,
        ],
        wrong: wrongs(
          v,
          [
            [added, "각 경우에서 두 쌍의 수를 곱하지 않고 더했다."],
            [unordered, "두 성분의 순서를 생각하지 않고 쌍을 세었다."],
            [
              shift ? ignoreShift : v - set.length ** 2,
              shift
                ? `조건의 $${sgn(shift)}$을 빠뜨리고 두 합이 같은 경우를 세었다.`
                : "두 쌍이 완전히 같은 경우를 빼고 세었다.",
            ],
            [ends, "합이 가장 작은 경우와 가장 큰 경우를 빠뜨렸다."],
            [
              terms.reduce((t, [, p]) => t + p, 0),
              `$${lt}$의 값을 정하면 나머지 두 성분이 하나로 정해진다고 보았다.`,
            ],
            [2 * v, "두 쌍의 역할을 바꾼 것을 다른 경우로 한 번 더 세었다."],
            [
              sums
                .filter((s) => U.has(s - shift))
                .reduce((t, s) => t + 2 * U.get(s)! * 2 * U.get(s - shift)!, 0),
              "두 성분이 같은 수인 쌍도 순서를 바꾸어 두 번 세었다.",
            ],
            // 경우끼리 곱한 값은 너무 커서 풀지 않고도 지울 수 있으면 쓰지 않는다.
            ...(terms.reduce((t, [, p, q]) => t * p * q, 1) <= 3 * v
              ? [
                  [
                    terms.reduce((t, [, p, q]) => t * p * q, 1),
                    "합의 값에 따른 경우끼리 더하지 않고 곱했다.",
                  ] as [number, string],
                ]
              : []),
          ],
          under,
        ),
      };
    },
    check([setText, cond]) {
      const set = setText.split(",").map((t) => int(E(t)));
      need(
        new Set(set).size === set.length && set.length >= 2,
        "집합이 알맞지 않습니다.",
      );
      const [l, r] = cond.split("=");
      need(r !== undefined, "조건을 읽을 수 없습니다.");
      const value = (side: string, m: number[][]) =>
        int(
          E(
            side.replace(
              /a_\{(\d)(\d)\}/g,
              (_, i, j) => `(${m[Number(i) - 1][Number(j) - 1]})`,
            ),
          ),
        );
      let v = 0;
      // 왼쪽의 값 s마다 왼쪽을 만드는 쌍의 수와 오른쪽을 만드는 쌍의 수
      const left = new Map<number, number>();
      const right = new Map<number, number>();
      const zero = [
        [0, 0],
        [0, 0],
      ];
      const shift = value(r, zero) - value(l, zero);
      for (const a of set)
        for (const b of set)
          for (const c of set)
            for (const d of set) {
              const m = [
                [a, b],
                [c, d],
              ];
              if (value(l, m) === value(r, m)) v++;
            }
      for (const p of set)
        for (const q of set) {
          // 한쪽의 두 성분에 p, q를 넣고 나머지는 0으로 둔 값
          const cellsOf = (side: string) => [
            ...side.matchAll(/a_\{(\d)(\d)\}/g),
          ];
          const fill = (side: string) => {
            const m = zero.map((row) => [...row]);
            cellsOf(side).forEach(([, i, j], t) => {
              m[Number(i) - 1][Number(j) - 1] = t === 0 ? p : q;
            });
            return m;
          };
          const sl = value(l, fill(l));
          const sr = value(r, fill(r)) - shift;
          left.set(sl, (left.get(sl) ?? 0) + 1);
          right.set(sr, (right.get(sr) ?? 0) + 1);
        }
      const facts = [...left]
        .filter(([s]) => right.has(s - shift))
        .map(([s, c]) =>
          eq(`N(${s})\\times N(${s - shift})`, c * right.get(s - shift)!),
        );
      return res(v, facts);
    },
  }),
  spec({
    key: "absolute-entries-sum-parameter",
    format: "단답형",
    difficulty: "심화중",
    title: "절댓값으로 정한 성분의 합이 주어질 때의 상수",
    ability: "problem_solving",
    plan: "성분을 상수와 수의 거리로 보고, 상수의 범위를 나누어 모든 성분의 합을 일차식으로 나타내 조건을 푼다.",
    why: "상수가 놓이는 구간마다 절댓값을 푸는 방법이 달라 범위를 나누고, 구한 값이 그 범위에 드는지 따져야 한다.",
    concepts: [2],
    pre: [ABS, "h1-02-07-c2"],
    prompt: `$@\\times @$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=|@-k|$이다. 행렬 $A$의 모든 성분의 합이 $@$가 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [2, 3, "ij", (i: number, j: number) => i * j, 10],
      [3, 2, "ij+j", (i: number, j: number) => i * j + j, 13],
      [3, 2, "i^2-j", (i: number, j: number) => i * i - j, 22],
      [3, 2, "ij-i", (i: number, j: number) => i * j - i, 8],
      [2, 3, "2i+j^2", (i: number, j: number) => 2 * i + j * j, 22],
    ] as [
      m: number,
      cols: number,
      text: string,
      f: (i: number, j: number) => number,
      S: number,
    ][],
    make(
      m: number,
      cols: number,
      text: string,
      f: (i: number, j: number) => number,
      S: number,
    ) {
      const C: number[] = [];
      for (let i = 1; i <= m; i++)
        for (let j = 1; j <= cols; j++) C.push(f(i, j));
      const sorted = [...C].sort((x, y) => x - y);
      const len = C.length;
      const total = C.reduce((s, v) => s + v, 0);
      // 구간 [sorted[t-1], sorted[t]] 에서 f(k) = (2t - len)k + (Σ 큰 것 - Σ 작은 것)
      const pieces: { lo: number; hi: number; a: number; b: number }[] = [];
      for (let t = 0; t <= len; t++) {
        const lo = t === 0 ? -Infinity : sorted[t - 1];
        const hi = t === len ? Infinity : sorted[t];
        if (lo === hi) continue;
        const below = sorted.slice(0, t).reduce((s, v) => s + v, 0);
        const above = total - below;
        pieces.push({ lo, hi, a: 2 * t - len, b: above - below });
      }
      const sols: { k: number; piece: (typeof pieces)[number] }[] = [];
      for (const pc of pieces) {
        if (pc.a === 0) {
          need(pc.b !== S, "해가 무수히 많습니다.");
          continue;
        }
        const k = (S - pc.b) / pc.a;
        if (
          k >= pc.lo &&
          k <= pc.hi &&
          !sols.some((s) => Math.abs(s.k - k) < 1e-9)
        )
          sols.push({ k, piece: pc });
      }
      need(sols.length === 2, "해가 둘이 아닙니다.");
      need(
        Math.abs(sols[0].piece.a) !== Math.abs(sols[1].piece.a),
        "두 해가 기울기의 크기가 같은 구간에 있어 합이 성분의 합과 무관합니다.",
      );
      const v = sols[0].k + sols[1].k;
      const fmin = Math.min(
        ...sorted.map((c) => C.reduce((s, x) => s + Math.abs(x - c), 0)),
      );
      const frW = (x: number) => (x < 0 ? `(${frT(x)})` : frT(x));
      const lin = (a: number, b: number) =>
        `${a === 1 ? "" : a === -1 ? "-" : a}k${b ? sgn(b) : ""}`;
      const range = (pc: (typeof pieces)[number]) =>
        pc.lo === -Infinity
          ? `k\\leq ${pc.hi}`
          : pc.hi === Infinity
            ? `k\\geq ${pc.lo}`
            : `${pc.lo}\\leq k\\leq ${pc.hi}`;
      return {
        branch:
          new Set(C).size < C.length
            ? "값이 같은 성분이 있음"
            : "성분이 모두 다름",
        slots: [m, cols, text, S],
        answer: `$${frT(v)}$`,
        steps: [
          `$${text}$에 행과 열의 번호를 넣으면 행렬 $A$의 성분은 차례로 ${C.map((c) => (c === 0 ? "$|k|$" : `$|${c}-k|$`)).join(", ")}이다.`,
          `모든 성분의 합을 $f(k)$라 하면 $f(k)$는 수직선에서 $k$부터 ${sorted.map((c) => `$${c}$`).join(", ")}까지의 거리를 모두 더한 것이다.`,
          `$f(k)$는 ${sorted[len / 2 - 1] === sorted[len / 2] ? `$k=${sorted[len / 2]}$에서` : `$${sorted[len / 2 - 1]}\\leq k\\leq ${sorted[len / 2]}$에서`} 가장 작은 값 $${fmin}$을 갖고, $k\\leq ${sorted[len / 2 - 1]}$에서는 $k$가 작아질수록, $k\\geq ${sorted[len / 2]}$에서는 $k$가 커질수록 $f(k)$가 커진다. 따라서 $f(k)=${S}$인 $k$는 양쪽에 하나씩 있다.`,
          ...sols.map(
            ({ k, piece }) =>
              `$${range(piece)}$에서 $f(k)=${lin(piece.a, piece.b)}$이므로 $${lin(piece.a, piece.b)}=${S}$에서 $k=${frT(k)}$이고, 이 값은 범위 안에 있다.`,
          ),
          `따라서 모든 $k$의 값의 합은 $${frT(sols[0].k)}+${frW(sols[1].k)}=${frT(v)}$이다.`,
        ],
      };
    },
    check([m, c, text, S]) {
      const [r, s, T] = [int(E(m)), int(E(c)), int(E(S))];
      need(
        r >= 1 && s >= 1 && r <= 3 && s <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const C: number[] = [];
      for (let i = 1; i <= r; i++)
        for (let j = 1; j <= s; j++) C.push(int(entry(text, i, j)));
      // f(k) = T 의 해: 꺾이는 점 사이마다 일차방정식
      const pts = [...new Set(C)].sort((x, y) => x - y);
      const f = (k: number) => C.reduce((t, x) => t + Math.abs(x - k), 0);
      const sols: number[] = [];
      const edges = [pts[0] - 1000, ...pts, pts.at(-1)! + 1000];
      for (let t = 0; t + 1 < edges.length; t++) {
        const [lo, hi] = [edges[t], edges[t + 1]];
        const [flo, fhi] = [f(lo), f(hi)];
        if (flo === fhi) {
          need(flo !== T, "해가 무수히 많습니다.");
          continue;
        }
        const k = lo + ((T - flo) * (hi - lo)) / (fhi - flo);
        if (
          k >= lo - 1e-9 &&
          k <= hi + 1e-9 &&
          !sols.some((x) => Math.abs(x - k) < 1e-9)
        )
          sols.push(k);
      }
      need(sols.length >= 1, "해가 없습니다.");
      return res(
        fr(sols.reduce((a, b) => a + b, 0)),
        sols.map((k) => eq("k", fr(k))),
      );
    },
  }),
  spec({
    key: "natural-entries-lattice-count",
    format: "단답형",
    difficulty: "심화중",
    title: "성분이 모두 자연수인 행렬과 정수의 순서쌍의 개수",
    ability: "problem_solving",
    plan: "성분이 모두 자연수라는 조건을 x의 범위로 바꾸고, y의 값마다 어느 쪽 위끝이 작은지 나누어 x의 개수를 더한다.",
    why: "x의 위끝이 둘이라 y의 값에 따라 어느 것이 작은지 나누어야 하고, x의 범위가 비지 않는 y의 범위도 정해야 한다.",
    concepts: [1],
    pre: [SUM_RULE, "m2-02-03-c5"],
    prompt: `두 정수 $x$, $y$에 대하여 행렬 $A=\\begin{pmatrix}@&@\\\\y&@-x\\end{pmatrix}$의 성분이 모두 자연수가 되도록 하는 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [1, 3, 10],
      [2, 4, 15],
      [1, 4, 9],
      [2, 5, 14],
      [1, 2, 12],
    ] as [p: number, k: number, N: number][],
    make(p: number, k: number, N: number) {
      const first = linT([1, -p, 0]);
      const second = linT([-1, k, 0]);
      const rows: [number, number][] = [];
      for (let y = 1; p * y + 1 <= N - 1; y++) {
        const lo = p * y + 1;
        const hi = Math.min(k * y - 1, N - 1);
        if (hi >= lo) rows.push([y, hi - lo + 1]);
      }
      const v = rows.reduce((s, [, c]) => s + c, 0);
      const cut = Math.floor(N / k);
      // x의 범위가 비는 작은 y
      const empty = Array.from({ length: cut }, (_, t) => t + 1).filter(
        (y) => k * y - 1 < p * y + 1,
      );
      const small = rows.filter(([y]) => k * y - 1 <= N - 1);
      const big = rows.filter(([y]) => k * y - 1 > N - 1);
      need(
        small.length >= 2 && big.length >= 2,
        "두 경우가 모두 둘 이상이 아닙니다.",
      );
      const listT = (list: [number, number][]) =>
        list.map(([y, c]) => `$y=${y}$일 때 $${c}$개`).join(", ");
      return {
        branch:
          N % k === 0
            ? "두 위끝이 같아지는 y가 있음"
            : "두 위끝이 같아지는 y가 없음",
        slots: [first, second, N],
        answer: `$${v}$`,
        steps: [
          `성분이 모두 자연수이므로 $y\\geq 1$, $${first}\\geq 1$, $${second}\\geq 1$, $${N}-x\\geq 1$이다.`,
          `이를 $x$에 대하여 정리하면 $${p === 1 ? "" : p}y+1\\leq x$, $x\\leq ${k}y-1$, $x\\leq ${N - 1}$이다.`,
          `$${k}y-1\\leq ${N - 1}$, 곧 $y\\leq ${cut}$이면 $x$는 $${p === 1 ? "" : p}y+1\\leq x\\leq ${k}y-1$인 정수이므로 ${empty
            .map(
              (y) =>
                `$y=${y}$이면 $${p * y + 1}\\leq x\\leq ${k * y - 1}$이라 $x$가 없고, `,
            )
            .join("")}${listT(small)}이다.`,
          `$y\\geq ${cut + 1}$이면 $x$는 $${p === 1 ? "" : p}y+1\\leq x\\leq ${N - 1}$인 정수이고, 이런 $x$가 있으려면 $${p === 1 ? "" : p}y+1\\leq ${N - 1}$이어야 하므로 ${listT(big)}이다.`,
          `따라서 순서쌍의 개수는 $${rows.map(([, c]) => c).join("+")}=${v}$이다.`,
        ],
      };
    },
    check([first, second, N]) {
      const [f, s, M] = [E(first), E(second), int(E(N))];
      let v = 0;
      for (let x = -60; x <= 60; x++)
        for (let y = -60; y <= 60; y++) {
          const a = int(put(put(f, "x", x), "y", y));
          const b = int(put(put(s, "x", x), "y", y));
          if (a >= 1 && b >= 1 && y >= 1 && M - x >= 1) v++;
        }
      need(v > 0, "순서쌍이 없습니다.");
      return res(v);
    },
  }),
  spec({
    key: "symmetric-entry-range-extremes",
    format: "서술형",
    difficulty: "심화중",
    title: "두 성분이 음수가 아닐 때 다른 성분의 최댓값과 최솟값",
    ability: "problem_solving",
    plan: "두 성분이 같다는 조건으로 y를 x의 이차식으로 나타내고, 다른 두 성분이 음수가 아니라는 조건에서 x의 범위를 구해 그 범위에서 최댓값과 최솟값을 찾는다.",
    why: "성분의 조건에서 x의 범위를 따로 얻어야 하고, 그 범위 안의 꼭짓점과 양 끝 가운데 어느 쪽이 최댓값인지 견주어야 한다.",
    concepts: [1, 3],
    pre: [RANGE_EXTREME, QMAX],
    prompt: `두 실수 $x$, $y$에 대하여 행렬 $A=\\begin{pmatrix}x+@&y\\\\x^2@x&@-x\\end{pmatrix}$의 $(1, 2)$ 성분과 $(2, 1)$ 성분이 같고, $(1, 1)$ 성분과 $(2, 2)$ 성분이 모두 음수가 아니다. $y$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $M+m$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, -2, 5],
      [3, 2, 4],
      [2, -4, 5],
      [4, 4, 6],
      [1, -6, 5],
    ] as [p: number, q: number, r: number][],
    make(p: number, q: number, r: number) {
      const f = (x: number) => x * x + q * x;
      const h = -q / 2;
      need(
        Number.isInteger(h) && h > -p && h < r,
        "꼭짓점이 범위 안에 없습니다.",
      );
      const [lo, hi] = [f(-p), f(r)];
      need(lo !== hi, "양 끝의 값이 같습니다.");
      const m = f(h);
      const M = Math.max(lo, hi);
      const v = M + m;
      // 흔한 오류 x+p≥0 → x≥p 를 따라가면 범위가 p≤x≤r 이 된다. 그 범위가 점 하나 이상이고 답이 달라야 한다.
      need(p < r, "잘못 옮긴 범위가 비거나 점 하나입니다.");
      const slipYs = [p, r, ...(h >= p && h <= r ? [h] : [])].map(f);
      need(
        Math.max(...slipYs) + Math.min(...slipYs) !== v,
        "잘못 옮긴 범위로도 같은 답이 나옵니다.",
      );
      const yT = `x^2${q === 0 ? "" : q === 1 ? "+x" : q === -1 ? "-x" : `${sgn(q)}x`}`;
      const sq = `(x${sgn(-h)})^2${sgn(m)}`;
      return {
        branch: lo > hi ? "왼쪽 끝에서 최댓값" : "오른쪽 끝에서 최댓값",
        slots: [p, sgn(q), r],
        answer: `$${v}$`,
        steps: [
          `$(1, 2)$ 성분과 $(2, 1)$ 성분이 같으므로 $y=${yT}=${sq}$이다.`,
          row(
            `$(1, 1)$ 성분과 $(2, 2)$ 성분이 음수가 아니므로 $x+${p}\\geq 0$, $${r}-x\\geq 0$이고, $x$의 값의 범위는 $${-p}\\leq x\\leq ${r}$이다.`,
            `두 성분이 음수가 아니라는 조건 가운데 하나만 써서 $x$의 범위를 한쪽만 구했다.`,
            [
              `수직선에 $x\\geq ${-p}$와 $x\\leq ${r}$을 함께 나타내어 겹치는 부분을 읽어도 같다.`,
              `${-p};${r}`,
            ],
            [`$x+${p}\\geq 0$을 $x\\geq ${p}$로 잘못 옮겼다.`, `${p};${r}`],
            `${-p};${r}`,
          ),
          row(
            `$y=${sq}$에서 $x=${h}$가 범위 안에 있으므로 $x=${h}$일 때 최솟값 $m=${m}$이다. 양 끝에서 $x=${-p}$일 때 $y=${lo}$, $x=${r}$일 때 $y=${hi}$이므로 최댓값은 $M=${M}$이다.`,
            `최솟값과 최댓값 가운데 하나만 바르게 구했다.`,
            [
              `$y=${sq}$에서 $${h}$와의 거리가 더 먼 끝 $x=${lo > hi ? -p : r}$에서 최댓값을 갖는다고 보아도 같다.`,
              `${m};${M}`,
            ],
            [
              `양 끝의 값만 견주어 최솟값을 $${Math.min(lo, hi)}$로 구했다.`,
              `${Math.min(lo, hi)};${M}`,
            ],
            `${m};${M}`,
          ),
          `$x$가 $${-p}\\leq x\\leq ${r}$에서 움직이면 $y$는 최솟값부터 최댓값까지의 모든 값을 가지므로 위의 값이 실제로 최댓값과 최솟값이다.`,
          `따라서 $M+m=${M}+${wrap(m)}=${v}$이다.`,
        ],
      };
    },
    check([p, q, r]) {
      const [P, R] = [int(E(p)), int(E(r))];
      const g = E(`x^2${q}x`);
      need(-P < R, "범위가 비었습니다.");
      // 범위 [−P, R]에서 이차식의 최댓값과 최솟값 — 꼭짓점과 양 끝
      const Qn = num(coef(g, "x", 1));
      const f = (x: number) => x * x + Qn * x;
      const cand = [-P, R];
      const h = -Qn / 2;
      if (h >= -P && h <= R) cand.push(h);
      const ys = cand.map(f);
      const [M, m] = [Math.max(...ys), Math.min(...ys)];
      return res(
        fr(M + m),
        [eq("", -P), eq("", R)],
        [eq("m", fr(m)), eq("M", fr(M)), eq("y", fr(f(-P))), eq("y", fr(f(R)))],
      );
    },
  }),
  spec({
    key: "transposed-table-count",
    format: "서술형",
    difficulty: "심화중",
    title: "학생 수를 나타낸 행렬의 합의 조건과 순서쌍의 개수",
    ability: "problem_solving",
    plan: "행렬이 같다는 조건으로 나머지 성분을 한 문자로 나타내고, 자연수 조건과 부등식에서 그 문자의 범위를 모두 모아 센다.",
    why: "아래끝과 위끝이 여러 조건에서 나와 가장 강한 것을 골라야 하고, 등호가 없는 부등식을 정수의 범위로 바꾸어야 한다.",
    concepts: [3, 4],
    pre: [SYSTEM, "m2-02-03-c5"],
    prompt: `두 반 A, B의 학생 가운데 두 동아리 P, Q에 가입한 학생 수를 반을 행, 동아리를 열로 하여 나타낸 행렬이 $X=\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$이다. 행렬 $\\begin{pmatrix}a+b&c+d&a+c\\end{pmatrix}$가 행렬 $\\begin{pmatrix}@&@&@\\end{pmatrix}$와 같고, B반에서 P에 가입한 학생 수가 Q에 가입한 학생 수보다 많다. $a$, $b$, $c$, $d$가 모두 자연수일 때, 순서쌍 $(a, b, c, d)$의 개수를 구하고, 그 과정을 서술하시오. (단, 반은 A, B의 차례로, 동아리는 P, Q의 차례로 센다.)`,
    args: [
      [15, 9, 14],
      [14, 17, 20],
      [20, 12, 19],
      [30, 13, 22],
      [25, 16, 26],
    ] as [s: number, r: number, P: number][],
    make(s: number, r: number, P: number) {
      // b=s−a, c=P−a, d=r−P+a. c>d ⇔ 2a<2P−r
      const L = Math.max(1, P - r + 1);
      const top = Math.ceil(P - r / 2) - 1;
      const U = Math.min(s - 1, P - 1, top);
      need(P - r + 1 > 1, "d가 자연수라는 조건이 쓰이지 않습니다.");
      need(top < Math.min(s - 1, P - 1), "c>d라는 조건이 쓰이지 않습니다.");
      need(U >= L + 1, "a가 둘 이상이 아닙니다.");
      const v = U - L + 1;
      const half = r % 2 === 0 ? `${P - r / 2}` : `${frT(P - r / 2)}`;
      return {
        branch:
          r % 2 === 0 ? "부등식의 끝이 정수" : "부등식의 끝이 정수가 아님",
        slots: [s, r, P],
        answer: `$${v}$`,
        steps: [
          `두 행렬이 같으므로 $a+b=${s}$, $c+d=${r}$, $a+c=${P}$이다. 조건에서 $c>d$이다.`,
          row(
            `$b=${s}-a$, $c=${P}-a$이고, $d=${r}-c=${r}-(${P}-a)=a${sgn(r - P)}$이다.`,
            `$b$, $c$, $d$ 가운데 일부만 $a$로 바르게 나타냈다.`,
            [
              `$b+d=(a+b)+(c+d)-(a+c)=${s + r - P}$를 이용해 $d=${s + r - P}-b=a${sgn(r - P)}$로 구해도 된다.`,
              `${r - P}`,
            ],
            [
              `$d=${r}-c$에 $c=${P}-a$를 넣고 괄호를 풀 때 $a$의 부호를 바꾸지 않아 $d=${r - P}-a$로 썼다.`,
              `${-(r - P)}`,
            ],
            `${r - P}`,
          ),
          row(
            `$a\\geq 1$, $b=${s}-a\\geq 1$, $c=${P}-a\\geq 1$, $d=a${sgn(r - P)}\\geq 1$에서 $${L}\\leq a\\leq ${Math.min(s - 1, P - 1)}$이고, $c>d$에서 $${P}-a>a${sgn(r - P)}$, 곧 $a<${half}$이다. 두 범위를 함께 만족시키는 정수 $a$는 $${L}\\leq a\\leq ${U}$이다.`,
            `$a$의 아래끝과 위끝 가운데 하나만 바르게 구했다.`,
            [
              `$a$에 $1$부터 차례로 수를 넣어 $b$, $c$, $d$가 자연수이고 $c>d$인지 확인해도 $a$는 $${L}$부터 $${U}$까지이다.`,
              `${L};${U}`,
            ],
            [
              `$d=a${sgn(r - P)}\\geq 1$을 빠뜨려 아래끝을 $1$로 잡았다.`,
              `1;${U}`,
            ],
            `${L};${U}`,
          ),
          `$a$가 정해지면 $b$, $c$, $d$가 하나로 정해지므로 순서쌍의 개수는 $a$의 개수와 같다.`,
          `따라서 순서쌍 $(a, b, c, d)$의 개수는 $${U}-${L}+1=${v}$이다.`,
        ],
      };
    },
    check([s, r, P]) {
      const [S, R, PP] = [int(E(s)), int(E(r)), int(E(P))];
      let v = 0;
      const as: number[] = [];
      for (let a = 1; a <= 80; a++)
        for (let b = 1; b <= 80; b++)
          for (let c = 1; c <= 80; c++)
            for (let d = 1; d < c; d++)
              if (a + b === S && c + d === R && a + c === PP) {
                v++;
                as.push(a);
              }
      need(v > 0, "순서쌍이 없습니다.");
      return res(
        v,
        [
          eq("d", E(`a${R - PP >= 0 ? "+" : ""}${R - PP}`)),
          eq("b", E(`${S}-a`)),
        ],
        [eq("", Math.min(...as)), eq("", Math.max(...as))],
      );
    },
  }),
] as const;

/** 상수인 식의 값 */
function num(s: Sum) {
  const v = val(s);
  return Number(v.n) / Number(v.d);
}
