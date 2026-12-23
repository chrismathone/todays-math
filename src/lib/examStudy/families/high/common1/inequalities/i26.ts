/**
 * HC10226 이차부등식.
 *
 * 이차함수의 그래프가 x축이나 다른 그래프보다 위쪽 · 아래쪽에 있는 범위를 읽어 이차부등식을 푼다.
 * 인수분해 · 근의 공식으로 x축과 만나는 점을 구하고, 판별식이 0 이하이면 그래프와 x축의 위치로 해를 정한다.
 * 해의 조건으로 계수를 정하는 것(HC10228), 항상 성립할 조건(HC10229), 연립이차부등식(HC10230),
 * 절댓값이나 가우스 기호(HC10227)는 쓰지 않는다.
 */
import {
  E,
  coef,
  eq,
  minus,
  n,
  need,
  only,
  plus,
  put,
  res,
  scale,
  times,
  val,
  type Sum,
} from "../../check";
import { plot, type GraphSpec, type Plot, type Pt } from "../../plot";
import { withGraph } from "../../graph";
import {
  spec,
  type HighCase,
  type HighLessonSpecs,
  type Wrong,
} from "../../spec";
import {
  integers,
  realRoots,
  sign,
  size,
  solve,
  sweep,
  writeRegion,
  type Region as Found,
} from "./check";
import {
  ALL,
  F,
  NONE,
  boxAll,
  cx,
  end,
  expr,
  fadd,
  feq,
  fless,
  fneg,
  fv,
  ints,
  join,
  meet,
  num,
  ordered,
  regionT,
  rs,
  single,
  strict,
  texts,
  toggle,
  total,
  type End,
  type Frac,
  type Region,
  type Rel,
} from "./kit";

const FACTOR = "m3-03-01-c5";
const FORMULA = "m3-03-02-c1";
const VERTEX = "m3-04-01-c15";
const SHIFT = "m3-04-01-c16";
const X_CUT = "m3-04-02-c4";
const DISCRIMINANT = "h1-02-08-c1";
const X_AXIS = "h1-02-11-c1";
const CROSSING = "h1-02-11-c2";
const MEETING = "h1-02-11-c3";
const SOLVE = "h1-02-23-c2";
const PROPERTY = "h1-02-23-c1";

/** surd-bounds-integer-sum 의 둘째 조건(발문 순서) — 해설에 쓰는 말과 고르는 규칙 */
const SURD_KEEP: [string, (v: number) => boolean][] = [
  ["홀수인 것", (v) => Math.abs(v % 2) === 1],
  ["음수인 것", (v) => v < 0],
  ["$3$의 배수가 아닌 것", (v) => v % 3 !== 0],
  ["짝수인 것", (v) => v % 2 === 0],
  ["소수인 것", (v) => v === 2 || v === 3 || v === 5 || v === 7],
];

/* ── 검산 쪽 도구 (발문의 글과 그림에 적힌 수만 읽는다) ─────────────────────── */

const endsOf = (r: Found) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v].filter((v) => !!v)) as Sum[];
const sumOf = (z: readonly number[]) => z.reduce((a, b) => a + b, 0);
/** 값 d 와 0 사이에 부등호 rel 이 성립하는가 */
const holdsAt = (d: Sum, rel: string) => {
  const s = sign(d);
  return rel === "<"
    ? s < 0
    : rel === ">"
      ? s > 0
      : /le/.test(rel)
        ? s <= 0
        : s >= 0;
};
/** 다항식들의 곱 (rel) 0 의 해. 인수마다 실근을 구해 나누는 점으로 삼는다. */
function productRegion(factors: readonly Sum[], rel: string): Found {
  const cuts = factors.flatMap((f) => realRoots(f));
  return sweep(cuts, (x) =>
    holdsAt(
      factors.reduce((p, f) => times(p, put(f, "x", x)), n(1)),
      rel,
    ),
  );
}
/** L (rel) R 의 해 */
const compare = (L: Sum, rel: string, R: Sum) =>
  productRegion([minus(L, R)], rel);
/** x축과 x좌표가 p, r 인 점에서 만나고 y절편이 c 인 포물선 */
function parabola(p: number, r: number, c: number): Sum {
  need(p * r !== 0, "y절편으로 이차항의 계수를 정할 수 없습니다.");
  const a = n(c, p * r);
  return times(a, times(E(`x-(${p})`), E(`x-(${r})`)));
}
/** 두 점을 지나는 직선 */
function lineThrough(
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
): Sum {
  const m = n(y2 - y1, x2 - x1);
  return plus(times(m, E(`x-(${x1})`)), n(y1));
}
const relOf = (text: string) =>
  /\\le/.test(text)
    ? "le"
    : /\\ge/.test(text)
      ? "ge"
      : text.includes("<")
        ? "<"
        : ">";

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 이차식 ax^2+bx+c 의 글 */
const qT = (a: number, b: number, c: number) => expr([a, b, c]);
/**
 * x축에 적힌 수가 제 점보다 다른 점(다른 수, 점선의 발)에 가까이 놓이면 다른 점의 수로 읽힌다. 그런 그림은 던진다.
 * 이름표는 가운데 맞춤으로 px(x)+dx 에 놓인다(plot.ts 의 UNDER). 지면의 폭 320, 여백 48 도 plot.ts 의 값이다.
 */
export function clearX(fig: GraphSpec): GraphSpec {
  const [x0, x1] = fig.xRange as [number, number];
  const px = (x: number) => 48 + ((x - x0) / (x1 - x0)) * (320 - 96);
  const labels = (
    fig.labels as { at: number[]; dx: number; anchor: string; text: string }[]
  ).filter(
    (l) => l.at[1] === 0 && /^\$-?\d+\$$/.test(l.text) && l.anchor === "middle",
  );
  const segs = (fig.segments ?? []) as {
    from: number[];
    to: number[];
    dashed?: boolean;
  }[];
  const feet = [
    ...labels.map((l) => l.at[0]),
    ...segs
      .filter((s) => s.dashed && s.from[0] === s.to[0])
      .map((s) => s.from[0]),
  ];
  for (const l of labels) {
    const c = px(l.at[0]) + Number(l.dx);
    const own = Math.abs(c - px(l.at[0]));
    for (const f of feet)
      if (f !== l.at[0])
        need(
          Math.abs(c - px(f)) > own + 5,
          `x축에 적힌 ${l.text}의 자리가 $x=${f}$에 더 가깝습니다.`,
        );
  }
  clearCurve(fig);
  return fig;
}
/**
 * 그래프의 이름과 y축의 수가 그래프에 닿아 보이지 않는가. 공용 plot.ts 는 글자 상자만
 * 피하므로, 괄호의 아래 끝이나 글자 옆이 곡선에 붙는 것은 여기서 따로 막는다.
 */
function clearCurve(fig: GraphSpec) {
  const [x0, x1] = fig.xRange as [number, number];
  const [y0, y1] = fig.yRange as [number, number];
  const P = ([x, y]: number[]) => [
    48 + ((x - x0) / (x1 - x0)) * 224,
    280 - 48 - ((y - y0) / (y1 - y0)) * 184,
  ];
  const curves = (fig.curves ?? []) as {
    coefficients: number[];
    domain: number[];
  }[];
  const ink = curves.map(({ coefficients: c, domain: [a, b] }) =>
    Array.from({ length: 401 }, (_, i) => {
      const x = a + ((b - a) * i) / 400;
      return P([x, c.reduce((s, k) => s * x + k, 0)]);
    }),
  );
  const em = (ch: string) =>
    ch === "="
      ? 1.34
      : /[-+]/.test(ch)
        ? 0.8
        : /[()]/.test(ch)
          ? 0.4
          : /[A-Z]/.test(ch)
            ? 0.8
            : 0.58;
  for (const l of fig.labels as {
    at: number[];
    dx: number;
    dy: number;
    anchor: string;
    text: string;
  }[]) {
    // y절편의 수는 그래프가 지나는 점 바로 옆에 적으니 가까운 것이 맞다. 이름만 잰다.
    if (!/^\$y=/.test(l.text)) continue;
    const w =
      [...l.text.replace(/[$^{}\\]/g, "")].reduce((s, ch) => s + em(ch), 0) *
      17;
    const [u, v] = P(l.at);
    const x = u + Number(l.dx);
    const y = v + Number(l.dy);
    const left =
      l.anchor === "start" ? x : l.anchor === "end" ? x - w : x - w / 2;
    // 괄호와 y 의 꼬리는 글자 상자의 아래로 더 내려온다. 그림으로 맞추어 보니
    // 이 상자에서 2 떨어지면 틈이 보이고, 0 이면 괄호가 곡선의 끝에 붙었다(HC10226 94번).
    const [L, T, R, B] = [left, y - 14, left + w, y + 8];
    ink.forEach((pts, i) => {
      const gap = Math.min(
        ...pts.map(([p, q]) =>
          Math.hypot(Math.max(L - p, 0, p - R), Math.max(T - q, 0, q - B)),
        ),
      );
      need(gap > 1, `${l.text}가 ${i + 1}번째 그래프에 닿아 보입니다.`);
    });
  }
}
/**
 * 그림을 그리고 clearX 로 잰다. 걸리면 그림의 틀을 옆이나 위아래로 넓혀(공용 plot 의 reach)
 * 이름표가 다른 자리에 놓이게 해 본다. 처음 틀이 통과하면 그림은 그대로이다.
 */
export function plotX(p: Plot): GraphSpec {
  const base = plot(p);
  const [x0, x1] = base.xRange as [number, number];
  const [y0, y1] = base.yRange as [number, number];
  const [dx, dy] = [(x1 - x0) * 0.15, (y1 - y0) * 0.15];
  const wider: Pt[][] = [
    [],
    [[0, y1 + dy]],
    [[x0 - dx, 0]],
    [[x1 + dx, 0]],
    [[0, y0 - dy]],
    [
      [x0 - dx, 0],
      [x1 + dx, 0],
    ],
    [[0, y1 + 2 * dy]],
    [
      [x0 - dx, 0],
      [0, y1 + dy],
    ],
    [
      [x1 + dx, 0],
      [0, y1 + dy],
    ],
    [
      [x0 - dx, 0],
      [0, y0 - dy],
    ],
    [
      [x1 + dx, 0],
      [0, y0 - dy],
    ],
    [[0, y0 - 2 * dy]],
  ];
  let first: unknown;
  for (const more of wider)
    try {
      return clearX(
        more.length
          ? plot({ ...p, reach: [...(p.reach ?? []), ...more] })
          : base,
      );
    } catch (e) {
      first ??= e;
    }
  throw first;
}
/** 그림의 두 근과 y절편으로 f(x)=a(x-p)(x-r) 의 a 를 구하는 문장 */
function aStep(p: number, r: number, c: number): string {
  const a = c / (p * r);
  need(Number.isInteger(a) && a !== 0, "y절편으로 정한 a가 정수가 아닙니다.");
  return `그림에서 $f(x)=a(${expr([1, -p])})(${expr([1, -r])})$로 놓으면 $f(0)=a\\times ${paren(-p)}\\times ${paren(-r)}=${c}$이므로 $a=${a}$이다.`;
}
/** 곱셈 기호 뒤의 수. 음수만 괄호로 감싼다. */
const paren = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 수 a 에서 수 b 를 빼는 식. 음수만 괄호로 감싼다. */
const less = (a: number, b: number) => (b < 0 ? `${a}-(${b})` : `${a}-${b}`);
/** 근 p 의 일차 인수 «x-p» 또는 «2x+1» */
function factorOf(p: Frac): string {
  return expr([p.d, -p.n]);
}
const wrapF = (t: string) => (/[+-]/.test(t.slice(1)) ? `(${t})` : t);
/** k(x-p)(x-r) 꼴의 인수분해. k 는 근의 분모를 곱한 뒤에 남는 수이다. */
function factT(k: number, p: Frac, r: Frac): string {
  const [u, v] = [factorOf(p), factorOf(r)];
  const head = k === 1 ? "" : k === -1 ? "-" : `${k}`;
  if (feq(p, r)) return `${head}(${u})^2`;
  // 근이 0 이면 그 인수는 괄호 없이 x 로 쓴다.
  if (u === "x") return `${head}x(${v})`;
  if (v === "x") return `${head}x(${u})`;
  return `${head}(${u})(${v})`;
}
/** k(x-p)(x-r) 를 전개한 계수 */
function coeffs(k: number, p: Frac, r: Frac): [number, number, number] {
  return [k * p.d * r.d, -k * (p.n * r.d + r.n * p.d), k * p.n * r.n];
}
const above = (rel: Rel) => rel === ">" || rel === "\\ge";
/** 이차항의 계수가 k 이고 x축과 p ≤ r 에서 만나는(같으면 접하는) 이차함수 y 에 대하여 y (rel) 0 의 해 */
function signed(k: number, p: Frac, r: Frac, rel: Rel): Region {
  const outside = (above(rel) ? 1 : -1) * k > 0;
  const eq0 = !strict(rel);
  if (feq(p, r)) {
    if (outside)
      return eq0 ? ALL : [{ hi: end(p, false) }, { lo: end(p, false) }];
    return eq0 ? [{ lo: end(p, true), hi: end(p, true) }] : NONE;
  }
  return outside
    ? join(single(eq0 ? "\\le" : "<", p), single(eq0 ? "\\ge" : ">", r))
    : meet(single(eq0 ? "\\ge" : ">", p), single(eq0 ? "\\le" : "<", r));
}
/** «…로 답했다» — 답이 «해는 없다»처럼 문장이면 «해가 없다고 답했다» */
const answered = (ans: string) =>
  /다$/.test(ans)
    ? `${ans.replace(/는 없다$/, "가 없다")}고 답했다`
    : `${ans}로 답했다`;
/** 부등호를 반대 방향으로 (등호는 그대로) */
const turn = (r: Rel): Rel =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\le" ? "\\ge" : "\\le";
/** 등호와 방향을 모두 바꾼 부등호 (해에 속하지 않는 범위) */
const negate = (r: Rel): Rel => toggle(turn(r));
/** 그래프가 x축보다 어느 쪽에 있는 범위를 고르는가 */
const sideWord = (rel: Rel) => (above(rel) ? "위쪽" : "아래쪽");
/** y (rel) 0 의 범위를 그래프로 읽는 문장 */
function readT(name: string, rel: Rel, meets: string): string {
  const base = `${name}${rs(rel)}0$인 $x$의 값의 범위는 그래프가 $x$축보다 ${sideWord(rel)}에 있는 부분`;
  return strict(rel)
    ? `$${base}이고, 등호가 없으므로 ${meets}은 넣지 않는다.`
    : `$${base}과 ${meets}이다.`;
}

/** √D 를 포함한 두 근 (-b ± √D)/(2a). a > 0 */
function surd(a: number, b: number, c: number): [End, End] {
  const D = b * b - 4 * a * c;
  need(a > 0 && D > 0, "서로 다른 두 실근이 아닙니다.");
  let [m, s] = [1, D];
  for (let k = 2; k * k <= s; k++)
    while (s % (k * k) === 0) {
      s /= k * k;
      m *= k;
    }
  need(s > 1, "근이 유리수입니다.");
  const g = gcd(gcd(b, m), 2 * a);
  const [B, M, A] = [-b / g, m / g, (2 * a) / g];
  const rootT = `${M === 1 ? "" : M}\\sqrt{${s}}`;
  const top = (pm: "-" | "+") =>
    B ? `${B}${pm}${rootT}` : `${pm === "-" ? "-" : ""}${rootT}`;
  const t = (pm: "-" | "+") =>
    A === 1 ? top(pm) : `\\dfrac{${top(pm)}}{${A}}`;
  const v = (pm: number) => (B + pm * M * Math.sqrt(s)) / A;
  return [
    { v: v(-1), t: t("-"), in: true },
    { v: v(1), t: t("+"), in: true },
  ];
}

/* ── 그림 ─────────────────────────────────────────────────────────────────── */

/** 이차항의 계수 a, x축과 만나는 점 p, r 인 포물선의 계수 */
const through = (a: number, p: number, r: number): [number, number, number] => [
  a,
  -a * (p + r),
  a * p * r,
];
const at2 = (c: readonly number[], x: number) =>
  c.reduce((s, k) => s * x + k, 0);

export const i26: HighLessonSpecs = {
  lesson: "HC10226",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "factor-solve",
      format: "객관식",
      difficulty: "기본",
      title: "인수분해로 푸는 이차부등식",
      ability: "calculation",
      plan: "이차항의 계수를 양수로 맞추고 인수분해하여 그래프가 x축과 만나는 점을 구한 뒤, 부등호에 맞는 쪽의 범위를 고른다.",
      why: "인수분해 한 번과 그래프의 위아래 판단 한 번으로 풀린다.",
      concepts: [1, 2],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: `이차부등식 $@$의 해는?`,
      args: [
        [1, [-2, 1], [3, 1], "\\le"],
        [-1, [-2, 1], [4, 1], "<"],
        [1, [-1, 2], [3, 1], ">"],
        [-1, [-2, 1], [3, 2], "\\ge"],
        [1, [-6, 1], [2, 1], "\\ge"],
      ] as [s: 1 | -1, p: [number, number], r: [number, number], rel: Rel][],
      make(
        s: 1 | -1,
        [pn, pd]: [number, number],
        [rn, rd]: [number, number],
        rel: Rel,
      ) {
        const [p, r] = [F(pn, pd), F(rn, rd)];
        const [a, b, c] = coeffs(s, p, r);
        // 이차항의 계수를 양수로 맞춘 식
        const std = s < 0 ? turn(rel) : rel;
        const [A, B, C] = coeffs(1, p, r);
        const stdT = `${qT(A, B, C)}${rs(std)}0`;
        const fact = factT(1, p, r);
        const answer = regionT(signed(1, p, r, std));
        const [mp, mr] = [fneg(p), fneg(r)];
        const swapped = factT(1, mp, mr);
        const lowFirst = fless(mp, mr) ? [mp, mr] : [mr, mp];
        const list: [string, string][] = [
          ...(s < 0
            ? [
                [
                  regionT(signed(1, p, r, rel)),
                  `양변에 $-1$을 곱하고 부등호의 방향을 바꾸지 않아 $${qT(A, B, C)}${rs(rel)}0$을 풀었다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(signed(1, lowFirst[0], lowFirst[1], std)),
            `$${qT(A, B, C)}$를 $${swapped}$로 잘못 인수분해하여 $${swapped}${rs(std)}0$을 풀었다.`,
          ],
          [
            regionT(signed(1, p, r, toggle(std))),
            strict(std)
              ? `부등호에 등호가 없는데 그래프가 $x$축과 만나는 두 점도 해에 넣었다.`
              : `부등호에 등호가 있는데 그래프가 $x$축과 만나는 두 점을 해에서 뺐다.`,
          ],
          [
            regionT(signed(1, p, r, turn(std))),
            `부등호의 방향과 반대로 그래프가 $x$축보다 ${sideWord(turn(std))}에 있는 범위를 골랐다.`,
          ],
          [
            regionT(signed(1, p, r, negate(std))),
            `부등호의 방향과 등호를 모두 반대로 읽어 $${qT(A, B, C)}${rs(negate(std))}0$의 해를 구했다.`,
          ],
        ];
        return {
          branch: `${s < 0 ? "이차항의 계수가 음수" : "이차항의 계수가 양수"}, ${above(std) ? "두 근의 바깥" : "두 근 사이"}`,
          slots: [`${qT(a, b, c)}${rs(rel)}0`],
          answer,
          steps: [
            s < 0
              ? `양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${stdT}$이다.`
              : `좌변의 이차식을 인수분해한다.`,
            `$${qT(A, B, C)}=${fact}$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 $x=${num(p)}$, $x=${num(r)}$인 두 점에서 만난다.`,
            `이차항의 계수가 양수이므로 그래프는 아래로 볼록하다.`,
            readT("y", std, "$x$축과 만나는 두 점"),
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(writeRegion(r), endsOf(r));
      },
    }),
    spec({
      key: "graph-line-integer-sum",
      format: "객관식",
      difficulty: "기본",
      title: "포물선과 직선의 그림에서 읽는 부등식의 정수인 해의 합",
      ability: "understanding",
      plan: "두 그래프가 만나는 점의 x좌표 사이에서 포물선이 직선보다 위쪽인지 아래쪽인지를 그림으로 읽고, 그 범위의 정수를 더한다.",
      why: "그림에서 두 교점의 x좌표를 읽고 위아래를 한 번 판단하면 된다.",
      concepts: [4, 2],
      pre: [CROSSING, X_CUT],
      figure: {
        only: "두 그래프가 만나는 두 점의 좌표와 이차함수의 그래프가 x축과 만나는 두 점의 x좌표",
      },
      prompt: `이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 두 점에서 만날 때, 부등식 $@$를 만족시키는 모든 정수 $x$의 값의 합은?`,
      // x축에 적는 네 수는 서로 2 이상 떨어뜨려 수가 다른 점의 점선 밑에 놓이지 않게 한다(clearX).
      args: [
        [-1, -2, 6, 2, 4, ">", 0, 0],
        [1, -3, 6, -2, 4, "<", 1, 0],
        [-1, -1, 7, -3, 4, "\\ge", 2, 1],
        [1, -5, 2, -3, 5, "\\le", 3, 0],
        [1, -4, 5, -2, 7, "\\le", 4, 1],
      ] as [
        a: number,
        s: number,
        t: number,
        p: number,
        r: number,
        rel: Rel,
        under: number,
        swap: number,
      ][],
      make(
        a: number,
        s: number,
        t: number,
        p: number,
        r: number,
        rel: Rel,
        under: number,
        swap: number,
      ) {
        need(
          a > 0 !== above(rel),
          "포물선이 직선보다 아래(위)인 두 교점 사이가 아닙니다.",
        );
        const shown = swap ? `g(x)${rs(turn(rel))}f(x)` : `f(x)${rs(rel)}g(x)`;
        const c = through(a, s, t);
        const [yp, yr] = [at2(c, p), at2(c, r)];
        const m = (yr - yp) / (r - p);
        const eq0 = !strict(rel);
        const between = (lo: number, hi: number, inside: boolean): number[] =>
          ints(
            meet(
              single(inside ? "\\ge" : ">", lo),
              single(inside ? "\\le" : "<", hi),
            ),
          );
        const z = between(p, r, eq0);
        const N = total(z);
        const say = (w: readonly number[], why: string): [number, string] => [
          total(w),
          `${why} 정수 $${w.join(", ")}$의 합을 $${addT(w)}$로 구했다.`,
        ];
        const side = a > 0 ? "아래쪽" : "위쪽";
        const list: [number, string][] = [
          say(
            between(p, r, !eq0),
            eq0
              ? `부등호에 등호가 있는데 두 교점의 $x$좌표 $${p}$, $${r}$을 빼고`
              : `부등호에 등호가 없는데 두 교점의 $x$좌표 $${p}$, $${r}$을 넣고`,
          ),
          say(
            between(s, t, eq0),
            `부등식을 $f(x)${rs(rel)}0$으로 보아 그래프가 $x$축과 만나는 두 점 $${s}$, $${t}$ 사이를 범위로 잡고`,
          ),
          say(
            eq0 ? between(p, r, true).filter((v) => v !== r) : [...z, p],
            eq0
              ? `부등호에 등호가 있는데 오른쪽 교점의 $x$좌표 $${r}$만 빼고`
              : `부등호에 등호가 없는데 왼쪽 교점의 $x$좌표 $${p}$를 넣고`,
          ),
          say(
            eq0 ? between(p, r, true).filter((v) => v !== p) : [...z, r],
            eq0
              ? `부등호에 등호가 있는데 왼쪽 교점의 $x$좌표 $${p}$만 빼고`
              : `부등호에 등호가 없는데 오른쪽 교점의 $x$좌표 $${r}$를 넣고`,
          ),
          say(
            between(s, t, !eq0),
            `부등식을 $f(x)${rs(toggle(rel))}0$으로 보아 그래프가 $x$축과 만나는 두 점 $${s}$, $${t}$ 사이를 범위로 잡고`,
          ),
        ];
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, ${eq0 ? "끝점 포함" : "끝점 제외"}`,
          slots: [shown],
          answer: `$${N}$`,
          figure: plotX({
            curves: [
              { c, name: "y=f(x)" },
              { c: [m, yp - m * p], name: "y=g(x)" },
            ],
            x: [s, t, p, r],
            y: [yp, yr],
            dots: [
              { at: [p, yp], guide: "xy" },
              { at: [r, yr], guide: "xy" },
            ],
          }),
          steps: [
            `그림에서 두 그래프는 $x$좌표가 $${p}$, $${r}$인 두 점에서 만난다.`,
            `$${p}<x<${r}$에서는 이차함수의 그래프가 직선보다 ${side}에 있고, $x<${p}$ 또는 $x>${r}$에서는 그 반대쪽에 있다.`,
            `$${shown}$인 $x$의 값의 범위는 이차함수의 그래프가 직선보다 ${side}에 있는 부분${eq0 ? "과 두 교점" : ""}이므로 $${p}${eq0 ? "\\le " : "<"}x${eq0 ? "\\le " : "<"}${r}$이다. 그래프가 $x$축과 만나는 점은 이 부등식과 관계가 없다.`,
            `이 범위의 정수는 $${z.join(", ")}$이다.`,
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
          wrong: ordered(N, list, under),
        };
      },
      check([text], _form, _choices, g) {
        need(g.marks.length === 2, "두 그래프가 만나는 두 점이 아닙니다.");
        const [[p, yp], [r, yr]] = g.marks;
        const [s, t] = g.x.filter((v) => v !== p && v !== r);
        need(g.x.length === 4, "x축에 적힌 수가 넷이 아닙니다.");
        const f = times(
          n(yp, (p - s) * (p - t)),
          times(E(`x-(${s})`), E(`x-(${t})`)),
        );
        const line = lineThrough([p, yp], [r, yr]);
        need(/^[fg]\(x\)/.test(text), "두 함수의 부등식이 아닙니다.");
        const region = text.startsWith("f")
          ? compare(f, relOf(text), line)
          : compare(line, relOf(text), f);
        return withGraph(res(sumOf(integers(region)), endsOf(region)), {
          curves: [
            { f, name: "y=f(x)" },
            { f: line, name: "y=g(x)" },
          ],
          x: g.x,
          y: g.y,
          dots: g.marks.map((m) => ({ at: m })),
        });
      },
    }),
    spec({
      key: "formula-integer-count",
      format: "단답형",
      difficulty: "기본",
      title: "근의 공식으로 끝점을 구하는 이차부등식의 정수인 해의 개수",
      ability: "calculation",
      plan: "근의 공식으로 이차방정식의 두 근을 구해 해의 범위를 쓰고, 무리수인 끝점이 어느 두 정수 사이에 있는지 어림하여 정수를 센다.",
      why: "근의 공식과 제곱근의 어림을 이어 쓰면 된다.",
      concepts: [1, 2],
      pre: [FORMULA, X_CUT, PROPERTY],
      prompt: `이차부등식 $@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
      args: [
        [1, -4, 2, "<"],
        [1, 2, -4, "\\le"],
        [1, -10, 15, "<"],
        [-1, 2, 19, ">"],
        [1, 4, -29, "\\le"],
      ] as [a: number, b: number, c: number, rel: Rel][],
      make(a: number, b: number, c: number, rel: Rel) {
        const std = a < 0 ? turn(rel) : rel;
        need(!above(std), "두 근 사이가 아닙니다.");
        const [A, B, C] = a < 0 ? [-a, -b, -c] : [a, b, c];
        const [lo, hi] = surd(A, B, C);
        const R = [
          { lo: { ...lo, in: !strict(std) }, hi: { ...hi, in: !strict(std) } },
        ];
        const z = ints(R);
        const [, mT, sT] = /(\d*)\\sqrt\{(\d+)\}/.exec(hi.t)!;
        const [M, S] = [Number(mT || 1), Number(sT)];
        const rootT = `${mT}\\sqrt{${S}}`;
        const k = Math.floor(Math.sqrt(M * M * S));
        return {
          branch: a < 0 ? "이차항의 계수가 음수" : "이차항의 계수가 양수",
          slots: [`${qT(a, b, c)}${rs(rel)}0`],
          answer: `$${z.length}$`,
          steps: [
            a < 0
              ? `양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${qT(A, B, C)}${rs(std)}0$이다.`
              : `좌변의 이차식은 정수의 범위에서 인수분해되지 않으므로 근의 공식을 쓴다.`,
            `$${qT(A, B, C)}=0$에서 근의 공식으로 $x=${lo.t}$ 또는 $x=${hi.t}$이다.`,
            `그래프가 아래로 볼록하므로 해는 $${lo.t}${rs(std)}x${rs(std)}${hi.t}$이다.`,
            `${M > 1 ? `$${rootT}=\\sqrt{${M * M * S}}$이고 ` : ""}$${k * k}<${M * M * S}<${(k + 1) * (k + 1)}$이므로 $${k}<${rootT}<${k + 1}$이고, 두 끝점은 $${Math.floor(lo.v)}<${lo.t}<${Math.floor(lo.v) + 1}$, $${Math.floor(hi.v)}<${hi.t}<${Math.floor(hi.v) + 1}$이다.`,
            `따라서 정수 $x$는 $${z[0]}$부터 $${z[z.length - 1]}$까지 $${z.length}$개이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(integers(r).length, endsOf(r));
      },
    }),
    spec({
      key: "expand-integer-sum",
      format: "단답형",
      difficulty: "기본",
      title: "전개하고 이항하여 푸는 이차부등식의 정수인 해의 합",
      ability: "understanding",
      plan: "곱을 전개하고 우변을 이항하여 이차항의 계수가 양수인 꼴로 정리한 뒤 인수분해하여 해를 구하고 정수를 더한다.",
      why: "정리와 인수분해를 한 번씩 하고 정수를 더하면 된다.",
      concepts: [1],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: `부등식 $@$의 해 가운데 정수인 것을 모두 더한 값을 구하시오.`,
      args: [
        [1, -4, 2, 3, "\\le", 0],
        [-2, 3, -3, 5, "<", 0],
        [0, 6, -7, 2, "\\le", 0],
        [1, -3, 0, 5, "<", 1],
        [2, 2, -4, 1, "\\le", 0],
      ] as [
        u: number,
        v: number,
        p: number,
        r: number,
        rel: Rel,
        flipped: number,
      ][],
      make(
        u: number,
        v: number,
        p: number,
        r: number,
        rel: Rel,
        flipped: number,
      ) {
        // (x+u)(x+v) - (mx+k) = (x-p)(x-r)
        const m = u + v + p + r;
        const k = u * v - p * r;
        const prodT =
          u === v
            ? `(${expr([1, u])})^2`
            : u === 0
              ? `x(${expr([1, v])})`
              : `(${expr([1, u])})(${expr([1, v])})`;
        const lineT = expr([m, k]);
        const text = flipped
          ? `${lineT}${rs(turn(rel))}${prodT}`
          : `${prodT}${rs(rel)}${lineT}`;
        const [A, B, C] = through(1, p, r);
        const R = signed(1, F(p), F(r), rel);
        const z = ints(R);
        return {
          branch: flipped ? "곱이 우변에 있음" : "곱이 좌변에 있음",
          slots: [text],
          answer: `$${total(z)}$`,
          steps: [
            `${flipped ? "우변" : "좌변"}을 전개하면 $${qT(1, u + v, u * v)}$이다.`,
            `이차식이 좌변에 오도록 이항하여 정리하면 $${qT(A, B, C)}${rs(rel)}0$이다.`,
            `$${qT(A, B, C)}=${factT(1, F(p), F(r))}$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 $x=${p}$, $x=${r}$에서 만나고 아래로 볼록하다.`,
            `${readT("y", rel, "$x$축과 만나는 두 점")} 곧 해는 ${regionT(R)}이다.`,
            `이 범위의 정수는 $${z.join(", ")}$이고, 그 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        return res(sumOf(integers(r)), endsOf(r));
      },
    }),
    spec({
      key: "negative-lead-reason",
      format: "서술형",
      difficulty: "기본",
      title: "이차항의 계수가 음수인 이차부등식을 정리하여 풀기",
      ability: "reasoning",
      plan: "이항하여 정리한 뒤 양변에 -1을 곱하며 부등호의 방향을 바꾸고, 인수분해로 x축과 만나는 점을 구해 그래프의 위아래로 범위를 고른다.",
      why: "정리, 인수분해, 범위 고르기를 차례로 하면 된다.",
      concepts: [1, 2],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: `이차부등식 $@$의 해를 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, [-1, 1], [4, 1], "\\ge", 2, -3],
        [1, [-3, 1], [1, 2], "<", 1, 4],
        [1, [2, 1], [6, 1], "\\le", -3, 1],
        [1, [-2, 3], [1, 1], ">", 4, 0],
        [1, [-4, 1], [2, 1], "<", 1, -1],
      ] as [
        k: number,
        p: [number, number],
        r: [number, number],
        std: Rel,
        d: number,
        e: number,
      ][],
      make(
        k: number,
        [pn, pd]: [number, number],
        [rn, rd]: [number, number],
        std: Rel,
        d: number,
        e: number,
      ) {
        const [p, r] = [F(pn, pd), F(rn, rd)];
        const [A, B, C] = coeffs(k, p, r);
        const rel = turn(std);
        const lineT = expr([d, e]);
        const text = `${qT(-A, -B + d, -C + e)}${rs(rel)}${lineT}`;
        const moved = `${qT(-A, -B, -C)}${rs(rel)}0`;
        const stdT = `${qT(A, B, C)}${rs(std)}0`;
        const R = signed(1, p, r, std);
        const answer = regionT(R);
        const fact = factT(k, p, r);
        const [wp, wr] = [fneg(p), fneg(r)];
        const wrongFact = factT(k, wp, wr);
        // 두 근 사이의 정수 하나에서 부호를 본다.
        const probe = Math.floor(fv(p)) + 1;
        need(fless(F(probe), r), "두 근 사이에 정수가 없습니다.");
        const atMid = A * probe * probe + B * probe + C;
        const opposite = regionT(signed(1, p, r, turn(std)));
        return {
          branch: above(std) ? "두 근의 바깥" : "두 근 사이",
          slots: [text],
          answer,
          steps: [
            `우변을 좌변으로 이항하고 이차항의 계수가 양수가 되도록 정리한다.`,
            [
              `우변을 이항하여 정리하면 $${moved}$이고, 양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${stdT}$이다.`,
              `이항하여 $${moved}$로 정리했으나 그 뒤를 잇지 못했다.`,
              `$-1$을 곱하지 않고 위로 볼록한 이차함수 $y=${qT(-A, -B, -C)}$의 그래프가 $x$축보다 ${sideWord(rel)}에 있는 범위를 찾아도 된다.`,
              `양변에 $-1$을 곱하고 부등호의 방향을 바꾸지 않아 $${qT(A, B, C)}${rs(rel)}0$을 풀었다.`,
            ],
            [
              `$${qT(A, B, C)}=${fact}$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 $x=${num(p)}$, $x=${num(r)}$에서 만나고 아래로 볼록하다.`,
              `$x$축과 만나는 두 점은 구했으나 그래프가 볼록한 방향을 쓰지 못했다.`,
              `근의 공식으로 $${qT(A, B, C)}=0$의 두 근 $x=${num(p)}$, $x=${num(r)}$를 구해도 된다. $-1$을 곱하지 않았으면 $${qT(-A, -B, -C)}=${factT(-k, p, r)}$이므로 이차함수 $y=${qT(-A, -B, -C)}$의 그래프가 $x$축과 $x=${num(p)}$, $x=${num(r)}$에서 만나고 위로 볼록하다고 써도 된다.`,
              `$${wrongFact}$로 잘못 인수분해하여 $x=${num(wp)}$, $x=${num(wr)}$에서 만난다고 보았다.`,
            ],
            [
              `$${stdT}$인 범위는 그래프가 $x$축보다 ${sideWord(std)}에 있는 부분${strict(std) ? "이고, 등호가 없어 두 점은 넣지 않으므로" : "과 $x$축과 만나는 두 점이므로"} 해는 ${answer}이다.`,
              `그래프가 $x$축보다 ${sideWord(std)}에 있는 범위는 골랐으나 두 점의 포함 여부를 정하지 못했다.`,
              `두 근 사이의 수 $x=${probe}$에서 좌변의 값이 $${atMid}$이므로 ${above(std) ? "두 근 사이에서는 성립하지 않아 두 근의 바깥쪽을" : "두 근 사이에서 성립하여 두 근 사이를"} 고르고, ${strict(std) ? "등호가 없으므로 두 근을 빼도" : "등호가 있으므로 두 근을 넣어도"} 된다. $-1$을 곱하지 않았으면 위로 볼록한 그래프 $y=${qT(-A, -B, -C)}$가 $x$축보다 ${sideWord(rel)}에 있는 부분${strict(rel) ? "" : "과 $x$축과 만나는 두 점"}을 골라 ${answer}을 얻어도 된다.`,
              `부등호의 방향과 반대로 그래프가 $x$축보다 ${sideWord(turn(std))}에 있는 범위를 골라 ${answered(opposite)}.`,
            ],
            `따라서 구하는 해는 ${answer}이다.`,
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        const [L, R] = sides(text);
        let f = minus(L, R);
        if (sign(coef(f, "x", 2)) < 0) f = scale(f, -1);
        return res(writeRegion(r), [f], realRoots(f), endsOf(r));
      },
    }),
    spec({
      key: "discriminant-reason",
      format: "서술형",
      difficulty: "기본",
      title: "판별식이 0 이하인 이차부등식의 해",
      ability: "understanding",
      plan: "이항하여 정리한 이차식의 판별식으로 그래프와 x축의 위치(접함 또는 만나지 않음)를 정하고, 부등호와 등호에 맞게 해를 쓴다.",
      why: "판별식을 구하고 그래프의 위치에서 해를 읽으면 된다.",
      concepts: [3, 2],
      pre: [DISCRIMINANT, X_AXIS, PROPERTY],
      prompt: `부등식 $@$의 해를 구하고, 그 과정을 서술하시오.`,
      args: [
        // 판별식이 0 이고 등호가 있어 접점까지 해에 드는 «모든 실수» — 판별식이 음수인 «모든 실수»와 판단이 다르다
        // (총괄 결정: 이 유형만 «판별식의 부호와 답의 짝»이 다르면 된다). -1 을 곱해야 한다.
        [[0, 4, 0], "\\le", [4, 0, 1], 0],
        [[1, 3, 0], "\\le", [1, -1], 0],
        [[1, -4, 8], "<", [2, -2], 0],
        [[0, 2, 1], "<", [1, 4, 4], 1],
        [[-1, 2, 0], "<", [0, 0, 1], 0],
      ] as [L: number[], rel: Rel, R: number[], back: number][],
      make(L: number[], rel: Rel, R: number[], back: number) {
        const pad = (v: number[]) => [...Array(3 - v.length).fill(0), ...v];
        const [l, rr] = [pad(L), pad(R)];
        // back 이면 우변의 이차식으로 옮긴다: 0 rel' (R - L)
        const raw = back
          ? rr.map((v, i) => v - l[i])
          : l.map((v, i) => v - rr[i]);
        const rawRel = back ? turn(rel) : rel;
        const flip = raw[0] < 0;
        const [A, B, C] = flip ? raw.map((v) => -v) : raw;
        const std = flip ? turn(rawRel) : rawRel;
        const D = B * B - 4 * A * C;
        need(D <= 0, "판별식이 양수입니다.");
        const showT = (v: number[]) =>
          v[0] ? qT(v[0], v[1], v[2]) : expr([v[1], v[2]]);
        const text = `${showT(l)}${rs(rel)}${showT(rr)}`;
        const p = F(-B, 2 * A);
        const R0 = signed(1, p, p, std);
        const answer =
          D === 0 ? regionT(R0) : above(std) ? "모든 실수" : "해는 없다";
        const top = C - (B * B) / (4 * A);
        // A(x-p)^2 를 (p 의 분모)를 묶은 꼴 k(dx-n)^2 로 쓴다 — 소수가 나오지 않게.
        const kq = A / (p.d * p.d);
        need(Number.isInteger(kq), "완전제곱식의 계수가 정수가 아닙니다.");
        const sq = `${kq === 1 ? "" : kq}(${factorOf(p)})^2`;
        const stdT = `${qT(A, B, C)}${rs(std)}0`;
        const tidy = back
          ? `좌변을 우변으로 이항하여 정리하면 $0${rs(rel)}${qT(raw[0], raw[1], raw[2])}$, 곧 $${qT(raw[0], raw[1], raw[2])}${rs(rawRel)}0$이다.`
          : `우변을 이항하여 정리하면 $${qT(raw[0], raw[1], raw[2])}${rs(rawRel)}0$이다.`;
        const wrongD = B * B + 4 * A * C;
        const answerOther =
          D === 0
            ? strict(std)
              ? above(std)
                ? "모든 실수"
                : `$x=${num(p)}$`
              : above(std)
                ? `$x\\ne ${num(p)}$인 모든 실수`
                : "해는 없다"
            : above(std)
              ? "해는 없다"
              : "모든 실수";
        return {
          branch: `${D === 0 ? "판별식이 0" : "판별식이 음수"}, ${above(std) ? "양수인 범위" : "음수인 범위"}, ${strict(std) ? "등호 없음" : "등호 있음"}`,
          slots: [text],
          answer,
          steps: [
            flip
              ? `${tidy.replace(/이다\.$/, "")}이고, 양변에 $-1$을 곱하면 $${stdT}$이다.`
              : tidy.includes(stdT)
                ? tidy
                : `${tidy.replace(/이다\.$/, "")}이고, 이는 $${stdT}$와 같다.`,
            [
              `이차방정식 $${qT(A, B, C)}=0$의 판별식은 $D=${B < 0 ? `(${B})` : B}^2-4\\times ${A}\\times ${C < 0 ? `(${C})` : C}=${D}$이다.`,
              `판별식의 식은 세웠으나 값을 구하지 못했다.`,
              `$${qT(A, B, C)}=${sq}${top ? `+${top}` : ""}$로 고쳐 써서 같은 결론을 얻어도 된다.`,
              `판별식을 $b^2+4ac$로 계산하여 $D=${wrongD}$로 보았다.`,
            ],
            [
              D === 0
                ? `$D=0$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 $x=${num(p)}$인 점에서 접하고, 아래로 볼록하므로 그 밖의 점은 모두 $x$축보다 위쪽에 있다.`
                : `$D<0$이므로 이차함수 $y=${qT(A, B, C)}$의 그래프는 $x$축과 만나지 않고, 아래로 볼록하므로 모든 점이 $x$축보다 위쪽에 있다. 실제로 $${qT(A, B, C)}=${sq}+${top}$이므로 $y$의 최솟값은 $${top}$이다.`,
              `판별식의 부호는 구했으나 그래프와 $x$축의 위치 관계를 쓰지 못했다.`,
              D === 0
                ? `$${sq}$은 $x=${num(p)}$일 때 $0$이고 그 밖의 $x$에서는 양수임을 써도 된다.`
                : `$${sq}+${top}$은 모든 $x$에서 $${top}$ 이상임을 써도 된다.`,
              D === 0
                ? `$D=0$인데 그래프가 $x$축과 두 점에서 만난다고 보았다.`
                : `$D<0$인데 그래프가 $x$축보다 아래쪽에 있다고 보았다.`,
            ],
            [
              D === 0
                ? `$${stdT}$인 $x$는 ${above(std) ? `그래프가 $x$축보다 위쪽에 있는 부분${strict(std) ? `이고, 등호가 없으므로 접하는 점 $x=${num(p)}$${josaEul(num(p)) === "을" ? "은" : "는"} 빠진다` : `과 $x$축에 접하는 점이다. 그래프는 접하는 점 $x=${num(p)}$ 밖에서는 모두 $x$축보다 위쪽에 있고, 등호가 있으므로 접하는 점 $x=${num(p)}$도 해에 들어 모든 실수가 해이다`}` : `그래프가 $x$축보다 아래쪽에 있는 부분${strict(std) ? `인데 그런 부분이 없고, 등호가 없으므로 접하는 점 $x=${num(p)}$도 해가 아니다` : `이 없으므로 접하는 점 $x=${num(p)}$뿐이다`}`}.`
                : `좌변은 모든 $x$에서 $${top}$ 이상이므로 $${stdT}$인 $x$는 ${above(std) ? "모든 실수이다" : "없다"}.`,
              D === 0
                ? `그래프와 $x$축의 위치는 바르게 썼으나 접하는 점에서 등호를 따지지 못했다.`
                : `그래프가 $x$축보다 위쪽에 있음은 썼으나 부등호에 맞게 해를 정하지 못했다.`,
              D === 0
                ? `$x=${num(p)}$을 넣으면 좌변이 $0$이 되어 부등식이 ${strict(std) ? "성립하지 않고" : "성립하고"}, 그 밖의 $x$에서는 좌변이 양수임을 따로 확인해도 된다.`
                : `$x=0$일 때 좌변이 $${C}$으로 양수이고 그래프가 $x$축과 만나지 않으므로 좌변은 언제나 양수임을 써도 된다.`,
              `부등호${D === 0 ? "의 등호를" : "의 방향을"} 거꾸로 따져 ${answered(answerOther)}.`,
            ],
            finalT(answer),
          ],
        };
      },
      check([text]) {
        const r = solve([text]);
        const [L, R] = sides(text);
        let f = minus(L, R);
        if (sign(coef(f, "x", 2)) < 0) f = scale(f, -1);
        const [a, b, c] = [2, 1, 0].map((e) => val(coef(f, "x", e)));
        const D = b.mul(b).sub(a.mul(c).mul(val(n(4))));
        const vertex = val(n(-1))
          .mul(b)
          .div(a.mul(val(n(2))));
        const lowest = c.sub(b.mul(b).div(a.mul(val(n(4)))));
        const key =
          D.n === BigInt(0)
            ? n(Number(vertex.n), Number(vertex.d))
            : n(Number(lowest.n), Number(lowest.d));
        return res(
          writeRegion(r),
          [eq("D", n(Number(D.n), Number(D.d)))],
          [key],
          [key],
        );
      },
    }),

    /* ── 응용 ── */
    spec({
      key: "graph-claims",
      format: "객관식",
      difficulty: "응용",
      title: "그래프로 판단하는 이차부등식에 대한 <보기>",
      ability: "reasoning",
      plan: "그래프가 x축과 만나는 두 점과 y절편을 읽고, 등호, 축에 대한 대칭, 평행이동을 따져 각 문장의 참과 거짓을 가린다.",
      why: "세 문장마다 다른 성질(등호, 대칭, 평행이동)을 그래프에 대어 보아야 한다.",
      concepts: [2, 1],
      pre: [X_CUT, SHIFT, VERTEX],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      idle: {
        slots: [0, 1, 2, 3, 4],
        why: "거짓인 <보기> 문장의 수는 바꾸어도 대개 거짓이어서 답이 그대로다. 참인 문장의 수를 바꾸면 거짓이 된다.",
      },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. 부등식 $f(x)\\le 0$을 만족시키는 정수 $x$의 개수는 $@$이다.\nㄴ. 부등식 $f(x)>@$의 해는 $x<0$ 또는 $x>@$이다.\nㄷ. 부등식 $f(x+@)<0$을 만족시키는 모든 정수 $x$의 값의 합은 $@$이다.`,
      args: [
        [1, -2, 3, 2, [1, 0, 0], 1],
        [1, -1, 4, 1, [0, 1, 0], 2],
        [1, -2, 4, 3, [0, 0, 1], 3],
        [2, -1, 3, 4, [0, 1, 1], 4],
        [1, -2, 5, 1, [1, 1, 1], 5],
      ] as [
        a: number,
        p: number,
        r: number,
        k: number,
        truth: number[],
        place: number,
      ][],
      make(
        a: number,
        p: number,
        r: number,
        k: number,
        [t1, t2, t3]: number[],
        place: number,
      ) {
        const c = a * p * r;
        const count = r - p + 1;
        const said1 = t1 ? count : (r - p) % 2 ? r - p - 1 : r - p;
        const s = p + r;
        const said2 = t2 ? s : r;
        const shifted = (d: number) =>
          ints(meet(single(">", p + d), single("<", r + d)));
        const right3 = shifted(-k);
        const said3 = total(t3 ? right3 : shifted(k));
        need(said3 !== total(right3) || !!t3, "ㄷ의 거짓 값이 참과 같습니다.");
        const axis = num(F(s, 2));
        const claims: [string, boolean, string, string][] = [
          [
            "",
            !!t1,
            `그래프가 아래로 볼록하고 $x$축과 $x=${p}$, $x=${r}$에서 만나므로 $f(x)\\le 0$의 해는 $${p}\\le x\\le ${r}$이고, 정수 $x$는 $${less(r, p)}+1=${count}$개이다.`,
            t1
              ? `등호를 놓쳐 $x$축과 만나는 두 점을 빼고 세어 개수를 $${less(r, p)}-1=${count - 2}$로 보았다.`
              : said1 === r - p - 1
                ? `등호를 놓쳐 $x$축과 만나는 두 점을 빼고 세어 $${less(r, p)}-1=${said1}$개로 보았다.`
                : `끝 수에서 첫 수를 빼어 $${less(r, p)}=${said1}$개로 보았다.`,
          ],
          [
            "",
            !!t2,
            `그래프의 축은 직선 $x=${axis}$이고 $f(0)=${c}$이므로, 축에 대하여 $x=0$과 대칭인 $x=${s}$에서도 $f(${s})=${c}$이다. 그래프가 아래로 볼록하므로 $f(x)>${c}$의 해는 $x<0$ 또는 $x>${s}$이다.`,
            t2
              ? `$f(x)=${c}$인 점이 $y$축 위의 점 하나뿐이라고 보았다.`
              : `$f(x)=${c}$인 다른 점을 그래프가 $x$축과 만나는 점 $x=${r}$로 보았다.`,
          ],
          [
            "",
            !!t3,
            `$f(x+${k})<0$이려면 $${p}<x+${k}<${r}$, 곧 $${p - k}<x<${r - k}$이므로 정수 $x$는 $${right3.join(", ")}$이고 그 합은 $${addT(right3)}$이다.`,
            `$y=f(x+${k})$의 그래프를 $x$축의 방향으로 $${k}$만큼 평행이동한 것으로 보았다.`,
          ],
        ];
        const { answer, wrong } = boxAll(claims, place);
        const said = [said1 === count, said2 === s, said3 === total(right3)];
        return {
          branch: `${t1 ? "ㄱ" : ""}${t2 ? "ㄴ" : ""}${t3 ? "ㄷ" : ""} 옳음`,
          slots: [said1, c, said2, k, said3],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [c],
          }),
          steps: [
            `그림에서 그래프는 아래로 볼록하고 $x$축과 $x=${p}$, $x=${r}$인 두 점에서 만나며 $f(0)=${c}$이다.`,
            ...claims.map(
              (cl, i) =>
                `${"ㄱㄴㄷ"[i]}. ${cl[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${said[i] ? "옳다" : "옳지 않다"}.`,
            ),
            `옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([count, c, s, k, sum], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const t1 = integers(compare(f, "le", n(0))).length === Number(count);
        const above2 = compare(f, ">", E(c));
        const t2 =
          above2.length === 2 &&
          !above2[0].lo &&
          !above2[1].hi &&
          !above2[0].hi!.in &&
          !above2[1].lo!.in &&
          sign(above2[0].hi!.v) === 0 &&
          sign(minus(above2[1].lo!.v, E(s))) === 0;
        const t3 =
          sumOf(integers(compare(put(f, "x", E(`x+${k}`)), "<", n(0)))) ===
          Number(sum);
        return withGraph(
          res(
            ["ㄱ", "ㄴ", "ㄷ"].filter((_l, i) => [t1, t2, t3][i]).join(", "),
            [n(p), n(r)],
          ),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    spec({
      key: "line-times-graph",
      format: "객관식",
      difficulty: "응용",
      title: "그래프로 부호를 읽은 이차식과 일차식의 곱에 대한 부등식",
      ability: "understanding",
      plan: "그래프에서 f(x)의 부호가 바뀌는 두 점을, 일차식에서 부호가 바뀌는 점을 구해 수직선을 나누고, 범위마다 두 부호의 곱을 정한다.",
      why: "세 점으로 나눈 네 범위에서 두 인수의 부호를 각각 읽어 곱해야 한다.",
      concepts: [2, 4],
      pre: [X_CUT, SOLVE, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $(@)f(x)@0$의 해는?`,
      args: [
        [1, -4, 2, 1, -1, "\\le"],
        [-1, -1, 4, 1, 3, ">"],
        [1, 1, 5, -1, 2, "\\ge"],
        [1, -4, -1, 1, -2, "<"],
        [-1, -3, 2, 1, -5, "\\le"],
      ] as [a: number, p: number, r: number, u: number, v: number, rel: Rel][],
      make(a: number, p: number, r: number, u: number, v: number, rel: Rel) {
        const s = -v / u;
        need(
          Number.isInteger(s) && s !== p && s !== r,
          "일차식의 근이 알맞지 않습니다.",
        );
        const linT = u < 0 ? `${v}${cx(u)}` : expr([u, v]);
        const value = (x: number, sa = a) =>
          (u * x + v) * sa * (x - p) * (x - r);
        const roots = [p, r, s].sort((x, y) => x - y);
        const chart = (R: Rel, sa = a) =>
          signChart(roots, (x) => value(x, sa), R);
        const answer = regionT(chart(rel));
        const signs = [
          roots[0] - 1,
          (roots[0] + roots[1]) / 2,
          (roots[1] + roots[2]) / 2,
          roots[2] + 1,
        ].map((x) => (value(x) > 0 ? "+" : "-"));
        const list: [string, string][] = [
          [
            regionT(signed(a, F(p), F(r), rel)),
            `일차식 $${linT}$의 부호를 빠뜨리고 $f(x)${rs(rel)}0$의 해를 답으로 썼다.`,
          ],
          [
            regionT(chart(turn(rel))),
            `부등호의 방향을 반대로 보아 곱이 ${above(rel) ? "음수" : "양수"}인 범위를 골랐다.`,
          ],
          [
            regionT(chart(toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 세 점을 해에 넣었다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 세 점을 해에서 뺐다.`,
          ],
          [
            regionT(chart(rel, -a)),
            `그래프가 볼록한 방향을 반대로 읽어 $f(x)$의 부호를 거꾸로 정했다.`,
          ],
          [
            regionT(chart(negate(rel))),
            `부등호의 방향과 등호를 모두 반대로 읽었다.`,
          ],
        ];
        const fSign = a > 0 ? ["음수", "양수"] : ["양수", "음수"];
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, 일차식의 근이 ${s < p ? "왼쪽" : s > r ? "오른쪽" : "가운데"}`,
          slots: [linT, rs(rel)],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [a * p * r],
          }),
          steps: [
            `${aStep(p, r, a * p * r)} $a${a > 0 ? ">" : "<"}0$이므로 $f(x)$는 $${p}<x<${r}$에서 ${fSign[0]}, $x<${p}$ 또는 $x>${r}$에서 ${fSign[1]}이다.`,
            `일차식 $${linT}$는 $x=${s}$에서 $0$이고, $x>${s}$에서 ${u > 0 ? "양수" : "음수"}, $x<${s}$에서 ${u > 0 ? "음수" : "양수"}이다.`,
            `세 점 $${roots.join("$, $")}$로 나눈 네 범위에서 곱 $(${linT})f(x)$의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이다.`,
            `${above(rel) ? "곱이 양수" : "곱이 음수"}인 범위${strict(rel) ? "를 모으고, 등호가 없으므로 세 점은 넣지 않는다" : "와 곱이 $0$인 세 점을 모은다"}.`,
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([lin, rel], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const L = E(lin);
        const region = productRegion([L, f], relOf(rel));
        return withGraph(
          res(writeRegion(region), [...realRoots(f), ...realRoots(L)]),
          { curves: [{ f, name: "y=f(x)" }], x: g.x, y: g.y },
        );
      },
    }),
    spec({
      key: "graph-inner-integer-sum",
      format: "단답형",
      difficulty: "응용",
      title: "그래프로 읽은 f(x)에 일차식을 넣은 부등식의 정수인 해의 합",
      ability: "understanding",
      plan: "그래프에서 f(t)의 부호가 정해지는 t의 범위를 읽고, t에 괄호 안의 일차식을 넣어 일차부등식으로 x의 범위를 구한다.",
      why: "그래프 읽기와 이어 쓴 일차부등식 풀이를 한 번씩 이으면 된다.",
      concepts: [2, 1],
      pre: [X_CUT, SOLVE, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $f(@)@0$을 만족시키는 모든 정수 $x$의 값의 합을 구하시오.`,
      args: [
        [1, -3, 4, 2, -1, "\\le"],
        [-1, -1, 3, 1, 2, "\\ge"],
        [1, 1, 7, -1, 3, "\\le"],
        [-1, -4, 2, 2, 3, ">"],
        [1, -5, 1, -2, 1, "\\le"],
      ] as [a: number, p: number, r: number, u: number, v: number, rel: Rel][],
      make(a: number, p: number, r: number, u: number, v: number, rel: Rel) {
        const inner = u < 0 ? `${v}${cx(u)}` : expr([u, v]);
        const tR = signed(a, F(p), F(r), rel);
        need(
          tR.length === 1 && !!tR[0].lo && !!tR[0].hi,
          "두 근 사이가 아닙니다.",
        );
        const e = strict(rel) ? "<" : "\\le ";
        const [lo, hi] = [F(p - v, u), F(r - v, u)];
        const [L, H] = u > 0 ? [lo, hi] : [hi, lo];
        const R = [{ lo: end(L, !strict(rel)), hi: end(H, !strict(rel)) }];
        const z = ints(R);
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, 일차식의 계수가 ${u > 0 ? "양수" : "음수"}`,
          slots: [inner, rs(rel)],
          answer: `$${total(z)}$`,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [a * p * r],
          }),
          steps: [
            `${aStep(p, r, a * p * r)} $a${a > 0 ? ">" : "<"}0$이므로 그래프는 ${a > 0 ? "아래로" : "위로"} 볼록하고, $f(t)$는 $t=${p}$, $t=${r}$에서 $0$이다.`,
            `$f(t)${rs(rel)}0$인 $t$의 범위는 그래프가 $x$축보다 ${sideWord(rel)}에 있는 부분${strict(rel) ? "" : "과 두 점"}이므로 $${p}${e}t${e}${r}$이다.`,
            `$t=${inner}$를 넣으면 $${p}${e}${inner}${e}${r}$이다.`,
            `${v > 0 ? `각 변에서 $${v}$를 빼` : `각 변에 $${-v}$를 더하`}${u === 1 ? "면" : u === -1 ? "고 $-1$을 곱하면" : `고 $${u}$로 나누면`}${u < 0 ? " 부등호의 방향이 바뀌어" : ""} $${num(L)}${e}x${e}${num(H)}$이다.`,
            `이 범위의 정수는 $${z.join(", ")}$이고, 그 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([inner, rel], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const region = compare(put(f, "x", E(inner)), relOf(rel), n(0));
        return withGraph(res(sumOf(integers(region)), endsOf(region)), {
          curves: [{ f, name: "y=f(x)" }],
          x: g.x,
          y: g.y,
        });
      },
    }),
    spec({
      key: "launch-height-duration",
      format: "단답형",
      difficulty: "응용",
      title: "쏘아 올린 공의 높이가 기준 이상 또는 이하인 시간",
      ability: "problem_solving",
      plan: "높이의 식이 기준 이상(이하)이라는 이차부등식을 세워 풀고, 시각이 0 이상이라는 조건과 겹쳐 시간의 길이를 구한다. 이하를 물으면 발문이 준 떨어지는 시각까지에서 조각의 길이를 더한다.",
      why: "부등식을 세우고 인수분해한 뒤 시각의 범위를 따지는 단계가 이어진다.",
      concepts: [5, 1],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: [
        `지면에서 쏘아 올린 공의 $t$초 후의 높이가 $(@)$ m일 때, 공의 높이가 $@$ m 이상인 시간은 몇 초 동안인지 구하시오. (단, 공을 쏘아 올린 뒤 지면에 떨어질 때까지만 생각한다.)`,
        `지면으로부터 높이가 $@$ m인 곳에서 쏘아 올린 공의 $t$초 후의 높이가 $(@)$ m일 때, 공의 높이가 $@$ m 이상인 시간은 몇 초 동안인지 구하시오. (단, 공을 쏘아 올린 뒤 지면에 떨어질 때까지만 생각한다.)`,
        // 떨어지는 시각은 발문이 준다 — 그것을 따로 구해 겹치면 연립이차부등식(HC10230)의 일이 된다.
        `지면에서 쏘아 올린 공의 $t$초 후의 높이가 $(@)$ m이고, 이 공은 $@$초 후에 지면에 떨어진다. 공을 쏘아 올린 뒤 지면에 떨어질 때까지 공의 높이가 $@$ m 이하인 시간은 모두 몇 초 동안인지 구하시오.`,
        `지면으로부터 높이가 $@$ m인 곳에서 쏘아 올린 공의 $t$초 후의 높이가 $(@)$ m이고, 이 공은 $@$초 후에 지면에 떨어진다. 공을 쏘아 올린 뒤 지면에 떨어질 때까지 공의 높이가 $@$ m 이하인 시간은 모두 몇 초 동안인지 구하시오.`,
      ],
      args: [
        // 두 시각 사이(이상) · 처음 높이부터(이상) · 처음과 끝의 두 조각(이하, 처음 높이 0 · 처음 높이 있음)
        // · 처음 높이가 기준보다 높아 끝의 한 조각(이하) — 다섯 문항의 근의 처리가 모두 다르다.
        [30, 0, 40, 0],
        [15, 50, 30, 1],
        [18, 20, 12, 0],
        [45, 0, 90, 1],
        [21, 20, 38, 1],
      ] as [v: number, h0: number, H: number, below: number][],
      make(v: number, h0: number, H: number, below: number) {
        const hT = expr([-5, v, h0], "t");
        const [t1, t2] = ratRoots(5, -v, H - h0);
        const stdT = expr([5, -v, H - h0], "t");
        const factorT = factT(5 / (t1.d * t2.d), t1, t2).replace(/x/g, "t");
        if (below) return low(v, h0, H, hT, t1, t2, stdT, factorT);
        const lo = fless(t1, F(0)) ? F(0) : t1;
        const len = fadd(t2, fneg(lo));
        return {
          branch: fless(t1, F(0)) ? "시각 0부터" : "두 시각 사이",
          form: h0 ? 1 : 0,
          slots: h0 ? [h0, hT, H] : [hT, H],
          answer: `$${num(len)}$`,
          steps: [
            `공의 높이가 $${H}$ m 이상이려면 $${hT}\\ge ${H}$이어야 한다.`,
            `모든 항을 우변으로 옮기면 $0\\ge ${stdT}$, 곧 $${stdT}\\le 0$이다.`,
            `$${stdT}=${factorT}$이므로 $${num(t1)}\\le t\\le ${num(t2)}$이다.`,
            fless(t1, F(0))
              ? `그런데 $t\\ge 0$이므로 공의 높이가 $${H}$ m 이상인 것은 $0\\le t\\le ${num(t2)}$일 때이다. 쏘아 올린 순간의 높이 $${h0}$ m가 이미 $${H}$ m 이상이기 때문이다.`
              : `이 시각은 모두 $t\\ge 0$이고, 그 사이에 공은 지면보다 높이 있다.`,
            lo.n === 0
              ? `따라서 공의 높이가 $${H}$ m 이상인 것은 쏘아 올린 순간부터 $${num(t2)}$초 뒤까지이므로 $${num(len)}$초 동안이다.`
              : `따라서 공의 높이가 $${H}$ m 이상인 시간은 $${num(t2)}-${num(lo)}=${num(len)}$(초) 동안이다.`,
          ],
        };
      },
      check(slots, form) {
        const withH0 = form % 2 === 1;
        const below = form >= 2;
        const rest = withH0 ? slots.slice(1) : slots;
        // «이하» 물음은 떨어지는 시각을 높이와 기준 사이에 준다.
        const [h, H] = below ? [rest[0], rest[2]] : rest;
        const hx = E(h.replace(/t/g, "x"));
        // 쏘아 올린 순간(t=0)의 높이가 발문에 적힌 높이와 같아야 한다.
        need(
          sign(minus(put(hx, "x", 0), E(withH0 ? slots[0] : "0"))) === 0,
          "처음 높이가 식과 다릅니다.",
        );
        const x = h.replace(/t/g, "x");
        if (below) {
          // 발문이 준 떨어지는 시각에 높이가 0 이고, 그 전에는 지면보다 높다.
          const land = E(rest[1]);
          need(
            sign(put(hx, "x", land)) === 0,
            "떨어지는 시각의 높이가 0이 아닙니다.",
          );
          const fly = solve([`${x}\\ge 0`, "x\\ge 0"]);
          need(
            fly.length === 1 && sign(minus(fly[0].hi!.v, land)) === 0,
            "떨어지는 시각이 첫 번째로 지면에 닿는 때가 아닙니다.",
          );
          // 0 ≤ t ≤ 떨어지는 시각에서 높이가 H 이하인 조각들의 길이의 합
          const r = solve([`${x}\\le ${H}`, "x\\ge 0", `x\\le ${rest[1]}`]);
          need(
            r.length >= 1 && r.every((iv) => !!iv.lo && !!iv.hi),
            "시각의 범위가 유한한 구간이 아닙니다.",
          );
          const len = r.reduce<Sum>(
            (s, iv) => plus(s, minus(iv.hi!.v, iv.lo!.v)),
            n(0),
          );
          return res(len, endsOf(solve([`${x}\\le ${H}`])), [land], [len]);
        }
        const r = solve([`${x}\\ge ${H}`, "x\\ge 0"]);
        need(
          r.length === 1 && !!r[0].lo && !!r[0].hi,
          "시각의 범위가 하나의 구간이 아닙니다.",
        );
        return res(minus(r[0].hi!.v, r[0].lo!.v), endsOf(r));
      },
    }),
    spec({
      key: "parabola-below-line-reason",
      format: "서술형",
      difficulty: "응용",
      title: "포물선이 직선보다 아래쪽 또는 위쪽에 있는 범위의 정수",
      ability: "reasoning",
      plan: "두 그래프의 위아래를 이차부등식으로 옮겨 이항하고, 인수분해로 교점의 x좌표를 구해 범위를 정한 뒤 교점을 빼고 정수를 센다.",
      why: "그래프의 위치를 부등식으로 옮기고, 분수일 수 있는 끝점에서 정수를 세야 한다.",
      concepts: [4, 1],
      pre: [CROSSING, FACTOR, PROPERTY],
      prompt: `이차함수 $y=@$의 그래프가 직선 $y=@$보다 @에 있는 $x$의 값의 범위를 구하고, 이 범위에 속하는 정수 $x$의 개수를 구하는 과정을 서술하시오.`,
      args: [
        [1, [-2, 1], [3, 1], 1, 4],
        [1, [-3, 2], [2, 1], -3, 1],
        [-1, [-1, 1], [6, 1], 2, -3],
        [1, [-1, 1], [2, 3], 4, 0],
        [-1, [-5, 2], [3, 1], -1, 2],
      ] as [
        k: number,
        p: [number, number],
        r: [number, number],
        m: number,
        c0: number,
      ][],
      make(
        k: number,
        [pn, pd]: [number, number],
        [rn, rd]: [number, number],
        m: number,
        c0: number,
      ) {
        const [p, r] = [F(pn, pd), F(rn, rd)];
        const d = coeffs(k, p, r);
        const f = [d[0], d[1] + m, d[2] + c0];
        const fT = qT(f[0], f[1], f[2]);
        const gT = expr([m, c0]);
        const word = k > 0 ? "아래쪽" : "위쪽";
        const rel: Rel = k > 0 ? "<" : ">";
        const pos = k > 0 ? d : d.map((v) => -v);
        const posT = qT(pos[0], pos[1], pos[2]);
        const R = signed(1, p, r, "<");
        const z = ints(R);
        const lowInt = Math.floor(fv(p)) + 1;
        const fracEnd = !(p.d === 1 && r.d === 1);
        return {
          branch: `${k > 0 ? "아래쪽" : "위쪽"}, ${fracEnd ? "분수인 끝점" : "정수인 끝점"}`,
          slots: [fT, gT, word],
          // 발문이 범위와 개수를 함께 묻는다.
          answer: `${regionT(R)}, $${z.length}$개`,
          steps: [
            `이차함수의 그래프가 직선보다 ${word}에 있으려면 같은 $x$에서 이차함수의 값이 직선의 값보다 ${k > 0 ? "작아야" : "커야"} 한다.`,
            [
              `따라서 $${fT}${rs(rel)}${gT}$이고, 이항하여 정리하면 ${k > 0 ? `$${posT}<0$이다.` : `$${qT(d[0], d[1], d[2])}>0$이며, 양변에 $-1$을 곱하면 $${posT}<0$이다.`}`,
              `부등식 $${fT}${rs(rel)}${gT}$는 세웠으나 이항하여 정리하지 못했다.`,
              `두 식의 차 $(${fT})-(${gT})$의 부호가 ${k > 0 ? "음수" : "양수"}인 범위를 찾아도 된다.`,
              `위쪽과 아래쪽을 바꾸어 $${fT}${rs(turn(rel))}${gT}$를 세웠다.`,
            ],
            [
              `$${posT}=${factT(1, p, r)}$이므로 두 그래프는 $x=${num(p)}$, $x=${num(r)}$에서 만나고, 구하는 범위는 $${num(p)}<x<${num(r)}$이다.`,
              `두 그래프가 만나는 점의 $x$좌표는 구했으나 범위를 고르지 못했다.`,
              `근의 공식으로 $${posT}=0$의 두 근 $${num(p)}$, $${num(r)}$를 구해도 된다.`,
              `두 근의 바깥을 골라 $x<${num(p)}$ 또는 $x>${num(r)}$로 보았다.`,
            ],
            [
              // 정수가 하나뿐이면 아래 끝만 보아서는 까닭이 반쪽이다 — 범위째 적는다(검토 53).
              `두 교점에서는 두 그래프의 높이가 같으므로 범위에 넣지 않는다. ${z.length === 1 ? `$${num(p)}<x<${num(r)}$인 정수는 $${z[0]}$ 하나뿐이므로 $1$개이다.` : `${fracEnd ? `$${num(p)}$보다 큰 가장 작은 정수는 $${lowInt}$이므로 ` : ""}정수 $x$는 $${z.join(", ")}$의 $${z.length}$개이다.`}`,
              `범위는 구했으나 그 안의 정수를 세지 못했다.`,
              z.length === 1
                ? `$x=${z[0]}$을 넣어 두 값을 비교해 보아도 된다.`
                : `$x=${z[0]}$부터 $x=${z[z.length - 1]}$까지 하나씩 넣어 두 값을 비교하며 세어도 된다.`,
              fracEnd
                ? `$${num(p)}$보다 큰 가장 작은 정수를 $${Math.floor(fv(p))}$로 잡아 $${z.length + 1}$개로 셌다.`
                : `두 교점의 $x$좌표 $${num(p)}$, $${num(r)}$도 넣어 $${z.length + 2}$개로 셌다.`,
            ],
            `따라서 구하는 범위는 ${regionT(R)}이고, 이 범위에 속하는 정수 $x$의 개수는 $${z.length}$이다.`,
          ],
        };
      },
      check([fT, gT, word]) {
        const [f, g] = [E(fT), E(gT)];
        const rel = word === "아래쪽" ? "<" : word === "위쪽" ? ">" : "";
        need(!!rel, "위쪽, 아래쪽이 아닙니다.");
        const region = compare(f, rel, g);
        let d = minus(f, g);
        if (sign(coef(d, "x", 2)) < 0) d = scale(d, -1);
        const z = integers(region);
        return res(
          `${writeRegion(region)}, $${z.length}$개`,
          [d],
          endsOf(region),
          [z.length],
        );
      },
    }),
    spec({
      key: "price-revenue-reason",
      format: "서술형",
      difficulty: "응용",
      title:
        "가격을 올릴 때 판매 금액이 기준 이상 · 초과 · 이하가 되는 자연수의 개수",
      ability: "problem_solving",
      plan: "올린 가격과 줄어든 판매량의 곱으로 판매 금액의 부등식을 세워 이차부등식으로 풀고, x가 자연수임을 써서 개수를 센다. 이하를 물으면 두 근의 바깥에서 판매량이 0보다 많은 범위까지만 센다.",
      why: "식 세우기, 이차부등식 풀기, 자연수의 범위 따지기를 이어야 한다.",
      concepts: [5, 1],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: [
        `한 개에 $@$원인 물건을 하루에 $@$개씩 판다. 이 물건의 가격을 $100x$원 올리면 하루 판매량은 $@x$개 줄어든다고 할 때, 하루 판매 금액이 $@$원 이상이 되도록 하는 자연수 $x$의 개수를 구하고, 그 과정을 서술하시오.`,
        `한 개에 $@$원인 물건을 하루에 $@$개씩 판다. 이 물건의 가격을 $100x$원 올리면 하루 판매량은 $@x$개 줄어든다고 할 때, 하루 판매 금액이 $@$원보다 많아지도록 하는 자연수 $x$의 개수를 구하고, 그 과정을 서술하시오.`,
        `한 개에 $@$원인 물건을 하루에 $@$개씩 판다. 이 물건의 가격을 $100x$원 올리면 하루 판매량은 $@x$개 줄어든다고 할 때, 하루 판매 금액이 $@$원 이하가 되도록 하는 자연수 $x$의 개수를 구하고, 그 과정을 서술하시오. (단, 하루 판매량은 $0$개보다 많다.)`,
      ],
      args: [
        // 이상(두 끝이 자연수 · 아래 끝이 자연수가 아님) · 초과(두 끝을 뺌) · 이하(두 근의 바깥, 판매량이 위 끝)
        // — 이하는 아래 끝이 자연수인 것과 아닌 것.
        [20, 2, 50, 10, 20, 2],
        [30, 5, 40, -4, 14, 0],
        [15, 4, 45, 12, 18, 1],
        [40, 3, 60, -5, 25, 2],
        [25, 2, 55, 6, 24, 0],
      ] as [
        p: number,
        d: number,
        m: number,
        x1: number,
        x2: number,
        mode: number,
      ][],
      make(
        p: number,
        d: number,
        m: number,
        x1: number,
        x2: number,
        mode: number,
      ): HighCase {
        need(x1 + x2 === m - p && x2 < m, "두 근이 맞지 않습니다.");
        const K = p * m + x1 * x2;
        const [P, Q, R] = [100 * p, d * m, 100 * d * K];
        const stdT = qT(1, -(m - p), x1 * x2);
        const fact = factT(1, F(x1), F(x2));
        if (mode)
          return revenueOther(p, d, m, x1, x2, mode, P, Q, R, K, stdT, fact);
        const lo = Math.max(1, x1);
        const count = x2 - lo + 1;
        return {
          branch: x1 < 1 ? "아래 끝이 자연수가 아님" : "두 끝이 자연수",
          form: 0,
          slots: [P, Q, d, R],
          answer: `$${count}$`,
          steps: [
            `가격을 $100x$원 올리면 한 개의 가격은 $(${P}+100x)$원, 하루 판매량은 $(${Q}-${d}x)$개이다.`,
            [
              `판매 금액은 $(${P}+100x)(${Q}-${d}x)$원이므로 $(${P}+100x)(${Q}-${d}x)\\ge ${R}$이다. 양변을 $${100 * d}$로 나누면 $(${p}+x)(${m}-x)\\ge ${K}$이고, 전개하여 정리하면 $${stdT}\\le 0$이다.`,
              `가격과 판매량을 $x$로 나타내어 부등식은 세웠으나 정리하지 못했다.`,
              `양변을 $100$으로 나눈 $(${p}+x)(${Q}-${d}x)\\ge ${d * K}$에서 정리해도 된다.`,
              `판매량을 $(${Q}-x)$개로 보아 부등식을 세웠다.`,
            ],
            [
              `$${stdT}=${fact}$이므로 $${x1}\\le x\\le ${x2}$이다.`,
              `인수분해는 했으나 해의 범위를 정하지 못했다.`,
              `근의 공식으로 $${stdT}=0$의 두 근 $${x1}$, $${x2}$를 구해 두 근 사이를 골라도 된다.`,
              `두 근의 바깥을 골라 $x\\le ${x1}$ 또는 $x\\ge ${x2}$로 보았다.`,
            ],
            [
              x1 < 1
                ? `$x$는 자연수이고 $${x1}<1$이므로 $1\\le x\\le ${x2}$인 자연수 $x$는 $${count}$개이다.`
                : `$x$는 자연수이므로 $${x1}\\le x\\le ${x2}$인 자연수 $x$는 $${x2}-${x1}+1=${count}$개이다.`,
              `해의 범위는 구했으나 자연수 $x$의 개수를 세지 못했다.`,
              `$x=${lo}$부터 $x=${x2}$까지 하나씩 세어도 된다.`,
              x1 < 1
                ? `$${x1}\\le x\\le ${x2}$인 정수를 모두 세어 $${less(x2, x1)}+1=${x2 - x1 + 1}$개로 답했다.`
                : `두 끝을 빼고 세어 $${x2}-${x1}-1=${x2 - x1 - 1}$개로 답했다.`,
            ],
            `따라서 구하는 자연수 $x$의 개수는 $${count}$이다.`,
          ],
        };
      },
      check([P, Q, d, R], form) {
        const f = minus(times(E(`${P}+100x`), E(`${Q}-${d}x`)), E(R));
        const rel = ["ge", ">", "le"][form];
        const region = productRegion([f], rel);
        const monic = times(f, n(-1, 100 * Number(d)));
        // 자연수 x 를 하나씩 넣어 센다. 이하를 물으면 판매량이 0 보다 많아야 한다.
        const z: number[] = [];
        for (let x = 1; x <= 400; x++) {
          if (form === 2 && Number(Q) - Number(d) * x <= 0) break;
          if (holdsAt(put(f, "x", x), rel)) z.push(x);
        }
        return res(z.length, [monic], endsOf(region), [z.length]);
      },
    }),

    /* ── 심화하 ── */
    spec({
      key: "tangent-line-product",
      format: "객관식",
      difficulty: "심화하",
      title: "접하는 직선과의 차를 곱한 부등식의 해",
      ability: "reasoning",
      plan: "f(x)-g(x)가 접점에서만 0이 되는 완전제곱 꼴임을 써서 부호가 바뀌지 않음을 보이고, f(x)의 부호와 접점에서의 등호를 따로 따진다.",
      why: "접하는 인수는 부호가 바뀌지 않는다는 판단과 접점 한 점의 포함 여부를 스스로 정해야 한다.",
      concepts: [4, 3, 2],
      pre: [MEETING, X_CUT, DISCRIMINANT],
      figure: {
        only: "접점의 좌표와 이차함수의 그래프가 x축과 만나는 두 점의 x좌표",
      },
      prompt: `이차함수 $y=f(x)$의 그래프와 직선 $y=g(x)$가 그림과 같이 한 점에서 접할 때, 부등식 $@$의 해는?`,
      args: [
        [1, -2, 2, 4, "\\le", 0],
        [1, -3, 4, -1, "<", 0],
        [-1, -1, 4, 2, "\\ge", 0],
        // g(x)-f(x) 로 쓰고 등호가 있어 접점이 f(x)≥0 인 범위에 저절로 드는 문항 —
        // 접점을 빼야 하는 다른 «두 근 바깥» 문항(아래)과 답의 꼴이 갈리게 한다.
        [1, -1, 3, -3, "\\le", 1],
        [-1, -4, 1, 3, ">", 0],
      ] as [
        a: number,
        p: number,
        r: number,
        t: number,
        shown: Rel,
        swap: number,
      ][],
      make(
        a: number,
        p: number,
        r: number,
        t: number,
        shown: Rel,
        swap: number,
      ) {
        // g(x)-f(x) 로 쓴 문항은 f(x)-g(x) 로 바꾸면 부등호의 방향이 바뀐다.
        const rel = swap ? turn(shown) : shown;
        const prodT = swap ? `\\{g(x)-f(x)\\}f(x)` : `\\{f(x)-g(x)\\}f(x)`;
        const c = through(a, p, r);
        const ft = at2(c, t);
        const slope = a * (2 * t - p - r);
        const value = (x: number, s = 1) =>
          s * a * (x - t) ** 2 * a * (x - p) * (x - r);
        const chart = (R: Rel, s = 1) =>
          signChart([p, r, t], (x) => value(x, s), R);
        const answer = regionT(chart(rel));
        // 접점이 답의 범위 한가운데에 묻혀 끝점으로 보이지 않는가(그러면 접점을 빼는 오답의 까닭에 접점을 계산으로 적는다)
        const absorbed = chart(rel).some(
          (iv) => (!iv.lo || iv.lo.v < t) && (!iv.hi || iv.hi.v > t),
        );
        const tangentT = `$(${expr([1, -t])})^2=0$인 $x=${t}$`;
        const fRel = a > 0 ? rel : turn(rel);
        const sq = `${a < 0 ? "-" : ""}(${expr([1, -t])})^2`;
        const list: [string, string][] = [
          [
            regionT(signed(a, F(p), F(r), fRel)),
            `접점 $x=${t}$에서 $f(x)-g(x)=0$이 되는 것을 빠뜨리고 $f(x)${rs(fRel)}0$의 해를 답으로 썼다.`,
          ],
          [
            regionT(chart(rel, -1)),
            swap
              ? `$g(x)-f(x)$를 $f(x)-g(x)$로 바꾸면서 부등호의 방향을 그대로 두어 $\\{f(x)-g(x)\\}f(x)${rs(shown)}0$을 풀었다.${strict(rel) ? "" : ` 이때 곱이 $0$이 되는 접점, 곧 ${tangentT}도 해에 넣었다.`}`
              : `직선이 그래프보다 ${a > 0 ? "위쪽" : "아래쪽"}에 있다고 보아 $f(x)-g(x)$의 부호를 반대로 읽고 부등호의 방향을 바꾸어 풀었다.`,
          ],
          [
            regionT(chart(toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 세 점을 해에 넣었다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 세 점을 해에서 뺐다.${absorbed ? ` 그래서 범위 안에 있던 접점, 곧 ${tangentT}도 빠졌다.` : ""}`,
          ],
          [
            regionT(chart(negate(rel))),
            `부등호의 방향과 등호를 모두 반대로 읽었다.`,
          ],
          // 등호가 있는데 접점에서 곱이 0 인 것을 해가 아니라고 본 잘못(접점이 f(x)의 범위 안에 들 때만 보기가 된다).
          // 검토 70 을 바꾸며 더한 것 — 다른 문항의 보기가 바뀌지 않게 g(x)-f(x) 꼴에만 둔다.
          ...(swap && !strict(rel)
            ? ([
                [
                  regionT(
                    meet(
                      chart(rel),
                      join(single("<", F(t)), single(">", F(t))),
                    ),
                  ),
                  `접점, 곧 ${tangentT}에서는 $f(x)-g(x)=0$이어서 곱의 부호를 정할 수 없다고 보아 이 점을 해에서 뺐다.`,
                ],
              ] as [string, string][])
            : []),
        ];
        const inside = t > p && t < r;
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, 접점이 ${inside ? "두 근 사이" : "두 근 바깥"}, ${strict(rel) ? "등호 없음" : "등호 있음"}${swap ? ", g(x)-f(x)" : ""}`,
          slots: [`${prodT}${rs(shown)}0`],
          answer,
          figure: plotX({
            curves: [
              { c, name: "y=f(x)" },
              { c: [slope, ft - slope * t], name: "y=g(x)" },
            ],
            x: [p, r, t],
            y: [ft],
            dots: [{ at: [t, ft], guide: "xy" }],
          }),
          steps: [
            ...(swap
              ? [
                  `$g(x)-f(x)=-\\{f(x)-g(x)\\}$이므로 주어진 부등식은 $\\{f(x)-g(x)\\}f(x)${rs(rel)}0$과 같다.`,
                ]
              : []),
            `그림에서 $f(x)=a(${expr([1, -p])})(${expr([1, -r])})$로 놓으면 접점에서 $f(${t})=a\\times ${paren(t - p)}\\times ${paren(t - r)}=${ft}$이므로 $a=${a}$이다.`,
            `$g(x)$는 일차식이므로 $f(x)-g(x)$의 이차항의 계수는 $f(x)$의 이차항의 계수 $${a}$와 같고, $f(x)-g(x)$는 접점 $x=${t}$에서만 $0$이 되므로 $f(x)-g(x)=${sq}$이다. 따라서 $x\\ne ${t}$에서 $f(x)-g(x)${a > 0 ? ">" : "<"}0$이다.`,
            `그림에서 $f(x)$는 $x=${p}$, $x=${r}$에서 $0$이고, 그래프가 ${a > 0 ? "아래로" : "위로"} 볼록하다.`,
            `$x\\ne ${t}$에서는 곱의 부호가 ${a > 0 ? "$f(x)$의 부호와 같으므로" : "$f(x)$의 부호와 반대이므로"} 부등식은 $f(x)${rs(fRel)}0$과 같고, 이 범위는 ${regionT(signed(a, F(p), F(r), fRel))}이다.`,
            `$x=${t}$에서는 곱이 $0$이므로 ${strict(rel) ? "등호가 없어 해에서 뺀다" : "등호가 있어 해에 넣는다"}.`,
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([prodT], _form, _choices, g) {
        const shown = prodT;
        const right = prodT.split(/\\le|\\ge|<|>/)[1] ?? "";
        need(sign(E(right)) === 0, "우변이 0이 아닙니다.");
        need(g.marks.length === 1, "접점이 하나가 아닙니다.");
        const flip = prodT.includes("g(x)-f(x)");
        need(
          flip || prodT.includes("f(x)-g(x)"),
          "곱의 꼴을 읽을 수 없습니다.",
        );
        const back = { "<": ">", ">": "<", le: "ge", ge: "le" } as const;
        const rel = flip ? back[relOf(shown)] : relOf(shown);
        const [[t, ft]] = g.marks;
        const roots = g.x.filter((v) => v !== t);
        need(
          roots.length === 2 && g.x.length === 3,
          "x축에 적힌 수가 셋이 아닙니다.",
        );
        const [p, r] = roots;
        const a = n(ft, (t - p) * (t - r));
        const f = times(a, times(E(`x-(${p})`), E(`x-(${r})`)));
        const touch = times(a, times(E(`x-(${t})`), E(`x-(${t})`)));
        const line = minus(f, touch);
        const region = productRegion([touch, f], rel);
        return withGraph(res(writeRegion(region), [n(p), n(r), n(t)]), {
          curves: [
            { f, name: "y=f(x)" },
            { f: line, name: "y=g(x)" },
          ],
          x: g.x,
          y: g.y,
          dots: g.marks.map((m) => ({ at: m })),
        });
      },
    }),
    spec({
      key: "graph-times-quadratic-sum",
      format: "객관식",
      difficulty: "심화하",
      title: "그래프로 읽은 이차식과 주어진 이차식의 곱이 음수인 정수의 합",
      ability: "understanding",
      plan: "그래프에서 f(x)의 두 근을, 주어진 이차식을 인수분해하여 두 근을 구해 네 점으로 수직선을 나누고, 두 인수의 부호를 곱해 범위를 모은 뒤 정수를 더한다.",
      why: "네 점의 순서를 정하고 다섯 범위의 부호를 모두 따져야 한다.",
      concepts: [2, 1],
      pre: [X_CUT, FACTOR, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $f(x)(@)@0$을 만족시키는 모든 정수 $x$의 값의 합은?`,
      args: [
        [-5, 3, -1, 4, "<", 0],
        [-6, -2, 3, 4, "\\le", 1],
        [-5, -2, -4, 3, "\\le", 2],
        [-6, 2, -5, 6, "\\le", 3],
        [-6, -1, -5, 4, "<", 4],
      ] as [
        p: number,
        r: number,
        q: number,
        s: number,
        rel: Rel,
        under: number,
      ][],
      make(
        p: number,
        r: number,
        q: number,
        s: number,
        rel: Rel,
        under: number,
      ) {
        const qText = qT(1, -(q + s), q * s);
        const value = (x: number) => (x - p) * (x - r) * (x - q) * (x - s);
        const roots = [p, r, q, s];
        const R = signChart(roots, value, rel);
        const z = ints(R);
        const N = total(z);
        // 더하는 정수가 둘 이상일 때만 오답으로 쓴다(계산이 풀이에 드러나도록).
        const say = (Rg: Region, why: string): [number, string] | undefined => {
          const w = ints(Rg);
          if (w.filter((v) => v !== 0).length < 2) return undefined;
          return [
            total(w),
            `${why} 정수 $${w.join(", ")}$의 합을 $${addT(w)}$로 구했다.`,
          ];
        };
        const eq0 = !strict(rel);
        const lo = Math.min(...roots);
        const hi = Math.max(...roots);
        const list = [
          say(
            signChart(roots, value, toggle(rel)),
            eq0
              ? `부등호에 등호가 있는데 곱이 $0$이 되는 네 점을 빼고`
              : `부등호에 등호가 없는데 곱이 $0$이 되는 네 점을 넣고`,
          ),
          say(
            signed(1, F(p), F(r), rel),
            `$${qText}$의 부호를 빠뜨리고 $f(x)${rs(rel)}0$의 해에서`,
          ),
          say(
            signed(1, F(q), F(s), rel),
            `$f(x)$의 부호를 빠뜨리고 $${qText}${rs(rel)}0$의 해에서`,
          ),
          say(
            meet(
              single(eq0 ? "\\ge" : ">", lo),
              single(eq0 ? "\\le" : "<", hi),
            ),
            `네 근 가운데 가장 작은 $${lo}$와 가장 큰 $${hi}$ 사이를 모두 해로 보아`,
          ),
          say(
            signChart(
              roots,
              (x) => Math.min((x - p) * (x - r), (x - q) * (x - s)),
              rel,
            ),
            `$f(x)${rs(rel)}0$ 또는 $${qText}${rs(rel)}0$인 범위를 모두 해로 보아`,
          ),
        ].filter((w): w is [number, string] => !!w);
        const order = [...roots].sort((x, y) => x - y);
        const signs = [
          order[0] - 1,
          ...order.slice(1).map((v, i) => (order[i] + v) / 2),
          order[3] + 1,
        ].map((x) => (value(x) > 0 ? "+" : "-"));
        return {
          branch: `${q < r && s > r ? "두 근이 엇갈림" : q > p && s < r ? "한쪽이 안에 듦" : "근이 떨어짐"}, ${eq0 ? "등호 있음" : "등호 없음"}`,
          slots: [qText, rs(rel)],
          answer: `$${N}$`,
          figure: plotX({
            curves: [{ c: through(1, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [p * r],
          }),
          steps: [
            `${aStep(p, r, p * r)} $a>0$이므로 $f(x)$는 두 근 사이에서 음수, 바깥에서 양수이다.`,
            `$${qText}=${factT(1, F(q), F(s))}$이므로 이 식은 $x=${q}$, $x=${s}$에서 $0$이고, 두 근 사이에서 음수, 바깥에서 양수이다.`,
            `네 점 $${order.join("$, $")}$로 나눈 다섯 범위에서 곱의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이다.`,
            `곱이 음수인 범위${eq0 ? "와 곱이 $0$인 네 점을 모으면" : "를 모으면"} ${regionT(R)}이고, 이 범위의 정수는 $${z.join(", ")}$이다.`,
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
          wrong: ordered(N, list, under),
        };
      },
      check([qText, rel], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const region = productRegion([f, E(qText)], relOf(rel));
        return withGraph(res(sumOf(integers(region)), endsOf(region)), {
          curves: [{ f, name: "y=f(x)" }],
          x: g.x,
          y: g.y,
        });
      },
    }),
    spec({
      key: "surd-bounds-integer-sum",
      format: "단답형",
      difficulty: "심화하",
      title: "분수 꼴의 무리수 끝점을 어림하여 구하는 정수인 해의 합",
      ability: "calculation",
      plan: "양변을 전개하여 모든 항을 한쪽으로 모으고 이차항의 계수를 양수로 맞춘 뒤, 근의 공식으로 분수 꼴의 두 근을 구하고, 제곱근을 두 정수 사이에 넣어 각 끝점이 놓인 범위를 좁혀 정수를 찾은 다음, 정수에 붙은 둘째 조건(홀짝, 부호, 배수)으로 골라 더한다.",
      why: "양변에 이차항이 있는 식을 모으며 부등호의 방향을 정하고, 분모가 있는 무리수 끝점을 두 단계로 어림한 뒤, 정수에 붙은 둘째 조건으로 다시 골라야 한다.",
      concepts: [1, 2],
      pre: [FORMULA, X_CUT, PROPERTY],
      // 검토 76~80 의 난도 요청: 어림 말고 정수에 붙은 조건을 하나 더 따지게 한다.
      prompt: [
        `부등식 $@$를 만족시키는 정수 $x$ 가운데 홀수인 것의 합을 구하시오.`,
        `부등식 $@$를 만족시키는 정수 $x$ 가운데 음수인 것의 합을 구하시오.`,
        `부등식 $@$를 만족시키는 정수 $x$ 가운데 $3$의 배수가 아닌 것의 합을 구하시오.`,
        `부등식 $@$를 만족시키는 정수 $x$ 가운데 짝수인 것의 합을 구하시오.`,
        `부등식 $@$를 만족시키는 정수 $x$ 가운데 소수인 것의 합을 구하시오.`,
      ],
      // 양변에 이차항이 있어 모으는 방향과 부호를 정해야 한다. 둘째와 다섯째는 모으면 이차항의 계수가 음수이다.
      args: [
        ["x(2x-3)", "\\le", "3x+5", 0],
        ["6-x-x^2", "\\ge", "(2x+1)(x+2)", 1],
        ["x(x+3)", "<", "7-x^2+x", 2],
        ["(2x-5)^2", "\\le", "12", 3],
        ["(x+1)(x-2)", ">", "4x^2-15x+7", 4],
      ] as [lhs: string, rel: Rel, rhs: string, form: number][],
      make(lhs: string, rel: Rel, rhs: string, form: number) {
        const d = minus(E(lhs), E(rhs));
        const [a, b, c] = [2, 1, 0].map((e) => {
          const q = val(coef(d, "x", e));
          need(q.d === BigInt(1), "계수가 정수가 아닙니다.");
          return Number(q.n);
        });
        const std = a < 0 ? turn(rel) : rel;
        need(!above(std), "두 근 사이가 아닙니다.");
        const [A, B, C] = a < 0 ? [-a, -b, -c] : [a, b, c];
        const [lo, hi] = surd(A, B, C);
        const R = [
          { lo: { ...lo, in: !strict(std) }, hi: { ...hi, in: !strict(std) } },
        ];
        const all = ints(R);
        const [keepWord, keep] = SURD_KEEP[form];
        const z = all.filter(keep);
        need(
          z.length > 0 && z.length < all.length,
          "둘째 조건이 정수를 고르지 않습니다.",
        );
        const [, top, den] = /\\dfrac\{(.+)\}\{(\d+)\}/.exec(hi.t) ?? [];
        need(!!den, "분모가 있는 근이 아닙니다.");
        const D = B * B - 4 * A * C;
        const [, mT, sT] = /(\d*)\\sqrt\{(\d+)\}/.exec(top)!;
        const [M, S] = [Number(mT || 1), Number(sT)];
        const rootT = `${mT}\\sqrt{${S}}`;
        const k = Math.floor(Math.sqrt(M * M * S));
        const Bn = Number(/^(-?\d+)?/.exec(top)![1] ?? 0);
        const Ad = Number(den);
        const [loL, loH] = [F(Bn - k - 1, Ad), F(Bn - k, Ad)];
        const [hiL, hiH] = [F(Bn + k, Ad), F(Bn + k + 1, Ad)];
        need(
          Math.floor(fv(loL)) === Math.ceil(fv(loH)) - 1 ||
            Number.isInteger(fv(loL)),
          "아래 끝의 어림이 정수 둘 사이로 좁혀지지 않습니다.",
        );
        return {
          branch: `${a < 0 ? "이차항의 계수가 음수" : "이차항의 계수가 양수"}, ${keepWord}`,
          form,
          slots: [`${lhs}${rs(rel)}${rhs}`],
          answer: `$${total(z)}$`,
          steps: [
            `양변을 전개하여 모든 항을 좌변으로 옮기면 $${qT(a, b, c)}${rs(rel)}0$이다.${
              a < 0
                ? ` 양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${qT(A, B, C)}${rs(std)}0$이다.`
                : ""
            } 좌변은 정수의 범위에서 인수분해되지 않으므로 근의 공식을 쓴다.`,
            `$${qT(A, B, C)}=0$의 판별식은 $${D}$이고, 근의 공식으로 두 근은 $x=${lo.t}$, $x=${hi.t}$이다. 따라서 해는 $${lo.t}${rs(std)}x${rs(std)}${hi.t}$이다.`,
            `${M > 1 ? `$${rootT}=\\sqrt{${M * M * S}}$이고 ` : ""}$${k * k}<${M * M * S}<${(k + 1) * (k + 1)}$이므로 $${k}<${rootT}<${k + 1}$이다.`,
            `그러므로 $${num(loL)}<${lo.t}<${num(loH)}$이고 $${num(hiL)}<${hi.t}<${num(hiH)}$이다.`,
            `해에 드는 정수는 $${all.join(", ")}$이고, 이 가운데 ${keepWord}은 $${z.join(", ")}$이므로 그 합은 ${z.length > 1 ? `$${addT(z)}$` : `$${z[0]}$`}이다.`,
          ],
        };
      },
      check([text], form) {
        const r = solve([text]);
        // 발문의 둘째 조건을 정수 하나씩 따진다(저작 쪽 SURD_KEEP 을 쓰지 않는다).
        const keep = [
          (v: number) => Math.abs(v % 2) === 1,
          (v: number) => v < 0,
          (v: number) => v % 3 !== 0,
          (v: number) => v % 2 === 0,
          (v: number) =>
            v > 1 &&
            Array.from({ length: v - 2 }, (_, i) => i + 2).every((d) => v % d),
        ][form];
        // 모든 항을 좌변으로 옮긴 식이 해설에 있어야 한다. 정수 합이 우연히 같은 변조를 이것이 가른다.
        const [lhs, rhs] = String(text).split(/<|>|\\le|\\ge/);
        return res(sumOf(integers(r).filter(keep)), [
          minus(E(lhs), E(rhs)),
          ...endsOf(r),
        ]);
      },
    }),
    spec({
      key: "consecutive-naturals-count",
      format: "단답형",
      difficulty: "심화하",
      title: "연속하는 자연수에 대한 조건을 만족시키는 자연수의 개수",
      ability: "problem_solving",
      plan: "조건을 n에 대한 이차부등식으로 세워 근의 공식으로 풀고, 무리수인 끝점을 제곱수 사이에 넣어 어림한 뒤, n의 아래 끝(가장 작은 수도 자연수, 짝수를 2n으로 나타냄)과 문제의 둘째 조건(홀수, 배수, 소수)을 n에 대한 조건으로 바꾸어 함께 따져 개수를 센다.",
      why: "문장을 식으로 옮기고 무리수 끝점을 어림한 뒤, n의 아래 끝과 둘째 조건을 n에 대한 조건으로 바꾸는 판단을 둘 이상 해야 한다.",
      concepts: [5, 1],
      pre: [FORMULA, PROPERTY, SOLVE],
      // 문항마다 부등식 말고 정할 것이 둘씩 있다(검토 71~75 의 난도 요청):
      // n≥2 와 홀수 · 두 수의 곱이 3의 배수 · 짝수를 2n 으로와 4의 배수 · 이항한 뒤의 부호와 소수 · n≥2 와 3의 배수가 아님.
      prompt: [
        `연속하는 세 자연수 $n-1$, $n$, $n+1$의 제곱의 합이 $@$ 이하일 때, 이를 만족시키는 홀수 $n$의 개수를 구하시오.`,
        `연속하는 두 자연수 $n$, $n+1$의 제곱의 합이 $@$보다 작고 두 수의 곱이 $3$의 배수일 때, 자연수 $n$의 개수를 구하시오.`,
        `연속하는 두 짝수의 곱이 $@$보다 작을 때, 두 짝수 가운데 작은 것이 될 수 있는 수 중 $4$의 배수의 개수를 구하시오. (단, 두 짝수는 모두 자연수이다.)`,
        `연속하는 세 자연수 $n$, $n+1$, $n+2$에 대하여 가장 큰 수의 제곱의 $3$배가 나머지 두 수의 곱의 $@$배보다 크고 가장 큰 수가 소수일 때, 자연수 $n$의 개수를 구하시오.`,
        `연속하는 세 자연수 $n-1$, $n$, $n+1$에 대하여 가장 작은 수와 가장 큰 수의 곱이 가운데 수의 $@$배보다 작고 가운데 수가 $3$의 배수가 아닐 때, 자연수 $n$의 개수를 구하시오.`,
      ],
      args: [
        [0, 200],
        [1, 100],
        [2, 600],
        [3, 5],
        [4, 10],
      ] as [form: number, m: number][],
      make(form: number, m: number) {
        // 정리한 이차식 An^2 + Bn + C (< 또는 ≤) 0 의 계수, 처음 식, 정리하는 글, n 의 아래 끝
        type Form = [
          number,
          number,
          number,
          Rel,
          string,
          (q: string) => string,
          number,
        ];
        const forms: (() => Form)[] = [
          () => [
            1,
            0,
            -(m - 2) / 3,
            "\\le",
            `(n-1)^2+n^2+(n+1)^2\\le ${m}`,
            (q) =>
              `$3n^2+2\\le ${m}$이고, 정리하여 양변을 $3$으로 나누면 $${q}\\le 0$이다.`,
            2,
          ],
          () => [
            2,
            2,
            1 - m,
            "<",
            `n^2+(n+1)^2<${m}`,
            (q) => `$2n^2+2n+1<${m}$이고, 정리하면 $${q}<0$이다.`,
            1,
          ],
          () => [
            1,
            1,
            -m / 4,
            "<",
            `2n(2n+2)<${m}`,
            (q) =>
              `$4n^2+4n<${m}$이고, 양변을 $4$로 나누어 정리하면 $${q}<0$이다.`,
            1,
          ],
          () => [
            m - 3,
            m - 12,
            -12,
            "<",
            `3(n+2)^2>${m}n(n+1)`,
            (q) =>
              `$3n^2+12n+12>${m}n^2+${m}n$이고, 모든 항을 우변으로 옮기면 $0>${q}$, 곧 $${q}<0$이다.`,
            1,
          ],
          () => [
            1,
            -m,
            -1,
            "<",
            `(n-1)(n+1)<${m}n`,
            (q) => `$n^2-1<${m}n$이고, 정리하면 $${q}<0$이다.`,
            2,
          ],
        ];
        const [A, B, C, rel, first, tidyOf, low] = forms[form]();
        need(Number.isInteger(C), "계수가 정수가 아닙니다.");
        const tidy = tidyOf(expr([A, B, C], "n"));
        const [lo, hi] = surd(A, B, C);
        const R = [
          { lo: { ...lo, in: !strict(rel) }, hi: { ...hi, in: !strict(rel) } },
        ];
        const isPrime = (v: number) =>
          v > 1 &&
          Array.from({ length: v - 2 }, (_, i) => i + 2).every((d) => v % d);
        const keep = [
          (v: number) => v % 2 === 1,
          (v: number) => (v * (v + 1)) % 3 === 0,
          (v: number) => v % 2 === 0,
          (v: number) => isPrime(v + 2),
          (v: number) => v % 3 !== 0,
        ][form];
        const all = ints(R).filter((v) => v >= low);
        const z = all.filter(keep);
        need(lo.v < low, "아래 끝이 n의 아래 끝보다 큽니다.");
        // 둘째 조건과 n≥2 가 모두 답을 바꾼다 — 하나를 빼고 센 수가 답과 같으면 그 조건은 재어지지 않는다.
        need(all.length !== z.length, "둘째 조건이 답을 바꾸지 않습니다.");
        need(
          low === 1 ||
            ints(R).filter((v) => v >= 1 && keep(v)).length !== z.length,
          "n의 아래 끝이 답을 바꾸지 않습니다.",
        );
        // 위 끝 어림: hi = (Bn + M√S)/Ad
        const [, inner, den] =
          /^(?:\\dfrac\{(.+)\}\{(\d+)\}|(.+))$/.exec(hi.t) ?? [];
        const top = inner ?? hi.t;
        const Ad = Number(den ?? 1);
        const [, bT, mT, sT] =
          /^(-?\d+)?\+?(\d*)\\sqrt\{(\d+)\}$/.exec(top) ?? [];
        need(!!sT, "위 끝을 읽을 수 없습니다.");
        const [Bn, M, S] = [Number(bT ?? 0), Number(mT || 1), Number(sT)];
        const q = Math.floor(Math.sqrt(M * M * S));
        const k = Math.floor((Bn + q) / Ad);
        need(
          (Bn + q + 1) / Ad <= k + 1,
          "위 끝의 어림이 두 정수 사이로 좁혀지지 않습니다.",
        );
        const rootT = `${M > 1 ? M : ""}\\sqrt{${S}}`;
        const hiLo = num(F(Bn + q, Ad));
        const hiHi = num(F(Bn + q + 1, Ad));
        const est = `$${q * q}<${M * M * S}<${(q + 1) * (q + 1)}$이므로 $${q}<${rootT}<${q + 1}$이${hi.t === rootT ? "다" : `고, $${hiLo}<${hi.t}<${hiHi}$이다`}. 또 $${lo.t}<0$이다.`;
        const zT = `$${z.join(", ")}$`;
        const count = [
          `$n-1$도 자연수이므로 $n\\ge 2$이고, $2\\le n\\le ${k}$인 홀수 $n$은 ${zT}의 $${z.length}$개이다.`,
          `$n$은 $1\\le n\\le ${k}$인 자연수이고, 두 수의 곱 $n(n+1)$이 $3$의 배수인 것은 $n$ 또는 $n+1$이 $3$의 배수일 때이므로 $n$은 ${zT}의 $${z.length}$개이다.`,
          `작은 짝수를 $2n$으로 놓았으므로 $n$은 $1\\le n\\le ${k}$인 자연수이고, $2n$이 $4$의 배수인 것은 $n$이 짝수일 때이므로 $n$은 ${zT}의 $${z.length}$개이다.`,
          `$n$은 $1\\le n\\le ${k}$인 자연수이고, 가장 큰 수 $n+2$가 소수인 것은 $n$이 ${zT}일 때이므로 $${z.length}$개이다.`,
          `$n-1$도 자연수이므로 $n\\ge 2$이고, $2\\le n\\le ${k}$인 $n$ 가운데 $3$의 배수가 아닌 것은 ${zT}의 $${z.length}$개이다.`,
        ][form];
        return {
          branch: [
            "n-1 도 자연수, 홀수",
            "두 수의 곱이 3의 배수",
            "짝수를 2n 으로, 4의 배수",
            "이항하면 부호가 바뀜, 소수",
            "n-1 도 자연수, 3의 배수가 아님",
          ][form],
          form,
          slots: [m],
          answer: `$${z.length}$`,
          steps: [
            form === 2
              ? `작은 짝수를 $2n$($n$은 자연수)으로 놓으면 큰 짝수는 $2n+2$이고, 조건은 $${first}$이다.`
              : `조건을 식으로 쓰면 $${first}$이다.`,
            `전개하면 ${tidy}`,
            `${B ? "근의 공식으로 " : ""}$${expr([A, B, C], "n")}=0$의 두 근은 $n=${lo.t}$, $n=${hi.t}$이므로 $${lo.t}${rs(rel)}n${rs(rel)}${hi.t}$이다.`,
            est,
            count,
          ],
        };
      },
      check([m], form) {
        const M = Number(m);
        // 발문의 둘째 조건을 x 하나씩 따진다(저작 쪽 KEEP 을 쓰지 않는다).
        const prime = (v: number) =>
          v > 1 &&
          Array.from({ length: v - 2 }, (_, i) => i + 2).every((d) => v % d);
        const [text, low, keep] = (
          [
            [`(x-1)^2+x^2+(x+1)^2\\le ${M}`, 2, (v: number) => v % 2 === 1],
            [`x^2+(x+1)^2<${M}`, 1, (v: number) => (v * (v + 1)) % 3 === 0],
            [`2x(2x+2)<${M}`, 1, (v: number) => (2 * v) % 4 === 0],
            [`3(x+2)^2>${M}x(x+1)`, 1, (v: number) => prime(v + 2)],
            [`(x-1)(x+1)<${M}x`, 2, (v: number) => v % 3 !== 0],
          ] as const
        )[form];
        const r = solve([text]);
        const z = integers(r).filter((v) => v >= low && keep(v));
        return res(z.length, endsOf(r));
      },
    }),
    spec({
      key: "garden-path-width",
      format: "서술형",
      difficulty: "심화하",
      title: "직사각형 땅에 낸 길의 폭의 범위",
      ability: "problem_solving",
      plan: "꽃을 심는 부분의 가로와 세로를 길의 폭으로 나타내 넓이에 대한 이차부등식을 세우고, 길이가 양수라는 조건으로 해의 한쪽을 버린다.",
      why: "부등식의 해 가운데 길이의 조건에 맞지 않는 쪽을 스스로 찾아 버려야 한다.",
      concepts: [5, 1],
      pre: [FACTOR, X_CUT, SOLVE],
      prompt: [
        `가로의 길이가 $@$ m, 세로의 길이가 $@$ m인 직사각형 모양의 땅의 네 가장자리를 따라 폭이 $x$ m로 일정한 길을 만들고, 나머지 부분에 꽃을 심으려고 한다. 꽃을 심는 부분의 넓이가 $@$ m$^2$ 이상이 되도록 하는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
        `가로의 길이가 $@$ m, 세로의 길이가 $@$ m인 직사각형 모양의 땅에 가로, 세로와 각각 평행하고 폭이 $x$ m로 일정한 길을 하나씩 내고, 나머지 부분에 꽃을 심으려고 한다. 꽃을 심는 부분의 넓이가 $@$ m$^2$ 이상이 되도록 하는 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, 20, 30, [3, 1], [22, 1]],
        [1, 12, 20, [2, 1], [30, 1]],
        [0, 16, 24, [3, 2], [37, 2]],
        [1, 15, 25, [5, 1], [35, 1]],
        [0, 30, 40, [4, 1], [31, 1]],
      ] as [
        form: number,
        w: number,
        h: number,
        x1: [number, number],
        x2: [number, number],
      ][],
      make(
        form: number,
        w: number,
        h: number,
        [an, ad]: [number, number],
        [bn, bd]: [number, number],
      ) {
        const [x1, x2] = [F(an, ad), F(bn, bd)];
        const k = form ? 1 : 2;
        // (w - kx)(h - kx) >= S 의 두 근이 x1, x2
        const sumR = fadd(x1, x2);
        need(fv(sumR) * k === w + h, "두 근의 합이 맞지 않습니다.");
        const prod = fv(x1) * fv(x2);
        const S = w * h - k * k * prod;
        need(Number.isInteger(S), "넓이가 정수가 아닙니다.");
        const cap = F(w, k);
        need(
          fless(x1, cap) && fless(cap, x2),
          "버릴 쪽이 길이의 범위 밖이 아닙니다.",
        );
        const raw = [k * k, -k * (w + h), w * h - S];
        const g0 = gcd(gcd(raw[0], Math.abs(raw[1])), Math.abs(raw[2]));
        const std = raw.map((v) => v / g0);
        const rawT = qT(raw[0], raw[1], raw[2]);
        const monicT = qT(std[0], std[1], std[2]);
        const factorT = factT(std[0] / (ad * bd), x1, x2);
        const answer = `$0<x\\le ${num(x1)}$`;
        const [sw, sh] = [
          expr([w, -k]).replace(/^(\d+)-(\d*)x$/, "$1-$2x"),
          expr([h, -k]),
        ];
        const side = `(${expr([-k, w]).replace(/^-(\d*)x\+(\d+)$/, "$2-$1x")})`;
        const side2 = `(${expr([-k, h]).replace(/^-(\d*)x\+(\d+)$/, "$2-$1x")})`;
        void sw;
        void sh;
        return {
          branch: form ? "가로세로 길 하나씩" : "네 가장자리의 길",
          form,
          slots: [w, h, S],
          answer,
          steps: [
            `꽃을 심는 부분은 가로의 길이가 $${side.slice(1, -1)}$ m, 세로의 길이가 $${side2.slice(1, -1)}$ m인 직사각형${form ? "으로 모을 수 있다" : "이다"}.`,
            [
              `넓이의 조건은 $${side}${side2}\\ge ${S}$이고, 정리하면 $${rawT}\\ge 0$${g0 > 1 ? `, 곧 $${monicT}\\ge 0$` : ""}이다.`,
              `넓이의 부등식은 세웠으나 정리하지 못했다.`,
              `땅의 넓이에서 길의 넓이를 빼어 나타내도 된다.`,
              form
                ? `길을 양쪽에서 빼어 꽃을 심는 부분의 가로를 $(${w}-2x)$ m로 보았다.`
                : `길을 한쪽에서만 빼어 꽃을 심는 부분의 가로를 $(${w}-x)$ m로 보았다.`,
            ],
            [
              `$${monicT}=${factorT}$이므로 해는 $x\\le ${num(x1)}$ 또는 $x\\ge ${num(x2)}$이다.`,
              `인수분해는 했으나 부등식의 해를 정하지 못했다.`,
              `근의 공식으로 두 근을 구해 바깥쪽을 골라도 된다.`,
              `두 근 사이를 골라 $${num(x1)}\\le x\\le ${num(x2)}$로 보았다.`,
            ],
            [
              `길이는 양수이므로 $x>0$, $${w}-${k === 1 ? "" : k}x>0$에서 $0<x<${num(cap)}$이고, $x\\ge ${num(x2)}$는 버려 $0<x\\le ${num(x1)}$이다.`,
              `해는 구했으나 길의 폭의 범위를 따지지 못했다.`,
              `$x\\ge ${num(x2)}$이면 $${w}-${k === 1 ? "" : k}x<0$이므로 버리면 $0<x\\le ${num(x1)}$만 남는다.`,
              `$x>0$만 쓰고 꽃을 심는 부분의 가로의 길이가 양수라는 조건 $${w}-${k === 1 ? "" : k}x>0$을 빠뜨리고 $0<x\\le ${num(x1)}$ 또는 $x\\ge ${num(x2)}$로 답했다.`,
            ],
            `따라서 구하는 범위는 ${answer}이다.`,
          ],
        };
      },
      check([w, h, S], form) {
        const k = form ? 1 : 2;
        const area = `(${w}-${k}x)(${h}-${k}x)\\ge ${S}`;
        const r = solve([area, "x>0", `${w}-${k}x>0`, `${h}-${k}x>0`]);
        const f = primitive(
          minus(times(E(`${w}-${k}x`), E(`${h}-${k}x`)), E(S)),
        );
        return res(writeRegion(r), [f], realRoots(f), [
          n(Number(w), k),
          ...endsOf(r).slice(1),
        ]);
      },
    }),
    spec({
      key: "factor-sign-product-reason",
      format: "서술형",
      difficulty: "심화하",
      title: "판별식이 0 이하인 인수를 곱한 부등식의 해",
      ability: "reasoning",
      plan: "판별식이 0 이하인 이차식의 부호를 그래프와 x축의 위치로 정하고, 다른 인수의 부호와 곱해 범위를 모은 뒤, 곱이 0이 되는 점의 포함 여부를 따진다.",
      why: "한 인수의 부호가 바뀌지 않는다는 판단과, 접하는 점 하나를 따로 넣거나 빼는 판단을 스스로 해야 한다.",
      concepts: [3, 1, 2],
      pre: [DISCRIMINANT, FACTOR, X_AXIS],
      prompt: `부등식 $(@)(@)@0$의 해를 구하고, 그 과정을 서술하시오.`,
      args: [
        [[1, -4, 4], [1, -1, -6], "<"],
        [[1, 2, 3], [1, -3, -4], "\\ge"],
        [[1, -6, 9], [1, -1, -2], "\\le"],
        [[1, 1, 1], [1, 4, 4], ">"],
        [[-1, 2, -2], [1, 0, -9], "\\ge"],
      ] as [u: number[], v: number[], rel: Rel][],
      make(u: number[], v: number[], rel: Rel) {
        const [ua, ub, uc] = u;
        const [va, vb, vc] = v;
        const Du = ub * ub - 4 * ua * uc;
        const Dv = vb * vb - 4 * va * vc;
        need(Du <= 0, "앞의 인수의 판별식이 양수입니다.");
        const uT = qT(ua, ub, uc);
        const vT = qT(va, vb, vc);
        const ux = (x: number) => ua * x * x + ub * x + uc;
        const vx = (x: number) => va * x * x + vb * x + vc;
        const tu = -ub / (2 * ua);
        const [vr1, vr2] =
          Dv > 0
            ? ratRoots(va, vb, vc)
            : Dv === 0
              ? [F(-vb, 2 * va), F(-vb, 2 * va)]
              : [F(0), F(0)];
        const roots = [
          ...(Du === 0 ? [tu] : []),
          ...(Dv >= 0 ? [fv(vr1), fv(vr2)] : []),
        ];
        need(
          roots.every((x) => Number.isInteger(x)),
          "근이 정수가 아닙니다.",
        );
        const R = signChart(roots, (x) => ux(x) * vx(x), rel);
        const answer = regionT(R);
        // 앞의 인수가 0 이 되는 것을 빠뜨리거나(접하는 경우), 부호를 거꾸로 본(만나지 않는 경우) 해
        const slip =
          Du === 0
            ? signChart(
                roots,
                (x) => (x === tu ? 1 : Math.sign(ua)) * vx(x),
                rel,
              )
            : signChart(roots, (x) => -ux(x) * vx(x), rel);
        const uSign = ua > 0 ? "양수" : "음수";
        const vFact =
          Dv > 0 ? factT(1, vr1, vr2) : Dv === 0 ? factT(1, vr1, vr1) : vT;
        const vLine =
          Dv > 0
            ? `$${vT}=${vFact}$이므로 이 인수는 $x=${num(vr1)}$, $x=${num(vr2)}$에서 $0$이고, 두 근 사이에서 음수, 바깥에서 양수이다.`
            : `$${vT}=${vFact}$이므로 이 인수는 $x=${num(vr1)}$에서만 $0$이고, 그 밖에서는 양수이다.`;
        const relU = ua > 0 ? rel : turn(rel);
        return {
          branch: `${Du === 0 ? "접하는 인수" : "x축과 만나지 않는 인수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [uT, vT, rs(rel)],
          answer,
          steps: [
            `두 인수의 부호를 각각 정한 뒤 곱의 부호를 모은다.`,
            [
              Du === 0
                ? `$${uT}$의 판별식은 $D=${ub < 0 ? `(${ub})` : ub}^2-4\\times ${ua}\\times ${uc}=0$이므로 $${uT}=(${expr([1, -tu])})^2$이고, 이 인수는 $x=${tu}$에서만 $0$이며 그 밖에서는 양수이다.`
                : `$${uT}$의 판별식은 $D=${ub < 0 ? `(${ub})` : ub}^2-4\\times ${ua < 0 ? `(${ua})` : ua}\\times ${uc < 0 ? `(${uc})` : uc}=${Du}$로 음수이고 그래프가 ${ua > 0 ? "아래로" : "위로"} 볼록하므로, 이 인수는 모든 $x$에서 ${uSign}이다.`,
              `판별식은 구했으나 이 인수의 부호를 정하지 못했다.`,
              Du === 0
                ? `$${uT}$를 완전제곱식 $(${expr([1, -tu])})^2$으로 고쳐 $x=${tu}$에서만 $0$임을 보여도 된다.`
                : `$${uT}$를 완전제곱식을 써서 고쳐 모든 $x$에서 ${uSign}임을 보여도 된다.`,
              Du === 0
                ? `$${uT}$가 $x$축과 두 점에서 만난다고 보아 $x=${tu}$의 양쪽에서 부호가 바뀐다고 보았다.`
                : `$${uT}$의 부호가 $x$에 따라 바뀐다고 보아 근을 찾으려 했다.`,
            ],
            [
              vLine,
              Dv > 0
                ? `인수분해는 했으나 이 인수의 부호가 바뀌는 범위를 정하지 못했다.`
                : `$${vT}=${vFact}$로 고쳤으나 $x=${num(vr1)}$에서만 $0$이고 그 밖에서 양수임을 밝히지 못했다.`,
              `근의 공식으로 $${vT}=0$의 근을 구해 부호를 정해도 된다.`,
              Dv > 0
                ? `두 근 사이에서 이 인수가 양수라고 보았다.`
                : `완전제곱식인 이 인수가 음수가 되는 범위가 있다고 보았다.`,
            ],
            [
              Du === 0
                ? `$x\\ne ${tu}$에서는 앞의 인수가 양수이므로 곱의 부호는 $${vT}$의 부호와 같다. $x=${tu}$에서는 곱이 $0$이므로 ${strict(rel) ? "등호가 없어 뺀다" : "등호가 있어 넣는다"}.`
                : `앞의 인수가 언제나 ${uSign}이므로 ${ua > 0 ? "양변을 이 인수로 나누어도 부등호의 방향은 그대로이고" : "양변을 이 인수로 나누면 부등호의 방향이 바뀌어"} 부등식은 $${vT}${rs(relU)}0$과 같다.`,
              `두 인수의 부호는 정했으나 곱의 부호를 모아 해를 쓰지 못했다.`,
              `범위마다 두 인수의 부호를 표로 정리해 곱의 부호를 읽어도 된다.`,
              Du === 0
                ? `곱이 $0$이 되는 점 $x=${tu}$를 ${strict(rel) ? "빼지 않아" : "빠뜨려"} ${answered(regionT(slip))}.`
                : ua > 0
                  ? `앞의 인수를 음수로 보아 부등호의 방향을 바꾸어 ${answered(regionT(slip))}.`
                  : `앞의 인수가 음수인데 양변을 이 인수로 나눌 때 부등호의 방향을 바꾸지 않고 ${answered(regionT(slip))}.`,
            ],
            finalT(answer),
          ],
        };
      },
      check([uT, vT, rel]) {
        const [U, V] = [E(uT), E(vT)];
        const region = productRegion([U, V], relOf(rel));
        const [a, b, c] = [2, 1, 0].map((e) => val(coef(U, "x", e)));
        const D = b.mul(b).sub(a.mul(c).mul(val(n(4))));
        const vr = realRoots(V);
        return res(
          writeRegion(region),
          [U, eq("D", n(Number(D.n), Number(D.d)))],
          vr.length ? vr : [n(0)],
          // 셋째 줄은 앞의 인수가 0 이 되는 점(D=0) 또는 그 인수로 나눈 뒤의 식(D<0)을 적는다.
          D.n === BigInt(0) ? realRoots(U) : [V],
        );
      },
    }),

    /* ── 심화중 ── */
    spec({
      key: "shifted-product-region",
      format: "객관식",
      difficulty: "심화중",
      title: "그래프로 읽은 f(x)와 평행이동한 f의 곱에 대한 부등식의 해",
      ability: "reasoning",
      plan: "그래프에서 f(x)가 0이 되는 두 점을 읽고, 괄호 안의 식이 그 두 값이 되는 x를 구해 네 점으로 수직선을 나눈 뒤, 두 인수의 부호를 곱해 범위를 모은다.",
      why: "평행이동의 방향을 스스로 정하고, 두 인수 가운데 하나만 음수인 범위와 둘 다 음수인 범위를 갈라야 한다.",
      concepts: [2, 1],
      pre: [X_CUT, SHIFT, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $f(x)f(@)@0$의 해는?`,
      args: [
        [1, -4, 1, 2, "<"],
        [1, -2, 2, -3, "\\le"],
        [-1, -3, 1, 5, "<"],
        [-1, -1, 2, 1, "\\le"],
        [1, -1, 6, -2, ">"],
      ] as [a: number, p: number, r: number, k: number, rel: Rel][],
      make(a: number, p: number, r: number, k: number, rel: Rel) {
        const inner = k > 0 ? `x-${k}` : `x+${-k}`;
        const [p2, r2] = [p + k, r + k];
        const roots = [p, r, p2, r2];
        need(new Set(roots).size === 4, "네 점이 서로 다르지 않습니다.");
        const value = (x: number) => (x - p) * (x - r) * (x - p2) * (x - r2);
        const answer = regionT(signChart(roots, value, rel));
        const sh = (v: number, d: number) =>
          `${v}${d >= 0 ? "+" : "-"}${Math.abs(d)}=${v + d}`;
        const [pb, rb] = [p - k, r - k];
        const both = meet(
          signed(a, F(p), F(r), rel),
          signed(a, F(p2), F(r2), rel),
        );
        const either = join(
          signed(a, F(p), F(r), rel),
          signed(a, F(p2), F(r2), rel),
        );
        const word = above(rel) ? "양수" : "음수";
        const list: [string, string][] = [
          [
            regionT(
              signChart(
                [p, r, pb, rb],
                (x) => (x - p) * (x - r) * (x - pb) * (x - rb),
                rel,
              ),
            ),
            `$f(${inner})=0$인 $x$를 $${sh(p, -k)}$, $${sh(r, -k)}$로 보아 평행이동의 방향을 거꾸로 잡았다.`,
          ],
          [
            regionT(both),
            above(rel)
              ? `곱이 양수이려면 두 인수가 모두 양수여야 한다고 보아, 두 인수가 모두 음수인 범위를 빠뜨렸다.`
              : `곱이 음수이려면 두 인수가 모두 음수여야 한다고 보아, 하나만 음수인 범위를 빠뜨렸다.`,
          ],
          [
            regionT(either),
            `두 인수 가운데 하나라도 ${word}인 범위를 모두 해에 포함했다.`,
          ],
          [
            regionT(signChart(roots, value, toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 네 점을 해에 포함했다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 네 점을 해에서 뺐다.`,
          ],
          [
            regionT(signChart(roots, value, negate(rel))),
            `부등호의 방향과 등호를 모두 반대로 읽었다.`,
          ],
        ];
        const order = [...roots].sort((x, y) => x - y);
        const probes = [
          order[0] - 1,
          ...order.slice(1).map((v, i) => (order[i] + v) / 2),
          order[3] + 1,
        ];
        const signs = probes.map((x) => (value(x) > 0 ? "+" : "-"));
        return {
          branch: `${r - p > Math.abs(k) ? "두 구간이 겹침" : "두 구간이 떨어짐"}, ${k > 0 ? "오른쪽으로" : "왼쪽으로"}, ${strict(rel) ? "등호 없음" : "등호 있음"}`,
          slots: [inner, rs(rel)],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [a * p * r],
          }),
          steps: [
            `그림에서 $f(x)=0$인 $x$는 $${p}$, $${r}$이다.`,
            `$f(${inner})=0$이려면 $${inner}=${p}$ 또는 $${inner}=${r}$이어야 하므로 $x=${sh(p, k)}$ 또는 $x=${sh(r, k)}$이다.`,
            `$f(x)$는 $${p}<x<${r}$에서, $f(${inner})$는 $${Math.min(p2, r2)}<x<${Math.max(p2, r2)}$에서 ${a > 0 ? "음수" : "양수"}이고 각각 그 바깥에서 ${a > 0 ? "양수" : "음수"}이므로, 네 점 $${order.join("$, $")}$로 나눈 다섯 범위에서 곱의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이다.`,
            `곱이 ${word}인 범위${strict(rel) ? "를 모으고, 등호가 없으므로 네 점은 넣지 않는다" : "와 곱이 $0$인 네 점을 모은다"}.`,
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([inner, rel], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const G = put(f, "x", E(inner));
        const region = productRegion([f, G], relOf(rel));
        return withGraph(res(writeRegion(region), [...realRoots(G)]), {
          curves: [{ f, name: "y=f(x)" }],
          x: g.x,
          y: g.y,
        });
      },
    }),
    spec({
      key: "square-case-claims",
      format: "객관식",
      difficulty: "심화중",
      title:
        "정리하면 완전제곱식이나 판별식이 음수인 이차부등식의 해에 대한 <보기>",
      ability: "understanding",
      plan: "상수 a가 든 부등식은 모든 항을 한쪽으로 모아 a로 묶고 a의 부호에 따라 부등호의 방향을 정해 a로 나눈다. 그 뒤 이차항의 계수를 양수로 맞추고, 판별식과 부등호의 방향, 등호를 함께 따져 해가 없는지, 한 점인지, 한 점을 뺀 모든 실수인지, 모든 실수인지를 가린다.",
      why: "세 부등식마다 a의 부호에 따른 방향, 판별식, 등호의 처리를 각각 판단해야 한다.",
      concepts: [3, 1],
      pre: [DISCRIMINANT, X_AXIS, PROPERTY],
      prompt: `상수 $a$가 $a@0$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. 부등식 $@$의 해는 @.\nㄴ. 부등식 $@$의 해는 @.\nㄷ. 부등식 $@$의 해는 @.`,
      // 문항마다 a 가 든 문장이 둘, 없는 문장이 하나다. 거짓인 문장은 잘못 하나로 그 꼴이 나온다(thinkOf).
      args: [
        [
          "<",
          [
            ["ax^2+9a", "\\ge", "6ax", "one"],
            ["4x-4", ">", "x^2", "one"],
            ["ax^2+3a", "<", "-2ax", "none"],
          ],
          1,
        ],
        [
          ">",
          [
            ["ax^2+4a", ">", "4ax", "all"],
            ["10x", "\\ge", "x^2+25", "one"],
            ["ax^2+5a", ">", "2ax", "none"],
          ],
          2,
        ],
        [
          "<",
          [
            ["ax^2+a", "\\ge", "2ax", "none"],
            ["x^2+1", "\\le", "x", "all"],
            ["ax^2+16a", "<", "8ax", "butone"],
          ],
          3,
        ],
        [
          ">",
          [
            ["9x^2+1", "<", "6x", "butone"],
            ["ax^2+2a", "\\ge", "2ax", "all"],
            ["4ax^2+a", "\\le", "4ax", "one"],
          ],
          4,
        ],
        [
          "<",
          [
            ["ax^2+25a", "<", "-10ax", "butone"],
            ["2x^2+3", "<", "2x", "none"],
            ["ax^2+ax+a", "\\le", "0", "all"],
          ],
          5,
        ],
      ] as [
        sg: Rel,
        claims: [L: string, rel: Rel, R: string, said: Kind][],
        place: number,
      ][],
      make(sg: Rel, list: [string, Rel, string, Kind][], place: number) {
        const neg = sg === "<";
        need(sg === "<" || sg === ">", "a의 부호가 아닙니다.");
        const lines = list.map(([L, rel, R, said]) => {
          const hasA = /a/.test(L + R);
          // a 가 든 식은 a 로 묶은 괄호 안의 식을 본다(a=1 을 넣은 식). a=0 이면 0 이어야 한다.
          const raw = (v: string) =>
            minus(E(L.replace(/a/g, v)), E(R.replace(/a/g, v)));
          const d = hasA ? raw("(1)") : minus(E(L), E(R));
          if (hasA) {
            const zero = raw("(0)");
            need(
              [2, 1, 0].every((e) => val(coef(zero, "x", e)).n === BigInt(0)),
              "a로 묶이지 않는 항이 있습니다.",
            );
          }
          const cs = [2, 1, 0].map((e) => {
            const q = val(coef(d, "x", e));
            need(q.d === BigInt(1), "계수가 정수가 아닙니다.");
            return Number(q.n);
          });
          need(!hasA || cs[0] > 0, "a로 묶은 식의 이차항의 계수가 음수입니다.");
          // 양변을 a 로 나누거나 -1 을 곱해 이차항의 계수를 양수로 맞춘다.
          const flip = hasA ? neg : cs[0] < 0;
          const [A, B, C] = !hasA && flip ? cs.map((v) => -v) : cs;
          const rel2 = flip ? turn(rel) : rel;
          const D = B * B - 4 * A * C;
          need(D <= 0, "판별식이 양수입니다.");
          const t = F(-B, 2 * A);
          const kind = kindFor(D, rel2);
          const stdT = qT(A, B, C);
          const sq = factT(A / (t.d * t.d), t, t);
          const dT = `D=${B < 0 ? `(${B})` : B}^2-4\\times ${A}\\times ${C < 0 ? `(${C})` : C}=${D}`;
          const tt = num(t);
          const tail =
            D < 0
              ? `이므로 좌변은 모든 실수 $x$에서 양수이고, 해는 ${kind === "all" ? "모든 실수이다" : "없다"}.`
              : kind === "all"
                ? `이므로 $${stdT}=${sq}\\ge 0$은 모든 실수에서 성립하여 해는 모든 실수이다.`
                : kind === "none"
                  ? `이므로 $${sq}<0$인 실수는 없어 해는 없다.`
                  : kind === "one"
                    ? `이므로 $${sq}\\le 0$은 $x=${tt}$일 때만 성립하여 해는 $x=${tt}$ 하나뿐이다.`
                    : `이므로 $${sq}>0$은 $x=${tt}$에서만 성립하지 않아 해는 $x\\ne ${tt}$인 모든 실수이다.`;
          const solved = hasA
            ? `$${L}${rs(rel)}${R}$${R === "0" ? "의 좌변을" : "의 모든 항을 좌변으로 옮겨"} $a$로 묶으면 $a(${stdT})${rs(rel)}0$이고, $a${rs(sg)}0$이므로 양변을 $a$로 나누면 ${neg ? "부등호의 방향이 바뀌어 " : ""}$${stdT}${rs(rel2)}0$이다. 이때 $${dT}$${tail}`
            : flip
              ? `$${L}${rs(rel)}${R}$에서 우변을 이항하고 양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${stdT}${rs(rel2)}0$이고, $${dT}$${tail}`
              : `$${L}${rs(rel)}${R}$을 정리하면 $${stdT}${rs(rel2)}0$이고, $${dT}$${tail}`;
          return { L, rel, R, said, kind, solved, hasA, D, tt, rel2, flip };
        });
        // a 로 나누는 잘못은 a 가 든 문장 모두에 함께 일어난다. 그 잘못으로 다른 a 문장의 참 거짓까지 바뀌면
        // 그 잘못을 까닭으로 쓰지 않는다(검토 96⑤).
        const dirSafe = (i: number) =>
          lines.every(
            (o, j) =>
              j === i ||
              !o.hasA ||
              (kindFor(o.D, turn(o.rel2)) === o.said) === (o.kind === o.said),
          );
        const thinks = lines.map((l, i) =>
          thinkOf(
            l.kind,
            l.said,
            l.D,
            l.tt,
            l.rel2,
            l.flip,
            l.hasA
              ? neg
                ? `양변을 음수 $a$로 나눌 때 부등호의 방향을 바꾸지 않았다.`
                : `양변을 양수 $a$로 나눌 때 부등호의 방향을 바꾸었다.`
              : undefined,
            dirSafe(i),
          ),
        );
        const claims = lines.map((l, i): [string, boolean, string, string] => [
          "",
          l.kind === l.said,
          l.solved,
          thinks[i],
        ]);
        const { answer, wrong } = boxAll(claims, place);
        return {
          branch: lines
            .map((l) => (l.kind === l.said ? "참" : "거짓"))
            .join(" "),
          slots: [
            rs(sg),
            ...lines.flatMap((l) => [
              `${l.L}${rs(l.rel)}${l.R}`,
              KIND_WORD[l.said],
            ]),
          ],
          answer,
          steps: [
            `각 부등식을 한쪽으로 모으고, $a$가 든 것은 $a$로 묶어 $a$의 부호에 맞게 나눈 뒤, 이차항의 계수가 양수인 꼴에서 판별식을 본다.`,
            ...lines.map(
              (l, i) =>
                `${"ㄱㄴㄷ"[i]}. ${l.solved} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${l.kind === l.said ? "옳다" : "옳지 않다"}.`,
            ),
            `옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([sg, ...slots]) {
        const truth: boolean[] = [];
        const facts: Sum[] = [];
        // a 에는 주어진 부호의 수 둘을 넣어 본다. 두 값에서 해의 꼴이 같아야 한다.
        const samples =
          sg === "<" ? ["(-1)", "(-3)"] : sg === ">" ? ["(1)", "(5)"] : [];
        need(samples.length === 2, "a의 부호를 읽을 수 없습니다.");
        for (let i = 0; i < 3; i++) {
          const [text, word] = [slots[2 * i], slots[2 * i + 1]];
          const said = (Object.keys(KIND_WORD) as Kind[]).find(
            (k) => KIND_WORD[k] === word,
          );
          need(!!said, "해의 꼴을 읽을 수 없습니다.");
          const kinds = samples.map((v) =>
            kindOf(solve([text.replace(/a/g, v)])),
          );
          need(kinds[0] === kinds[1], "a의 크기에 따라 해의 꼴이 바뀝니다.");
          truth.push(kinds[0] === said);
          const [L, R] = sides(text.replace(/a/g, "(1)"));
          let d = minus(L, R);
          if (sign(coef(d, "x", 2)) < 0) d = scale(d, -1);
          facts.push(d);
        }
        return res(
          ["ㄱ", "ㄴ", "ㄷ"].filter((_l, i) => truth[i]).join(", "),
          facts,
        );
      },
    }),
    spec({
      key: "two-parabolas-integer-sum",
      format: "단답형",
      difficulty: "심화중",
      title:
        "한 포물선이 다른 포물선보다 아래쪽 또는 위쪽에 있는 범위의 정수의 합",
      ability: "problem_solving",
      plan: "두 그래프가 만나는 점의 x좌표를 두 식에 넣어 상수 a를 구하고, 두 이차함수의 차를 만들어 이차항의 계수의 부호를 보고 부등식을 정리한 뒤, 인수분해로 교점의 x좌표를 구해 범위를 정하고 정수를 더한다.",
      why: "만나는 점으로 a를 정하는 단계, 어느 쪽에서 어느 쪽을 뺄지와 차의 이차항의 계수의 부호를 정하는 단계, 분수인 끝점 근처의 정수를 가리는 단계를 스스로 이어야 한다.",
      concepts: [4, 1],
      pre: [MEETING, FACTOR, PROPERTY],
      prompt: `두 이차함수 $y=@$, $y=@$의 그래프가 $x=@$인 점에서 만난다. 이차함수 $y=@$의 그래프가 이차함수 $y=@$의 그래프보다 @에 있는 $x$의 값의 범위에 속하는 모든 정수 $x$의 값의 합을 구하시오. (단, $a$는 상수이다.)`,
      // 마지막 두 수: a 로 가린 계수가 f(0) 인지 g(1) 인지와 그 차수(2 는 상수항, 1 은 x 의 계수), 만나는 점의 x좌표
      args: [
        [[1, -1, -4], [-1, 2, 1], "아래쪽", 0, [0, 2], -1],
        [[3, -2, -1], [1, 5, 3], "위쪽", 1, [1, 1], 4],
        [[-1, 2, 3], [2, -9, -17], "위쪽", 0, [1, 2], 5],
        [[2, 1, -6], [-1, -5, 3], "위쪽", 1, [0, 1], -3],
        [[-2, 3, 4], [1, -11, 19], "아래쪽", 1, [0, 1], 3],
      ] as [
        f: number[],
        g: number[],
        word: string,
        swap: number,
        hide: [which: number, at: number],
        k: number,
      ][],
      make(
        f: number[],
        g: number[],
        word: string,
        swap: number,
        [which, at]: [number, number],
        k: number,
      ) {
        const [fT, gT] = [qT(f[0], f[1], f[2]), qT(g[0], g[1], g[2])];
        need(at === 1 || at === 2, "a로 가리는 계수는 x의 계수나 상수항이다.");
        need(
          f[0] * k * k + f[1] * k + f[2] === g[0] * k * k + g[1] * k + g[2],
          "두 그래프가 그 점에서 만나지 않습니다.",
        );
        // a 로 가린 식
        const hidden = which ? g : f;
        const aValue = hidden[at];
        const lead =
          hidden[0] === 1 ? "" : hidden[0] === -1 ? "-" : `${hidden[0]}`;
        const sgn = (v: number) => (v < 0 ? `${v}` : `+${v}`);
        const hidT =
          at === 2
            ? `${lead}x^2${hidden[1] ? `${hidden[1] === 1 ? "+" : hidden[1] === -1 ? "-" : sgn(hidden[1])}x` : ""}+a`
            : `${lead}x^2+ax${sgn(hidden[2])}`;
        const [fA, gA] = which ? [fT, hidT] : [hidT, gT];
        // x=k 를 넣은 값: 가린 쪽은 (a 를 뺀 수) + (a 의 배수)·a
        const rest =
          hidden[0] * k * k +
          (at === 1 ? 0 : hidden[1] * k) +
          (at === 2 ? 0 : hidden[2]);
        const mul = at === 2 ? 1 : k;
        const other = which ? f : g;
        const otherV = other[0] * k * k + other[1] * k + other[2];
        need(mul !== 0, "만나는 점에서 a가 사라집니다.");
        const aPart = `${mul === 1 ? "" : mul === -1 ? "-" : mul}a`;
        const hidAt = rest ? `${aPart}${sgn(rest)}` : aPart;
        // 묻는 쪽(주어)이 swap 이면 g 이다.
        const [subj, obj] = swap ? [g, f] : [f, g];
        const [sT, oT] = swap ? [gT, fT] : [fT, gT];
        const [sA, oA] = swap ? [gA, fA] : [fA, gA];
        const rel: Rel = word === "아래쪽" ? "<" : ">";
        const d = [0, 1, 2].map((i) => subj[i] - obj[i]);
        const flip = d[0] < 0;
        const pos = flip ? d.map((v) => -v) : d;
        const rel2 = flip ? turn(rel) : rel;
        need(!above(rel2), "범위가 두 근 사이가 아닙니다.");
        const [x1, x2] = ratRoots(pos[0], pos[1], pos[2]);
        const R = signed(1, x1, x2, "<");
        const z = ints(R);
        return {
          branch: `${word}, 차의 이차항의 계수가 ${flip ? "음수" : "양수"}, ${x1.d === 1 && x2.d === 1 ? "정수인 끝점" : "분수인 끝점"}`,
          slots: [fA, gA, k, sA, oA, word],
          answer: `$${total(z)}$`,
          steps: [
            `두 그래프가 $x=${k}$인 점에서 만나므로 $x=${k}$를 두 식에 넣은 값이 같다. ${which ? `$${otherV}=${hidAt}$` : `$${hidAt}=${otherV}$`}에서 $a=${aValue}$이므로 두 이차함수는 $y=${fT}$, $y=${gT}$이다.`,
            `이차함수 $y=${sT}$의 그래프가 $y=${oT}$의 그래프보다 ${word}에 있으려면 $${sT}${rs(rel)}${oT}$이어야 한다.`,
            `우변을 이항하여 정리하면 $${qT(d[0], d[1], d[2])}${rs(rel)}0$이고, ${flip ? `양변에 $-1$을 곱하면 $${qT(pos[0], pos[1], pos[2])}<0$이다.` : "이차항의 계수가 양수이다."}`,
            `$${qT(pos[0], pos[1], pos[2])}=${factT(pos[0] / (x1.d * x2.d), x1, x2)}$이므로 $${num(x1)}<x<${num(x2)}$이다.`,
            `이 범위에 속하는 정수는 $${z.join(", ")}$이다.`,
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([fA, gA, k, sA, oA, word]) {
        need(
          (sA === fA && oA === gA) || (sA === gA && oA === fA),
          "묻는 두 함수가 주어진 두 함수가 아닙니다.",
        );
        // 만나는 점에서 두 값이 같다는 식은 a 의 일차식이다.
        const gap = minus(put(E(fA), "x", E(k)), put(E(gA), "x", E(k)));
        const [c1, c0] = [val(coef(gap, "a", 1)), val(coef(gap, "a", 0))];
        need(c1.n !== BigInt(0), "만나는 점으로 a를 정할 수 없습니다.");
        const q = c0.neg().div(c1);
        const aN = n(Number(q.n), Number(q.d));
        const [S, O] = [put(E(sA), "a", aN), put(E(oA), "a", aN)];
        const rel = word === "아래쪽" ? "<" : word === "위쪽" ? ">" : "";
        need(!!rel, "위쪽, 아래쪽이 아닙니다.");
        const region = compare(S, rel, O);
        return res(sumOf(integers(region)), [eq("a", aN)], endsOf(region));
      },
    }),
    spec({
      key: "inscribed-rectangle-range",
      format: "단답형",
      difficulty: "심화중",
      title: "직각삼각형에 내접하는 직사각형의 넓이가 기준 이상인 가로의 범위",
      ability: "problem_solving",
      plan: "닮음으로 직사각형의 세로를 가로로 나타내 넓이에 대한 이차부등식을 세우고, 인수분해로 범위를 구한 뒤 가로가 가질 수 있는 범위 안에 드는지 확인한다.",
      why: "닮음으로 한 변을 다른 변으로 나타내는 판단과, 해가 도형이 만들어지는 범위 안에 있는지 따지는 판단이 필요하다.",
      concepts: [5, 1],
      pre: [FACTOR, X_CUT, PROPERTY],
      prompt: `$\\overline{\\mathrm{AB}}=@$, $\\overline{\\mathrm{BC}}=@$, $\\angle \\mathrm{B}=90^\\circ$인 삼각형 $\\mathrm{ABC}$ 안에 직사각형 $\\mathrm{BPQR}$을 꼭짓점 $\\mathrm{P}$, $\\mathrm{Q}$, $\\mathrm{R}$이 각각 $\\overline{\\mathrm{BC}}$, $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{AB}}$ 위에 있도록 그린다. $\\overline{\\mathrm{BP}}=x$일 때, 직사각형의 넓이가 $@$ 이상이 되도록 하는 $x$의 최댓값과 최솟값의 차를 구하시오.`,
      args: [
        [6, 12, 4, 8],
        [15, 10, 2, 8],
        [6, 9, 3, 6],
        [8, 16, 4, 12],
        [7, 14, 2, 12],
      ] as [ab: number, bc: number, x1: number, x2: number][],
      make(ab: number, bc: number, x1: number, x2: number) {
        need(x1 + x2 === bc && x1 > 0 && x2 < bc, "두 근이 알맞지 않습니다.");
        const S = (ab * x1 * x2) / bc;
        need(Number.isInteger(S), "넓이가 정수가 아닙니다.");
        const g0 = gcd(ab, bc);
        const [u, v] = [ab / g0, bc / g0];
        const height =
          v === 1 ? `${u}(${bc}-x)` : `\\dfrac{${u}}{${v}}(${bc}-x)`;
        return {
          branch: `${x2 - x1}`,
          slots: [ab, bc, S],
          answer: `$${x2 - x1}$`,
          steps: [
            `$\\overline{\\mathrm{PQ}}=y$라 하면, 삼각형 $\\mathrm{QPC}$와 삼각형 $\\mathrm{ABC}$가 닮음이고 $\\overline{\\mathrm{PC}}=${bc}-x$이므로 $y:${ab}=(${bc}-x):${bc}$, 곧 $y=${height}$이다.`,
            `넓이의 조건은 $x\\times ${height}\\ge ${S}$이고, 양변에 $${num(F(v, u))}$${josaEul(num(F(v, u)))} 곱하여 정리하면 $${qT(1, -bc, x1 * x2)}\\le 0$이다.`,
            `$${qT(1, -bc, x1 * x2)}=${factT(1, F(x1), F(x2))}$이므로 $${x1}\\le x\\le ${x2}$이다.`,
            `직사각형이 만들어지려면 $0<x<${bc}$이어야 하는데, 이 범위는 그 안에 있다.`,
            `따라서 $x$의 최댓값은 $${x2}$, 최솟값은 $${x1}$이고, 그 차는 $${x2}-${x1}=${x2 - x1}$이다.`,
          ],
        };
      },
      check([ab, bc, S]) {
        const [A, B] = [Number(ab), Number(bc)];
        const area = times(E("x"), times(n(A, B), E(`${B}-x`)));
        const found = productRegion([minus(area, E(S))], "ge");
        need(
          found.length === 1 && !!found[0].lo && !!found[0].hi,
          "범위가 하나의 구간이 아닙니다.",
        );
        need(
          sign(found[0].lo!.v) > 0 && sign(minus(n(B), found[0].hi!.v)) > 0,
          "범위가 도형의 범위를 벗어납니다.",
        );
        return res(minus(found[0].hi!.v, found[0].lo!.v), endsOf(found));
      },
    }),
    spec({
      key: "symmetric-level-reason",
      format: "서술형",
      difficulty: "심화중",
      title: "f(x)와 f(m)을 비교하는 이차부등식을 만족시키는 정수의 개수",
      ability: "reasoning",
      plan: "f(p)=f(q)에서 그래프의 축을 구해 상수 a를 정하고, f(x)-f(m)을 정리하면 x=m을 근으로 가지므로 x-m을 인수로 묶어 다른 근을 찾고, 이차항의 계수의 부호로 범위를 고른 뒤 정수를 센다.",
      why: "같은 함숫값을 갖는 두 점에서 축과 a를 정하는 판단, f(x)가 증가한다고 보아 x와 m을 바로 비교하는 함정을 피해 다른 근과 이차항의 계수의 부호를 따지는 판단을 스스로 해야 한다.",
      concepts: [2, 1],
      pre: [VERTEX, FACTOR, PROPERTY],
      prompt: `이차함수 $f(x)=@$가 $f(@)=f(@)$를 만족시킬 때, 부등식 $f(x)@f(@)$를 만족시키는 정수 $x$의 개수를 구하고, 그 과정을 서술하시오. (단, $a$는 상수이다.)`,
      // 축에서 기준점 m 까지의 거리가 문항마다 다르다(1, 3, 4, 2.5, 5).
      args: [
        [1, 3, -1, 5, 1, "\\le"],
        [2, -3, -5, 3, 2, "\\le"],
        [-1, 5, -3, 7, 6, "\\ge"],
        [3, 2, -2, 1, -3, "<"],
        [-2, 1, 0, 6, 8, "\\ge"],
      ] as [A: number, C: number, p: number, q: number, m: number, rel: Rel][],
      make(A: number, C: number, p: number, q: number, m: number, rel: Rel) {
        const B = -A * (p + q);
        need(B !== 0, "a가 0입니다.");
        const axis = num(F(p + q, 2));
        const fT = qT(A, B, C);
        const lead = A === 1 ? "" : A === -1 ? "-" : `${A}`;
        const fAT = `${lead}x^2+ax${C < 0 ? C : `+${C}`}`;
        need(
          m !== p && m !== q,
          "기준점이 같은 함숫값의 두 점 가운데 하나이면 다른 근이 바로 보입니다.",
        );
        const axisT = `${A > 0 ? "-" : ""}\\dfrac{a}{${2 * Math.abs(A)}}`;
        const fm = A * m * m + B * m + C;
        const m2 = -B / A - m;
        need(Number.isInteger(m2) && m2 !== m, "다른 근이 알맞지 않습니다.");
        const [lo, hi] = [Math.min(m, m2), Math.max(m, m2)];
        const inside = A > 0 !== above(rel);
        need(inside, "범위가 두 근 사이가 아닙니다.");
        const R = signed(
          A,
          F(lo),
          F(hi),
          rel === "<" || rel === "\\le" ? rel : rel,
        );
        const z = ints(R);
        const cnt = z.length;
        const dT = qT(A, B, C - fm);
        const factored = factT(A, F(lo), F(hi));
        const e = strict(rel) ? "<" : "\\le ";
        const mT = m < 0 ? `(${m})` : `${m}`;
        return {
          branch: `${A > 0 ? "이차항의 계수 양수" : "이차항의 계수 음수"}, ${strict(rel) ? "등호 없음" : "등호 있음"}, 다른 근이 ${m2 < m ? "왼쪽" : "오른쪽"}`,
          slots: [fAT, p, q, rs(rel), m],
          answer: `$${cnt}$`,
          steps: [
            [
              `$f(${p})=f(${q})$이므로 그래프의 축은 직선 $x=${axis}$이다. 축의 방정식은 $x=${axisT}$이므로 $${axisT}=${axis}$에서 $a=${B}$이고, $f(x)=${fT}$이다.`,
              `그래프의 축이 직선 $x=${axis}$임은 구했으나 $a$의 값을 구하지 못했다.`,
              `$f(${p})=f(${q})$에 두 수를 넣어 $a$에 대한 일차방정식을 풀어 $a=${B}$를 구해도 된다. 축 $x=${axis}$를 구하고 $x=${m}$과 대칭인 점 $x=${m2}$를 찾아 해의 끝을 정했으면 $a$의 값을 구하지 않아도 이 기준을 채운 것으로 본다.`,
              A > 0
                ? `$${axisT}=${axis}$에서 부호를 빠뜨려 $a=${-B}$로 구했다.`
                : `이차항의 계수가 음수인 것을 놓쳐 축을 $x=-\\dfrac{a}{${2 * Math.abs(A)}}$로 보고 $a=${-B}$로 구했다.`,
            ],
            `부등식을 $f(x)-f(${m})${rs(rel)}0$으로 놓고 좌변을 인수분해한다.`,
            [
              `$f(${m})=${A === 1 ? "" : A === -1 ? "-" : `${A}\\times `}${mT}^2${B < 0 ? "-" : "+"}${Math.abs(B)}\\times ${mT}${C < 0 ? "-" : "+"}${Math.abs(C)}=${fm}$이므로 부등식은 $${dT}${rs(rel)}0$이다.`,
              `$f(${m})$의 값은 구했으나 부등식을 정리하지 못했다.`,
              `$f(x)-f(${m})=${A === 1 ? "" : A === -1 ? "-" : A}(x^2-${m * m})${B < 0 ? "-" : "+"}${Math.abs(B)}(${expr([1, -m])})$로 묶고 $${expr([1, -m])}$를 인수로 꺼내 $${factored}${rs(rel)}0$을 얻어도 된다. 축에서 $x=${m}$과 대칭인 점 $x=${m2}$를 찾아 해의 끝을 정했으면 $f(${m})$의 값을 구하지 않아도 이 기준을 채운 것으로 본다.`,
              `$f(x)$가 $x$가 커질수록 커진다고 보아 $x${rs(rel)}${m}$로 답했다.`,
            ],
            [
              `$${dT}=${factored}$이므로 ${A > 0 ? "" : "이차항의 계수가 음수임에 주의하면 "}해는 $${lo}${e}x${e}${hi}$이다.`,
              `인수분해는 했으나 해의 범위를 정하지 못했다.`,
              `그래프의 축이 직선 $x=${num(F(lo + hi, 2))}$이므로 $x=${m}$과 대칭인 점은 $x=${m2}$이고, 그래프의 모양에서 $f(x)${rs(rel)}f(${m})$인 범위는 두 점 사이이다.`,
              A > 0
                ? `두 근의 바깥을 골라 $x${strict(rel) ? "<" : "\\le "}${lo}$ 또는 $x${strict(rel) ? ">" : "\\ge "}${hi}$로 보았다.`
                : `이차항의 계수가 음수인 것을 놓쳐 두 근의 바깥 $x${strict(rel) ? "<" : "\\le "}${lo}$ 또는 $x${strict(rel) ? ">" : "\\ge "}${hi}$를 골랐다.`,
            ],
            [
              `이 범위의 정수는 $${z[0]}$부터 $${z[cnt - 1]}$까지이므로 $${less(z[cnt - 1], z[0])}+1=${cnt}$개이다.`,
              `범위는 구했으나 정수의 개수를 세지 못했다.`,
              `정수 $${z.join(", ")}$를 하나씩 세어도 된다.`,
              strict(rel)
                ? `등호가 없는데 두 끝 $${lo}$, $${hi}$까지 넣어 $${less(hi, lo)}+1=${cnt + 2}$개로 셌다.`
                : `등호가 있는데 두 끝 $${lo}$, $${hi}$를 빼고 $${less(hi, lo)}-1=${cnt - 2}$개로 셌다.`,
            ],
            `따라서 구하는 정수의 개수는 $${cnt}$이다.`,
          ],
        };
      },
      check([fAT, p, q, rel, m]) {
        const fa = E(fAT);
        // f(p)=f(q) 는 a 의 일차식이다.
        const gap = minus(put(fa, "x", E(p)), put(fa, "x", E(q)));
        const [c1, c0] = [val(coef(gap, "a", 1)), val(coef(gap, "a", 0))];
        need(c1.n !== BigInt(0), "f(p)=f(q)로 a를 정할 수 없습니다.");
        const aq = c0.neg().div(c1);
        const aN = n(Number(aq.n), Number(aq.d));
        const f = put(fa, "a", aN);
        const fm = put(f, "x", E(m));
        const d = minus(f, fm);
        const region = compare(f, relOf(rel), fm);
        const z = integers(region);
        return res(
          z.length,
          [eq("a", aN)],
          [d, eq(`f(${m})`, fm)],
          realRoots(d),
          [z.length],
        );
      },
    }),
    spec({
      key: "lattice-between-reason",
      format: "서술형",
      difficulty: "심화중",
      title: "포물선과 직선 사이에 있는 좌표가 모두 정수인 점의 개수",
      ability: "problem_solving",
      plan: "직선이 포물선보다 위쪽에 있는 x의 범위를 이차부등식으로 구하고, 그 안의 정수 x마다 두 그래프 사이의 정수 y의 개수를 세어 더한다.",
      why: "x의 범위를 정하는 부등식과, x마다 경계를 빼고 y를 세는 판단을 이어야 한다.",
      concepts: [4, 5],
      pre: [CROSSING, FACTOR, PROPERTY],
      prompt: `좌표평면에서 이차함수 $y=@$의 그래프와 직선 $y=@$로 둘러싸인 부분의 내부에 있는 점 가운데 $x$좌표와 $y$좌표가 모두 정수인 점의 개수를 구하고, 그 과정을 서술하시오. (단, 경계 위의 점은 세지 않는다.)`,
      args: [
        [
          [1, -2, -3],
          [1, 1],
        ],
        [
          [1, 2, -2],
          [2, 2],
        ],
        [
          [1, -4, 1],
          [2, -1],
        ],
        [
          [2, 0, -3],
          [1, 3],
        ],
        [
          [1, 1, 0],
          [-1, 8],
        ],
      ] as [f: number[], g: number[]][],
      make(f: number[], g: number[]) {
        const fT = qT(f[0], f[1], f[2]);
        const gT = expr(g);
        const d = [-f[0], g[0] - f[1], g[1] - f[2]];
        const dT = qT(d[0], d[1], d[2]);
        const pos = d.map((v) => -v);
        const posT = qT(pos[0], pos[1], pos[2]);
        const disc = pos[1] * pos[1] - 4 * pos[0] * pos[2];
        const rational = Number.isInteger(Math.sqrt(disc));
        const [lo, hi] = rational
          ? ratRoots(pos[0], pos[1], pos[2]).map(fv)
          : [0, 0];
        const [slo, shi] = rational
          ? [0, 0]
          : surd(pos[0], pos[1], pos[2]).map((e) => e.v);
        const L = rational ? lo : slo;
        const H = rational ? hi : shi;
        const xs: number[] = [];
        for (let x = Math.floor(L) + 1; x < H; x++) xs.push(x);
        const gap = (x: number) =>
          g[0] * x + g[1] - (f[0] * x * x + f[1] * x + f[2]);
        const counts = xs.map((x) => gap(x) - 1);
        const totalN = counts.reduce((s, v) => s + v, 0);
        const rangeT = rational
          ? `$${num(ratRoots(pos[0], pos[1], pos[2])[0])}<x<${num(ratRoots(pos[0], pos[1], pos[2])[1])}$`
          : `$${surd(pos[0], pos[1], pos[2])[0].t}<x<${surd(pos[0], pos[1], pos[2])[1].t}$`;
        const listT = xs.map((x, i) => `${gap(x)}-1=${counts[i]}`).join("$, $");
        let estimate = "";
        if (!rational) {
          const [, mT, sT] = /(\d*)\\sqrt\{(\d+)\}/.exec(
            surd(pos[0], pos[1], pos[2])[1].t,
          )!;
          const [M, S] = [Number(mT || 1), Number(sT)];
          const k = Math.floor(Math.sqrt(M * M * S));
          estimate = `$${k * k}<${M * M * S}<${(k + 1) * (k + 1)}$에서 $${k}<${mT}\\sqrt{${S}}<${k + 1}$이므로 `;
        }
        const addCounts = `${counts.join("+")}=${totalN}`;
        const dropLast = counts.slice(0, -1);
        return {
          branch: `${rational ? "유리수인 교점" : "무리수인 교점"}, x ${xs.length}개`,
          slots: [fT, gT],
          answer: `$${totalN}$`,
          steps: [
            `둘러싸인 부분의 내부의 점 $(x, y)$는 $${fT}<y<${gT}$를 만족시키므로, 먼저 $${fT}<${gT}$인 $x$의 범위를 구한다.`,
            [
              `$${fT}<${gT}$를 정리하면 $${dT}>0$, 곧 $${posT}<0$이므로 ${rational ? `$${posT}=${factT(pos[0] / (ratRoots(pos[0], pos[1], pos[2])[0].d * ratRoots(pos[0], pos[1], pos[2])[1].d), ...ratRoots(pos[0], pos[1], pos[2]))}$에서 ` : "근의 공식으로 "}${rangeT}이다. ${estimate}이 범위의 정수 $x$는 $${xs.join(", ")}$이다.`,
              `부등식 $${fT}<${gT}$는 세웠으나 $x$의 범위를 구하지 못했다.`,
              `두 그래프의 교점의 $x$좌표를 구하고 직선이 포물선보다 위쪽에 있는 부분을 골라 ${rangeT}로 구해도 된다.`,
              `두 근의 바깥을 골라 정수 $x$의 범위를 잡았다.`,
            ],
            [
              `정수 $x$마다 $${fT}<y<${gT}$인 정수 $y$의 개수는 $(${gT})-(${fT})-1$이므로, $x=${xs.join(", ")}$에서 차례로 $${listT}$이다.`,
              `정수 $x$는 골랐으나 $y$의 개수를 세지 못했다.`,
              `$x$마다 두 그래프 사이에 있는 정수 $y$를 직접 나열하여 세어도 된다.`,
              `경계 위의 점까지 넣어 $y$의 개수를 $(${gT})-(${fT})+1$로 세었다.`,
            ],
            [
              `$x$마다 구한 개수를 모두 더하면 $${addCounts}$이다.`,
              `$x$마다 점의 개수는 구했으나 모두 더하지 못했다.`,
              `$x$마다의 개수를 표로 정리하여 더하면 $${totalN}$이다.`,
              `$x=${xs[xs.length - 1]}$을 빠뜨려 $${dropLast.join("+")}=${dropLast.reduce((s, v) => s + v, 0)}$으로 더했다.`,
            ],
            `따라서 구하는 점의 개수는 $${totalN}$이다.`,
          ],
        };
      },
      check([fT, gT]) {
        const [f, g] = [E(fT), E(gT)];
        const region = compare(f, "<", g);
        const xs = integers(region);
        const gaps = xs.map((x) => minus(put(g, "x", n(x)), put(f, "x", n(x))));
        const total = gaps.reduce((s, v) => plus(s, minus(v, n(1))), n(0));
        return res(total, [minus(g, f)], [minus(gaps[0], n(1))], [total]);
      },
    }),

    /* ── 심화상 ── */
    spec({
      key: "difference-times-graph",
      format: "객관식",
      difficulty: "심화상",
      title: "f(x+k)-f(x)와 f(x)의 곱에 대한 부등식의 해",
      ability: "reasoning",
      plan: "그래프에서 두 근과 y절편으로 이차항의 계수를 구하고, f(x+k)-f(x)가 일차식이 됨을 전개로 보여 그 근과 부호를 정한 뒤, f(x)의 부호와 곱해 범위를 모은다.",
      why: "두 이차식의 차가 일차식이라는 판단, 그 일차식의 기울기의 부호, 세 점으로 나눈 범위의 부호를 모두 스스로 정해야 한다.",
      concepts: [2, 1],
      pre: [X_CUT, SHIFT, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프가 그림과 같이 $x$축과 두 점에서 만날 때, 부등식 $@$의 해는?`,
      args: [
        [1, -2, 6, 4, "<"],
        [1, -3, 1, -6, "\\ge"],
        [-1, -1, 5, 2, ">"],
        // 문항마다 (a의 부호, k의 부호, 0이 되는 점의 자리)가 다르다.
        [-1, -5, 1, -4, "\\le"],
        // x^2-9 로 두면 셋째 문항을 좌우로 뒤집어 옮긴 것과 같았다(검토 122·124) — 세 점 사이 간격의 짝이 모두 다르게.
        [1, -3, 5, -2, "\\le"],
      ] as [a: number, p: number, r: number, k: number, rel: Rel][],
      make(a: number, p: number, r: number, k: number, rel: Rel) {
        const x0 = (p + r - k) / 2;
        need(
          Number.isInteger(x0) && x0 !== p && x0 !== r,
          "일차식의 근이 알맞지 않습니다.",
        );
        const inner = k > 0 ? `x+${k}` : `x-${-k}`;
        const slope = 2 * a * k;
        const lin = (x: number) => slope * (x - x0);
        const f = (x: number) => a * (x - p) * (x - r);
        const roots = [p, r, x0];
        const chart = (R: Rel, sg = 1) =>
          signChart(roots, (x) => sg * lin(x) * f(x), R);
        const answer = regionT(chart(rel));
        const wrongX = (p + r + k) / 2;
        const linT = expr([slope, -slope * x0]);
        const c = a * p * r;
        const list: [string, string][] = [
          [
            regionT(chart(rel, -1)),
            `$f(${inner})-f(x)$의 기울기의 부호를 반대로 보아 부등호의 방향이 바뀐 것처럼 풀었다.`,
          ],
          ...(wrongX !== p && wrongX !== r && Number.isInteger(wrongX)
            ? [
                [
                  regionT(
                    signChart(
                      [p, r, wrongX],
                      (x) => slope * (x - wrongX) * f(x),
                      rel,
                    ),
                  ),
                  `$f(${inner})-f(x)=0$인 $x$는 축의 $x$좌표 $${num(F(p + r, 2))}$에서 이동한 수의 절반 $${num(F(k, 2))}$${josaEul(num(F(k, 2)))} 빼야 하는데 더하여 $x=${num(F(p + r, 2))}+${paren(k / 2)}=${wrongX}$로 잘못 구했다.`,
                ] as [string, string],
              ]
            : []),
          [
            regionT(chart(toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 세 점을 해에 포함했다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 세 점을 해에서 뺐다.`,
          ],
          [
            regionT(chart(negate(rel))),
            `부등호의 방향과 등호를 모두 반대로 읽었다.`,
          ],
          [
            regionT(signed(a, F(p), F(r), rel)),
            `$f(${inner})-f(x)$를 상수로 보아 부호를 빠뜨리고 $f(x)${rs(rel)}0$만 풀었다.`,
          ],
        ];
        const order = [...roots].sort((x, y) => x - y);
        const probes = [
          order[0] - 1,
          (order[0] + order[1]) / 2,
          (order[1] + order[2]) / 2,
          order[2] + 1,
        ];
        const signs = probes.map((x) => (lin(x) * f(x) > 0 ? "+" : "-"));
        return {
          branch: `${a > 0 ? "아래로 볼록" : "위로 볼록"}, 기울기 ${slope > 0 ? "양수" : "음수"}, 일차식의 근이 ${x0 < p ? "왼쪽" : x0 > r ? "오른쪽" : "가운데"}`,
          slots: [`\\{f(${inner})-f(x)\\}f(x)${rs(rel)}0`],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [c],
          }),
          steps: [
            `그림에서 $f(x)=a(x${p < 0 ? "+" : "-"}${Math.abs(p)})(x${r < 0 ? "+" : "-"}${Math.abs(r)})$로 놓으면 $f(0)=${a * p * r === c ? `a\\times ${p * r < 0 ? `(${p * r})` : p * r}` : ""}=${c}$이므로 $a=${a}$이다.`,
            `$f(${inner})-f(x)=${a === 1 ? "" : `${a === -1 ? "-" : a}\\{`}(${expr([1, k - p])})(${expr([1, k - r])})-(${expr([1, -p])})(${expr([1, -r])})${a === 1 ? "" : "\\}"}=${linT}$이므로, 이 식은 일차식이고 $x=${x0}$에서 $0$이며 $x>${x0}$에서 ${slope > 0 ? "양수" : "음수"}이다.`,
            `$f(x)$는 $${p}<x<${r}$에서 ${a > 0 ? "음수" : "양수"}, $x<${p}$ 또는 $x>${r}$에서 ${a > 0 ? "양수" : "음수"}이므로, 세 점 $${order.join("$, $")}$로 나눈 네 범위에서 곱의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이다.`,
            `곱이 ${above(rel) ? "양수" : "음수"}인 범위${strict(rel) ? "를 모으고, 등호가 없으므로 세 점은 넣지 않는다" : "와 곱이 $0$인 세 점을 모은다"}.`,
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([text], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const m = /f\(x([+-]\d+)\)/.exec(text);
        need(!!m, "괄호 안의 식을 읽을 수 없습니다.");
        const right = text.split(/\\le|\\ge|<|>/)[1] ?? "";
        need(sign(E(right)) === 0, "우변이 0이 아닙니다.");
        need(text.includes(")-f(x)\\}"), "두 값의 차가 아닙니다.");
        const D = minus(put(f, "x", E(`x${m![1]}`)), f);
        need(sign(coef(D, "x", 2)) === 0, "차가 일차식이 아닙니다.");
        const region = productRegion([D, f], relOf(text));
        return withGraph(res(writeRegion(region), [D, ...realRoots(D)]), {
          curves: [{ f, name: "y=f(x)" }],
          x: g.x,
          y: g.y,
        });
      },
    }),
    spec({
      key: "reflected-product-region",
      format: "객관식",
      difficulty: "심화상",
      title: "그래프로 읽은 f(x)와 f(-x)의 곱에 대한 부등식의 해",
      ability: "understanding",
      plan: "그래프에서 f(x)가 0이 되는 두 점을 읽고, f(-x)는 그 부호를 바꾼 두 점에서 0이 됨을 구한 뒤, 네 점으로 나눈 범위마다 두 인수의 부호를 곱해 범위를 모은다.",
      why: "f(-x)의 근을 부호를 바꾸어 구하는 판단과, 두 구간이 겹치는지에 따라 곱의 부호가 바뀌는 범위를 스스로 정해야 한다.",
      concepts: [2, 1],
      pre: [X_CUT, SHIFT, PROPERTY],
      figure: { only: "그래프가 x축과 만나는 두 점의 x좌표와 y절편" },
      prompt: `이차함수 $y=f(x)$의 그래프는 그림과 같이 $x$축과 두 점에서 만난다. 부등식 $@$의 해는?`,
      args: [
        [1, 1, 4, "<", 0],
        [1, -1, 3, "\\le", 0],
        [-1, -2, 5, ">", 0],
        [-1, 2, 6, "\\ge", 0],
        [1, -3, 2, ">", 1],
      ] as [a: number, p: number, r: number, shown: Rel, neg: number][],
      make(a: number, p: number, r: number, shown: Rel, neg: number) {
        // -f(x)f(-x) 로 쓴 문항은 양변에 -1 을 곱하면 부등호의 방향이 바뀐다.
        const rel = neg ? turn(shown) : shown;
        const shownT = `${neg ? "-" : ""}f(x)f(-x)${rs(shown)}0`;
        const roots = [p, r, -p, -r];
        need(new Set(roots).size === 4, "네 점이 서로 다르지 않습니다.");
        const value = (x: number) => (x - p) * (x - r) * (x + p) * (x + r);
        const answer = regionT(signChart(roots, value, rel));
        const mine = signed(a, F(p), F(r), rel);
        const theirs = signed(a, F(-r), F(-p), rel);
        const opp = (v: number) => (v < 0 ? `-(${v})=${-v}` : `-${v}`);
        const list: [string, string][] = [
          [
            regionT(meet(mine, theirs)),
            above(rel)
              ? `곱이 양수이려면 두 인수가 모두 양수여야 한다고 보아, 두 인수가 모두 음수인 범위를 빠뜨렸다.`
              : `곱이 음수이려면 두 인수가 모두 음수여야 한다고 보아, 하나만 음수인 범위를 빠뜨렸다.`,
          ],
          [
            regionT(join(mine, theirs)),
            `$f(x)${rs(rel)}0$ 또는 $f(-x)${rs(rel)}0$인 범위를 모두 해에 포함했다.`,
          ],
          [
            regionT(signChart(roots, value, toggle(rel))),
            strict(rel)
              ? `부등호에 등호가 없는데 곱이 $0$이 되는 네 점을 해에 포함했다.`
              : `부등호에 등호가 있는데 곱이 $0$이 되는 네 점을 해에서 뺐다.`,
          ],
          [
            regionT(signChart(roots, value, negate(rel))),
            `부등호의 방향과 등호를 모두 반대로 읽었다.`,
          ],
          [
            regionT(signed(a, F(-r), F(-p), rel)),
            `$f(x)$의 부호를 빠뜨리고 $f(-x)${rs(rel)}0$의 해를 답으로 썼다.`,
          ],
        ];
        const order = [...roots].sort((x, y) => x - y);
        const probes = [
          order[0] - 1,
          ...order.slice(1).map((v, i) => (order[i] + v) / 2),
          order[3] + 1,
        ];
        const signs = probes.map((x) => (value(x) > 0 ? "+" : "-"));
        return {
          branch: `${p < 0 && r > 0 ? "두 구간이 겹침" : "두 구간이 떨어짐"}, ${strict(rel) ? "등호 없음" : "등호 있음"}, ${above(rel) ? "곱이 양수" : "곱이 음수"}${neg ? ", 앞에 음의 부호" : ""}`,
          slots: [shownT],
          answer,
          figure: plotX({
            curves: [{ c: through(a, p, r), name: "y=f(x)" }],
            x: [p, r],
            y: [a * p * r],
          }),
          steps: [
            neg
              ? `양변에 $-1$을 곱하면 주어진 부등식은 $f(x)f(-x)${rs(rel)}0$과 같고, 그림에서 $f(x)=0$인 $x$는 $${p}$, $${r}$이다.`
              : `그림에서 $f(x)=0$인 $x$는 $${p}$, $${r}$이다.`,
            `$f(-x)=0$이려면 $-x=${p}$ 또는 $-x=${r}$이어야 하므로 $x=${opp(p)}$ 또는 $x=${opp(r)}$이다.`,
            `$f(x)$는 $${p}<x<${r}$에서, $f(-x)$는 $${-r}<x<${-p}$에서 ${a > 0 ? "음수" : "양수"}이고 각각 그 바깥에서 ${a > 0 ? "양수" : "음수"}이다.`,
            `네 점 $${order.join("$, $")}$로 나눈 다섯 범위에서 곱의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이므로, 곱이 ${above(rel) ? "양수" : "음수"}인 범위${strict(rel) ? "를 모으고 네 점은 넣지 않는다" : "와 곱이 $0$인 네 점을 모은다"}.`,
            `따라서 해는 ${answer}이다.`,
          ],
          wrong: texts(answer, list),
        };
      },
      check([text], _form, _choices, g) {
        const [p, r] = g.x;
        const f = parabola(p, r, only(g.y));
        const G = put(f, "x", E("-x"));
        const right = text.split(/\\le|\\ge|<|>/)[1] ?? "";
        need(sign(E(right)) === 0, "우변이 0이 아닙니다.");
        const back = { "<": ">", ">": "<", le: "ge", ge: "le" } as const;
        const rel = text.startsWith("-") ? back[relOf(text)] : relOf(text);
        const region = productRegion([f, G], rel);
        return withGraph(res(writeRegion(region), [...realRoots(G)]), {
          curves: [{ f, name: "y=f(x)" }],
          x: g.x,
          y: g.y,
        });
      },
    }),
    spec({
      key: "surd-product-integer-sum",
      format: "단답형",
      difficulty: "심화상",
      title:
        "무리수인 근과 유리수인 근이 섞인 두 이차식의 곱에 대한 부등식의 정수인 해의 합",
      ability: "calculation",
      plan: "한 인수는 근의 공식으로, 다른 인수는 인수분해로 근을 구하고, 무리수인 근을 어림하여 네 근의 순서를 정한 뒤 범위마다 곱의 부호를 정해 정수를 더한다.",
      why: "무리수인 근이 유리수인 근의 어느 쪽에 있는지 어림으로 정해야 범위의 순서가 정해지고, 끝점 근처의 정수를 가려야 한다.",
      concepts: [1, 3],
      pre: [FORMULA, FACTOR, PROPERTY],
      prompt: `부등식 $(@)(@)@0$을 만족시키는 모든 정수 $x$의 값의 합을 구하시오.`,
      args: [
        [[1, -2, -1], [1, -5, 4], "<"],
        [[1, -6, 7], [1, -1, -2], "\\le"],
        [[1, 2, -4], [1, 0, -9], "\\le"],
        [[1, -4, 1], [1, -2, -8], "<"],
        [[1, 4, 1], [1, 2, -15], "\\le"],
      ] as [u: number[], v: number[], rel: Rel][],
      make(u: number[], v: number[], rel: Rel) {
        const [lo, hi] = surd(u[0], u[1], u[2]);
        const [v1, v2] = ratRoots(v[0], v[1], v[2]);
        const uT = qT(u[0], u[1], u[2]);
        const vT = qT(v[0], v[1], v[2]);
        const pts = [lo.v, hi.v, fv(v1), fv(v2)];
        const ux = (x: number) => u[0] * x * x + u[1] * x + u[2];
        const vx = (x: number) => v[0] * x * x + v[1] * x + v[2];
        const order = [...pts].sort((x, y) => x - y);
        const probes = [
          order[0] - 1,
          ...order.slice(1).map((x, i) => (order[i] + x) / 2),
          order[3] + 1,
        ];
        const holds = (y: number) =>
          rel === "<"
            ? y < 0
            : rel === "\\le"
              ? y <= 0
              : rel === ">"
                ? y > 0
                : y >= 0;
        const z: number[] = [];
        for (
          let x = Math.floor(order[0]) - 1;
          x <= Math.ceil(order[3]) + 1;
          x++
        )
          if (holds(ux(x) * vx(x))) z.push(x);
        const [, top] = /^(-?\d*)/.exec(hi.t) ?? [];
        void top;
        const [, mT, sT] = /(\d*)\\sqrt\{(\d+)\}/.exec(hi.t)!;
        const [M, S] = [Number(mT || 1), Number(sT)];
        const k = Math.floor(Math.sqrt(M * M * S));
        const name = (x: number) =>
          x === lo.v ? lo.t : x === hi.v ? hi.t : num(F(x));
        const signs = probes.map((x) => (ux(x) * vx(x) > 0 ? "+" : "-"));
        const base = -u[1] / (2 * u[0]);
        return {
          branch: `${strict(rel) ? "등호 없음" : "등호 있음"}, 순서 ${order.map((x) => (x === lo.v || x === hi.v ? "무" : "유")).join("")}`,
          slots: [uT, vT, rs(rel)],
          answer: `$${total(z)}$`,
          steps: [
            `$${uT}$는 정수의 범위에서 인수분해되지 않으므로 $${uT}=0$을 근의 공식으로 풀면 $x=${lo.t}$, $x=${hi.t}$이고, $${vT}=${factT(1, v1, v2)}$이므로 $x=${num(v1)}$, $x=${num(v2)}$이다.`,
            `$${k * k}<${M * M * S}<${(k + 1) * (k + 1)}$이므로 $${k}<${mT}\\sqrt{${S}}<${k + 1}$이고, $${base - k - 1}<${lo.t}<${base - k}$, $${base + k}<${hi.t}<${base + k + 1}$이다.`,
            `네 근을 작은 것부터 늘어놓으면 $${order.map(name).join("$, $")}$이고, 이 네 점으로 나눈 다섯 범위에서 곱의 부호는 왼쪽부터 차례로 $${signs.join("$, $")}$이다.`,
            `곱이 음수인 범위${strict(rel) ? "에 속하는" : "와 곱이 $0$인 점에 속하는"} 정수는 $${z.join(", ")}$이다.`,
            `따라서 구하는 합은 $${addT(z)}$이다.`,
          ],
        };
      },
      check([uT, vT, rel]) {
        const region = productRegion([E(uT), E(vT)], relOf(rel));
        return res(sumOf(integers(region)), [
          E(uT),
          E(vT),
          ...realRoots(E(uT)),
          ...realRoots(E(vT)),
        ]);
      },
    }),
    spec({
      key: "moving-points-area-time",
      format: "단답형",
      difficulty: "심화상",
      title: "움직이는 두 점이 만드는 삼각형의 넓이가 기준 이상인 시간",
      ability: "problem_solving",
      plan: "점 Q가 멈추기 전과 뒤로 시간을 나누어 넓이를 식으로 쓰고, 각 구간에서 이차부등식 또는 일차부등식을 풀어 그 구간과 겹치는 부분만 모은 뒤 시간의 길이를 구한다.",
      why: "Q가 멈추는 시각으로 넓이의 식이 바뀐다는 판단, 각 해를 그 구간으로 자르는 판단, 두 부분을 이어 길이를 재는 판단이 모두 필요하다.",
      concepts: [5, 1],
      pre: [FACTOR, X_CUT, SOLVE],
      prompt: `한 변의 길이가 $@$인 정사각형 $\\mathrm{ABCD}$에서 점 $\\mathrm{P}$는 $\\mathrm{A}$를 출발하여 $\\overline{\\mathrm{AB}}$ 위를 매초 $1$씩 $\\mathrm{B}$까지 움직이고, 점 $\\mathrm{Q}$는 $\\mathrm{B}$를 출발하여 $\\overline{\\mathrm{BC}}$ 위를 매초 $@$씩 움직이다가 $\\mathrm{C}$에서 멈춘다. 두 점이 동시에 출발하여 $\\mathrm{P}$가 $\\mathrm{B}$에 닿을 때까지 삼각형 $\\mathrm{PBQ}$의 넓이가 $@$ 이상인 시간은 몇 초 동안인지 구하시오.`,
      args: [
        [6, 2, 8],
        [8, 2, 12],
        [12, 3, 30],
        [10, 2, 16],
        [9, 3, 21],
      ] as [s: number, v: number, S: number][],
      make(s: number, v: number, S: number) {
        const T = s / v;
        need(Number.isInteger(T), "멈추는 시각이 정수가 아닙니다.");
        // 1구간: (v/2) t (s - t) >= S  ⇔  t^2 - s t + 2S/v <= 0
        const [t1, t2] = ratRoots(v, -v * s, 2 * S);
        need(
          fless(t1, F(T)) && fless(F(T), t2),
          "1구간의 해가 멈추는 시각에서 잘리지 않습니다.",
        );
        // 2구간: (s/2)(s - t) >= S  ⇔  t <= s - 2S/s
        const cut = F(s * s - 2 * S, s);
        need(
          fless(F(T), cut) && fless(cut, F(s)),
          "2구간의 해가 알맞지 않습니다.",
        );
        const len = fadd(cut, fneg(t1));
        const stdT = expr([1, -s, (2 * S) / v], "t");
        return {
          branch: `Q 가 ${T}초에 멈춤`,
          slots: [s, v, S],
          answer: `$${num(len)}$`,
          steps: [
            `출발한 지 $t$초 뒤 $\\overline{\\mathrm{PB}}=${s}-t$이고, 점 $\\mathrm{Q}$는 $${s}\\div ${v}=${T}$초에 꼭짓점 $\\mathrm{C}$에 도착하므로 $0\\le t\\le ${T}$일 때 $\\overline{\\mathrm{BQ}}=${v}t$, $${T}\\le t\\le ${s}$일 때 $\\overline{\\mathrm{BQ}}=${s}$이다.`,
            `$0\\le t\\le ${T}$일 때 넓이는 $\\dfrac{1}{2}(${s}-t)\\times ${v}t$이므로 $\\dfrac{1}{2}(${s}-t)\\times ${v}t\\ge ${S}$에서 $${stdT}\\le 0$, 곧 $${factT(1, t1, t2).replace(/x/g, "t")}\\le 0$이고 $${num(t1)}\\le t\\le ${num(t2)}$이다. 이 가운데 $0\\le t\\le ${T}$인 부분은 $${num(t1)}\\le t\\le ${T}$이다.`,
            `$${T}\\le t\\le ${s}$일 때 넓이는 $\\dfrac{1}{2}(${s}-t)\\times ${s}$이므로 $\\dfrac{1}{2}(${s}-t)\\times ${s}\\ge ${S}$에서 $t\\le ${num(cut)}$이고, 이 가운데 $${T}\\le t\\le ${s}$인 부분은 $${T}\\le t\\le ${num(cut)}$이다.`,
            `두 부분을 이으면 넓이가 $${S}$ 이상인 것은 $${num(t1)}\\le t\\le ${num(cut)}$일 때이다.`,
            `따라서 구하는 시간은 $${num(cut)}-${num(t1)}=${num(len)}$(초) 동안이다.`,
          ],
        };
      },
      check([s, v, S]) {
        const [A, V, R] = [Number(s), Number(v), Number(S)];
        const T = A / V;
        const first = solve([
          `${V}x(${A}-x)\\ge ${2 * R}`,
          "x\\ge 0",
          `x\\le ${T}`,
        ]);
        const second = solve([
          `${A}(${A}-x)\\ge ${2 * R}`,
          `x\\ge ${T}`,
          `x\\le ${A}`,
        ]);
        need(
          first.length === 1 && second.length === 1,
          "두 부분이 하나씩의 구간이 아닙니다.",
        );
        need(
          sign(minus(first[0].hi!.v, second[0].lo!.v)) === 0,
          "두 부분이 이어지지 않습니다.",
        );
        return res(
          minus(second[0].hi!.v, first[0].lo!.v),
          endsOf(first),
          endsOf(second),
        );
      },
    }),
    spec({
      key: "two-branch-function-reason",
      format: "서술형",
      difficulty: "심화상",
      title:
        "범위에 따라 식이 다른 함수에 대한 부등식을 만족시키는 정수의 개수",
      ability: "reasoning",
      plan: "x의 범위를 나누어 각 범위의 식으로 부등식을 풀고, 그 해에서 그 범위에 속하는 부분만 남긴 뒤 두 부분을 모아 정수를 센다.",
      why: "범위마다 해를 그 범위로 자르는 판단, 한 범위의 해가 비거나 한 점이 되는 경우의 처리, 두 부분을 잇는 판단을 스스로 해야 한다.",
      concepts: [1, 3, 2],
      pre: [FORMULA, FACTOR, PROPERTY],
      prompt: `$x\\ge @$일 때 $f(x)=@$, $x<@$일 때 $f(x)=@$인 함수 $f(x)$에 대하여 부등식 $f(x)@$를 만족시키는 정수 $x$의 개수를 구하고, 그 과정을 서술하시오.`,
      // 두 식의 해에는 모두 제 범위 밖의 정수가 있고, 그 정수는 반대쪽 식의 해가 아니다(조건을 빠뜨리면 답이 바뀐다).
      // 넷째는 x≥k 쪽이 한 점, 다섯째는 x<k 쪽이 비어 있다.
      args: [
        [-1, [1, 8, -4], [1, 5, -12], "<", 5],
        [-2, [1, 8, 6], [1, 3, -12], "\\le", 2],
        [0, [1, 6, -1], [2, 4, -6], "<", 6],
        [2, [-1, -4, 9], [0, 1, 1], "\\ge", -3],
        [1, [1, -6, 2], [1, -14, 52], "\\le", 3],
      ] as [k: number, f1: number[], f2: number[], rel: Rel, M: number][],
      make(k: number, f1: number[], f2: number[], rel: Rel, M: number) {
        const f1T = qT(f1[0], f1[1], f1[2]);
        const f2T = f2[0] ? qT(f2[0], f2[1], f2[2]) : expr([f2[1], f2[2]]);
        const holds = (y: number) =>
          rel === "<"
            ? y < M
            : rel === "\\le"
              ? y <= M
              : rel === ">"
                ? y > M
                : y >= M;
        const at = (c: number[], x: number) => c[0] * x * x + c[1] * x + c[2];
        const z1: number[] = [];
        const z2: number[] = [];
        for (let x = -40; x <= 40; x++) {
          if (x >= k && holds(at(f1, x))) z1.push(x);
          if (x < k && holds(at(f2, x))) z2.push(x);
        }
        const cnt = z1.length + z2.length;
        need(
          z1.length < 60 && z2.length < 60 && cnt > 0,
          "정수의 개수가 유한하지 않습니다.",
        );
        need(
          (z1.length > 0 && z2.length > 0) || z1.includes(k),
          "한 범위가 비면 경계의 정수가 해여야 합니다.",
        );
        // 범위의 조건을 빠뜨리면 답이 달라져야 한다: 각 식의 해에 제 범위 밖의 정수가 있고,
        // 그 정수는 반대쪽 식의 해가 아니어야 한다(반대쪽 해와 겹치면 모은 정수가 그대로다).
        const outside = (
          c: number[],
          other: number[],
          inRange: (x: number) => boolean,
        ) => {
          for (let x = -40; x <= 40; x++)
            if (!inRange(x) && holds(at(c, x)) && !holds(at(other, x)))
              return true;
          return false;
        };
        need(
          outside(f1, f2, (x) => x >= k) && outside(f2, f1, (x) => x < k),
          "범위의 조건을 빠뜨려도 답이 그대로입니다.",
        );
        // 각 범위의 식으로 정리한 부등식과 그 해(글)
        const branch = (c: number[], R: Rel) => {
          const b = solveBranch(c, R);
          return { ...b, sol: regionT(b.region) };
        };
        const solveBranch = (c: number[], R: Rel) => {
          const std = [c[0], c[1], c[2] - M];
          if (!std[0]) {
            const b = F(-std[2], std[1]);
            const r2: Rel = std[1] > 0 ? R : turn(R);
            return {
              stdT: expr([std[1], std[2]]),
              rel2: R,
              region: single(r2, b),
              how: `$x${rs(r2)}${num(b)}$`,
            };
          }
          const flip = std[0] < 0;
          const pos = flip ? std.map((v) => -v) : std;
          const r2 = flip ? turn(R) : R;
          const D = pos[1] * pos[1] - 4 * pos[0] * pos[2];
          if (D === 0) {
            const t = F(-pos[1], 2 * pos[0]);
            return {
              stdT: qT(pos[0], pos[1], pos[2]),
              rel2: r2,
              region: signed(1, t, t, r2),
              how: `$${factT(pos[0] / (t.d * t.d), t, t)}${rs(r2)}0$에서 $x=${num(t)}$`,
            };
          }
          if (Number.isInteger(Math.sqrt(D))) {
            const [a1, a2] = ratRoots(pos[0], pos[1], pos[2]);
            return {
              stdT: qT(pos[0], pos[1], pos[2]),
              rel2: r2,
              region: signed(1, a1, a2, r2),
              how: `$${factT(pos[0] / (a1.d * a2.d), a1, a2)}${rs(r2)}0$에서 ${regionT(signed(1, a1, a2, r2))}`,
            };
          }
          const [e1, e2] = surd(pos[0], pos[1], pos[2]);
          const inside = !above(r2);
          const eq0 = !strict(r2);
          const sym = eq0 ? "\\le " : "<";
          const [, mT, sT] = /(\d*)\\sqrt\{(\d+)\}/.exec(e2.t)!;
          const sq = Number(mT || 1) ** 2 * Number(sT);
          const kk = Math.floor(Math.sqrt(sq));
          const near = `$${kk * kk}<${sq}<${(kk + 1) * (kk + 1)}$에서 $${kk}<${mT}\\sqrt{${sT}}<${kk + 1}$`;
          return {
            stdT: qT(pos[0], pos[1], pos[2]),
            rel2: r2,
            region: inside
              ? [{ lo: { ...e1, in: eq0 }, hi: { ...e2, in: eq0 } }]
              : [{ hi: { ...e1, in: eq0 } }, { lo: { ...e2, in: eq0 } }],
            how: `${inside ? `근의 공식으로 $${e1.t}${sym}x${sym}${e2.t}$` : `근의 공식으로 $x${sym}${e1.t}$ 또는 $x${eq0 ? "\\ge " : ">"}${e2.t}$`}이다. ${near}`,
          };
        };
        const b1 = branch(f1, rel);
        const b2 = branch(f2, rel);
        // 정리한 꼴이 처음 꼴과 같으면 한 번만 쓴다.
        const tidyT = (fT: string, b: { stdT: string; rel2: Rel }) => {
          const first = `${fT}${rs(rel)}${M}`;
          const after = `${b.stdT}${rs(b.rel2)}0`;
          return first === after ? `$${first}$` : `$${first}$, 곧 $${after}$`;
        };
        const part1 = meet(b1.region, single("\\ge", k));
        const part2 = meet(b2.region, single("<", k));
        const p1T = part1.length ? regionT(part1) : "없다";
        const p2T = part2.length ? regionT(part2) : "없다";
        const words = (zz: number[]) =>
          zz.length ? `$${zz.join(", ")}$` : "없다";
        // 정수를 넣어 보기만 한 답안은 끝없이 많은 나머지 정수를 따지지 않았으므로 까닭까지 밝혀야 한다(검토 146~150).
        const tryAlt = (range: string, zz: number[]) =>
          zz.length
            ? `${range}인 정수를 차례로 넣어 $f(x)${rs(rel)}${M}$인지 확인하여 ${words(zz)}를 찾고, 그 밖의 정수에서는 성립하지 않는 까닭까지 밝히면 이 기준을 채운 것으로 본다.`
            : `${range}인 정수를 차례로 넣어 보아 만족시키는 정수가 없음을 확인하고, 그 까닭까지 밝혀도 된다.`;
        const allT = (sol: string) =>
          /^\$x=[^$]*\$$/.test(sol)
            ? `${sol}을 해로 보았다`
            : `${sol} 전체를 해로 보았다`;
        return {
          branch: [b1, b2].some((b) => b.sol.includes("\\sqrt"))
            ? "무리수 끝점을 어림함"
            : "끝점이 모두 유리수",
          slots: [k, f1T, k, f2T, `${rs(rel)}${M}`],
          answer: `$${cnt}$`,
          steps: [
            `$x$의 범위를 $x\\ge ${k}$와 $x<${k}$로 나누어 각 범위의 식으로 푼다.`,
            [
              `$x\\ge ${k}$일 때 ${tidyT(f1T, b1)}이고, ${b1.how}이다. 이 가운데 $x\\ge ${k}$인 부분은 ${part1.length ? `${p1T}이고, 정수는 ${words(z1)}이다` : "없다"}.`,
              `$x\\ge ${k}$일 때의 부등식은 풀었으나 $x\\ge ${k}$인 부분만 남기지 못했다.`,
              tryAlt(`$x\\ge ${k}$`, z1),
              `범위의 조건 $x\\ge ${k}$를 빠뜨리고 ${allT(b1.sol)}.`,
            ],
            [
              `$x<${k}$일 때 ${tidyT(f2T, b2)}이고, ${b2.how}이다. 이 가운데 $x<${k}$인 부분은 ${part2.length ? `${p2T}이고, 정수는 ${words(z2)}이다` : "없다"}.`,
              `$x<${k}$일 때의 부등식은 풀었으나 $x<${k}$인 부분만 남기지 못했다.`,
              tryAlt(`$x<${k}$`, z2),
              `범위의 조건 $x<${k}$를 빠뜨리고 ${allT(b2.sol)}.`,
            ],
            [
              `두 범위의 정수를 모으면 $${cnt}$개이다.`,
              `두 범위의 해는 구했으나 정수를 모아 세지 못했다.`,
              `두 범위의 해를 수직선 위에 함께 나타내어 정수를 세어도 $${cnt}$개이다.`,
              z1.length && z2.length
                ? `두 범위 가운데 한 범위의 정수만 세어 $${Math.max(z1.length, z2.length)}$개로 답했다.`
                : `$x\\ge ${k}$의 등호를 놓쳐 경계의 정수 $${k}$를 빼고 $${cnt - 1}$개로 답했다.`,
            ],
            `따라서 구하는 정수의 개수는 $${cnt}$이다.`,
          ],
        };
      },
      check([k, f1T, k2, f2T, tail]) {
        need(k === k2, "두 범위의 경계가 다릅니다.");
        const first = solve([`${f1T}${tail}`, `x\\ge ${k}`]);
        const second = solve([`${f2T}${tail}`, `x<${k}`]);
        const z = [...integers(first), ...integers(second)];
        need(z.length < 100, "정수의 개수가 유한하지 않습니다.");
        const M = tail.replace(/^(\\le|\\ge|<|>)\s*/, "");
        const tidy = (fT: string) => {
          const d = minus(E(fT), E(M));
          return sign(coef(d, "x", 2)) < 0 ? scale(d, -1) : d;
        };
        return res(
          z.length,
          [tidy(f1T), ...endsOf(first)],
          [tidy(f2T), ...endsOf(second)],
          [z.length],
        );
      },
    }),
    // 벽을 한 변으로 쓰는 울타리(wall-fence-reason)는 벽의 조건(일차부등식)과 겹치는 것이 핵심이라
    // 연립이차부등식 차시(HC10230)로 옮겼다. 그 자리의 심화상 서술형이다.
    spec({
      key: "root-parameter-integer-count-reason",
      format: "서술형",
      difficulty: "심화상",
      title:
        "정수인 해의 개수와 그 해의 조건으로 정하는 이차부등식의 정수 상수",
      ability: "reasoning",
      plan: "이차항의 계수를 양수로 맞추어 좌변을 (x-k)(x-a)로 인수분해하고, 두 근 k, a의 크기를 a>k, a<k, a=k로 나누어 정수인 해의 개수로 a의 값을 구한 뒤, 정수인 해에 대한 조건으로 하나를 고른다.",
      why: "부등호의 방향을 정하는 판단, 문자인 근과 수인 근의 크기를 나누는 판단, 끝점이 해에 드는지에 따라 개수를 세는 판단, 두 후보 가운데 조건에 맞는 것을 고르는 판단을 스스로 해야 한다.",
      concepts: [1, 2],
      pre: [FACTOR, SOLVE],
      prompt: `$x$에 대한 이차부등식 $@$을 만족시키는 정수 $x$는 $@$개이고, @. 정수 $a$의 값을 구하고, 그 과정을 서술하시오.`,
      // 문항마다 고정된 근 k, 개수 n, 조건, 답이 큰 쪽인지 작은 쪽인지가 다르다.
      args: [
        [2, 0, "<", 3, "pos"],
        [-1, 1, "\\le", 5, "neg"],
        [3, 1, "<", 4, "minNeg"],
        [-2, 0, "\\le", 6, "sumNeg"],
        [1, 1, "<", 2, "sumPos"],
      ] as [k: number, neg: number, R: Rel, n: number, cond: Cond][],
      make(k: number, neg: number, R: Rel, cnt: number, cond: Cond) {
        need(cnt >= 2, "a=k일 때와 개수가 겹치지 않도록 개수는 2 이상이다.");
        const eqIn = !strict(R);
        const shown = neg ? turn(R) : R;
        const [posT, shownT] = [paramQuad(k, false), paramQuad(k, !!neg)];
        const xk = expr([1, -k]);
        // 끝점을 넣는지에 따라 두 근 사이의 정수는 a-k-1 개 또는 a-k+1 개이다.
        const up = eqIn ? k + cnt - 1 : k + cnt + 1;
        const lo = eqIn ? k - cnt + 1 : k - cnt - 1;
        const span = (u: number, v: number) =>
          Array.from({ length: v - u + 1 }, (_, i) => u + i);
        const zUp = eqIn ? span(k, up) : span(k + 1, up - 1);
        const zLo = eqIn ? span(lo, k) : span(lo + 1, k - 1);
        const [okUp, okLo] = [holds(cond, zUp), holds(cond, zLo)];
        need(okUp !== okLo, "조건이 두 후보 가운데 하나만 고르지 않습니다.");
        const [ans, rej] = okUp ? [up, lo] : [lo, up];
        const [e1, e2] = eqIn ? [up + 2, lo - 2] : [up - 2, lo + 2];
        need(e1 !== ans && e2 !== ans, "끝점을 잘못 센 값이 답과 같습니다.");
        // (x-k)(x+a) 로 잘못 인수분해하면 근이 -a 가 되어 a 의 후보가 -up, -lo 가 된다.
        need(
          !neg ? -up !== ans && -lo !== ans : true,
          "부호를 잘못 인수분해한 값이 답과 같습니다.",
        );
        const listT = (z: number[]) => z.join(", ");
        const factored = `(${xk})(x-a)${rs(R)}0`;
        const upCount = aMinus(eqIn ? k - 1 : k + 1);
        const loCount = mMinusA(eqIn ? k + 1 : k - 1);
        // 버린 쪽의 정수인 해가 개수와 상관없이 늘 조건을 깨면, 그 쪽을 세기 전에 버리는 풀이도 만점이다(검토 141·143·145).
        const start = rej > k ? (eqIn ? k : k + 1) : eqIn ? k : k - 1;
        const side = (c: number) =>
          rej > k ? span(start, start + c - 1) : span(start - c + 1, start);
        const early = Array.from(
          { length: 12 },
          (_, i) => i + (eqIn ? 2 : 1),
        ).every((c) => !holds(cond, side(c)));
        const why =
          cond === "neg" && side(2).includes(0)
            ? "$0$이 해에 들어 모두 음수일 수 없다"
            : cond === "pos" && side(2).includes(0)
              ? "$0$이 해에 들어 모두 양수일 수 없다"
              : cond === "minNeg"
                ? `가장 작은 것이 $${start}$ 이상이어서 음수일 수 없다`
                : cond === "sumPos"
                  ? `모두 $${start}$ 이하여서 합이 양수일 수 없다`
                  : `모두 $${start}$ 이상이어서 합이 음수일 수 없다`;
        const earlyT = early
          ? ` $a${rej > k ? ">" : "<"}${k}$이면 정수인 해가 ${rej > k ? `$${start}$부터 커지는 쪽` : `$${start}$부터 작아지는 쪽`}으로 이어져 ${why}. 이처럼 조건에 맞지 않는 쪽을 까닭을 밝혀 먼저 버리고 남은 경우만 세어도 된다.`
          : "";
        return {
          branch: `${neg ? "이차항의 계수 음수" : "이차항의 계수 양수"}, ${eqIn ? "등호 있음" : "등호 없음"}, 답이 ${ans > k ? "큰 쪽" : "작은 쪽"}`,
          slots: [`${shownT}${rs(shown)}0`, cnt, COND[cond]],
          answer: `$${ans}$`,
          steps: [
            neg
              ? [
                  `양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${posT}${rs(R)}0$이고, 좌변을 인수분해하면 $${factored}$이다.`,
                  `양변에 $-1$을 곱해 $${posT}${rs(R)}0$으로 정리했으나 좌변을 인수분해하지 못했다.`,
                  `좌변을 $-(${xk})(x-a)$로 인수분해한 뒤 양변을 $-1$로 나누어 부등호의 방향을 바꾸어도 $${factored}$이다.`,
                  `양변에 $-1$을 곱할 때 부등호의 방향을 바꾸지 않고 $(${xk})(x-a)${rs(shown)}0$으로 놓았다.`,
                ]
              : [
                  `좌변을 인수분해하면 $${factored}$이다.`,
                  `$x=${k}$를 넣으면 좌변이 $0$이 됨은 보였으나 좌변을 인수분해하지 못했다.`,
                  `$x=${k}$를 넣으면 좌변이 $0$이 되므로 좌변은 $${xk}$를 인수로 가져 $${factored}$로 나타내도 된다.`,
                  `인수분해에서 부호를 잘못하여 $(${xk})(x+a)${rs(R)}0$으로 놓았다.`,
                ],
            `해는 두 근 $${k}$, $a$의 크기에 따라 달라지므로 $a>${k}$, $a<${k}$, $a=${k}$인 경우로 나누어 정수인 해를 센다.`,
            [
              `$a>${k}$이면 해는 $${k}${rs(R)}x${rs(R)}a$이고 정수인 해는 $${eqIn ? k : k + 1}$부터 $${eqIn ? "a" : "a-1"}$까지 $${upCount}$개이므로 $${upCount}=${cnt}$에서 $a=${up}$이다. $a<${k}$이면 해는 $a${rs(R)}x${rs(R)}${k}$이고 정수인 해는 $${eqIn ? "a" : "a+1"}$부터 $${eqIn ? k : k - 1}$까지 $${loCount}$개이므로 $${loCount}=${cnt}$에서 $a=${lo}$이다. $a=${k}$이면 부등식은 $(${xk})^2${rs(R)}0$이 되어 ${eqIn ? `정수인 해는 $${k}$ 하나뿐이므로` : "해가 없으므로"} 알맞지 않다.`,
              early
                ? `$a>${k}$인 경우에서 $a=${up}$은 구했으나 $a<${k}$, $a=${k}$인 경우를 따지지도, 버리는 까닭을 밝히지도 못했다.`
                : `$a>${k}$인 경우에서 $a=${up}$은 구했으나 $a<${k}$, $a=${k}$인 경우를 따지지 못했다.`,
              `수직선에 근 $${k}$${josaEul(String(k))} 찍고 다른 근 $a$를 그 오른쪽과 왼쪽에 놓아, 두 근 사이${eqIn ? "(두 근 포함)" : ""}에 정수가 $${cnt}$개 들도록 하면 $a=${up}$ 또는 $a=${lo}$이다.${earlyT}`,
              eqIn
                ? `등호가 있는데 두 끝 $${k}$, $a$를 정수인 해에서 빼고 세어 $a=${e1}$ 또는 $a=${e2}$로 구했다.`
                : `등호가 없는데 두 끝 $${k}$, $a$까지 정수인 해에 넣어 세어 $a=${e1}$ 또는 $a=${e2}$로 구했다.`,
            ],
            [
              `$a=${up}$이면 정수인 해는 $${listT(zUp)}$이고 ${judge(cond, zUp)}. $a=${lo}$이면 정수인 해는 $${listT(zLo)}$이고 ${judge(cond, zLo)}. 그러므로 조건을 만족시키는 것은 $a=${ans}$일 때뿐이다.`,
              `두 경우의 정수인 해는 적었으나 조건으로 $a$의 값 하나를 고르지 못했다.`,
              `정수인 해는 근 $${k}$${eqIn ? "부터" : "의 바로 옆부터"} 한쪽으로 이어지는 정수 $${cnt}$개이므로 $${listT(zUp)}$이거나 $${listT(zLo)}$이다. 조건에 맞는 쪽은 $${listT(okUp ? zUp : zLo)}$이고, 두 근 사이${eqIn ? "(두 근 포함)" : ""}에 이 정수들만 들어가도록 하면 $a=${ans}$이다.${earlyT}`,
              `조건을 확인하지 않고 $a${rej > k ? ">" : "<"}${k}$인 경우만 따져 $a=${rej}$로 답했다.`,
            ],
            `따라서 $a=${ans}$이다.`,
          ],
        };
      },
      check([ineq, cnt, sentence]) {
        const [lhs, rhs] = String(ineq).split(/<|>|\\le|\\ge/);
        const P = minus(E(lhs), E(rhs));
        // a 의 계수가 0 이 되는 x 가 a 와 상관없는 근 k 이다. 그 자리에서 식 전체가 0 이어야 한다.
        const lin = coef(P, "a", 1);
        const [c1, c0] = [val(coef(lin, "x", 1)), val(coef(lin, "x", 0))];
        need(c1.n !== BigInt(0), "a의 계수가 x의 일차식이 아닙니다.");
        const kq = c0.neg().div(c1);
        const K = n(Number(kq.n), Number(kq.d));
        need(put(P, "x", K).size === 0, "a와 상관없는 근이 없습니다.");
        const cond = (Object.keys(COND) as Cond[]).find(
          (c) => COND[c] === sentence,
        );
        need(!!cond, "정수인 해의 조건을 읽지 못했습니다.");
        const want = Number(cnt);
        const found: number[] = [];
        const chosen: number[] = [];
        for (let a = -60; a <= 60; a++) {
          const z = integers(solve([String(ineq)], { a }));
          if (z.length !== want) continue;
          found.push(a);
          if (holds(cond!, z)) chosen.push(a);
        }
        need(found.length === 2, "개수가 맞는 a가 둘이 아닙니다.");
        need(chosen.length === 1, "조건을 만족시키는 a가 하나가 아닙니다.");
        // 첫 채점 줄에는 이차항의 계수를 양수로 맞춘 식(인수분해한 꼴)이 있어야 한다.
        const lead = val(coef(P, "x", 2));
        return res(
          chosen[0],
          [lead.n < BigInt(0) ? minus(n(0), P) : P],
          [K, ...found],
          chosen,
        );
      },
    }),
  ],
};

/** 정수인 해에 대한 조건 */
type Cond = "pos" | "neg" | "minNeg" | "sumPos" | "sumNeg";
const COND: Record<Cond, string> = {
  pos: "이 정수들은 모두 양수이다",
  neg: "이 정수들은 모두 음수이다",
  minNeg: "이 정수들 가운데 가장 작은 것은 음수이다",
  sumPos: "이 정수들의 합은 양수이다",
  sumNeg: "이 정수들의 합은 음수이다",
};
function holds(cond: Cond, z: readonly number[]): boolean {
  const s = z.reduce((u, v) => u + v, 0);
  return cond === "pos"
    ? z.every((v) => v > 0)
    : cond === "neg"
      ? z.every((v) => v < 0)
      : cond === "minNeg"
        ? Math.min(...z) < 0
        : cond === "sumPos"
          ? s > 0
          : s < 0;
}
/** 수 뒤의 보조사 «은/는» */
const josaEun = (v: number) =>
  "013678".includes(String(v).slice(-1)) ? "은" : "는";
/** 조건을 정수인 해에 대어 본 문장. «…이고» 뒤에 이어진다. */
function judge(cond: Cond, z: readonly number[]): string {
  const ok = holds(cond, z);
  const s = z.reduce((u, v) => u + v, 0);
  if (cond === "pos" || cond === "neg") {
    if (ok) return `모두 ${cond === "pos" ? "양수" : "음수"}이다`;
    // 조건을 깨는 수 가운데 0 에 가장 가까운 것(대개 0)을 든다.
    const bad =
      cond === "pos"
        ? Math.max(...z.filter((v) => v <= 0))
        : Math.min(...z.filter((v) => v >= 0));
    return `$${bad}$${josaEun(bad)} ${cond === "pos" ? "양수" : "음수"}가 아니다`;
  }
  if (cond === "minNeg") {
    const m = Math.min(...z);
    return `가장 작은 것은 $${m}$이므로 ${ok ? "조건에 맞는다" : "음수가 아니다"}`;
  }
  return `그 합은 $${s}$이므로 ${ok ? "조건에 맞는다" : cond === "sumPos" ? "양수가 아니다" : "음수가 아니다"}`;
}
/** a 에서 수 m 을 뺀 식 «a-m» */
const aMinus = (m: number) => (m === 0 ? "a" : m < 0 ? `a+${-m}` : `a-${m}`);
/** 수 m 에서 a 를 뺀 식 «m-a» */
const mMinusA = (m: number) => (m === 0 ? "-a" : `${m}-a`);
/** (x-k)(x-a) 를 전개한 식. neg 이면 -1 을 곱한 식이다. */
function paramQuad(k: number, neg: boolean): string {
  const sum = k > 0 ? `a+${k}` : `a-${-k}`;
  const ka = (m: number) => (m === 1 ? "a" : m === -1 ? "-a" : `${m}a`);
  const c = ka(neg ? -k : k);
  return `${neg ? "-" : ""}x^2${neg ? "+" : "-"}(${sum})x${c.startsWith("-") ? c : `+${c}`}`;
}

/** 수 뒤의 목적격 조사. 분수는 분자를 마지막에 읽는다. */
function josaEul(t: string): string {
  const frac = /\\dfrac\{(\d+)\}\{\d+\}$/.exec(t);
  const last = (frac ? frac[1] : t).slice(-1);
  return "013678".includes(last) ? "을" : "를";
}
type Kind = "none" | "all" | "one" | "butone";
const KIND_WORD: Record<Kind, string> = {
  none: "없다",
  all: "모든 실수이다",
  one: "하나뿐이다",
  butone: "한 실수를 뺀 모든 실수이다",
};
/** 해의 꼴(없음, 모든 실수, 한 점, 한 점을 뺀 모든 실수) */
function kindOf(r: Found): Kind | "other" {
  if (!r.length) return "none";
  if (r.length === 1 && !r[0].lo && !r[0].hi) return "all";
  if (
    r.length === 1 &&
    r[0].lo &&
    r[0].hi &&
    sign(minus(r[0].lo.v, r[0].hi.v)) === 0
  )
    return "one";
  if (
    r.length === 2 &&
    !r[0].lo &&
    !r[1].hi &&
    sign(minus(r[0].hi!.v, r[1].lo!.v)) === 0
  )
    return "butone";
  return "other";
}
/** 이차항의 계수를 양수로 맞춘 부등식(판별식 D ≤ 0)의 해의 꼴 */
function kindFor(D: number, rel: Rel): Kind {
  if (D < 0) return above(rel) ? "all" : "none";
  return rel === "\\ge"
    ? "all"
    : rel === ">"
      ? "butone"
      : rel === "\\le"
        ? "one"
        : "none";
}
/**
 * <보기> 문장을 잘못 판단하게 되는 생각. 실제로 저지르는 잘못 하나를 따라 푼 해의 꼴을 계산하여,
 * 거짓인 문장은 그 잘못으로 문장의 꼴이 나와야 하고(없으면 던진다), 참인 문장은 다른 꼴이 나와야 한다.
 * rel 은 이차항의 계수를 양수로 맞춘 뒤의 부등호, flip 은 그때 -1 을 곱했는지이다.
 */
function thinkOf(
  kind: Kind,
  said: Kind,
  D: number,
  t: string,
  rel: Rel,
  flip: boolean,
  dirText?: string,
  dirSafe = true,
): string {
  const hasA = dirText !== undefined;
  const dir: [Kind, string] = [
    kindFor(D, turn(rel)),
    dirText ??
      (flip
        ? `양변에 $-1$을 곱할 때 부등호의 방향을 바꾸지 않았다.`
        : `부등호의 방향을 반대로 보았다.`),
  ];
  const eq: [Kind, string][] =
    D === 0
      ? [
          [
            kindFor(D, toggle(rel)),
            strict(rel)
              ? `등호가 없는데 좌변이 $0$이 되는 $x=${t}$에서도 성립한다고 보았다.`
              : `등호가 있는데 좌변이 $0$이 되는 $x=${t}$${josaEul(t)} 해에서 뺐다.`,
          ],
        ]
      : [];
  const byD: [Kind, string][] =
    D < 0
      ? [
          ["none", `판별식이 음수이면 부등호와 상관없이 해가 없다고 보았다.`],
          [
            "all",
            `판별식이 음수이면 부등호와 상관없이 해가 모든 실수라고 보았다.`,
          ],
        ]
      : [];
  // 판별식이 음수인 문장에서는 두 잘못을 가려 쓴다(검토 96⑤ · 100①):
  // a 로 나누는 잘못이 다른 a 문장의 판단까지 바꾸면(dirSafe 가 아니면) «판별식이 음수이면 …»을 먼저 쓰고,
  // a 가 없는 참인 문장은 방향을 반대로 본 잘못을 먼저 써서 한 설명 안에 «해가 없다»와 «모든 실수»가 함께 나오지 않게 한다.
  if (kind === said) {
    const found = (hasA ? [...eq, ...byD, dir] : [...eq, dir, ...byD]).find(
      ([k]) => k !== kind,
    );
    return found![1];
  }
  const found = (
    hasA && !dirSafe ? [...byD, dir, ...eq] : [dir, ...eq, ...byD]
  ).find(([k]) => k === said);
  need(!!found, `한 번의 잘못으로 나오지 않는 꼴입니다. ${kind}>${said}`);
  return found![1];
}

/** 정수인 근들로 나눈 범위마다 부호를 보아 모은 해 */
function signChart(
  roots: readonly number[],
  value: (x: number) => number,
  rel: Rel,
): Region {
  const holds = (v: number) =>
    rel === "<"
      ? v < 0
      : rel === ">"
        ? v > 0
        : rel === "\\le"
          ? v <= 0
          : v >= 0;
  const cuts = [...new Set(roots)].sort((a, b) => a - b);
  const probes = [
    cuts[0] - 1,
    ...cuts.slice(1).map((c, i) => (cuts[i] + c) / 2),
    cuts[cuts.length - 1] + 1,
  ];
  const gaps = probes.map((x) => holds(value(x)));
  // 사이 i 다음에 나누는 점 i 가 온다. 이어지는 참을 한 구간으로 모은다.
  const out: Region = [];
  let open: { lo?: End } | undefined;
  gaps.forEach((gap, i) => {
    if (gap && !open) open = i ? { lo: end(cuts[i - 1], false) } : {};
    const c = cuts[i];
    if (c === undefined) return;
    const on = holds(value(c));
    if (on && !open) open = { lo: end(c, true) };
    if (!on && open) {
      out.push({ ...open, hi: end(c, false) });
      open = undefined;
    } else if (on && open && !gaps[i + 1]) {
      out.push({ ...open, hi: end(c, true) });
      open = undefined;
    }
  });
  if (open) out.push(open);
  return out;
}
/** 이차식의 계수를 서로소인 정수로 맞추고 이차항의 계수를 양수로 */
function primitive(f: Sum): Sum {
  const cs = [2, 1, 0].map((e) => val(coef(f, "x", e)));
  const [O, I] = [BigInt(0), BigInt(1)];
  const big = (a: bigint, b: bigint): bigint =>
    b === O ? (a < O ? -a : a) : big(b, a % b);
  const L = cs.reduce((l, c) => (l * c.d) / big(l, c.d), I);
  const whole = cs.map((c) => (c.n * L) / c.d);
  const G = whole.reduce((g, v) => big(g, v), O);
  const sg = whole[0] < O ? -I : I;
  return times(f, n(Number(sg * L), Number(G)));
}
/** ax^2+bx+c=0 의 두 유리수 근(작은 것부터) */
/** price-revenue-reason 의 «보다 많아지도록»(mode 1)과 «이하»(mode 2) 물음 */
function revenueOther(
  p: number,
  d: number,
  m: number,
  x1: number,
  x2: number,
  mode: number,
  P: number,
  Q: number,
  R: number,
  K: number,
  stdT: string,
  fact: string,
): HighCase {
  const more = mode === 1;
  const rel = more ? ">" : "\\le ";
  const stdRel = more ? "<" : "\\ge ";
  const count = more ? x2 - x1 - 1 : (x1 >= 1 ? x1 : 0) + (m - x2);
  need(count > 0, "자연수가 없습니다.");
  need(!more || x1 >= 1, "보다 많아지도록은 두 끝이 자연수여야 합니다.");
  const third: [string, string, string, string] = more
    ? [
        `$x$는 자연수이므로 $${x1}<x<${x2}$인 자연수 $x$는 $${x1 + 1}$부터 $${x2 - 1}$까지 $${x2 - 1}-${x1 + 1}+1=${count}$개이다.`,
        `해의 범위는 구했으나 자연수 $x$의 개수를 세지 못했다.`,
        `$x=${x1 + 1}$부터 $x=${x2 - 1}$까지 하나씩 세어도 된다.`,
        `«보다 많아지도록»인데 두 끝도 넣어 $${x2}-${x1}+1=${x2 - x1 + 1}$개로 답했다.`,
      ]
    : [
        `하루 판매량이 $0$개보다 많으므로 $${Q}-${d}x>0$, 곧 $x<${m}$이다. ${
          x1 >= 1
            ? `자연수 $x$는 $1\\le x\\le ${x1}$인 것 $${x1}$개와 $${x2}\\le x\\le ${m - 1}$인 것 $${m - 1}-${x2}+1=${m - x2}$개이므로 모두 $${count}$개이다.`
            : `$${x1}<1$이므로 $x\\le ${x1}$인 자연수는 없고, $${x2}\\le x\\le ${m - 1}$인 자연수 $x$는 $${m - 1}-${x2}+1=${count}$개이다.`
        }`,
        `두 범위는 구했으나 판매량의 조건으로 위 끝을 정하지 못했다.`,
        `$x=${x2}$부터 $x=${m - 1}$까지${x1 >= 1 ? `, $x=1$부터 $x=${x1}$까지` : ""} 하나씩 세어도 된다.`,
        x1 >= 1
          ? `$x\\le ${x1}$인 자연수를 빠뜨리고 $${m - x2}$개로 답했다.`
          : `판매량이 $0$이 되는 $x=${m}$도 넣어 $${count + 1}$개로 답했다.`,
      ];
  return {
    branch: more
      ? "보다 많음, 두 끝을 뺌"
      : x1 >= 1
        ? "이하, 두 조각"
        : "이하, 위쪽 한 조각",
    form: mode,
    slots: [P, Q, d, R],
    answer: `$${count}$`,
    steps: [
      `가격을 $100x$원 올리면 한 개의 가격은 $(${P}+100x)$원, 하루 판매량은 $(${Q}-${d}x)$개이다.`,
      [
        `판매 금액은 $(${P}+100x)(${Q}-${d}x)$원이므로 $(${P}+100x)(${Q}-${d}x)${rel}${R}$이다. 양변을 $${100 * d}$로 나누면 $(${p}+x)(${m}-x)${rel}${K}$이고, 전개하여 정리하면 $${stdT}${stdRel}0$이다.`,
        `가격과 판매량을 $x$로 나타내어 부등식은 세웠으나 정리하지 못했다.`,
        `양변을 $100$으로 나눈 $(${p}+x)(${Q}-${d}x)${rel}${d * K}$에서 정리해도 된다.`,
        `판매량을 $(${Q}-x)$개로 보아 부등식을 세웠다.`,
      ],
      [
        more
          ? `$${stdT}=${fact}$이므로 $${x1}<x<${x2}$이다.`
          : `$${stdT}=${fact}$이므로 $x\\le ${x1}$ 또는 $x\\ge ${x2}$이다.`,
        `인수분해는 했으나 해의 범위를 정하지 못했다.`,
        `근의 공식으로 $${stdT}=0$의 두 근 $${x1}$, $${x2}$를 구해 ${more ? "두 근 사이를" : "두 근의 바깥을"} 골라도 된다.`,
        more
          ? `두 근의 바깥을 골라 $x<${x1}$ 또는 $x>${x2}$로 보았다.`
          : `두 근 사이를 골라 $${x1}\\le x\\le ${x2}$로 보았다.`,
      ],
      third,
      `따라서 구하는 자연수 $x$의 개수는 $${count}$이다.`,
    ],
  };
}
/**
 * launch-height-duration 의 «이하» 물음: 날아가는 동안(0 ≤ t ≤ 떨어지는 시각) 높이가 H 이하인 시간.
 * 처음 높이가 H 보다 낮으면 처음과 끝의 두 조각, 높거나 같으면 끝의 한 조각이다.
 */
function low(
  v: number,
  h0: number,
  H: number,
  hT: string,
  t1: Frac,
  t2: Frac,
  stdT: string,
  factorT: string,
) {
  const [s, T] = ratRoots(5, -v, -h0);
  need(!fless(F(0), s) && fless(t2, T), "떨어지는 시각이 맞지 않습니다.");
  const two = fless(F(0), t1);
  const len = two ? fadd(t1, fadd(T, fneg(t2))) : fadd(T, fneg(t2));
  const piece = (a: Frac, b: Frac) => `${num(b)}-${num(a)}`;
  return {
    branch: two ? "처음과 끝의 두 조각" : "끝의 한 조각",
    form: (h0 ? 1 : 0) + 2,
    slots: h0 ? [h0, hT, num(T), H] : [hT, num(T), H],
    answer: `$${num(len)}$`,
    steps: [
      `공의 높이가 $${H}$ m 이하이려면 $${hT}\\le ${H}$이어야 한다.`,
      `모든 항을 우변으로 옮기면 $0\\le ${stdT}$, 곧 $${stdT}\\ge 0$이다. $${stdT}=${factorT}$이므로 $t\\le ${num(t1)}$ 또는 $t\\ge ${num(t2)}$이다.`,
      `공은 $${num(T)}$초 후에 지면에 떨어지므로 $0\\le t\\le ${num(T)}$에서만 생각한다.`,
      two
        ? `이 범위와 겹치면 $0\\le t\\le ${num(t1)}$ 또는 $${num(t2)}\\le t\\le ${num(T)}$이므로 그 시간은 $${num(t1)}+(${piece(t2, T)})=${num(len)}$(초)이다.`
        : `$${num(t1)}<0$이므로 쏘아 올린 순간에는 공이 $${H}$ m보다 높고, 이 범위와 겹치면 $${num(t2)}\\le t\\le ${num(T)}$이므로 그 시간은 $${piece(t2, T)}=${num(len)}$(초)이다.`,
      `따라서 공의 높이가 $${H}$ m 이하인 시간은 모두 $${num(len)}$초 동안이다.`,
    ],
  };
}
function ratRoots(a: number, b: number, c: number): [Frac, Frac] {
  const D = b * b - 4 * a * c;
  const s = Math.round(Math.sqrt(D));
  need(s * s === D && D > 0, "근이 유리수가 아닙니다.");
  const [x, y] = [F(-b - s, 2 * a), F(-b + s, 2 * a)];
  return fless(x, y) ? [x, y] : [y, x];
}

/** 답을 맺는 문장 */
function finalT(answer: string): string {
  if (answer === "해는 없다") return "따라서 주어진 부등식의 해는 없다.";
  return `따라서 구하는 해는 ${answer}이다.`;
}
/** 부등식의 두 변 */
function sides(text: string): [Sum, Sum] {
  const parts = text.split(/\\le |\\ge |\\le(?![a-z])|\\ge(?![a-z])|<|>/);
  need(parts.length === 2, "부등호가 하나가 아닙니다.");
  return [E(parts[0]), E(parts[1])];
}
/** 정수들의 합의 수식 `-2-1+1+2+3=3`. 0 은 빼고, 더할 것이 하나뿐이면 그 수만 */
function addT(z: readonly number[]): string {
  const w = z.filter((v) => v);
  if (w.length < 2) return `${w[0] ?? 0}`;
  return `${w.map((v, i) => (i && v >= 0 ? `+${v}` : `${v}`)).join("")}=${total(w)}`;
}
void coef;
void scale;
void val;
void ints;
void ordered;
void total;
void fv;
void integers;
void sumOf;
void eq;
void compare;
void parabola;
void lineThrough;
void relOf;
void surd;
void through;
void at2;
void plot;
void withGraph;
void size;
void qT;
void wrapF;
void FORMULA;
void VERTEX;
void SHIFT;
void DISCRIMINANT;
void X_AXIS;
void CROSSING;
void MEETING;
void SOLVE;
export type { Wrong };
/** 연립이차부등식 차시(i30)가 같이 쓰는 도구 */
export {
  above,
  addT,
  answered,
  at2,
  coeffs,
  endsOf,
  factT,
  gcd,
  holdsAt,
  josaEul,
  less,
  lineThrough,
  negate,
  paren,
  primitive,
  productRegion,
  qT,
  ratRoots,
  relOf,
  sideWord,
  signed,
  sumOf,
  surd,
  through,
  turn,
};
