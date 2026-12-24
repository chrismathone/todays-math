/**
 * HC10201 복소수 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 칸마다 하나씩 둔다. 공개 유형을 하나만 늘린 칸(기본 객관식 · 심화중 객관식 ·
 * 심화상 객관식)은 둘을 둔다. `args`는 비우고 `more`로 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를 적는다.
 * 이 차시의 도구(복소수의 뜻, 실수부분과 허수부분, 실수 · 허수 · 순허수, 서로 같을 조건)와 중학교의 식 · 방정식 · 일차부등식만
 * 쓴다. 복소수끼리의 사칙연산과 켤레복소수, 판별식, 이차부등식은 쓰지 않는다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다:
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되도록 값을 함께 적고, `audit`이 같은 잘못을 따로 계산해 견준다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다.
 * - 부분 점수는 «덜 된 상태»이다. 대안(만점)과 같은 답안에 걸리지 않는다.
 * - 두 갈래의 글은 따로 쓴다. 한 갈래에서만 참인 문장을 다른 갈래에 붙이지 않는다.
 * - `twin`은 답에 쓰이는 값만으로 적고, 부호를 바꾼 것 · 평행이동 · 묻는 값만 다른 것을 같은 열쇠로 본다.
 */
import {
  E,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times,
  total,
  power,
  type Sum,
} from "../../check";
import { echoes } from "../../more";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { list } from "../kit";
import { at, bothRoots, parts, roots, show } from "./check";
import { cnum, either, elim, factored, quad } from "./kit";
import { bySeat, eul, evenly, fits, least, lin2, pairUp } from "./xkit";

const LINEAR = "m1-03-06-c5";
const VALUE = "m1-03-01-c4";
const SYSTEM = "m2-03-02-c3";
const FACTOR = "m3-02-02-c7";
const SOLVE2 = "m3-03-01-c5";
const SQUARE = "m3-02-02-c5";
const INEQUALITY = "m2-02-03-c1";
const ABS = "m1-02-02-c4";
const DIVISOR = "m1-01-02-c5";
const K = P.v("k");
const X = P.v("x");
const Y = P.v("y");
const A = P.v("a");
const B = P.v("b");
const isInt = (v: number) => Number.isInteger(v) && Number.isFinite(v);
/**
 * 오답을 정답의 위아래로 나누어 조건마다 정답 자리를 돌린다(`aim` · `seat`). 오답이 한쪽에만 있으면 정답 번호가 한곳에
 * 몰린다(①이나 ⑤). `test`의 «가까운 넷»도 이렇게 고른 넷으로 잰다.
 */
const placed = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): Wrong[] => [
  ...(evenly(
    {
      branch: "",
      slots: [],
      answer: `$${answer}$`,
      steps: [],
      wrong: [...wrong],
    } as HighCase,
    args,
  ).wrong ?? []),
];
/** 정수 답이 발문의 수로 보이는가(`pickMore`가 버리는 것을 `test`에서 미리 걸러 공급을 보이게 한다) */
const shows = (answer: number, ...slots: readonly (string | number)[]) =>
  echoes(`$${answer}$`, slots.join(" "));
/** 오답 가운데 정수인 것만 남긴다(정수가 아닌 값은 보기에 «2.5»로 찍힌다). */
const ints = (wrong: readonly Wrong[]): Wrong[] =>
  wrong.filter(([v]) => isInt(Number(v)));
/** 앞의 서로 다른 네 오답이 정답과 다르고, 보기 다섯이 가까이 모여 있는가(동떨어진 보기는 풀지 않고 지울 수 있다) */
function fourNear(answer: number, wrong: readonly Wrong[], gap = 12): boolean {
  const vs = [answer];
  for (const [v] of wrong) {
    const k = Number(v);
    if (!vs.includes(k)) vs.push(k);
    if (vs.length === 5) break;
  }
  return (
    vs.length === 5 &&
    vs.every(
      (x, i) =>
        Math.min(...vs.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <=
        gap,
    )
  );
}
/** 분수의 글. 정수이면 정수로 쓴다. */
function ftex(num: number, den: number): string {
  if (den < 0) [num, den] = [-num, -den];
  const g = gcdOf(Math.abs(num), den);
  const [a, b] = [num / g, den / g];
  if (b === 1) return `${a}`;
  return `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
}
const gcdOf = (a: number, b: number): number => (b ? gcdOf(b, a % b) : a);
/** 정수 x, y를 모두 넣어 센다(검산과 감사에서 쓴다). */
const pairsIn = (
  lo: number,
  hi: number,
  ok: (x: number, y: number) => boolean,
) =>
  range(lo, hi).flatMap((x) =>
    range(lo, hi)
      .filter((y) => ok(x, y))
      .map((y) => [x, y] as [number, number]),
  );
/** 두 문자의 식에 정수 x, y를 넣은 값 */
const at2 = (f: Sum, x: number, y: number) => int(put(put(f, "x", x), "y", y));
const pt = ([x, y]: readonly [number, number]) => `$(${x}, ${y})$`;

/* ── 1. 기본 · 객관식 ── */
type PartsEqual = [form: number, p: number, a: number, q: number, b: number];
const peK = ([form, p, a, q, b]: PartsEqual) =>
  form ? -(a + b) / (p + q) : (b - a) / (p - q);
const peWrong = (s: PartsEqual): Wrong[] => {
  const [form, p, a, q, b] = s;
  const k = peK(s);
  // «상수항을 옮길 때 부호를 바꾸지 않았다»는 어느 식에서 옮겼는지에 따라 값이 달라진다. 모은 식을 밝힌다(1~29).
  const gathered = form
    ? K.times(p + q).plus(a + b).tex
    : K.times(p - q).plus(a - b).tex;
  const moved: Wrong = [
    -k,
    `식을 $${gathered}=0$으로 모은 뒤 상수항을 우변으로 옮길 때 부호를 바꾸지 않았다.`,
  ];
  return form
    ? [
        moved,
        [
          (b - a) / (p - q),
          "두 부분의 합이 $0$인 것을 두 부분이 같은 것으로 보았다.",
        ],
        [
          -(a + b) / (p - q),
          `$k$의 계수를 더할 때 허수부분의 계수 $${q}$를 빼었다.`,
        ],
        [p * k + a, "$k$의 값 대신 그때의 실수부분을 답했다."],
      ]
    : [
        moved,
        [
          (b - a) / (p + q),
          `허수부분의 $k$의 항을 좌변으로 옮길 때 부호를 바꾸지 않아 $${K.times(p + q).tex}=${b - a}$로 보았다.`,
        ],
        [
          -(a + b) / (p + q),
          "두 부분이 같은 것을 두 부분의 합이 $0$인 것으로 보았다.",
        ],
        [p * k + a, "$k$의 값 대신 그때의 실수부분을 답했다."],
      ];
};

/* ── 2. 기본 · 객관식 ── */
type SameReal = [
  p: number,
  a: number,
  r: number,
  c: number,
  q: number,
  b: number,
  s: number,
  d: number,
];
const srK = ([p, a, , , q, b]: SameReal) => (b - a) / (p - q);
const srWrong = (t: SameReal): Wrong[] => {
  const [p, a, r, c, q, b, s, d] = t;
  const k = srK(t);
  const k2 = (d - c) / (r - s);
  return [
    [
      (r + s) * k2 + c + d,
      `실수부분 대신 허수부분이 서로 같다고 놓아 $k=${ftex(d - c, r - s)}$로 구했다.`,
    ],
    [
      -(r + s) * k + c + d,
      `실수부분이 같다는 식을 $${K.times(p - q).plus(a - b).tex}=0$으로 모은 뒤 상수항을 옮길 때 부호를 바꾸지 않아 $k=${-k}$로 구했다.`,
    ],
    [(p + q) * k + a + b, "허수부분 대신 두 실수부분의 합을 구했다."],
    [r * k + c, "$z_2$의 허수부분을 더하지 않고 $z_1$의 허수부분만 구했다."],
    [s * k + d, "$z_1$의 허수부분을 더하지 않고 $z_2$의 허수부분만 구했다."],
  ];
};

/* ── 5. 응용 · 객관식 ── */
type SignCount = [form: number, p: number, a: number, q: number, b: number];
/** 정수 k 가운데 조건을 만족하는 것. 범위의 끝까지 만족하면(끝없이 많으면) null */
function listK(ok: (k: number) => boolean): number[] | null {
  if (ok(-200) || ok(200)) return null;
  return range(-199, 199).filter(ok);
}
const sumOf = (ks: readonly number[]) => ks.reduce((t, k) => t + k, 0);
const scSigns = (form: number) => (form ? [-1, -1] : [1, -1]);
const scKs = ([form, p, a, q, b]: SignCount) => {
  const [s1, s2] = scSigns(form);
  return listK((k) => s1 * (p * k + a) > 0 && s2 * (q * k + b) > 0);
};
function scWrong(t: SignCount): Wrong[] {
  const [form, p, a, q, b] = t;
  const [s1, s2] = scSigns(form);
  const ks = scKs(t) ?? [];
  const S = sumOf(ks);
  const [e1, e2] = [-a / p, -b / q];
  const out: Wrong[] = [];
  // 부호를 바꾸지 않은 잘못: k의 계수가 음수인 부등식에서도 k와 경계를 그대로 견준다.
  if (p < 0 || q < 0) {
    const raw = (c: number, d: number, s: number) => (k: number) =>
      c > 0 ? s * (c * k + d) > 0 : s > 0 ? k > -d / c : k < -d / c;
    const w = listK((k) => raw(p, a, s1)(k) && raw(q, b, s2)(k));
    if (w && w.length)
      out.push([
        sumOf(w),
        "$k$의 계수가 음수인 부등식의 양변을 그 계수로 나눌 때 부등호의 방향을 바꾸지 않았다.",
      ]);
  }
  out.push([S + e1, `실수부분이 $0$이 되는 $k=${e1}$도 넣었다.`]);
  out.push([S + e2, `허수부분이 $0$이 되는 $k=${e2}$도 넣었다.`]);
  out.push([
    ks[0] + ks[ks.length - 1],
    "범위에서 가장 작은 정수와 가장 큰 정수만 더했다.",
  ]);
  out.push([S + e1 + e2, "두 부분이 $0$이 되는 $k$를 모두 넣었다."]);
  out.push([
    S - ks[0] - ks[ks.length - 1],
    `범위의 양 끝에 붙은 정수 $${ks[0]}$, $${ks[ks.length - 1]}$까지 뺐다.`,
  ]);
  return out;
}

/* ── 8. 심화하 · 객관식 ── */
type Square2 = [p: number, q: number, c: number, d: number];
/** x-py=e, x+qy=d의 해 */
const sq2 = (p: number, q: number, e: number, d: number) => {
  const y = (d - e) / (p + q);
  return [d - q * y, y] as const;
};
const sqSolutions = ([p, q, c, d]: Square2) => [
  sq2(p, q, c, d),
  sq2(p, q, -c, d),
];
function sqWrong(s: Square2): Wrong[] {
  const [p, q, c, d] = s;
  const [[x1, y1], [x2, y2]] = sqSolutions(s);
  const L = X.minus(Y.times(p)).tex;
  const out: Wrong[] = [
    [x1 * y1, `$${L}=${c}$인 경우만 생각하였다.`],
    [x2 * y2, `$${L}=${-c}$인 경우만 생각하였다.`],
    [
      x1 * y2 + x2 * y1,
      "두 경우의 $x$의 값과 $y$의 값을 서로 엇갈리게 짝지어 곱한 뒤 더하였다.",
    ],
    [
      (x1 + x2) * (y1 + y2),
      "두 경우의 $x$의 값의 합과 $y$의 값의 합을 곱하였다.",
    ],
  ];
  if (q !== p) {
    // 실수부분을 (x+py)²으로 본 잘못: x+py=±c, x+qy=d
    const w = [c, -c].map((e) => {
      const y = (d - e) / (q - p);
      return (d - q * y) * y;
    });
    out.push([
      w[0] + w[1],
      `실수부분을 $(${X.plus(Y.times(p)).tex})^2$으로 보았다.`,
    ]);
  }
  const w2 = [c * c, -c * c].map((e) => {
    const [x, y] = sq2(p, q, e, d);
    return x * y;
  });
  out.push([
    w2[0] + w2[1],
    `$(${L})^2=${c * c}$에서 $${L}=${c * c}$ 또는 $${L}=${-c * c}$로 보았다.`,
  ]);
  return ints(out);
}

/* ── 10. 심화하 · 서술형 ── */
type AbsCase = [p: number, q: number, A0: number, B0: number];
type Case = {
  sx: number;
  sy: number;
  x: [number, number];
  y: [number, number];
  ok: boolean;
};
/** 네 경우의 연립방정식 sx·x+py=A, qx+sy·y=B의 해(분수는 [분자, 분모])와 부호 조건 */
function absCases([p, q, A0, B0]: AbsCase): Case[] | null {
  const out: Case[] = [];
  for (const [sx, sy] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    const det = sx * sy - p * q;
    if (!det) return null;
    const xn = A0 * sy - p * B0;
    const yn = sx * B0 - q * A0;
    const [x, y] = [xn / det, yn / det];
    const ok = (sx > 0 ? x >= 0 : x < 0) && (sy > 0 ? y >= 0 : y < 0);
    out.push({ sx, sy, x: [xn, det], y: [yn, det], ok });
  }
  return out;
}
const range4 = (sx: number, sy: number) =>
  `$x${sx > 0 ? "\\ge" : "<"} 0$, $y${sy > 0 ? "\\ge" : "<"} 0$`;

/* ── 11. 심화중 · 객관식 ── */
type Grid = [N: number, p: number, s: number];
const gridCounts = ([N, p, s]: Grid) => {
  const R = range(1, N).filter((y) => p * y <= N).length;
  const I = range(1, N).filter((x) => s - x >= 1 && s - x <= N).length;
  const both = range(1, N).filter((y) => p * y <= N && p * y + y === s).length;
  return { T: N * N, R, I, both, answer: N * N - R - I + both };
};
function gridWrong(g: Grid): Wrong[] {
  const [N, p, s] = g;
  const { T, R, I, both } = gridCounts(g);
  const out: Wrong[] = [];
  if (both)
    out.push([
      T - R - I,
      "실수부분과 허수부분이 모두 $0$인 순서쌍을 두 번 뺐다.",
    ]);
  out.push([T - I, "실수인 것만 빼고 순허수인 것은 빼지 않았다."]);
  out.push([T - (R - both), "순허수인 것만 빼고 실수인 것은 빼지 않았다."]);
  if (s - 1 > I)
    out.push([
      T - R - (s - 1) + both,
      `$x+y=${s}$인 순서쌍을 셀 때 $${N}$ 이하라는 조건을 보지 않고 $${s - 1}$개로 셌다.`,
    ]);
  if (p > 1)
    out.push([
      T - N - I + both,
      `$x=${p}y$인 순서쌍을 셀 때 $y$의 범위를 보지 않고 $${N}$개로 셌다.`,
    ]);
  if (both)
    out.push([
      T - R - I + 2 * both,
      "두 부분이 모두 $0$인 수 $0$을 실수도 순허수도 아닌 수로 보았다.",
    ]);
  out.push([R + I - both, "실수이거나 순허수인 순서쌍의 개수를 구했다."]);
  return out;
}

/* ── 15. 심화상 · 객관식 ── */
type Lattice = [form: number, N: number, c: number];
const latticeSets = ([, N, c]: Lattice) => {
  const r = Math.ceil(Math.sqrt(N)) + Math.abs(c) + 1;
  const circle = pairsIn(-r, r, (x, y) => x * x + y * y === N);
  const hyper = pairsIn(-r, r, (x, y) => x * y === c);
  return { circle, hyper };
};
const latticeAnswer = (t: Lattice) => {
  const { circle, hyper } = latticeSets(t);
  const has = (list: [number, number][], [x, y]: [number, number]) =>
    list.some(([u, v]) => u === x && v === y);
  return t[0]
    ? hyper.filter((q) => !has(circle, q))
    : circle.filter((q) => !has(hyper, q));
};
function latticeWrong(t: Lattice): Wrong[] {
  const { circle, hyper } = latticeSets(t);
  const ans = latticeAnswer(t);
  const unordered = new Set(
    ans.map(([x, y]) => `${Math.min(x, y)},${Math.max(x, y)}`),
  ).size;
  const cut = (t[0] ? hyper : circle).length - ans.length;
  const other = (t[0] ? circle : hyper).length - cut;
  const out: Wrong[] = t[0]
    ? [
        [hyper.length, `$x^2+y^2=${t[1]}$인 순서쌍을 빼지 않았다.`],
        [other, "$0$이 아닌 실수의 조건과 순허수의 조건을 바꾸어 보았다."],
      ]
    : [
        [circle.length, `$xy=${t[2]}$인 순서쌍을 빼지 않았다.`],
        [other, "순허수의 조건과 $0$이 아닌 실수의 조건을 바꾸어 보았다."],
      ];
  // 정답보다 큰 오답이 «빼지 않음» 하나뿐이면 정답이 ③ · ④에만 놓인다(열 문항 가운데 ④ 여섯).
  out.push([ans.length + 2 * cut, "빼야 할 순서쌍의 개수를 빼지 않고 더했다."]);
  out.push([unordered, "$x$, $y$의 값을 맞바꾼 순서쌍을 같은 것으로 보았다."]);
  out.push([
    ans.filter(([x, y]) => x > 0 && y > 0).length,
    "$x$, $y$가 모두 자연수인 것만 세었다.",
  ]);
  if (!t[0])
    out.push([
      ans.filter(([x, y]) => x && y).length,
      "$x$나 $y$가 $0$인 순서쌍을 빠뜨렸다.",
    ]);
  return out;
}

/* ── 16. 심화상 · 객관식 ── */
type Negative = [p: number, q: number, r: number, s: number];
const negSets = ([p, q, r, s]: Negative) => {
  const inside = range(Math.max(1, p + 1), q - 1);
  const drop = inside.filter((v) => v === r || v === s);
  return { inside, drop, keep: inside.filter((v) => v !== r && v !== s) };
};
function negWrong(t: Negative): Wrong[] {
  const [p, q, r, s] = t;
  const { inside, drop, keep } = negSets(t);
  const S = sumOf(keep);
  const out: Wrong[] = [
    [
      sumOf(inside),
      `허수부분이 $0$이 되는 ${list(drop)}${eul(drop[drop.length - 1])} 빼지 않았다.`,
    ],
  ];
  const ends = [p, q].filter((v) => v >= 1 && v !== r && v !== s);
  if (ends.length)
    out.push([
      S + sumOf(ends),
      `실수부분이 $0$이 되는 ${list(ends)}도 넣었다.`,
    ]);
  if (drop.length === 2) {
    out.push([
      S + drop[0],
      `허수부분이 $0$이 되는 두 값 가운데 $${drop[1]}$만 뺐다.`,
    ]);
    out.push([
      S + drop[1],
      `허수부분이 $0$이 되는 두 값 가운데 $${drop[0]}$만 뺐다.`,
    ]);
  }
  if (p + 1 <= 0) {
    const neg = range(p + 1, 0).filter((v) => v !== r && v !== s);
    if (sumOf(neg))
      out.push([S + sumOf(neg), "자연수가 아닌 정수 $n$도 더했다."]);
  }
  const edge = [keep[0], keep[keep.length - 1]].filter(
    (v, i, l) => l.indexOf(v) === i && (v === p + 1 || v === q - 1),
  );
  if (edge.length && keep.length > edge.length)
    out.push([
      S - sumOf(edge),
      `$${p}<n<${q}$의 끝에 붙은 정수 ${list(edge)}까지 범위에서 뺐다.`,
    ]);
  out.push([sumOf(drop), "실수부분이 음수인 실수가 되는 $n$을 더했다."]);
  return out;
}

/* ── 17. 심화상 · 단답형 ── */
type Self = [p: number, s: number, b1: number, b2: number];
/** 실수부분의 식 b²+qb+pa+r의 q, r */
const selfQR = ([p, s, b1, b2]: Self) => {
  const m = 1 - p;
  return { q: -(b1 + b2) + m, r: b1 * b2 - m * s };
};
const selfReal = (t: Self) => {
  const { q, r } = selfQR(t);
  return B.pow(2)
    .plus(B.times(q))
    .plus(A.times(t[0]))
    .plus(r)
    .print(["b", "a"]);
};

/* ── 18. 심화상 · 서술형 ── */
type Diff = [k: number, m: number];
const diffPairs = (k: number) =>
  range(-Math.abs(k), Math.abs(k))
    .filter((d) => d && k % d === 0 && (d + k / d) % 2 === 0)
    .map((d) => [(d + k / d) / 2, (d - k / d) / 2] as [number, number]);

export const x01Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 실수부분이나 허수부분을 0과 견주지 않고 두 부분끼리 견준다(같음 · 합이 0). 공개한 기본 객관식은 두 부분을
   * 읽어 식의 값을 구하는 것(read-parts)과 수를 종류별로 세는 것(count-kinds)이다. */
  spec<PartsEqual>({
    key: "parts-equal-k",
    format: "객관식",
    difficulty: "기본",
    title: "두 부분 사이의 관계로 정하는 문자의 값",
    ability: "calculation",
    plan: "실수부분과 허수부분을 읽어 두 부분 사이의 관계를 일차방정식으로 세운다.",
    why: "두 부분을 0과 견주는 것이 아니라 두 부분끼리 견주는 식을 세워야 한다.",
    concepts: [1, 3],
    pre: [LINEAR, VALUE],
    prompt: [
      "실수 $k$에 대하여 복소수 $(@)+(@)i$의 실수부분과 허수부분이 서로 같을 때, $k$의 값은?",
      "실수 $k$에 대하여 복소수 $(@)+(@)i$의 실수부분과 허수부분의 합이 $0$일 때, $k$의 값은?",
    ],
    args: [],
    more: {
      domain:
        "실수부분 pk+a, 허수부분 qk+b에서 p, q는 절댓값 1~4(|p|≠|q|), a, b는 절댓값 1~9",
      when: "k가 0이면 상수항의 부호를 바꾼 잘못이 정답과 같아 뺀다. 오답 넷이 모두 정수이고 서로 다를 때만 둔다.",
      branch: "두 부분이 같음 / 두 부분의 합이 0",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(4), nonzero(9), nonzero(4), nonzero(9)).filter(
            ([, p, , q]) => Math.abs(p) !== Math.abs(q),
          ) as PartsEqual[],
          "parts-equal-k",
        ),
      test(...s) {
        const k = peK(s);
        if (!isInt(k) || !k) return "k가 정수가 아니거나 0";
        const w = peWrong(s);
        if (w.some(([v]) => !isInt(Number(v)))) return "오답이 정수가 아님";
        if (!fourNear(k, w)) return "오답이 넷이 아님";
        return false;
      },
      count: 4,
      // k를 -k로 바꾼 것(p, q의 부호를 함께 바꿈)과 계수만 다르고 k와 두 부분의 값이 같은 것은 같은 문항이다.
      twin: (form, p, a, _q, _b) => {
        const k = peK([form, p, a, _q, _b]);
        return `${form}|${Math.abs(k)}|${Math.abs(p * k + a)}`;
      },
      audit(form, p, a, q, b) {
        // 잘못한 식을 문자 k의 방정식으로 따로 세워 푼다.
        const f = K.times(p).plus(a).tex;
        const g = K.times(q).plus(b).tex;
        const k1 = (e: Sum) => int(rat(only(solve([e], ["k"]))));
        const k = k1(form ? plus(E(f), E(g)) : minus(E(f), E(g)));
        const w = peWrong([form, p, a, q, b]);
        const want = form
          ? [
              // 상수항의 부호를 바꾸지 않음: (p+q)k-(a+b)=0
              k1(minus(plus(E(f), E(g)), n(2 * (a + b)))),
              k1(minus(E(f), E(g))),
              // 허수부분의 k의 계수를 뺌: (p-q)k+(a+b)=0
              k1(plus(minus(E(f), scale(E("k"), q)), n(b))),
              at(E(f), "k", k),
            ]
          : [
              // 상수항의 부호를 바꾸지 않음: (p-q)k-(a-b)=0
              k1(minus(minus(E(f), E(g)), n(2 * (a - b)))),
              // k의 항의 부호를 바꾸지 않음: (p+q)k+(a-b)=0
              k1(plus(minus(E(f), E(g)), scale(E("k"), 2 * q))),
              k1(plus(E(f), E(g))),
              at(E(f), "k", k),
            ];
        return (
          w.some(([v], i) => Number(v) !== want[i]) &&
          `오답이 다시 푼 값과 다름 ${w.map(([v]) => v)} / ${want}`
        );
      },
    },
    make(form, p, a, q, b) {
      const k = peK([form, p, a, q, b]);
      const [f, g] = [K.times(p).plus(a).tex, K.times(q).plus(b).tex];
      return {
        branch: form ? "두 부분의 합이 0" : "두 부분이 같음",
        form,
        slots: [f, g],
        answer: `$${k}$`,
        steps: form
          ? [
              `실수부분은 $${f}$, 허수부분은 $${g}$이다.`,
              `두 부분의 합이 $0$이므로 $(${f})+(${g})=0$, 곧 $${K.times(p + q).plus(a + b).tex}=0$이다.`,
              `따라서 $k=${k}$이다.`,
            ]
          : [
              `실수부분은 $${f}$, 허수부분은 $${g}$이다.`,
              `두 부분이 같으므로 $${f}=${g}$이고, 정리하면 $${K.times(p - q).tex}=${b - a}$이다.`,
              `따라서 $k=${k}$이다.`,
            ],
        wrong: peWrong([form, p, a, q, b]),
      };
    },
    check([f, g], form) {
      const k = int(
        rat(only(solve([form ? plus(E(f), E(g)) : minus(E(f), E(g))], ["k"]))),
      );
      return res(k, eq("k", k));
    },
  }),

  /* ── 기본 · 객관식 ──
   * 새로운 것: 두 복소수의 한 부분끼리만 같다는 조건이다(두 수가 서로 같은 것이 아니다). 같다고 놓는 부분과 값을 구하는
   * 부분이 다르다. */
  spec<SameReal>({
    key: "two-numbers-same-real-part",
    format: "객관식",
    difficulty: "기본",
    title: "실수부분이 같은 두 복소수의 허수부분",
    ability: "calculation",
    plan: "두 수의 실수부분만 같다고 놓아 k를 구하고, 그 값으로 두 허수부분을 구해 더한다.",
    why: "두 수가 서로 같은 것이 아니므로 실수부분끼리만 견주고 허수부분은 그 값으로 계산해야 한다.",
    concepts: [1],
    pre: [LINEAR, VALUE],
    prompt:
      "실수 $k$에 대하여 두 복소수 $z_1=(@)+(@)i$, $z_2=(@)+(@)i$의 실수부분이 서로 같을 때, $z_1$의 허수부분과 $z_2$의 허수부분의 합은?",
    args: [],
    more: {
      domain:
        "z₁=(pk+a)+(rk+c)i, z₂=(qk+b)+(sk+d)i에서 p, q는 -2~3(0과 같은 값 제외), r, s는 ±1, ±2, a, b, c, d는 절댓값 1~6",
      when: "실수부분의 k가 정수이고, 허수부분을 같다고 놓은 잘못의 k도 정수일 때만 둔다.",
      branch: "k가 양수 / k가 음수",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        pairUp(
          spread(
            grid([1, 2, 3, -1, -2], nonzero(6), [1, 2, -1, -2], nonzero(6)),
            "two-numbers-same-real-part-1",
          ),
          spread(
            grid([1, 2, 3, -1, -2], nonzero(6), [1, 2, -1, -2], nonzero(6)),
            "two-numbers-same-real-part-2",
          ),
        )
          .map(
            ([[p, a, r, c], [q, b, s, d]]) =>
              [p, a, r, c, q, b, s, d] as SameReal,
          )
          .filter(([p, , r, , q, , s]) => p !== q && r !== s),
      test(...t) {
        const k = srK(t);
        if (!isInt(k) || !k) return "k가 정수가 아니거나 0";
        const [, , r, c, , , s, d] = t;
        const w = srWrong(t);
        if (w.some(([v]) => !isInt(Number(v)))) return "오답이 정수가 아님";
        if (!fourNear((r + s) * k + c + d, w)) return "오답이 넷이 아님";
        return false;
      },
      // 갈래(k의 부호)는 답을 구한 뒤에야 아는 결과여서 풀이의 판단이 하나다(검토 11 ~ 16). 판단이 같은 묶음은 다섯까지인데,
      // 갈래 둘에 갈래마다 절반이면 다섯은 고를 수 없어 넷으로 둔다.
      count: 4,
      // k와 두 허수부분의 값(차례를 잊음)이 같으면 같은 문항이다. k를 -k로 바꾼 것도 같다.
      twin: (...t) => {
        const k = srK(t);
        const [, , r, c, , , s, d] = t;
        return `${Math.abs(k)}|${[r * k + c, s * k + d].sort((u, v) => u - v)}`;
      },
      audit(...t) {
        // 오답의 값을 k에 대한 식을 다시 세워 구한다.
        const [p, a, r, c, q, b, s, d] = t;
        const f = (u: number, v: number) => E(K.times(u).plus(v).tex);
        const solveK = (e: Sum) => only(solve([e], ["k"]));
        const k = int(rat(solveK(minus(f(p, a), f(q, b)))));
        const k2 = rat(solveK(minus(f(r, c), f(s, d))));
        const sum = plus(f(r, c), f(s, d));
        const want = [
          int(put(sum, "k", k2)),
          at(sum, "k", -k),
          at(plus(f(p, a), f(q, b)), "k", k),
          at(f(r, c), "k", k),
          at(f(s, d), "k", k),
        ];
        const w = srWrong(t);
        return (
          w.some(([v], i) => Number(v) !== want[i]) &&
          `오답이 다시 구한 값과 다름 ${w.map(([v]) => v)} / ${want}`
        );
      },
    },
    make(p, a, r, c, q, b, s, d) {
      const k = srK([p, a, r, c, q, b, s, d]);
      const [f1, g1, f2, g2] = [
        K.times(p).plus(a).tex,
        K.times(r).plus(c).tex,
        K.times(q).plus(b).tex,
        K.times(s).plus(d).tex,
      ];
      const [u, v] = [r * k + c, s * k + d];
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [f1, g1, f2, g2],
        answer: `$${u + v}$`,
        steps: [
          p - q === 1
            ? `두 실수부분이 같으므로 $${f1}=${f2}$이고, 정리하면 $k=${k}$이다.`
            : `두 실수부분이 같으므로 $${f1}=${f2}$이고, 정리하면 $${K.times(p - q).tex}=${b - a}$에서 $k=${k}$이다.`,
          `이때 $z_1$의 허수부분은 $${u}$, $z_2$의 허수부분은 $${v}$이다.`,
          `따라서 두 허수부분의 합은 $${u}+${wrap(v)}=${u + v}$이다.`,
        ],
        wrong: srWrong([p, a, r, c, q, b, s, d]),
      };
    },
    check([f1, g1, f2, g2]) {
      const k = int(rat(only(solve([minus(E(f1), E(f2))], ["k"]))));
      return res(at(plus(E(g1), E(g2)), "k", k), eq("k", k));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 미지수가 k 하나인데 서로 같을 조건이 두 식을 준다. 실수부분의 이차방정식이 두 값을 내고, 허수부분의 조건이
   * 그 가운데 하나를 고른다. 공개한 기본 단답형은 두 미지수를 한 부분씩 구하는 것과 실수가 될 때의 값이다. */
  spec<[number, number, number, number]>({
    key: "one-letter-two-parts",
    format: "단답형",
    difficulty: "기본",
    title: "두 부분의 조건을 함께 만족하는 문자의 값",
    ability: "understanding",
    plan: "실수부분끼리 같다는 이차방정식의 두 근 가운데 허수부분끼리 같다는 조건을 만족하는 것을 고른다.",
    why: "서로 같을 조건은 두 등식을 동시에 만족해야 하므로 한 등식의 해를 다른 등식으로 걸러야 한다.",
    concepts: [1],
    pre: [FACTOR, SOLVE2],
    prompt: "실수 $k$에 대하여 $(@)+(@)i=@$일 때, $k$의 값을 구하시오.",
    args: [],
    more: {
      domain:
        "실수부분 k²+pk((k-k₀)(k-k₁)에서 상수를 우변으로), 허수부분 qk+r. k₀, k₁은 절댓값 1~6, q는 절댓값 1~3, r은 절댓값 1~8",
      when: "우변의 실수부분 -k₀k₁과 허수부분 qk₀+r이 0이 아니다. 두 근은 서로 다르다.",
      branch: "큰 근이 남음 / 작은 근이 남음",
      load: "우변의 수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(3), nonzero(8)).filter(
            // 두 근의 합이 0이면 실수부분이 k² 한 항이어서 발문에 «(k^2)»가 찍힌다(검토 44).
            ([k0, k1]) => k0 !== k1 && k0 + k1 !== 0,
          ),
          "one-letter-two-parts",
        ),
      test(k0, k1, q, r) {
        const [c, d] = [-k0 * k1, q * k0 + r];
        if (!d) return "우변의 허수부분이 0";
        return (Math.abs(c) > 30 || Math.abs(d) > 30) && "수가 큼";
      },
      count: 4,
      // 실수부분의 두 근이 같으면(허수부분이 어느 근을 고르든) 같은 문항이다. k를 -k로 바꾼 것도 같다.
      twin: (k0, k1) => {
        const key = (u: number, v: number) =>
          `${Math.min(u, v)},${Math.max(u, v)}`;
        return least(key(k0, k1), key(-k0, -k1));
      },
    },
    make(k0, k1, q, r) {
      const p = -(k0 + k1);
      const [c, d] = [-k0 * k1, q * k0 + r];
      const [f, g] = [P.coef([1, p, 0], "k").tex, K.times(q).plus(r).tex];
      const [lo, hi] = [Math.min(k0, k1), Math.max(k0, k1)];
      return {
        branch: k0 > k1 ? "큰 근이 남음" : "작은 근이 남음",
        slots: [f, g, cnum(c, d)],
        answer: `$${k0}$`,
        steps: [
          `실수부분끼리 같으므로 $${f}=${c}$이고, $${factored(k0, k1, "k")}=0$에서 ${either("k", [lo, hi])}이다.`,
          `허수부분끼리도 같아야 하므로 $${g}=${d}$이어야 한다.`,
          `$k=${k1}$이면 허수부분이 $${q * k1 + r}$이 되어 $${d}$와 같지 않고, $k=${k0}$이면 허수부분이 $${d}$이다.`,
          `따라서 $k=${k0}$이다.`,
        ],
      };
    },
    check([f, g, z]) {
      const [u, v] = parts(z);
      const k = only(
        bothRoots(minus(E(f), u), "k").filter(
          (t) => at(E(g), "k", t) === int(v),
        ),
      );
      return res(k, eq("k", k));
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 두 복소수가 각각 실수 · 순허수라는 조건에서 두 미지수의 연립방정식을 세운다. 순허수의 조건은 «실수부분이
   * 0»과 «허수부분이 0이 아님» 둘이고, 뒤의 것을 구한 값으로 확인한다. 공개한 기본 서술형은 두 복소수가 서로 같은 것과
   * 한 복소수가 실수 · 순허수가 되는 k이다. */
  spec<[number, number, number, number]>({
    key: "two-numbers-classified",
    format: "서술형",
    difficulty: "기본",
    title: "실수인 수와 순허수인 수로 정하는 두 실수",
    ability: "understanding",
    plan: "실수인 수는 허수부분을, 순허수인 수는 실수부분을 0으로 놓아 연립하고, 순허수의 허수부분이 0이 아님을 확인한다.",
    why: "두 수의 종류마다 0이 되어야 하는 부분이 다르고, 순허수는 허수부분이 0이 아니라는 조건까지 확인해야 한다.",
    concepts: [3],
    pre: [SYSTEM, LINEAR],
    prompt:
      "두 실수 $x$, $y$에 대하여 복소수 $z=x+(@)i$는 실수이고, 복소수 $w=(@)+yi$는 순허수이다. $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "z의 허수부분 x+py-s, w의 실수부분 x-qy-t에서 p, q는 1~3, s, t는 절댓값 1~9",
      when: "해가 정수이고 x, y가 모두 0이 아니다(y가 0이면 w=0이 되어 순허수가 아니다).",
      branch: "z가 양수 / z가 음수",
      load: "해의 절댓값 9 이하",
      each: () =>
        spread(
          grid([1, 2, 3], [1, 2, 3], nonzero(9), nonzero(9)),
          "two-numbers-classified",
        ),
      test(p, q, s, t) {
        const y = (s - t) / (p + q);
        const x = s - p * y;
        if (!isInt(y) || !y || !x) return "해가 정수가 아니거나 0";
        return (Math.abs(x) > 9 || Math.abs(y) > 9) && "해가 큼";
      },
      count: 4,
      // 해 x, y가 같으면 같은 문항이다.
      twin: (p, q, s, t) => {
        const y = (s - t) / (p + q);
        return `${s - p * y}|${y}`;
      },
      audit(p, q, s, t) {
        // 오류(z의 실수부분 x를 0으로 · w의 허수부분 y를 0으로)대로 하면 정답이 나오지 않는다.
        const y = (s - t) / (p + q);
        const x = s - p * y;
        if (!x || !y) return "오류대로 한 값이 정답과 같음";
        return false;
      },
    },
    make(p, q, s, t) {
      const y = (s - t) / (p + q);
      const x = s - p * y;
      const [f, g] = [lin2(1, p, -s), lin2(1, -q, -t)];
      return {
        branch: x > 0 ? "z가 양수" : "z가 음수",
        slots: [f, g],
        answer: `$x=${x}$, $y=${y}$`,
        steps: [
          [
            `$z$가 실수이므로 $z$의 허수부분이 $0$이다. 곧 $${f}=0$이다.`,
            "$z$가 실수이려면 허수부분이 $0$이어야 함은 알았으나 식을 세우지 않았다.",
            `$z$가 실수 $x$와 같다고 놓고 두 복소수가 서로 같을 조건에서 $${f}=0$을 얻어도 된다.`,
            "$z$가 실수이므로 실수부분 $x$를 $0$으로 놓았다.",
          ],
          [
            `$w$가 순허수이므로 $w$의 실수부분이 $0$이고 허수부분은 $0$이 아니다. 곧 $${g}=0$, $y\\ne 0$이다.`,
            "$w$의 실수부분이 $0$이어야 함은 썼으나 허수부분이 $0$이 아니어야 함을 쓰지 않았다.",
            `$${g}=0$만 먼저 쓰고, $y\\ne 0$은 해를 구한 뒤에 확인해도 된다.`,
            "$w$가 순허수이므로 허수부분 $y$를 $0$으로 놓았다.",
          ],
          [
            `${elim(P.of(f), P.of(g))}이다.`,
            "한 문자를 없앴으나 두 문자의 값을 모두 구하지 못했다.",
            "한 식을 $x$에 대하여 풀어 다른 식에 대입하여 구해도 된다.",
            "한 문자를 없앨 때 상수항을 이항하면서 부호를 바꾸지 않았다.",
          ],
          `이때 $y=${y}$는 $0$이 아니므로 $w=${cnum(0, y)}$는 순허수이고, $z=${x}$는 실수이다.`,
          `따라서 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([f, g]) {
      const [x, y] = solve([E(f), E(g)], ["x", "y"]).map((v) => int(rat(v)));
      need(y !== 0, "w가 순허수가 아닙니다.");
      // 채점 줄마다: z의 허수부분의 식 · w의 실수부분의 식 · 연립한 해
      return res(
        `$x=${x}$, $y=${y}$`,
        [E(f)],
        [E(g)],
        [eq("x", x), eq("y", y)],
      );
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 두 부분이 0이 되는 조건이 아니라 두 부분의 부호를 일차부등식으로 풀고, 두 범위의 공통부분에 드는 정수를 센다.
   * 계수가 음수인 부등식은 방향이 바뀐다. */
  spec<SignCount>({
    key: "sign-of-parts-sum",
    format: "객관식",
    difficulty: "응용",
    title: "두 부분의 부호로 정하는 정수의 합",
    ability: "calculation",
    plan: "실수부분과 허수부분의 부호 조건을 각각 일차부등식으로 풀어 공통 범위의 정수를 모두 찾아 더한다.",
    why: "계수가 음수인 부등식은 방향이 바뀌고, 끝값은 그 부분이 0이 되어 빠진다는 것을 함께 따져야 한다.",
    concepts: [1],
    pre: [INEQUALITY, LINEAR],
    prompt: [
      "정수 $k$에 대하여 복소수 $(@)+(@)i$의 실수부분은 양수이고 허수부분은 음수일 때, 모든 정수 $k$의 값의 합은?",
      "정수 $k$에 대하여 복소수 $(@)+(@)i$의 실수부분과 허수부분이 모두 음수일 때, 모든 정수 $k$의 값의 합은?",
    ],
    args: [],
    more: {
      domain:
        "실수부분 pk+a, 허수부분 qk+b에서 p, q는 절댓값 1~5, a, b는 절댓값 1~15. 두 끝값 -a/p, -b/q는 0이 아닌 정수",
      when: "두 범위의 공통부분이 위아래로 막혀 있고 정수가 3~7개이다. 두 끝값의 합이 0이 아니다(두 끝값을 모두 넣은 잘못이 정답과 같아진다). 서로 다른 정수 오답 넷이 있을 때만 둔다.",
      branch: "부등호의 방향이 바뀌는 식이 있음 / 없음",
      load: "정수 7개 이하",
      each: () =>
        spread(
          grid(
            [0, 1],
            nonzero(5),
            nonzero(15),
            nonzero(5),
            nonzero(15),
          ) as SignCount[],
          "sign-of-parts-sum",
        ),
      test(...t) {
        const [, p, a, q, b] = t;
        const [e1, e2] = [-a / p, -b / q];
        if (!isInt(e1) || !isInt(e2) || e1 + e2 === 0) return "끝값";
        const ks = scKs(t);
        if (!ks || ks.length < 3 || ks.length > 7) return "개수";
        if (!fits(sumOf(ks), scWrong(t), t)) return "정답 자리";
        return (
          !fourNear(sumOf(ks), placed(sumOf(ks), scWrong(t), t)) &&
          "오답이 넷이 아님"
        );
      },
      // 정답이 놓일 수 있는 자리가 ② · ③ · ④ 셋뿐이다. 한 자리가 삼분의 일을 넘지 않고 두 갈래가 반씩이려면 여섯이다.
      count: 6,
      // 평행이동(k를 k+c로)하면 같은 문항이다: 정수의 개수와 두 계수의 부호로 가른다.
      twin: (...t) =>
        `${t[0]}|${scKs(t)?.length}|${Math.sign(t[1])}|${Math.sign(t[3])}`,
      audit(...t) {
        // 끝값을 넣은 잘못을 부등호에 등호를 넣어 정수를 다시 찾아 더한다.
        const [form, p, a, q, b] = t;
        const [s1, s2] = scSigns(form);
        const w = scWrong(t);
        const got = (why: string) => w.find(([, x]) => x.startsWith(why))?.[0];
        const re0 = listK((k) => s1 * (p * k + a) >= 0 && s2 * (q * k + b) > 0);
        const im0 = listK((k) => s1 * (p * k + a) > 0 && s2 * (q * k + b) >= 0);
        if (!re0 || got("실수부분이 $0$") !== sumOf(re0))
          return "실수부분의 끝값을 넣은 값이 다름";
        if (!im0 || got("허수부분이 $0$") !== sumOf(im0))
          return "허수부분의 끝값을 넣은 값이 다름";
        return false;
      },
    },
    make(form, p, a, q, b) {
      const [s1, s2] = scSigns(form);
      const [f, g] = [K.times(p).plus(a).tex, K.times(q).plus(b).tex];
      const solveText = (c: number, d: number, s: number) => {
        const up = s * c < 0;
        return `$k${up ? "<" : ">"}${ftex(-d, c)}$`;
      };
      const ks = scKs([form, p, a, q, b])!;
      const flip = (c: number) =>
        c < 0 ? " 양변을 음수로 나누므로 부등호의 방향이 바뀐다." : "";
      return {
        branch:
          p < 0 || q < 0
            ? "부등호의 방향이 바뀌는 식이 있음"
            : "부등호의 방향이 바뀌는 식이 없음",
        form,
        slots: [f, g],
        answer: `$${sumOf(ks)}$`,
        steps: [
          `실수부분이 ${s1 > 0 ? "양수" : "음수"}이므로 $${f}${s1 > 0 ? ">" : "<"}0$에서 ${solveText(p, a, s1)}이다.${flip(p)}`,
          `허수부분이 음수이므로 $${g}<0$에서 ${solveText(q, b, s2)}이다.${flip(q)}`,
          `두 범위를 함께 만족하는 정수 $k$는 ${list(ks)}이고, 끝값은 그 부분이 $0$이 되므로 넣지 않는다.`,
          `따라서 모든 정수 $k$의 값의 합은 $${sumOf(ks)}$이다.`,
        ],
        wrong: placed(sumOf(ks), scWrong([form, p, a, q, b]), [
          form,
          p,
          a,
          q,
          b,
        ]),
      };
    },
    check([f, g], form) {
      const [s1, s2] = scSigns(form);
      const ok = (k: number) =>
        s1 * at(E(f), "k", k) > 0 && s2 * at(E(g), "k", k) > 0;
      need(!ok(-200) && !ok(200), "범위가 막혀 있지 않습니다.");
      const ks = range(-199, 199).filter(ok);
      // 두 경계값(부등식을 푼 값)이 해설에 있어야 한다.
      const edge = (h: string) => {
        const [c, d] = [
          int(put(minus(E(h), put(E(h), "k", 0)), "k", 1)),
          at(E(h), "k", 0),
        ];
        return n(-d * Math.sign(c), Math.abs(c));
      };
      return res(sumOf(ks), edge(f), edge(g));
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 두 부분의 합과 곱이 주어져 두 부분이 이차방정식의 두 근이 되고, 어느 쪽이 실수부분인지를 조건으로 가린다.
   * 공개한 «비와 합»(ratio-and-sum-of-parts)은 일차의 연립이고, «합과 곱으로 제곱의 합»(square-sum-from-equality)은
   * 두 수를 구하지 않는다. */
  spec<[number, number, number]>({
    key: "sum-product-of-parts",
    format: "단답형",
    difficulty: "응용",
    title: "두 부분의 합과 곱으로 정하는 복소수",
    ability: "problem_solving",
    plan: "한 부분을 다른 부분으로 나타내어 곱의 식에 대입한 이차방정식을 풀고, 조건으로 실수부분을 고른다.",
    why: "두 근 가운데 어느 것이 실수부분인지는 정해지지 않으므로 주어진 조건으로 짝을 골라야 한다.",
    concepts: [1],
    pre: [FACTOR, SOLVE2],
    prompt: [
      "복소수 $z$의 실수부분과 허수부분의 합이 $@$이고 곱이 $@$이다. $z$의 실수부분이 허수부분보다 클 때, $z$를 구하시오.",
      "복소수 $z$의 실수부분과 허수부분의 합이 $@$이고 곱이 $@$이다. $z$의 실수부분이 음수일 때, $z$를 구하시오.",
    ],
    args: [],
    more: {
      domain: "두 부분 r₁>r₂는 절댓값 1~9의 정수. 둘째 틀은 r₂<0<r₁",
      when: "합이 0이면 «합이 0»이 되어 뺀다. 곱이 0이 아니므로 두 부분이 모두 0이 아니다.",
      branch: "실수부분이 큰 쪽 / 실수부분이 음수인 쪽",
      load: "곱의 절댓값 50 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(9), nonzero(9)).filter(
            ([form, r1, r2]) =>
              r1 > r2 &&
              r1 + r2 !== 0 &&
              Math.abs(r1 * r2) <= 50 &&
              (!form || r2 < 0),
          ),
          "sum-product-of-parts",
        ),
      count: 4,
      // 두 부분의 값이 같으면(어느 조건으로 고르든) 같은 문항이다.
      twin: (_form, r1, r2) => `${r1}|${r2}`,
    },
    make(form, r1, r2) {
      const [S, Pr] = [r1 + r2, r1 * r2];
      const [a, b] = form ? [r2, r1] : [r1, r2];
      const bOf = P.coef([-1, S], "a").tex;
      return {
        branch: form ? "실수부분이 음수인 쪽" : "실수부분이 큰 쪽",
        form,
        slots: [S, Pr],
        answer: `$${cnum(a, b)}$`,
        steps: [
          `$z=a+bi$($a$, $b$는 실수)라 하면 $a+b=${S}$, $ab=${Pr}$이다.`,
          `$b=${bOf}$를 $ab=${Pr}$에 대입하면 $a(${bOf})=${Pr}$, 곧 $${P.coef([1, -S, Pr], "a").tex}=0$이므로 $${factored(r1, r2, "a")}=0$이다.`,
          `따라서 $a=${r1}$, $b=${r2}$ 또는 $a=${r2}$, $b=${r1}$이다.`,
          form
            ? `실수부분이 음수이므로 $a=${a}$, $b=${b}$이다.`
            : `실수부분이 허수부분보다 크므로 $a=${a}$, $b=${b}$이다.`,
          `그러므로 $z=${cnum(a, b)}$이다.`,
        ],
      };
    },
    check([S, Pr], form) {
      const [s, pr] = [int(S), int(Pr)];
      const f = total(power(E("a"), 2), scale(E("a"), -s), n(pr));
      const a = only(
        bothRoots(f, "a").filter((t) => (form ? t < 0 : t > s - t)),
      );
      return res(
        plus(n(a), times(n(s - a), E("i"))),
        eq("a", a),
        eq("b", s - a),
      );
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 실수 조건이 이차방정식으로 두 값을 내고, 다른 수의 순허수 조건(실수부분 0 · 허수부분 0 아님)이 그 가운데
   * 하나를 남긴다. 버려지는 값이 «실수부분이 0이 아님»으로 걸러지는 갈래와 «0이 되어 순허수가 아님»으로 걸러지는 갈래가
   * 있다. */
  spec<[number, number, number, number]>({
    key: "chain-classification",
    format: "서술형",
    difficulty: "응용",
    title: "실수 조건과 순허수 조건을 함께 만족하는 값",
    ability: "reasoning",
    plan: "z의 허수부분이 0인 값을 모두 구한 뒤, 그 가운데 w의 실수부분을 0으로, 허수부분을 0이 아니게 하는 값을 고른다.",
    why: "앞의 조건이 낸 두 값을 뒤의 두 조건으로 하나씩 걸러야 하고, w=0은 순허수가 아님을 알아야 한다.",
    concepts: [3, 4],
    pre: [FACTOR, SOLVE2],
    prompt:
      "실수 $k$에 대하여 두 복소수 $z=k+(@)i$, $w=(@)+(@)i$가 있다. $z$는 실수이고 $w$는 순허수일 때, $k$의 값과 $w$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "z의 허수부분 (k-k₀)(k-k₁)을 전개한 식, w=(k-k₀)(k-c)를 전개한 식+(k-e)i. k₀은 절댓값 1~6, k₁, c는 -6~6, e는 절댓값 1~8",
      when: "c=k₁이면 두 값이 모두 w의 실수부분을 0으로 만들므로 e=k₁로 하나를 지운다. 그 밖에는 c≠k₁, e≠k₀. k₁, c는 k₀과 다르다.",
      branch: "한 값이 w의 실수부분에서 걸러짐 / w=0이 되는 값을 버림",
      load: "w의 허수부분의 절댓값 12 이하",
      each: () =>
        spread(
          grid(nonzero(6), span(-6, 6), span(-6, 6), nonzero(8)).filter(
            ([k0, k1, c, e]) =>
              k1 !== k0 && c !== k0 && (c === k1 ? e === k1 : e !== k0),
          ),
          "chain-classification",
        ),
      test: (k0, _k1, _c, e) => Math.abs(k0 - e) > 12 && "w가 큼",
      count: 4,
      // k를 k+t로 옮긴 것과 -k로 바꾼 것은 같은 문항이다: k₀에서 잰 거리로 가른다. w=0이 되는 값을 버리는 갈래는 두 근의
      // 거리만 남는다(처음 판은 그 거리가 늘 2|k₀|여서 다섯이 모두 같은 문항이었다 — 138 · 140 · 142 · 144 · 146).
      twin: (k0, k1, c, e) =>
        c === k1
          ? `w=0|${Math.abs(k1 - k0)}`
          : least(
              `${k1 - k0}|${c - k0}|${k0 - e}`,
              `${k0 - k1}|${k0 - c}|${e - k0}`,
            ),
      audit(k0, k1, c) {
        // 오류(w=0도 순허수로 봄 · k₁도 답에 넣음)대로 하면 값이 둘이 되어 정답과 다르다.
        const wRe = (k: number) => (k - k0) * (k - c);
        const both = [k0, k1].filter((k) => wRe(k) === 0);
        if (c === k1 && both.length !== 2) return "w=0이 되는 갈래가 아님";
        if (c !== k1 && both.length !== 1)
          return "한 값이 걸러지는 갈래가 아님";
        return false;
      },
    },
    make(k0, k1, c, e) {
      const zIm = quad(k0, k1, "k").tex;
      const [wRe, wIm] = [quad(k0, c, "k").tex, K.minus(e).tex];
      const [lo, hi] = [Math.min(k0, k1), Math.max(k0, k1)];
      const w = cnum(0, k0 - e);
      const both = c === k1;
      return {
        branch: both
          ? "w=0이 되는 값을 버림"
          : "한 값이 w의 실수부분에서 걸러짐",
        slots: [zIm, wRe, wIm],
        answer: `$k=${k0}$, $w=${w}$`,
        steps: [
          [
            `$z$가 실수이므로 허수부분이 $0$이다. $${zIm}=0$에서 $${factored(k0, k1, "k")}=0$이므로 ${either("k", [lo, hi])}이다.`,
            "$z$의 허수부분을 $0$으로 놓았으나 $k$의 값을 모두 구하지 못했다.",
            "$z$의 허수부분이 $0$이 되는 값을 근의 공식으로 구해도 된다.",
            "$z$가 실수이므로 실수부분 $k$를 $0$으로 놓았다.",
          ],
          [
            `$w$가 순허수이므로 실수부분 $${wRe}=0$에서 $${factored(k0, c, "k")}=0$이므로 ${either("k", [Math.min(k0, c), Math.max(k0, c)])}이고, 허수부분 $${wIm}$은 $0$이 아니어야 하므로 $k\\ne ${e}$이다.`,
            "$w$의 실수부분이 $0$이어야 함은 썼으나 허수부분이 $0$이 아니어야 함을 쓰지 않았다.",
            "앞에서 얻은 $k$의 값을 $w$에 대입하여 실수부분이 $0$인지, 허수부분이 $0$이 아닌지 각각 확인해도 된다.",
            "$w$가 순허수이므로 허수부분을 $0$으로 놓았다.",
          ],
          both
            ? [
                `$k=${k0}$, $k=${k1}$은 모두 $w$의 실수부분을 $0$으로 만들지만, $k=${k1}$이면 $w$의 허수부분도 $0$이 되어 $w=0$이므로 순허수가 아니다. 따라서 $k=${k0}$이다.`,
                `$k=${k0}$을 골랐으나 $k=${k1}$을 버린 까닭을 쓰지 않았다.`,
                `두 값을 $w$에 대입하여 $w=${w}$, $w=0$을 구하고 $0$은 순허수가 아님을 써도 된다.`,
                "$w=0$도 순허수라고 보아 두 값을 모두 답했다.",
              ]
            : [
                `두 조건을 함께 만족하는 값은 $k=${k0}$이다. $k=${k1}$이면 $w$의 실수부분이 $${(k1 - k0) * (k1 - c)}$이 되어 $w$는 순허수가 아니다.`,
                `$k=${k0}$을 골랐으나 $k=${k1}$을 버린 까닭을 쓰지 않았다.`,
                `두 값을 $w$에 대입하여 실수부분이 $0$이 되는 것을 골라도 된다.`,
                `$w$의 실수부분을 따지지 않고 $k=${k1}$도 답에 넣었다.`,
              ],
          `$k=${k0}$일 때 $w$의 실수부분은 $0$이고 허수부분은 $${k0}${e < 0 ? `+${-e}` : `-${e}`}=${k0 - e}$이다.`,
          `그러므로 $k=${k0}$이고 $w=${w}$이다.`,
        ],
      };
    },
    check([zIm, wRe, wIm]) {
      const ks = bothRoots(E(zIm), "k");
      const k = only(
        ks.filter((t) => at(E(wRe), "k", t) === 0 && at(E(wIm), "k", t) !== 0),
      );
      const w = show(times(n(at(E(wIm), "k", k)), E("i")));
      // 채점 줄마다: z가 실수가 되는 k · w의 실수부분의 식 · 남는 k
      return res(
        `$k=${k}$, $w=${w}$`,
        ks.map((t) => eq("k", t)),
        [E(wRe)],
        [eq("k", k)],
      );
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 실수부분이 완전제곱식이어서 «제곱이 c²»이 두 일차식(±c)으로 갈리고, 경우마다 허수부분의 일차식과 연립한다.
   * 공개한 심화하 객관식은 제곱의 차(인수분해 한 번)와 범위 안의 정수 세기이다. */
  spec<Square2>({
    key: "perfect-square-two-cases",
    format: "객관식",
    difficulty: "심화하",
    title: "완전제곱식인 실수부분으로 갈리는 두 경우",
    ability: "problem_solving",
    plan: "실수부분을 완전제곱식으로 보아 일차식이 ±c인 두 경우로 나누고, 각 경우를 허수부분의 식과 연립한다.",
    why: "제곱이 c²이면 일차식이 c와 -c 두 경우이고, 두 경우의 해를 모두 구해야 한다.",
    concepts: [1],
    pre: [SQUARE, SYSTEM],
    prompt:
      "두 실수 $x$, $y$에 대하여 $(@)+(@)i=@$일 때, 가능한 모든 $xy$의 값의 합은?",
    args: [],
    more: {
      domain:
        "실수부분 (x-py)²을 전개한 식(p는 -2~3, 0 제외), 허수부분 x+qy(q는 절댓값 1~3, q≠-p), c는 1~5, 허수부분의 값 d는 절댓값 1~10",
      when: "두 경우의 해가 모두 정수이다. 서로 다른 정수 오답 넷이 있을 때만 둔다.",
      branch: "두 곱의 부호가 같음 / 다름",
      load: "보기 사이의 간격 12 이하",
      // 두 경우의 해가 정수가 되도록 첫 경우의 y와 c를 먼저 고르고 d=c+(p+q)y로 정한다(둘째 경우의 y는 2c/(p+q)만큼 옮겨진다).
      each: () =>
        spread(
          grid(
            [1, 2, 3, -1, -2],
            [1, 2, 3, -1, -2, -3],
            span(1, 10),
            nonzero(6),
          )
            .filter(([p, q, c]) => q !== -p && (2 * c) % (p + q) === 0)
            .map(([p, q, c, y]) => [p, q, c, c + (p + q) * y] as Square2)
            .filter(([, , , d]) => d && Math.abs(d) <= 20),
          "perfect-square-two-cases",
        ),
      test(...s) {
        const sols = sqSolutions(s);
        if (sols.some(([x, y]) => !isInt(x) || !isInt(y)))
          return "해가 정수가 아님";
        const ans = sols.reduce((t, [x, y]) => t + x * y, 0);
        if (sols.some(([x, y]) => !x || !y)) return "해에 0이 있음";
        if (sols.some(([x, y]) => Math.abs(x) > 7 || Math.abs(y) > 7))
          return "해가 큼";
        // «가능한 모든 값의 합»인데 두 경우의 값이 같으면 값은 하나뿐이어서 합이 두 배가 된다(181).
        const [[x1, y1], [x2, y2]] = sols;
        if (x1 * y1 === x2 * y2) return "두 경우의 값이 같음";
        return !fourNear(ans, sqWrong(s)) && "오답이 넷이 아님";
      },
      // 갈래(두 곱의 부호)는 답을 구한 뒤에야 아는 결과여서 풀이의 판단이 하나다(검토 82 ~ 87). 판단이 같은 묶음은
      // 다섯까지인데, 갈래 둘에 갈래마다 절반이면 다섯은 고를 수 없어 넷으로 둔다.
      count: 4,
      // (x, y)를 (-x, -y)로 바꾸면 곱이 같다: 두 곱과 p로 가른다.
      twin: (...s) =>
        `${s[0]}|${sqSolutions(s)
          .map(([x, y]) => x * y)
          .sort((a, b) => a - b)}`,
      audit(...s) {
        // 두 경우의 연립방정식을 다시 풀어 «한 경우만»의 오답과 견준다.
        const [p, q, c, d] = s;
        const f = (e: number) => ints2([lin2(1, -p, -e), lin2(1, q, -d)]);
        const [[x1, y1], [x2, y2]] = [f(c), f(-c)];
        const w = sqWrong(s);
        return (
          (Number(w[0][0]) !== x1 * y1 || Number(w[1][0]) !== x2 * y2) &&
          "한 경우의 곱이 다름"
        );
      },
    },
    make(p, q, c, d) {
      const L = X.minus(Y.times(p));
      const f = L.pow(2).tex;
      const g = X.plus(Y.times(q)).tex;
      const [[x1, y1], [x2, y2]] = sqSolutions([p, q, c, d]);
      const [m1, m2] = [x1 * y1, x2 * y2];
      return {
        branch: m1 * m2 > 0 ? "두 곱의 부호가 같음" : "두 곱의 부호가 다름",
        slots: [f, g, cnum(c * c, d)],
        answer: `$${m1 + m2}$`,
        steps: [
          `실수부분끼리, 허수부분끼리 같으므로 $${f}=${c * c}$, $${g}=${d}$이다.`,
          `$${f}=(${L.tex})^2$이므로 $${L.tex}=${c}$ 또는 $${L.tex}=${-c}$이다.`,
          `$${L.tex}=${c}$일 때 $${g}=${d}$와 연립하면 $x=${x1}$, $y=${y1}$이므로 $xy=${m1}$이다.`,
          `$${L.tex}=${-c}$일 때 $${g}=${d}$와 연립하면 $x=${x2}$, $y=${y2}$이므로 $xy=${m2}$이다.`,
          `따라서 가능한 모든 $xy$의 값의 합은 $${m1}+${wrap(m2)}=${m1 + m2}$이다.`,
        ],
        wrong: sqWrong([p, q, c, d]),
      };
    },
    check([f, g, z]) {
      const [u, v] = parts(z);
      // 허수부분의 식에서 x를 y로 나타내어 실수부분의 식에 넣는다.
      const xs = minus(v, minus(E(g), E("x")));
      const ys = roots(minus(put(E(f), "x", xs), u), "y");
      need(ys.length === 2, "해가 둘이 아닙니다.");
      const sols = ys.map((y) => [int(put(xs, "y", y)), y] as const);
      return res(
        sols.reduce((t, [x, y]) => t + x * y, 0),
        sols.map(([, y]) => eq("y", y)),
      );
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 실수부분이 두 일차식의 곱이어서 x+a, y+b를 새 문자로 놓으면 합과 곱이 주어진 두 수가 된다. 어느 쪽이
   * 어느 문자인지에 따라 해가 둘이고, 묻는 x-y는 두 해에서 다르다. */
  spec<[number, number, number, number]>({
    key: "shifted-product-and-sum",
    format: "단답형",
    difficulty: "심화하",
    title: "두 일차식의 곱이 실수부분인 등식",
    ability: "problem_solving",
    plan: "x+a, y+b를 새 문자로 놓아 합과 곱이 주어진 꼴로 바꾸고, 두 해마다 x-y를 구해 큰 것을 고른다.",
    why: "새 문자의 두 값을 어느 쪽에 두느냐에 따라 해가 둘로 갈리고, 둘을 모두 구해 견주어야 한다.",
    concepts: [1],
    pre: [FACTOR, SOLVE2],
    prompt:
      "두 실수 $x$, $y$에 대하여 $(x@)(y@)+(x+y)i=@$일 때, $x-y$의 최댓값을 구하시오.",
    args: [],
    more: {
      domain:
        "x+a, y+b(a, b는 절댓값 1~5)의 두 값 r₁≠r₂는 절댓값 1~8, 곱 c=r₁r₂, 허수부분 s=r₁+r₂-a-b",
      when: "s가 0이면 우변이 실수가 되어 뺀다.",
      branch: "두 해의 x-y의 부호가 같음 / 다름",
      load: "곱의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(8), nonzero(8)).filter(
            ([a, b, r1, r2]) =>
              r1 < r2 && r1 + r2 - a - b !== 0 && Math.abs(r1 * r2) <= 40,
          ),
          "shifted-product-and-sum",
        ),
      count: 4,
      // 두 해(순서쌍)가 같으면 같은 문항이다.
      twin: (a, b, r1, r2) =>
        [`${r1 - a},${r2 - b}`, `${r2 - a},${r1 - b}`].sort().join("|"),
    },
    make(a, b, r1, r2) {
      const [c, s] = [r1 * r2, r1 + r2 - a - b];
      const S = r1 + r2;
      const uOf = P.coef([-1, S], "t").tex;
      const sols = [
        [r1, r2],
        [r2, r1],
      ].map(([t, u]) => [t - a, u - b] as const);
      const ds = sols.map(([x, y]) => x - y);
      const best = Math.max(...ds);
      return {
        branch:
          Math.sign(ds[0]) === Math.sign(ds[1])
            ? "두 해의 x-y의 부호가 같음"
            : "두 해의 x-y의 부호가 다름",
        slots: [sgn(a), sgn(b), cnum(c, s)],
        answer: `$${best}$`,
        steps: [
          `실수부분끼리, 허수부분끼리 같으므로 $(x${sgn(a)})(y${sgn(b)})=${c}$, $x+y=${s}$이다.`,
          `$x${sgn(a)}=t$, $y${sgn(b)}=u$로 놓으면 $t+u=${S}$, $tu=${c}$이다.`,
          `$u=${uOf}$를 $tu=${c}$에 대입하면 $t(${uOf})=${c}$, 곧 $${P.coef([1, -S, c], "t").tex}=0$이므로 $${factored(r1, r2, "t")}=0$이다.`,
          `$t=${r1}$이면 $u=${r2}$이므로 $x=${sols[0][0]}$, $y=${sols[0][1]}$이고 $x-y=${ds[0]}$이다.`,
          `$t=${r2}$이면 $u=${r1}$이므로 $x=${sols[1][0]}$, $y=${sols[1][1]}$이고 $x-y=${ds[1]}$이다.`,
          `따라서 $x-y$의 최댓값은 $${best}$이다.`,
        ],
      };
    },
    check([a, b, z]) {
      const [u, v] = parts(z);
      const y = minus(v, E("x"));
      const F = minus(times(E(`x${a}`), put(E(`y${b}`), "y", y)), u);
      const xs = bothRoots(scale(F, -1), "x");
      need(xs.length === 2, "해가 둘이 아닙니다.");
      const ds = xs.map((x) => x - int(put(y, "x", x)));
      return res(
        Math.max(...ds),
        xs.map((x) => eq("x", x)),
      );
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 두 부분에 절댓값이 하나씩 있어 x, y의 부호로 네 경우를 나누고, 각 경우의 연립방정식의 해가 그 경우의 부호
   * 조건에 맞는지 따진다. 공개한 «절댓값이 있는 실수부분»(absolute-value-real-part)은 절댓값이 하나이고 경우가 둘이다. */
  spec<AbsCase>({
    key: "abs-cases",
    format: "서술형",
    difficulty: "심화하",
    title: "두 부분에 절댓값이 있는 등식의 네 경우",
    ability: "reasoning",
    plan: "x, y의 부호로 네 경우를 나누어 절댓값을 없애고, 각 경우의 해가 그 경우의 조건에 맞는지 확인한다.",
    why: "절댓값을 없앤 식의 해가 처음에 가정한 부호와 어긋나면 버려야 하고, 네 경우를 빠짐없이 따져야 한다.",
    concepts: [1],
    pre: [ABS, SYSTEM],
    prompt:
      "두 실수 $x$, $y$가 $(|x|@)+(@+|y|)i=@$를 만족할 때, $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "실수부분 |x|+py, 허수부분 qx+|y|에서 p, q는 ±1, ±2(pq≠±1), 해 x, y는 절댓값 1~8",
      when: "네 경우 가운데 부호 조건에 맞는 해가 꼭 하나이고, 그 경우는 «x≥0, y≥0»이 아니다(절댓값을 그대로 벗긴 오류가 답이 되지 않게).",
      branch:
        "x<0, y≥0인 경우가 맞음 / x≥0, y<0인 경우가 맞음 / x<0, y<0인 경우가 맞음",
      load: "우변의 수의 절댓값 20 이하",
      each: () =>
        spread(
          grid([1, 2, -1, -2], [1, 2, -1, -2], nonzero(8), nonzero(8))
            .filter(([p, q]) => Math.abs(p * q) !== 1)
            .map(
              ([p, q, x, y]) =>
                [p, q, Math.abs(x) + p * y, q * x + Math.abs(y)] as AbsCase,
            ),
          "abs-cases",
        ),
      test(...t) {
        const cs = absCases(t);
        if (!cs) return "경우의 식이 하나로 풀리지 않음";
        const ok = cs.filter((c) => c.ok);
        if (ok.length !== 1) return "맞는 경우가 하나가 아님";
        const [c] = ok;
        if (c.sx > 0 && c.sy > 0) return "절댓값을 그대로 벗긴 경우가 답";
        const [x, y] = [c.x[0] / c.x[1], c.y[0] / c.y[1]];
        if (!isInt(x) || !isInt(y) || !x || !y) return "해가 정수가 아니거나 0";
        return (
          (Math.abs(t[2]) > 20 || Math.abs(t[3]) > 20 || !t[2] || !t[3]) &&
          "우변의 수"
        );
      },
      // 등식의 꼴이 같고 우변만 다른 것은 같은 문항이다(218 · 220, 219 · 221). x를 -x로 바꾼 것(q의 부호를 바꿈) ·
      // y를 -y로 바꾼 것(p의 부호를 바꿈)도 같으므로 꼴은 |p|, |q| 셋뿐이다.
      count: 3,
      twin: (p, q) => `${Math.abs(p)}|${Math.abs(q)}`,
    },
    make(p, q, A0, B0) {
      const cs = absCases([p, q, A0, B0])!;
      const good = cs.find((c) => c.ok)!;
      const [x, y] = [good.x[0] / good.x[1], good.y[0] / good.y[1]];
      const eqs = (c: Case) =>
        `$${X.times(c.sx).plus(Y.times(p)).tex}=${A0}$, $${X.times(q).plus(Y.times(c.sy)).tex}=${B0}$`;
      const why = (c: Case) => {
        const [xv, yv] = [c.x[0] / c.x[1], c.y[0] / c.y[1]];
        const bad = [
          c.sx > 0 ? (xv < 0 ? "$x<0$" : "") : xv >= 0 ? `$x\\ge 0$` : "",
          c.sy > 0 ? (yv < 0 ? "$y<0$" : "") : yv >= 0 ? `$y\\ge 0$` : "",
        ].filter(Boolean);
        return bad.join(", ");
      };
      const line = (c: Case) =>
        `${range4(c.sx, c.sy)}이면 ${eqs(c)}에서 $x=${ftex(...c.x)}$, $y=${ftex(...c.y)}$인데 ${why(c)}이므로 이 경우에 맞지 않는다.`;
      const pAbs = Y.times(p).tex.startsWith("-")
        ? Y.times(p).tex
        : `+${Y.times(p).tex}`;
      return {
        branch: `${good.sx > 0 ? "x≥0" : "x<0"}, ${good.sy > 0 ? "y≥0" : "y<0"}인 경우가 맞음`,
        slots: [pAbs, X.times(q).tex, cnum(A0, B0)],
        answer: `$x=${x}$, $y=${y}$`,
        // 검토 104 ~ 106: 맞지 않는 세 경우를 버린 까닭도 기준 1이 본다(네 경우로 나눈다고만 쓰고 맞는 경우만 풀면
        // 만점이 되지 않게).
        steps: [
          `실수부분끼리, 허수부분끼리 같으므로 $|x|${pAbs}=${A0}$, $${X.times(q).tex}+|y|=${B0}$이다.`,
          [
            `절댓값 기호를 없애기 위해 $x$, $y$의 부호에 따라 네 경우로 나눈다. ${cs
              .filter((c) => !c.ok)
              .map(line)
              .join(" ")}`,
            "네 경우로 나누었으나 맞지 않는 경우의 해가 부호의 조건에 어긋남을 확인하지 않았다.",
            "$x$의 부호로 먼저 두 경우로 나누고 각 경우에서 $y$의 부호를 다시 나누어도 되고, 등식에서 $x$나 $y$의 부호를 먼저 정할 수 있으면 그 까닭을 쓰고 경우를 줄여도 된다.",
            "$|x|=x$, $|y|=y$로만 보고 연립방정식을 풀었다.",
          ],
          [
            `${range4(good.sx, good.sy)}이면 ${eqs(good)}에서 $x=${x}$, $y=${y}$이고, 이 값은 ${range4(good.sx, good.sy)}을 만족한다.`,
            "이 경우의 연립방정식을 풀었으나 부호의 조건을 만족하는지 확인하지 않았다.",
            `이 경우의 해 $x=${x}$, $y=${y}$를 처음 등식에 넣어 성립함을 확인해도 된다.`,
            "이 경우의 해도 부호의 조건에 맞지 않는다고 보아 버렸다.",
          ],
          `네 경우 가운데 부호의 조건에 맞는 것은 ${range4(good.sx, good.sy)}인 경우 하나뿐이다.`,
          `따라서 $x=${x}$, $y=${y}$이다.`,
        ],
      };
    },
    check([pt1, qt, z]) {
      const p = int(put(E(pt1.replace(/^\+/, "")), "y", 1));
      const q = int(put(E(qt), "x", 1));
      const [A0, B0] = parts(z).map(int);
      const found: [number, number][] = [];
      for (const [sx, sy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const r = solve(
          [
            minus(plus(scale(E("x"), sx), scale(E("y"), p)), n(A0)),
            minus(plus(scale(E("x"), q), scale(E("y"), sy)), n(B0)),
          ],
          ["x", "y"],
        );
        const [x, y] = r.map((v) => Number(v.n) / Number(v.d));
        if ((sx > 0 ? x >= 0 : x < 0) && (sy > 0 ? y >= 0 : y < 0))
          found.push([x, y]);
      }
      const [x, y] = only(found);
      // 채점 줄마다: 두 부분을 견준 등식의 우변 · 맞는 경우의 해
      return res(
        `$x=${x}$, $y=${y}$`,
        [n(A0), n(B0)],
        [eq("x", x), eq("y", y)],
      );
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 미지수가 둘인 범위에서 «실수도 순허수도 아님»을 세며, 실수가 되는 쌍과 순허수가 되는 쌍이 겹치는 자리(0)를
   * 따로 따진다. 공개한 «실수도 순허수도 아닌 수 세기»(count-neither-real-nor-pure)는 문자가 하나이다. */
  spec<Grid>({
    key: "grid-neither-count",
    format: "객관식",
    difficulty: "심화중",
    title: "두 자연수로 만든 복소수의 종류별 개수",
    ability: "problem_solving",
    plan: "실수가 되는 쌍과 순허수가 되는 쌍을 따로 세어 전체에서 빼고, 두 부분이 모두 0인 쌍이 어느 쪽에 드는지 따진다.",
    why: "두 조건이 함께 성립하는 쌍(값이 0)은 실수에 들고 순허수에는 들지 않으므로 두 번 빼지 않아야 한다.",
    concepts: [3, 4],
    pre: [LINEAR, "m1-01-04-c2"],
    prompt:
      "$@$ 이하의 두 자연수 $x$, $y$에 대하여 복소수 $(@)+(@)i$가 실수도 아니고 순허수도 아닐 때, 순서쌍 $(x, y)$의 개수는?",
    args: [],
    more: {
      domain: "N은 5~9, 실수부분 x-py(p는 1~3), 허수부분 x+y-s(s는 3~2N-1)",
      when: "서로 다른 정수 오답 넷이 있을 때만 둔다.",
      branch: "두 부분이 모두 0인 쌍이 있음 / 없음",
      load: "보기 사이의 간격 12 이하",
      // 정답 자리가 ② · ③ · ④뿐이고 ③에 서는 조건이 많아, 자리마다 돌아가며 늘어놓는다(`bySeat`).
      each: () =>
        bySeat(
          spread(
            grid(span(5, 9), [1, 2, 3], span(3, 17)).filter(
              ([N, , s]) => s <= 2 * N - 1,
            ) as Grid[],
            "grid-neither-count",
          ),
        ),
      test: (...g) =>
        shows(gridCounts(g).answer, ...g)
          ? "답이 발문에 보임"
          : !fits(gridCounts(g).answer, gridWrong(g), g)
            ? "정답 자리"
            : !fourNear(
                gridCounts(g).answer,
                placed(gridCounts(g).answer, gridWrong(g), g),
              ) && "오답이 넷이 아님",
      // 정답이 놓일 수 있는 자리가 ② · ③ · ④ 셋뿐이다. 한 자리가 삼분의 일을 넘지 않고 두 갈래가 반씩이려면 여섯이다.
      count: 6,
      // 세는 개수(실수 · 순허수 · 겹침)가 같으면 같은 문항이다. 검토 244 · 246(겹침이 있는 갈래에서 범위와 합만 다름)을
      // 한 열쇠로 묶어 보았으나, 정답이 놓일 자리가 ② · ③ · ④뿐이어서 겹침 갈래의 남는 조건이 모두 ③에 서고 한 자리가
      // 삼분의 일을 넘었다. 갈래마다 셋(다섯 이하)이므로 처음 열쇠를 둔다.
      twin: (...g) => {
        const { R, I, both } = gridCounts(g);
        return `${g[0]}|${R}|${I}|${both}`;
      },
      audit(...g) {
        // 모든 쌍을 넣어 따로 센다.
        const [N, p, s] = g;
        const all = pairsIn(1, N, () => true);
        const real = all.filter(([x, y]) => x + y === s).length;
        const pure = all.filter(([x, y]) => x === p * y && x + y !== s).length;
        const w = gridWrong(g);
        const got = (why: string) => w.find(([, t]) => t.startsWith(why))?.[0];
        if (got("실수인 것만") !== N * N - real) return "실수만 뺀 값이 다름";
        if (got("순허수인 것만") !== N * N - pure)
          return "순허수만 뺀 값이 다름";
        return gridCounts(g).answer !== N * N - real - pure && "정답이 다름";
      },
    },
    make(N, p, s) {
      const f = lin2(1, -p, 0);
      const g = lin2(1, 1, -s);
      const { T, R, I, both, answer } = gridCounts([N, p, s]);
      const yb = s / (p + 1);
      return {
        branch: both
          ? "두 부분이 모두 0인 쌍이 있음"
          : "두 부분이 모두 0인 쌍이 없음",
        slots: [N, f, g],
        answer: `$${answer}$`,
        steps: [
          `실수부분이 $0$인 것은 $x=${p === 1 ? "" : p}y$일 때로, $y=1$부터 $y=${R}$까지 $${R}$개이다.`,
          `허수부분이 $0$인 것은 $x+y=${s}$일 때로 $${I}$개이다.`,
          both
            ? `두 부분이 모두 $0$인 것은 ${pt([p * yb, yb])}의 $1$개이고, 이때의 수는 $0$이므로 실수이다. 따라서 실수는 $${I}$개, 순허수는 $${R}-1=${R - 1}$개이다.`
            : `두 부분이 모두 $0$인 것은 없으므로 실수는 $${I}$개, 순허수는 $${R}$개이다.`,
          `따라서 구하는 개수는 $${T}-${I}-${R - both}=${answer}$이다.`,
        ],
        wrong: placed(answer, gridWrong([N, p, s]), [N, p, s]),
      };
    },
    check([N, f, g]) {
      const all = pairsIn(1, int(N), () => true);
      const left = all.filter(
        ([x, y]) => at2(E(f), x, y) !== 0 && at2(E(g), x, y) !== 0,
      ).length;
      const R = all.filter(([x, y]) => at2(E(f), x, y) === 0).length;
      const I = all.filter(([x, y]) => at2(E(g), x, y) === 0).length;
      // 해설의 «x=py»와 «x+y=s»를 발문의 식에서 다시 세운다(두 식이 함께 바뀌면 개수가 같을 수 있다).
      const s = int(minus(plus(E("x"), E("y")), E(g)));
      return res(left, n(R), n(I), eq("x", minus(E("x"), E(f))), eq("x+y", s));
    },
  }),

  /* ── 심화중 · 객관식의 둘째 구조는 세우지 않았다 ──
   * «x²-y²과 xy로 x²+y²을 구함»을 지어 보았으나, 답이 x², y², |x²-y²|보다 커서 오답이 정답 아래에 몰리고(정답이 ③ · ④ · ⑤),
   * 보기 사이 간격 12 이하로 서는 문항이 부호와 차례를 묶으면 다섯뿐이었다. 한 자리가 삼분의 일을 넘지 않게 고를 수
   * 없어 걷었다(보고서의 모자란 칸). */

  /* ── 심화하 · 단답형 (처음에는 심화중에 두었으나 판단이 범위 세기와 한 수 빼기 둘뿐이어서 내렸다 — 검토 248~256) ──
   * 새로운 것: 미지수가 두 자리 수의 숫자여서 범위(십의 자리 1~9, 일의 자리 0~9)가 개수를 정하고, 순허수의 두 조건 가운데
   * «허수부분이 0이 아님»으로 한 수를 뺄지 따진다. */
  spec<[number, number, number]>({
    key: "digits-pure-count",
    format: "단답형",
    difficulty: "심화하",
    title: "숫자로 만든 복소수가 순허수가 되는 두 자리 수",
    ability: "problem_solving",
    plan: "실수부분이 0인 조건에서 일의 자리 숫자를 십의 자리 숫자로 나타내고, 숫자의 범위로 개수를 센 뒤 허수부분이 0인 수를 뺀다.",
    why: "숫자의 범위가 개수를 제한하고, 순허수의 조건에는 허수부분이 0이 아니라는 것도 들어 있다.",
    concepts: [3],
    pre: [LINEAR, "m1-01-04-c2"],
    prompt:
      "두 자리 자연수 $n$의 십의 자리의 숫자를 $a$, 일의 자리의 숫자를 $b$라 하자. 복소수 $(@)+(@)i$가 순허수가 되도록 하는 $n$의 개수를 구하시오.",
    args: [],
    more: {
      domain: "실수부분 pa-b+c(p는 1~3, c는 -8~8), 허수부분 a+b-d(d는 2~18)",
      when: "실수부분이 0인 수가 둘 이상이고, 답이 1 이상이다.",
      branch: "허수부분이 0인 수를 뺌 / 뺄 수가 없음",
      load: "수 아홉 개 이하",
      each: () =>
        spread(grid([1, 2, 3], span(-8, 8), span(2, 18)), "digits-pure-count"),
      test(p, c, d) {
        const as = range(1, 9).filter((a) => p * a + c >= 0 && p * a + c <= 9);
        const keep = as.filter((a) => a + p * a + c !== d);
        if (as.length < 2 || !keep.length) return "수의 개수";
        // 빼는 수가 없는 문항도 d를 한 칸 옮기면 한 수가 빠지게 한다(허수부분의 조건이 답에 닿는 수).
        if (
          keep.length === as.length &&
          !as.some((a) => Math.abs(a + p * a + c - d) === 1)
        )
          return "d가 답에 닿지 않음";
        return shows(keep.length, p, c, d) && "답이 발문에 보임";
      },
      count: 4,
      // 실수부분이 0인 수들이 같으면(허수부분의 조건이 어느 하나를 빼든) 같은 문항이다.
      twin: (p, c) => `${p}|${c}`,
    },
    make(p, c, d) {
      const f = A.times(p).minus(B).plus(c).print(["a", "b"]);
      const g = A.plus(B).minus(d).print(["a", "b"]);
      const as = range(1, 9).filter((a) => p * a + c >= 0 && p * a + c <= 9);
      const ns = as.map((a) => 10 * a + p * a + c);
      const dropped = as
        .filter((a) => a + p * a + c === d)
        .map((a) => 10 * a + p * a + c);
      const ans = ns.length - dropped.length;
      return {
        branch: dropped.length ? "허수부분이 0인 수를 뺌" : "뺄 수가 없음",
        slots: [f, g],
        answer: `$${ans}$`,
        steps: [
          "순허수이려면 실수부분이 $0$이고 허수부분이 $0$이 아니어야 한다.",
          `실수부분이 $0$이면 $b=${A.times(p).plus(c).print(["a"])}$이다. $a$는 $1$ 이상 $9$ 이하, $b$는 $0$ 이상 $9$ 이하의 정수이므로 $n$은 ${list(ns)}의 $${ns.length}$개이다.`,
          dropped.length
            ? `이 가운데 $a+b=${d}$인 $${dropped[0]}$은 허수부분이 $0$이 되어 실수이므로 뺀다.`
            : `이 가운데 $a+b=${d}$인 수는 없으므로 허수부분은 모두 $0$이 아니다.`,
          dropped.length
            ? `따라서 구하는 $n$의 개수는 $${ns.length}-1=${ans}$이다.`
            : `따라서 구하는 $n$의 개수는 $${ans}$이다.`,
        ],
      };
    },
    check([f, g]) {
      const val = (h: string, m: number) =>
        int(put(put(E(h), "a", Math.floor(m / 10)), "b", m % 10));
      const ns = range(10, 99);
      const first = ns.filter((m) => val(f, m) === 0);
      // 해설의 «b=pa+c»와 «a+b=d»를 발문의 식에서 다시 세운다(허수부분이 아무것도 빼지 않는 문항도 그 식이 해설에 있어야 한다).
      const bOf = plus(E(f), E("b"));
      const d = int(minus(plus(E("a"), E("b")), E(g)));
      need(
        same(minus(E(g), E(`a+b-${d}`)), n(0)),
        "허수부분이 a+b-d의 꼴이 아닙니다.",
      );
      return res(
        first.filter((m) => val(g, m) !== 0).length,
        n(first.length),
        eq("b", bOf),
        eq("a+b", d),
      );
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 실수부분이 |x|의 이차식이라 |x|≥0으로 한 근을 버리고 x=±|x|로 두 값씩 늘린 뒤, 허수부분이 0인 값을 다시
   * 버린다. 버리는 까닭이 둘(절댓값은 음수가 아님 · 순허수는 허수부분이 0이 아님)이다. */
  spec<[number, number, number, number]>({
    key: "abs-quadratic-pure",
    format: "서술형",
    difficulty: "심화중",
    title: "실수부분이 |x|의 이차식인 순허수",
    ability: "reasoning",
    plan: "x²=|x|²으로 실수부분을 |x|의 이차식으로 보아 풀고, |x|≥0과 허수부분이 0이 아니라는 조건으로 값을 걸러 낸다.",
    why: "|x|의 값에서 x는 두 값씩 나오고, 그 가운데 허수부분을 0으로 만드는 값은 순허수가 아니어서 버려야 한다.",
    concepts: [3, 4],
    pre: [ABS, FACTOR],
    prompt:
      "실수 $x$에 대하여 복소수 $z=(@)+(@)i$가 순허수일 때, $x$의 값과 그때의 $z$를 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "실수부분 (|x|-r₁)(|x|-r₂)를 전개한 식(r₁은 1~5, r₂는 -4~5, 0 제외), 허수부분 (x-u)(x-v)를 전개한 식(u, v는 -6~6)",
      when: "|x|=r₁, r₂에서 나온 x의 값 가운데 허수부분이 0인 것이 하나 이상 있고, 남는 값이 1~3개이다.",
      branch: "음수인 |x|를 버림 / |x|의 값이 둘",
      load: "허수부분의 값의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            span(1, 5),
            [-4, -3, -2, -1, 1, 2, 3, 4, 5],
            span(-6, 6),
            span(-6, 6),
          ).filter(
            ([r1, r2, u, v]) => r1 !== r2 && u < v && (r2 < 0 || r1 < r2),
          ),
          "abs-quadratic-pure",
        ),
      test(r1, r2, u, v) {
        const xs = [r1, r2].filter((r) => r > 0).flatMap((r) => [-r, r]);
        const keep = xs.filter((x) => x !== u && x !== v);
        if (keep.length === xs.length || !keep.length || keep.length > 3)
          return "남는 값의 수";
        return (
          keep.some((x) => Math.abs((x - u) * (x - v)) > 40) && "허수부분이 큼"
        );
      },
      count: 4,
      // x를 -x로 바꾼 것(u, v의 부호를 바꿈)은 같은 문항이다.
      twin: (r1, r2, u, v) => {
        const xs = [r1, r2].filter((r) => r > 0).flatMap((r) => [-r, r]);
        const keep = (s: number) =>
          xs
            .filter((x) => x !== s * u && x !== s * v)
            .map((x) => `${x}:${(x - s * u) * (x - s * v)}`)
            .sort()
            .join(",");
        return least(`${r1}|${r2}|${keep(1)}`, `${r1}|${r2}|${keep(-1)}`);
      },
      audit(r1, r2, u, v) {
        // 오류(|x|를 x로 보고 푼 값)대로 하면 정답과 다르다.
        const xs = [r1, r2].filter((r) => r > 0).flatMap((r) => [-r, r]);
        const keep = xs.filter((x) => x !== u && x !== v).sort((a, b) => a - b);
        const naive = [r1, r2]
          .filter((x) => x !== u && x !== v)
          .sort((a, b) => a - b);
        return `${keep}` === `${naive}` && "|x|를 x로 본 오류가 정답과 같음";
      },
    },
    make(r1, r2, u, v) {
      const absT = (k: number) =>
        k === 0
          ? ""
          : k === 1
            ? "+|x|"
            : k === -1
              ? "-|x|"
              : `${k > 0 ? "+" : ""}${k}|x|`;
      const re0 = `x^2${absT(-(r1 + r2))}${sgn(r1 * r2)}`;
      const imT = quad(u, v, "x").tex;
      const xs = [r1, r2]
        .filter((r) => r > 0)
        .flatMap((r) => [-r, r])
        .sort((a, b) => a - b);
      const keep = xs.filter((x) => x !== u && x !== v);
      const cut = xs.filter((x) => x === u || x === v);
      const zOf = (x: number) => cnum(0, (x - u) * (x - v));
      const answer = keep.map((x) => `$x=${x}$일 때 $z=${zOf(x)}$`).join(", ");
      const tPoly = P.coef([1, -(r1 + r2), r1 * r2], "t").tex;
      return {
        branch: r2 < 0 ? "음수인 |x|를 버림" : "|x|의 값이 둘",
        slots: [re0, imT],
        answer,
        steps: [
          [
            `순허수이려면 실수부분이 $0$이어야 한다. $|x|=t$로 놓으면 $x^2=t^2$이므로 $${re0}=0$은 $${tPoly}=0$, 곧 $${factored(r1, r2, "t")}=0$이다.`,
            "실수부분을 $0$으로 놓았으나 $|x|$에 대한 식으로 고치지 못했다.",
            "$x\\ge 0$일 때와 $x<0$일 때로 나누어 각각 $x$에 대한 이차방정식을 풀어도 된다.",
            "$|x|$를 $x$로 보고 $x$에 대한 이차방정식을 풀었다.",
          ],
          r2 < 0
            ? [
                `$|x|\\ge 0$이므로 $|x|=${r2}$는 버리고 $|x|=${r1}$이다. 따라서 ${either("x", [-r1, r1])}이다.`,
                `$|x|=${r1}$은 구했으나 $x$의 값을 하나만 구했다.`,
                `$x\\ge 0$일 때 $x=${r1}$, $x<0$일 때 $x=${-r1}$을 얻어도 된다.`,
                `$|x|=${r2}$에서 $x=${r2}$도 답에 넣었다.`,
              ]
            : [
                `$|x|=${r1}$ 또는 $|x|=${r2}$이므로 ${either("x", xs)}이다.`,
                `$|x|$의 값은 구했으나 $x$의 값을 양수만 구했다.`,
                `$x\\ge 0$일 때와 $x<0$일 때로 나누어 각각 두 값을 얻어도 된다.`,
                `$|x|$의 값 가운데 하나를 음수로 보아 버렸다.`,
              ],
          [
            `순허수이려면 허수부분 $${imT}=${factored(u, v)}$가 $0$이 아니어야 하므로 ${either("x", cut)}은 버린다.`,
            "허수부분이 $0$이 아니어야 함은 썼으나 버릴 값을 찾지 않았다.",
            "각 값을 허수부분에 대입하여 $0$이 되는 것을 골라내도 된다.",
            "허수부분이 $0$이 되는 값도 순허수로 보았다.",
          ],
          `남는 값에서 허수부분을 구하면 ${keep.map((x) => `$x=${x}$일 때 $${(x - u) * (x - v)}$`).join(", ")}이다.`,
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([re0, imT]) {
      const t = E(re0.replace("x^2", "t^2").replaceAll("|x|", "t"));
      const xs = bothRoots(t, "t")
        .filter((r) => r > 0)
        .flatMap((r) => [-r, r])
        .sort((a, b) => a - b);
      const keep = xs.filter((x) => at(E(imT), "x", x) !== 0);
      const cut = xs.filter((x) => at(E(imT), "x", x) === 0);
      need(keep.length > 0, "순허수가 되는 x가 없습니다.");
      const answer = keep
        .map(
          (x) =>
            `$x=${x}$일 때 $z=${show(times(n(at(E(imT), "x", x)), E("i")))}$`,
        )
        .join(", ");
      // 채점 줄마다: |x|=t로 놓은 이차식 · x의 값 · 버리는 값
      return res(
        answer,
        [t],
        xs.map((x) => eq("x", x)),
        cut.map((x) => eq("x", x)),
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: 정수 격자에서 «x²+y²=N»(원 위의 점)과 «xy=c»를 함께 따진다. 순허수(또는 0이 아닌 실수)의 두 조건이 두
   * 도형의 점을 하나는 모으고 하나는 뺀다. */
  spec<Lattice>({
    key: "lattice-circle-hyperbola",
    format: "객관식",
    difficulty: "심화상",
    title: "정수의 순서쌍으로 만든 복소수의 종류",
    ability: "problem_solving",
    plan: "한 조건을 만족하는 정수의 순서쌍을 부호와 차례까지 모두 찾고, 다른 조건을 만족하는 쌍을 뺀다.",
    why: "제곱의 합이 정해진 정수 쌍은 부호와 차례를 바꾼 것이 모두 다른 순서쌍이고, 두 조건이 겹치는 쌍을 빼야 한다.",
    concepts: [3],
    pre: [DIVISOR, "m3-01-01-c8"],
    prompt: [
      "두 정수 $x$, $y$에 대하여 복소수 $(x^2+y^2-@)+(xy@)i$가 순허수일 때, 순서쌍 $(x, y)$의 개수는?",
      "두 정수 $x$, $y$에 대하여 복소수 $(x^2+y^2-@)+(xy@)i$가 $0$이 아닌 실수일 때, 순서쌍 $(x, y)$의 개수는?",
    ],
    args: [],
    more: {
      domain: "N은 두 제곱수의 합으로 나타나는 50 이하의 수, c는 절댓값 1~24",
      when: "답이 2~16개이고, 서로 다른 정수 오답 넷이 있을 때만 둔다.",
      branch: "순허수 / 0이 아닌 실수",
      load: "순서쌍 16개 이하",
      // 정답 자리가 ② · ③ · ④뿐이어서 자리마다 돌아가며 늘어놓는다(`bySeat`).
      each: () =>
        bySeat(
          spread(
            grid(
              [0, 1],
              [
                5, 10, 13, 17, 20, 25, 26, 29, 34, 37, 40, 41, 45, 50, 53, 58,
                61, 65, 68, 73, 74, 80, 82, 85, 89, 90, 97, 100, 106, 109, 113,
                116, 117, 125,
              ],
              nonzero(30),
            ) as Lattice[],
            "lattice-circle-hyperbola",
          ),
        ),
      test(...t) {
        const a = latticeAnswer(t).length;
        if (a < 2 || a > 16) return "개수";
        // 빼는 쌍이 없으면 «빼지 않은» 잘못이 정답과 같아 두 조건 가운데 하나가 쓰이지 않는다.
        const { circle, hyper } = latticeSets(t);
        if (a === (t[0] ? hyper : circle).length) return "빼는 쌍이 없음";
        if (shows(a, t[1], t[2])) return "답이 발문에 보임";
        if (!fits(a, latticeWrong(t), t)) return "정답 자리";
        return (
          !fourNear(a, placed(a, latticeWrong(t), t)) && "오답이 넷이 아님"
        );
      },
      // 해시의 자리에 정답을 놓을 수 있는 조건만 남기면 «0이 아닌 실수» 갈래가 셋이어서 여섯이 끝이다.
      count: 6,
      // 원(N)과 빼는 쌍의 수가 같으면(c의 부호만 다른 것 포함) 같은 문항이다. 둘째 틀은 |c|와 빼는 쌍의 수로 가른다.
      twin: (form, N, c) => {
        const { circle, hyper } = latticeSets([form, N, c]);
        const cut =
          (form ? hyper : circle).length - latticeAnswer([form, N, c]).length;
        return form ? `1|${Math.abs(c)}|${cut}` : `0|${N}|${cut}`;
      },
      audit(form, N, c) {
        // 원 위의 점은 x를 정하고 y²을 제곱수로 따로 찾는다.
        const circle: [number, number][] = [];
        for (let x = -12; x <= 12; x++) {
          const r = N - x * x;
          if (r < 0) continue;
          const y = Math.round(Math.sqrt(r));
          if (y * y === r)
            for (const s of y ? [y, -y] : [0]) circle.push([x, s]);
        }
        const w = latticeWrong([form, N, c]);
        if (!form && Number(w[0][0]) !== circle.length)
          return "원 위의 점의 수가 다름";
        return false;
      },
    },
    make(form, N, c) {
      const { circle, hyper } = latticeSets([form, N, c]);
      const ans = latticeAnswer([form, N, c]);
      const main = form ? hyper : circle;
      const cut = main.filter(
        (q) => !ans.some((r) => r[0] === q[0] && r[1] === q[1]),
      );
      const show2 = (ps: [number, number][]) => ps.map(pt).join(", ");
      return {
        branch: form ? "0이 아닌 실수" : "순허수",
        form,
        slots: [N, sgn(-c)],
        answer: `$${ans.length}$`,
        steps: form
          ? [
              `$0$이 아닌 실수이려면 허수부분이 $0$이고 실수부분은 $0$이 아니어야 하므로 $xy=${c}$, $x^2+y^2\\ne ${N}$이다.`,
              `$xy=${c}$를 만족하는 정수의 순서쌍은 ${show2(hyper)}의 $${hyper.length}$개이다.`,
              cut.length
                ? `이 가운데 $x^2+y^2=${N}$인 것은 ${show2(cut)}의 $${cut.length}$개이므로 뺀다.`
                : `이 가운데 $x^2+y^2=${N}$인 것은 없다.`,
              cut.length
                ? `따라서 구하는 개수는 $${hyper.length}-${cut.length}=${ans.length}$이다.`
                : `따라서 구하는 개수는 $${ans.length}$이다.`,
            ]
          : [
              `순허수이려면 실수부분이 $0$이고 허수부분은 $0$이 아니어야 하므로 $x^2+y^2=${N}$, $xy\\ne ${c}$이다.`,
              `$x^2+y^2=${N}$을 만족하는 정수의 순서쌍은 ${show2(circle)}의 $${circle.length}$개이다.`,
              cut.length
                ? `이 가운데 $xy=${c}$인 것은 ${show2(cut)}의 $${cut.length}$개이므로 뺀다.`
                : `이 가운데 $xy=${c}$인 것은 없다.`,
              cut.length
                ? `따라서 구하는 개수는 $${circle.length}-${cut.length}=${ans.length}$이다.`
                : `따라서 구하는 개수는 $${ans.length}$이다.`,
            ],
        wrong: placed(ans.length, latticeWrong([form, N, c]), [form, N, c]),
      };
    },
    check([N, c], form) {
      // 발문의 틀은 (x²+y²-N)+(xy+C)i이다. 정수를 넣어 두 부분의 값을 직접 센다.
      const [N0, C0] = [int(N), int(c)];
      const r = Math.max(Math.ceil(Math.sqrt(N0)), Math.abs(C0)) + 1;
      const re0 = (x: number, y: number) => x * x + y * y - N0;
      const im0 = (x: number, y: number) => x * y + C0;
      const got = pairsIn(-r, r, (x, y) =>
        form
          ? im0(x, y) === 0 && re0(x, y) !== 0
          : re0(x, y) === 0 && im0(x, y) !== 0,
      );
      return res(got.length, eq("x^2+y^2", N0), eq("xy", -C0));
    },
  }),

  /* ── 심화하 · 객관식 (처음에는 심화상에 두었으나 범위 하나와 빼는 수 하나의 판단이어서 내렸다 — 검토 318~327) ──
   * 새로운 것: 실수부분이 음수인 범위를 두 인수의 부호로 구하고(이차부등식을 쓰지 않는다), 자연수라는 조건과 «허수»라는
   * 조건으로 그 범위의 수를 다시 거른다. */
  spec<Negative>({
    key: "negative-real-part-sum",
    format: "객관식",
    difficulty: "심화하",
    title: "실수부분이 음수인 허수가 되는 자연수의 합",
    ability: "problem_solving",
    plan: "인수분해한 실수부분이 음수가 되려면 두 인수의 부호가 달라야 함으로 범위를 정하고, 자연수 가운데 허수부분을 0으로 만드는 수를 빼고 더한다.",
    why: "부호가 다른 두 인수의 곱으로 범위를 구한 뒤, 자연수의 범위와 허수부분이 0이 되는 수를 함께 따져야 한다.",
    concepts: [3],
    pre: [FACTOR, INEQUALITY],
    prompt:
      "자연수 $n$에 대하여 복소수 $(@)+(@)i$가 실수부분이 음수인 허수일 때, 모든 자연수 $n$의 값의 합은?",
    args: [],
    more: {
      domain:
        "실수부분 (n-p)(n-q)를 전개한 식(p는 -3~4, q는 p+3~p+12), 허수부분 (n-r)(n-s)를 전개한 식(r<s는 -3~14)",
      when: "범위 안의 자연수 가운데 허수부분이 0인 수가 하나 이상 있고, 답이 1 이상이다. 서로 다른 정수 오답 넷이 있을 때만 둔다.",
      branch: "빼는 수가 하나 / 빼는 수가 둘",
      load: "범위의 자연수 11개 이하",
      each: () =>
        spread(
          grid(span(-3, 4), span(3, 12), span(-3, 14), span(-3, 14))
            .filter(([, d, r, s]) => d >= 3 && r < s)
            .map(([p, d, r, s]) => [p, p + d, r, s] as Negative)
            .filter(([p, q]) => q >= 3 && p !== 0 && q !== 0),
          "negative-real-part-sum",
        ),
      test(...t) {
        const [p, q, r, s] = t;
        const { drop, keep } = negSets(t);
        if (!drop.length || !keep.length) return "빼는 수가 없거나 답이 0";
        if (shows(sumOf(keep), quad(p, q, "n").tex, quad(r, s, "n").tex))
          return "답이 발문에 보임";
        if (
          Math.abs(p * q) > 40 ||
          Math.abs(r * s) > 40 ||
          Math.abs(p + q) > 20 ||
          Math.abs(r + s) > 20
        )
          return "계수가 큼";
        if (!fits(sumOf(keep), negWrong(t), t)) return "정답 자리";
        return (
          !fourNear(sumOf(keep), placed(sumOf(keep), negWrong(t), t)) &&
          "오답이 넷이 아님"
        );
      },
      count: 4,
      // 범위의 자연수와 빼는 수가 같으면 같은 문항이다.
      twin: (...t) => {
        const { inside, drop } = negSets(t);
        return `${inside[0]}|${inside.at(-1)}|${drop}`;
      },
      audit(...t) {
        // 자연수를 하나씩 넣어 따로 더한다.
        const [p, q, r, s] = t;
        const ns = range(1, 60);
        const ok = sumOf(
          ns.filter((m) => (m - p) * (m - q) < 0 && (m - r) * (m - s) !== 0),
        );
        const w = negWrong(t);
        if (ok !== sumOf(negSets(t).keep)) return "정답이 다름";
        const all = sumOf(ns.filter((m) => (m - p) * (m - q) < 0));
        const closed = sumOf(
          ns.filter((m) => (m - p) * (m - q) <= 0 && (m - r) * (m - s) !== 0),
        );
        const got = (why: string) => w.find(([, x]) => x.startsWith(why))?.[0];
        if (Number(w[0][0]) !== all) return "빼지 않은 값이 다름";
        return (
          closed !== ok &&
          got("실수부분이 $0$") !== closed &&
          "끝값을 넣은 값이 다름"
        );
      },
    },
    make(p, q, r, s) {
      const { inside, drop, keep } = negSets([p, q, r, s]);
      const [f, g] = [quad(p, q, "n").tex, quad(r, s, "n").tex];
      return {
        branch: drop.length === 2 ? "빼는 수가 둘" : "빼는 수가 하나",
        slots: [f, g],
        answer: `$${sumOf(keep)}$`,
        steps: [
          `실수부분 $${f}=${factored(p, q, "n")}$이 음수이려면 두 인수 $n${sgn(-p)}$, $n${sgn(-q)}$의 부호가 달라야 하므로 $${p}<n<${q}$이다.`,
          `$n$이 자연수이므로 $n$은 ${list(inside)}이다.`,
          `허수부분 $${g}=${factored(r, s, "n")}$은 $n=${r}$ 또는 $n=${s}$일 때 $0$이므로, 이때는 실수가 된다.`,
          `범위 안의 ${list(drop)}${eul(drop[drop.length - 1])} 빼면 남는 자연수는 ${list(keep)}이다.`,
          `따라서 구하는 합은 $${sumOf(keep)}$이다.`,
        ],
        wrong: placed(sumOf(keep), negWrong([p, q, r, s]), [p, q, r, s]),
      };
    },
    check([f, g]) {
      const ns = range(1, 300);
      need(at(E(f), "n", 300) > 0, "실수부분이 끝없이 음수입니다.");
      const got = sumOf(
        ns.filter((m) => at(E(f), "n", m) < 0 && at(E(g), "n", m) !== 0),
      );
      // 실수부분이 0이 되는 두 끝값은 부등식 «p<n<q»에, 허수부분이 0이 되는 값은 «n=r»에 적힌다.
      const ends = bothRoots(E(f), "n");
      const zeros = bothRoots(E(g), "n");
      return res(
        got,
        ends.map((v) => n(v)),
        zeros.map((v) => eq("n", v)),
      );
    },
  }),

  /* ── 심화중 · 단답형 (처음에는 심화상에 두었으나 이차방정식 하나와 b≠0 하나의 판단이어서 내렸다 — 검토 337~346) ──
   * 새로운 것: 복소수 z의 두 부분이 z 자신의 두 부분 a, b로 주어진 등식이다. z=a+bi와 견주면 a, b에 대한 연립방정식이
   * 되고, 한 문자를 없애면 이차방정식이 된다. «z가 허수»가 b=0인 해를 버리게 한다. */
  spec<Self>({
    key: "self-reference-parts",
    format: "단답형",
    difficulty: "심화중",
    title: "자기 자신의 두 부분으로 쓴 복소수",
    ability: "problem_solving",
    plan: "z=a+bi와 주어진 식을 견주어 a, b의 연립방정식을 세우고, 한 문자를 없앤 이차방정식을 푼 뒤 b≠0인 해만 남긴다.",
    why: "주어진 식의 a, b가 바로 z의 두 부분이라는 것을 알아야 연립방정식이 서고, 허수라는 조건으로 해를 걸러야 한다.",
    concepts: [1, 3],
    pre: [SYSTEM, SOLVE2],
    prompt:
      "복소수 $z$의 실수부분을 $a$, 허수부분을 $b$라 하자. $z=(@)+(@)i$이고 $z$가 허수일 때, $a+b$의 값을 구하시오.",
    args: [],
    more: {
      domain:
        "실수부분 b²+qb+pa+r(p는 0, -1), 허수부분 a+s(s는 절댓값 1~6). b의 두 값은 0과 b₀(절댓값 1~6)",
      when: "b=0인 해는 z가 실수가 되어 버린다(«허수»라는 조건이 답을 하나로 정한다). 계수의 절댓값이 30 이하이다.",
      branch: "실수부분에 a가 없음 / 실수부분에 a가 있음",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([0, -1], nonzero(6), nonzero(6)).map(
            ([p, s, b0]) => [p, s, Math.min(0, b0), Math.max(0, b0)] as Self,
          ),
          "self-reference-parts",
        ),
      test(...t) {
        const { q, r } = selfQR(t);
        return (Math.abs(q) > 30 || Math.abs(r) > 30) && "계수가 큼";
      },
      count: 4,
      // 남는 b가 같으면 a+s만 옮겨진 같은 문항이다(341 · 345 — 실수부분에 a가 있든 없든 b에 대한 이차방정식의 근이 같다).
      twin: (_p, _s, b1, b2) => `${b1 || b2}`,
    },
    make(p, s, b1, b2) {
      const realT = selfReal([p, s, b1, b2]);
      const imT = A.plus(s).tex;
      const b = b1 || b2;
      const a = b - s;
      return {
        branch: p ? "실수부분에 a가 있음" : "실수부분에 a가 없음",
        slots: [realT, imT],
        answer: `$${a + b}$`,
        steps: [
          `$z=a+bi$이므로 실수부분끼리, 허수부분끼리 견주면 $a=${realT}$, $b=${imT}$이다.`,
          `둘째 식에서 $a=${B.minus(s).tex}$이고, 이를 첫째 식에 대입하여 정리하면 $${P.coef([1, -(b1 + b2), 0], "b").tex}=0$이다.`,
          `$${factored(b1, b2, "b")}=0$이므로 ${either("b", [b1, b2])}이다.`,
          `$b=0$이면 $z=${-s}$로 실수이므로 버린다. $z$가 허수이므로 $b=${b}$이고 $a=${a}$이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
        ],
      };
    },
    check([realT, imT]) {
      // 허수부분의 식 a+s에서 a=b-s를 얻어 실수부분의 등식 a=(식)에 넣는다.
      const aOf = minus(E("b"), minus(E(imT), E("a")));
      const F = minus(put(E(realT), "a", aOf), aOf);
      const bs = bothRoots(F, "b");
      const b = only(bs.filter((t) => t !== 0));
      return res(
        int(put(aOf, "b", b)) + b,
        bs.map((t) => eq("b", t)),
      );
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: 실수부분이 0인 조건이 x²-y²=k로 «정수의 곱»이 되어 약수의 짝과 홀짝으로 순서쌍을 모두 찾고, 허수부분이
   * 0인 짝을 뺀다. 공개한 심화상 서술형은 근호 안의 제곱의 차(자연수)와 문자의 값에 관계없이 0인 값이다. */
  spec<Diff>({
    key: "difference-of-squares-pure-count",
    format: "서술형",
    difficulty: "심화상",
    title: "실수부분이 제곱의 차인 순허수의 정수 순서쌍",
    ability: "reasoning",
    plan: "x²-y²=(x+y)(x-y)=k의 정수 약수의 짝 가운데 홀짝이 같은 것을 모두 찾고, 허수부분이 0인 짝을 뺀다.",
    why: "x+y와 x-y의 합이 2x로 짝수여야 하므로 홀짝이 다른 짝은 버려야 하고, 음의 약수의 짝도 빠짐없이 세어야 한다.",
    concepts: [3],
    pre: [DIVISOR, "m3-02-03-c4"],
    prompt:
      "두 정수 $x$, $y$에 대하여 복소수 $(x^2-y^2-@)+(x+y@)i$가 순허수가 되는 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "k는 3~48, 허수부분 x+y-m(m은 절댓값 1~24)",
      when: "실수부분이 0인 정수 순서쌍이 4~12개이고 홀짝이 다른 약수의 짝이 하나 이상 있다(버리는 짝이 있다).",
      branch: "허수부분이 0인 짝을 뺌 / 뺄 짝이 없음",
      load: "순서쌍 12개 이하",
      each: () =>
        spread(
          grid(span(3, 48), nonzero(24)) as Diff[],
          "difference-of-squares-pure-count",
        ),
      test(k, m) {
        const all = diffPairs(k);
        const ds = range(-k, k).filter((d) => d && k % d === 0);
        if (all.length < 4 || all.length > 12 || ds.length === all.length)
          return "순서쌍의 수";
        if (shows(all.filter(([x, y]) => x + y !== m).length, k, m))
          return "답이 발문에 보임";
        // 뺄 짝이 없는 갈래는 m을 한 칸 옮긴 값이 x+y가 될 수 있어야 m이 답에 닿는 수이다.
        const sums = all.map(([x, y]) => x + y);
        if (!sums.includes(m) && !sums.includes(m + Math.sign(m)))
          return "m이 답에 닿지 않음";
        return false;
      },
      count: 4,
      // k와 빼는 짝의 수가 같으면 같은 문항이다.
      twin: (k, m) =>
        `${k}|${diffPairs(k).filter(([x, y]) => x + y === m).length}`,
      audit(k, m) {
        // 정수를 모두 넣어 따로 센다. 오류(양의 약수만 · 허수부분을 따지지 않음)대로 한 값은 정답과 다르다.
        const all = pairsIn(-k, k, (x, y) => x * x - y * y === k);
        const ans = all.filter(([x, y]) => x + y !== m).length;
        if (all.length !== diffPairs(k).length)
          return "실수부분이 0인 쌍의 수가 다름";
        const positive =
          all.filter(([x, y]) => x + y > 0).length -
          (m > 0 && all.some(([x, y]) => x + y === m) ? 1 : 0);
        return positive === ans && "양의 약수만 센 값이 정답과 같음";
      },
    },
    make(k, m) {
      const all = diffPairs(k);
      const sums = all.map(([x, y]) => [x + y, x - y] as const);
      const cut = all.filter(([x, y]) => x + y === m);
      const ans = all.length - cut.length;
      const ds = range(-k, k).filter((d) => d && k % d === 0);
      const odd = ds.filter((d) => (d + k / d) % 2 !== 0).length;
      return {
        branch: cut.length ? "허수부분이 0인 짝을 뺌" : "뺄 짝이 없음",
        slots: [k, sgn(-m)],
        answer: `$${ans}$`,
        steps: [
          [
            `순허수이려면 실수부분이 $0$이므로 $x^2-y^2=${k}$, 곧 $(x+y)(x-y)=${k}$이다.`,
            "실수부분을 $0$으로 놓았으나 인수분해하지 않았다.",
            // 검토 159 ~ 162: 하나씩 넣는 풀이는 넣어 볼 y가 유한함을 밝혀야 한다.
            `$|x|-|y|\\ge 1$이므로 $|x|+|y|\\le ${k}$, 곧 $2|y|+1\\le ${k}$로 $y$의 범위가 한정되는 까닭을 밝히고, 그 범위의 $y$의 값마다 $x^2=y^2+${k}$이 제곱수가 되는 경우를 찾아도 된다.`,
            "실수부분과 허수부분을 모두 $0$으로 놓았다.",
          ],
          [
            `$x+y$와 $x-y$는 곱이 $${k}$인 정수이고, 두 수의 합 $2x$가 짝수이므로 홀짝이 같다. 곱이 $${k}$인 정수의 짝 $${ds.length}$개 가운데 홀짝이 다른 $${odd}$개를 버리면 $(x+y, x-y)$는 ${sums.map(([u, v]) => `$(${u}, ${v})$`).join(", ")}의 $${all.length}$개이다.`,
            "곱이 $" + k + "$인 정수의 짝은 찾았으나 홀짝을 따지지 않았다.",
            // 기준 1에서 허용한 y를 하나씩 넣는 풀이는 이 기준에서도 점수를 받는다(마지막 재검토 HC10201 3).
            "각 짝에서 $x$, $y$를 계산하여 정수가 되는 것만 골라도 된다. 범위 안의 $y$를 모두 조사하여 순서쌍 $(x, y)$를 빠짐없이 구해도 된다.",
            "$x+y$와 $x-y$를 양의 약수로만 보았다.",
          ],
          `$x=\\dfrac{(x+y)+(x-y)}{2}$, $y=\\dfrac{(x+y)-(x-y)}{2}$이므로 순서쌍 $(x, y)$는 ${all.map(([x, y]) => `$(${x}, ${y})$`).join(", ")}이다.`,
          [
            cut.length
              ? `순허수이려면 허수부분 $x+y${sgn(-m)}$이 $0$이 아니어야 하므로 $x+y=${m}$인 순서쌍 ${list(cut.map(([x, y]) => `(${x}, ${y})`))}은 뺀다.`
              : `순허수이려면 허수부분 $x+y${sgn(-m)}$이 $0$이 아니어야 한다. 위의 순서쌍 가운데 $x+y=${m}$인 것은 없으므로 모두 순허수가 된다.`,
            "허수부분이 $0$이 아니어야 함은 썼으나 해당하는 순서쌍을 확인하지 않았다.",
            "각 순서쌍에서 허수부분을 계산하여 $0$이 아님을 확인해도 된다.",
            cut.length
              ? "실수부분이 $0$이면 순허수라고 보아 허수부분을 따지지 않았다."
              : `$x+y=${m}$인 순서쌍이 있다고 보고 하나를 뺐다.`,
          ],
          cut.length
            ? `따라서 구하는 순서쌍 $(x, y)$의 개수는 $${all.length}-${cut.length}=${ans}$이다.`
            : `따라서 구하는 순서쌍 $(x, y)$의 개수는 $${ans}$이다.`,
        ],
      };
    },
    check([k, m]) {
      // 발문의 틀은 (x²-y²-K)+(x+y+M)i이다. 정수를 넣어 두 부분의 값을 직접 센다.
      const [K0, M0] = [int(k), int(m)];
      const zero = pairsIn(-K0, K0, (x, y) => x * x - y * y - K0 === 0);
      const got = zero.filter(([x, y]) => x + y + M0 !== 0).length;
      return res(got, [n(K0)], [n(zero.length)], [eq("x+y", -M0)]);
    },
  }),
];

/** 연립방정식의 정수해 */
function ints2([f, g]: [string, string]): [number, number] {
  const [x, y] = solve([E(f), E(g)], ["x", "y"]).map((v) => int(rat(v)));
  return [x, y];
}
