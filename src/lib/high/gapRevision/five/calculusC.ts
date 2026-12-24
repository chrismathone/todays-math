/**
 * 다섯 과목 새 판 — 미적분Ⅰ(`gap2/calculus2.ts`) 16유형.
 *
 * 처음 판의 객관식은 모두 정답의 수를 흔든 보기였다. 여기서는 발문의 식을 다시 읽어, 실수마다 끝까지 셈한 값을 쓴다.
 */
import { eul, ga, ro } from "../../josa";
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qSub,
  qTex,
  qValue,
} from "../../numbers";
import { evalAt, type Poly, polyTex, sub } from "../../poly";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrongs,
} from "./shared";

// ───────────────────────────── 글 읽기와 셈 ─────────────────────────────

type Cand = readonly [value: Q | number, why: string];

/** `-3x^{2}+x-4` → `[-4, 1, -3]`. 다시 적어 같은 글이 아니면 던진다. */
function poly(tex: string, v = "x"): number[] {
  const out: number[] = [];
  const re = new RegExp(`([+-]?)(\\d*)(${v}?)(?:\\^\\{(\\d+)\\})?`, "g");
  for (const [all, sign, n, body, pow] of tex.matchAll(re)) {
    if (!all) continue;
    const deg = body ? Number(pow ?? 1) : 0;
    while (out.length <= deg) out.push(0);
    out[deg]! += (sign === "-" ? -1 : 1) * (n ? Number(n) : 1);
  }
  if (polyTex(out, v) !== tex) throw new Error(`식을 못 읽었다: ${tex}`);
  return out;
}
const derive = (p: Poly): number[] =>
  p.length < 2 ? [0] : p.slice(1).map((c, i) => c * (i + 1));
/** 정수 계수 원함수(상수항 0) */
const primitive = (f: Poly): number[] => [0, ...f.map((c, i) => c / (i + 1))];
const without = (p: Poly, deg: number): number[] =>
  p.map((c, i) => (i === deg ? 0 : c));
const toQ = (x: Q | number): Q => (typeof x === "number" ? q(x) : x);

/** 처음 판의 정답 — `$-\dfrac{14}{3}$` */
function answerOf(p: HighProblem): Q {
  const s = p.answer.slice(1, -1);
  const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s);
  if (m) return q((m[1] ? -1 : 1) * Number(m[2]), Number(m[3]));
  return q(Number(s));
}

/**
 * 셈하지 않고 지워지는 값을 뒤로 민다 — 차례는 그대로 두고 흠이 적은 것부터.
 * 정답이 정수인데 분수 · 정답이 양수인데 0 이하 · 크기가 먼 값 · 음의 정답의 부호만 뒤집은 값.
 */
function rank(
  p: HighProblem,
  list: readonly Cand[],
  /** 정답이 정수여도 분수인 값이 자연스러운 유형 */
  fractions = false,
  /** 정답의 몇 배부터 먼 값으로 보나 */
  far = 4,
): Wrongs {
  const ans = answerOf(p);
  const a = qValue(ans);
  const flaw = (w: Q): number => {
    const x = qValue(w);
    let s = 0;
    if (!fractions && ans.d === 1 && w.d > 1) s += 4;
    if (a > 0 && x <= 0) s += 3;
    if (a < 0 && x === -a) s += 3;
    if (Math.abs(x) > far * Math.abs(a) + 6) s += 3;
    if (Math.abs(x) > 12 * Math.abs(a) + 20) s += 3;
    if (Math.abs(a) > 12 * Math.abs(x)) s += 2;
    return s;
  };
  return list
    .map(([w, why], i) => ({ w: toQ(w), why, i }))
    .map((x) => ({ ...x, s: flaw(x.w) }))
    .sort((x, y) => x.s - y.s || x.i - y.i)
    .map((x) => [x.w, x.why] as const);
}

// ── CA-002 이차함수의 평균변화율 ──
function averageRate(p: HighProblem): FivePatch {
  const [ft, at, bt] = read(
    /f\(x\)=([^$]*)\$에서 \$x\$의 값이 \$(-?\d+)\$에서 \$(-?\d+)\$/,
    p.content,
  ) as [string, string, string];
  const [f, a, b] = [poly(ft), Number(at), Number(bt)];
  const [u, v] = [evalAt(f, a), evalAt(f, b)];
  const df = derive(f);
  return {
    branch: "평균변화율",
    mistakes: rank(
      p,
      [
        [evalAt(df, a), `평균변화율 대신 x=${a}에서의 미분계수를 구했다`],
        [evalAt(df, b), `평균변화율 대신 x=${b}에서의 미분계수를 구했다`],
        [f[2]! * (a + b), "일차항을 빠뜨리고 셈했다"],
        [v - u, "y의 값의 변화량을 x의 값의 변화량으로 나누지 않았다"],
        [q(u + v, b - a), "분자에서 두 함숫값을 빼지 않고 더했다"],
        [q(u + v, 2), "평균변화율 대신 두 함숫값의 평균을 구했다"],
        [q(u - v, b - a), "분자와 분모에서 빼는 차례를 다르게 했다"],
      ],
      false,
      5,
    ),
  };
}

// ── CA-004 위치 · 속도 · 가속도 ──
function motion(p: HighProblem): FivePatch {
  const [xt] = read(/위치 \$x\$가 \$x=([^$]*)\$/, p.content) as [string];
  const x = poly(xt, "t");
  const v = derive(x);
  const a = derive(v);
  /** 이차항을 미분하며 지수 2를 곱하지 않은 가속도 */
  const flat = [v[1]!, v[2]!];
  if (p.content.includes("운동 방향")) {
    const [r, s] = [fact(p, "p"), fact(p, "s")];
    const seen: Cand[] =
      r > 0
        ? [
            [
              evalAt(a, r),
              "첫 번째로 운동 방향을 바꾸는 시각의 가속도를 구했다",
            ],
          ]
        : r === 0
          ? [[evalAt(a, 0), "속도가 0인 시각으로 t=0을 골랐다"]]
          : [
              [
                evalAt(a, -r),
                `속도의 인수분해에서 부호를 잘못 읽어 t=${-r}${eul(String(-r))} 넣었다`,
              ],
              [
                evalAt(a, r),
                `t≥0인지 보지 않고 t=${r}${eul(String(r))} 넣었다`,
              ],
            ];
    return {
      branch: "운동 방향이 바뀌는 시각의 가속도",
      mistakes: rank(p, [
        ...seen,
        [evalAt(flat, s), "속도의 이차항을 미분할 때 지수 2를 곱하지 않았다"],
        [a[1]! * s, "가속도의 상수항을 빠뜨렸다"],
        [evalAt(x, s), "가속도 대신 그 시각의 위치를 구했다"],
        [s, "가속도 대신 운동 방향을 바꾸는 시각을 답했다"],
        [v[0]!, "가속도 대신 t=0에서의 속도를 구했다"],
      ]),
    };
  }
  const t = fact(p, "t");
  const [xt1, vt, at] = [evalAt(x, t), evalAt(v, t), evalAt(a, t)];
  if (p.content.includes("p+q"))
    return {
      branch: "속도와 가속도의 합",
      mistakes: rank(p, [
        [vt, "속도만 구하고 가속도를 더하지 않았다"],
        [at, "가속도만 구하고 속도를 더하지 않았다"],
        [
          vt + evalAt(flat, t),
          "속도의 이차항을 미분할 때 지수 2를 곱하지 않았다",
        ],
        [vt - at, "속도에 가속도를 더하지 않고 뺐다"],
        [xt1 + vt, "위치를 속도로, 속도를 가속도로 보고 더했다"],
      ]),
    };
  if (/의 속도를 구하시오/.test(p.content))
    return {
      branch: "속도",
      mistakes: rank(p, [
        [at, "속도 대신 가속도를 구했다"],
        [q(xt1 - x[0]!, t), `t=0부터 t=${t}까지의 평균속도를 구했다`],
        [vt - v[0]!, "위치의 일차항을 미분하면 0이 된다고 보았다"],
        [xt1, "미분하지 않고 위치를 구했다"],
      ]),
    };
  return {
    branch: "가속도",
    mistakes: rank(p, [
      [vt, "한 번만 미분하여 속도를 구했다"],
      [evalAt(flat, t), "속도의 이차항을 미분할 때 지수 2를 곱하지 않았다"],
      [a[1]! * t, "가속도의 상수항을 빠뜨렸다"],
      [xt1, "미분하지 않고 위치를 구했다"],
    ]),
  };
}

// ── CA-005 함수의 덧셈 관계식 ──
function additive(p: HighProblem): FivePatch {
  const [k, c, d0, r, s] = ["k", "c", "d0", "p", "s"].map((n) =>
    fact(p, n),
  ) as [number, number, number, number, number];
  const cube = p.content.includes("xy(x+y)");
  const g = (x: number) => (cube ? x * x : x);
  const v = d0 + k * g(r);
  const div = cube ? 3 : 2;
  const list: Cand[] = [
    [v + k * g(s), `f'(${r})의 값을 f'(0)의 값으로 썼다`],
    [d0, `f'(0)의 값을 구하고 f'(${s})의 값으로 답했다`],
    [
      v + k * g(r) + k * g(s),
      "f'(0)의 값을 구할 때 이항하면서 부호를 바꾸지 않았다",
    ],
    [
      qAdd(q(v), q(k * (g(s) - g(r)), div)),
      `f'(x)의 ${cube ? "x²" : "x"}의 계수로 ${k} 대신 f(x)의 ${cube ? "x³" : "x²"}의 계수를 썼다`,
    ],
    [
      v + k * g(r) - k * g(s),
      `f'(x)의 ${cube ? "x²" : "x"}의 계수의 부호를 반대로 했다`,
    ],
    [k * g(s), "f'(0)의 값을 더하지 않았다"],
  ];
  if (cube)
    list.splice(3, 0, [
      v - k * r + k * s,
      `f'(x)의 이차항 ${k}x²을 일차항 ${k}x로 썼다`,
    ]);
  if (c !== 0)
    list.push([d0 + k * g(s) + c, "관계식의 상수항을 f'(x)에도 더했다"]);
  return {
    branch: cube ? "xy(x+y)가 든 관계식" : "xy가 든 관계식",
    mistakes: rank(p, list),
  };
}

// ── CA-008 다항함수의 정적분 ──
function definite(p: HighProblem): FivePatch {
  const [lt, ht, ft] = read(
    /\\int_\{(-?\d+)\}\^\{(-?\d+)\} \(([^)]*)\)\\,dx/,
    p.content,
  ) as [string, string, string];
  const [lo, hi, f] = [Number(lt), Number(ht), poly(ft)];
  const F = primitive(f);
  const [a, b] = [evalAt(F, lo), evalAt(F, hi)];
  /** xⁿ을 (n+1)이 아니라 n으로 나눈 것 */
  const low = [0, f[0]!, ...f.slice(1).map((c, i) => q(c, i + 1))].map(toQ);
  const at = (x: number) =>
    low.reduce((s, c, i) => qAdd(s, qMul(c, q(x ** i))), q(0));
  const n = Math.max(...f.map((c, i) => (c !== 0 ? i : 0)));
  const list: Cand[] = [
    [b + a, "아래끝을 넣은 값을 빼지 않고 더했다"],
    [b, "아래끝을 넣은 값을 빼지 않았다"],
    [b - a - F[1]! * (hi - lo), "상수항을 적분하지 않았다"],
    [qSub(at(hi), at(lo)), "적분할 때 새 지수가 아니라 처음 지수로 나누었다"],
    [evalAt(f, hi) - evalAt(f, lo), "적분하지 않고 위끝과 아래끝을 넣어 뺐다"],
    [
      b - a - F[n + 1]! * (hi ** (n + 1) - lo ** (n + 1)) * (1 - (n + 1)),
      "가장 높은 차수의 항을 적분할 때 새 지수로 나누지 않았다",
    ],
    [a - b, "위끝과 아래끝을 바꾸어 뺐다"],
  ];
  if (lo < 0)
    list.splice(1, 0, [
      b - evalAt(F, -lo),
      `아래끝 ${lo}의 음의 부호를 빠뜨리고 넣었다`,
    ]);
  if (a === 0)
    list.push([evalAt(f, hi), "적분하지 않고 위끝을 넣은 값을 구했다"]);
  return { branch: "정적분의 계산", mistakes: rank(p, list) };
}

// ── 부정적분에서 한 함숫값으로 적분상수를 정하는 유형의 실수 ──
function constantMistakes(F: Poly, r: number, v: number, s: number): Cand[] {
  const [Fp, Fs] = [evalAt(F, r), evalAt(F, s)];
  const C = v - Fp;
  const list: Cand[] = [[Fs, "적분상수를 빠뜨렸다"]];
  if (Fp !== 0)
    list.push(
      [Fs + v + Fp, "적분상수를 구할 때 이항하면서 부호를 바꾸지 않았다"],
      [Fs + v, `f(${r})의 값을 그대로 적분상수로 썼다`],
    );
  list.push(
    [Fs - C, "적분상수의 부호를 반대로 썼다"],
    [v - (Fs - Fp), `f(${s})-f(${r})의 부호를 반대로 했다`],
  );
  if ((F[1] ?? 0) !== 0)
    list.push([
      v + Fs - Fp - F[1]! * (s - r),
      "도함수의 상수항을 적분하지 않았다",
    ]);
  return list;
}

// ── CA-010 도함수와 함숫값 하나 ──
function fromDerivative(p: HighProblem): FivePatch {
  const [ft] = read(/f'\(x\)=([^$]*)\$/, p.content) as [string];
  const f = poly(ft);
  const [r, s, v] = [fact(p, "p"), fact(p, "s"), fact(p, "v")];
  const list = constantMistakes(primitive(f), r, v, s);
  list.splice(3, 0, [evalAt(f, s), `적분하지 않고 f'(${s})의 값을 구했다`]);
  return {
    branch: f.length > 3 ? "삼차 도함수" : "이차 도함수",
    mistakes: rank(p, list),
  };
}

// ── CA-039 접선의 기울기와 지나는 점 ──
function fromTangent(p: HighProblem): FivePatch {
  const [ft] = read(/기울기가 \$([^$]*)\$이다/, p.content) as [string];
  const f = poly(ft);
  const F = primitive(f);
  const [r, s, slope, C] = [
    fact(p, "p"),
    fact(p, "s"),
    fact(p, "slope"),
    fact(p, "C"),
  ];
  const v = evalAt(F, r) + C;
  const cut = v - slope * r;
  const list: Cand[] = [];
  if (p.facts.u === undefined) {
    list.push([evalAt(F, s) + cut, "접선의 y절편을 적분상수로 썼다"]);
  } else {
    const w = slope * p.facts.u + cut;
    list.push([
      evalAt(F, s) + w - evalAt(F, p.facts.u),
      "접선이 지나는 점이 곡선 위에도 있다고 보고 적분상수를 구했다",
    ]);
    if (r !== 0)
      list.push([evalAt(F, s) + cut, "접선의 y절편을 적분상수로 썼다"]);
  }
  list.push([
    slope * s + cut,
    `f(x) 대신 접선의 방정식에 x=${s}${eul(String(s))} 넣었다`,
  ]);
  list.push(...constantMistakes(F, r, v, s));
  return {
    branch:
      p.facts.u === undefined ? "접하는 직선이 주어짐" : "접선이 지나는 점",
    mistakes: rank(p, list),
  };
}

// ── CA-028 함수와 부정적분의 관계식 ──
function relation(p: HighProblem): FivePatch {
  const [gt] = read(/=xf\(x\)([^$]*)\$/, p.content) as [string];
  const G = poly(gt.replace(/^\+/, "")).map((c) => -c + 0);
  const dG = derive(G);
  const f = dG.slice(1);
  const F = primitive(f);
  const [r, s, v] = [fact(p, "p"), fact(p, "s"), fact(p, "v")];
  const [first, ...rest] = constantMistakes(F, r, v, s);
  return {
    branch: p.content.includes("F(x)")
      ? "부정적분 F(x)로 준 관계식"
      : "적분 기호로 준 관계식",
    mistakes: rank(p, [
      [
        v - (evalAt(F, s) - evalAt(F, r)),
        "xf'(x)를 구할 때 이항하면서 부호를 바꾸지 않았다",
      ],
      [
        v + evalAt(G, s) - evalAt(G, r),
        "xf'(x)를 구한 뒤 x로 나누지 않고 f'(x)로 보았다",
      ],
      first!,
      ...rest,
      [evalAt(f, s), `적분하지 않고 f'(${s})의 값을 구했다`],
    ]),
  };
}

// ── CA-046 구간별 도함수와 연속 ──
function piecewise(p: HighProblem): FivePatch {
  const [lt, rt] = read(
    /\\begin\{cases\}(.*?) & .*?\\\\(.*?) & /,
    p.content,
  ) as [string, string];
  const [c, cl, cr, r, s] = ["c", "cl", "cr", "p", "s"].map((n) =>
    fact(p, n),
  ) as [number, number, number, number, number];
  const [L, R] = [primitive(poly(lt)), primitive(poly(rt))];
  const right = r > c;
  const [N, F, Cn, Cf] = right ? [R, L, cr, cl] : [L, R, cl, cr];
  const Fs = evalAt(F, s);
  const at = evalAt(N, c) + Cn;
  return {
    branch: right ? "오른쪽 값으로 왼쪽 값" : "왼쪽 값으로 오른쪽 값",
    mistakes: rank(p, [
      [Fs + Cn, "두 구간의 적분상수가 같다고 보았다"],
      [evalAt(N, s) + Cn, "묻는 점이 속하지 않은 구간의 식에 넣었다"],
      [Fs + at, `x=${c}에서의 함숫값을 그대로 적분상수로 썼다`],
      [Fs, "적분상수를 빠뜨렸다"],
      [Fs + at + evalAt(F, c), "연속 조건에서 이항하면서 부호를 바꾸지 않았다"],
      [Fs - Cf, "적분상수의 부호를 반대로 썼다"],
    ]),
  };
}

// ── CA-013 · CA-036 최솟값을 구하는 유형의 실수 ──
const RANGE = Array.from({ length: 13 }, (_, i) => i - 6);
/** `x0` 말고 다른 극점에서의 값 */
function otherPoints(h: Poly, spots: readonly number[]): Cand[] {
  const dd = derive(derive(h));
  return spots.map((x) => {
    const k = evalAt(dd, x);
    return [
      evalAt(h, x),
      k < 0
        ? `x=${x}에서의 극댓값을 답했다`
        : k > 0
          ? `x=${x}에서의 극솟값을 최솟값으로 보았다`
          : `증가와 감소가 바뀌지 않는 x=${x}에서의 값을 최솟값으로 보았다`,
    ] as const;
  });
}
function minimumMistakes(
  h: Poly,
  x0: readonly number[],
  /** `x0` 바로 다음에 볼 실수 */
  next: (x: number) => readonly Cand[] = () => [],
): Cand[] {
  const x = [...x0].sort((a, b) => Math.abs(a) - Math.abs(b))[0]!;
  const min = evalAt(h, x);
  const list: Cand[] = [];
  if (x0.length === 1)
    list.push([x, "최솟값 대신 최소가 되는 x의 값을 답했다"]);
  list.push(...next(x));
  list.push([min - h[0]!, `x=${x}에서의 함숫값을 셈할 때 상수항을 빠뜨렸다`]);
  if (h[1])
    list.push([
      min - h[1] * x,
      `x=${x}에서의 함숫값을 셈할 때 일차항을 빠뜨렸다`,
    ]);
  if (h.length === 5 && Math.abs(x) === 2)
    list.push([min - 8 * h[4]!, `${x}의 네제곱을 16이 아니라 8로 셈했다`]);
  list.push([
    min - 2 * h[0]!,
    `x=${x}에서의 함숫값을 셈할 때 상수항의 부호를 반대로 했다`,
  ]);
  if (x0.length === 1 && evalAt(derive(h), -x) !== 0)
    list.push([
      evalAt(h, -x),
      `도함수의 인수분해에서 근의 부호를 잘못 읽어 x=${-x}${eul(String(-x))} 넣었다`,
    ]);
  return list;
}

function quarticAlways(p: HighProblem): FivePatch {
  const [ht] = read(/부등식 \$(.*?)(?:-[ka]\\ge 0|\\ge [ka])\$/, p.content) as [
    string,
  ];
  const h = poly(ht);
  const crit = RANGE.filter((x) => evalAt(derive(h), x) === 0);
  const min = fact(p, "min");
  const x0 = crit.filter((x) => evalAt(h, x) === min);
  const list = [
    ...otherPoints(
      h,
      crit.filter((x) => !x0.includes(x)),
    ),
  ];
  if (!crit.includes(0))
    list.push([h[0]!, "x=0에서의 값인 상수항을 최솟값으로 보았다"]);
  list.push(...minimumMistakes(h, x0));
  const lead = h[4]!;
  if (lead > 1 && x0.length === 1)
    list.push([
      min - (lead - 1) * x0[0]! ** 4,
      `함숫값을 셈할 때 x⁴의 계수 ${lead}${eul(String(lead))} 곱하지 않았다`,
    ]);
  // x³ 을 미분하며 지수를 곱하지 않으면 최소가 되는 자리가 달라진다
  if (!h[1] && !h[2]) {
    const x = q(-h[3]!, 4 * lead);
    if (x.d === 1)
      list.push([evalAt(h, x.n), "삼차항을 미분할 때 지수 3을 곱하지 않았다"]);
  }
  return { branch: "사차부등식", mistakes: rank(p, list) };
}

function twoFunctions(p: HighProblem): FivePatch {
  const [ft, gt] = read(
    /f\(x\)=([^$]*)\$, \$g\(x\)=([^$]*)\+[ka]\$/,
    p.content,
  ) as [string, string];
  const [f, g] = [poly(ft), poly(gt)];
  const h = sub(f, g);
  const min = fact(p, "min");
  const closed = /닫힌구간 \$\[(-?\d+), (-?\d+)\]\$/.exec(p.content);
  const half = p.content.includes("$x\\ge 0$인");
  const [lo, hi] = closed
    ? [Number(closed[1]), Number(closed[2])]
    : [half ? 0 : -99, 99];
  const crit = RANGE.filter((x) => evalAt(derive(h), x) === 0);
  const inside = crit.filter((x) => lo <= x && x <= hi);
  const x0 = [...new Set([...inside, ...(closed ? [lo, hi] : []), 0])].filter(
    (x) => lo <= x && x <= hi && evalAt(h, x) === min,
  );
  const ends = closed ? [lo, hi] : half ? [0] : [];
  const x = x0[0]!;
  const list: Cand[] = [
    ...ends
      .filter((e) => !x0.includes(e) && !crit.includes(e))
      .map(
        (e) =>
          [
            evalAt(h, e),
            `구간의 끝인 x=${e}에서의 값을 최솟값으로 보았다`,
          ] as const,
      ),
    ...otherPoints(
      h,
      inside.filter((e) => !x0.includes(e)),
    ),
    ...(ends.length === 0 && !crit.includes(0)
      ? ([[h[0]!, "x=0에서의 값인 상수항을 최솟값으로 보았다"]] as const)
      : []),
    ...minimumMistakes(h, x0, (x) => [
      [
        evalAt(f, x),
        `x=${x}에서 f(x)의 값만 구하고 g(x)의 상수가 아닌 부분을 빼지 않았다`,
      ],
    ]),
    [
      evalAt(f, x) + evalAt(g, x),
      `x=${x}에서 f(x)의 값에 g(x)의 상수가 아닌 부분을 빼지 않고 더했다`,
    ],
  ];
  return {
    branch: closed ? "닫힌구간" : half ? "x≥0" : "모든 실수",
    mistakes: rank(p, list),
  };
}

// ── CA-035 삼차방정식이 세 실근을 가질 정수 ──
function threeRoots(p: HighProblem): FivePatch {
  const [ft, tail] = read(/방정식 \$(.*?)([+-][ka]=0|=[ka])\$/, p.content) as [
    string,
    string,
  ];
  const f = poly(ft);
  const [M, m, n] = [fact(p, "M"), fact(p, "m"), fact(p, "n")];
  const [lo, hi] = tail.startsWith("+") ? [-M, -m] : [m, M];
  const ints = Array.from({ length: n }, (_, i) => lo + 1 + i);
  const crit = RANGE.concat([7, 8, 9]).filter(
    (x) => evalAt(derive(f), x) === 0,
  );
  const list: Cand[] = [
    [
      n + 2,
      "극댓값이나 극솟값과 같아 서로 다른 두 실근만 갖는 경우까지 세었다",
    ],
  ];
  const pos = ints.filter((x) => x > 0).length;
  const neg = ints.filter((x) => x < 0).length;
  if (pos > 0 && neg > 0)
    list.push(
      [pos, "양의 정수만 세었다"],
      [neg, "음의 정수만 세었다"],
      [Math.abs(M + m) - 1, "극솟값의 음의 부호를 빠뜨리고 뺐다"],
    );
  if (!f[1]) {
    const x = q(-f[2]!, 3 * f[3]!);
    if (x.d === 1 && x.n !== 0)
      list.push([
        Math.abs(evalAt(f, x.n) - f[0]!) - 1,
        "이차항을 미분할 때 지수 2를 곱하지 않았다",
      ]);
  }
  list.push(
    [n + 1, "극댓값과 극솟값의 차를 그대로 답했다"],
    [n - 1, "양 끝의 두 값을 뺀다고 극댓값과 극솟값의 차에서 2를 뺐다"],
    [
      Math.abs(crit[1]! - crit[0]!) - 1,
      "극값 사이가 아니라 극값을 갖는 두 x의 값 사이의 정수를 세었다",
    ],
  );
  if (hi - lo !== n + 1 || crit.length !== 2)
    throw new Error("극값을 못 읽었다");
  return {
    branch: "세 실근",
    mistakes: rank(
      p,
      list.filter(([v]) => Number(v) > 0),
    ),
  };
}

// ── CA-029 정적분으로 정의된 함수의 극한 ──
function integralLimit(p: HighProblem): FivePatch {
  const inline = /\\int_\{-?\d+\}\^\{x\} \(([^)]*)\)\\,dt/.exec(p.content);
  const f = inline
    ? poly(inline[1]!, "t")
    : poly((read(/f\(x\)=([^$]*)\$에/, p.content) as [string])[0]);
  const [a, fa] = [fact(p, "a"), fact(p, "fa")];
  const n = p.facts.n ?? 1;
  const common = (k: number): Cand[] => [
    [k * evalAt(derive(f), a), `f(${a}) 대신 f'(${a})의 값을 썼다`],
    [k * (fa - f[0]!), "함숫값을 셈할 때 상수항을 빠뜨렸다"],
    [k * evalAt(f, -a), `${a}의 부호를 잘못 읽어 f(${-a})의 값을 구했다`],
    [k * (fa - (f[1] ?? 0) * a), "함숫값을 셈할 때 일차항을 빠뜨렸다"],
    [k * (fa - (f[2] ?? 0) * a * a), "함숫값을 셈할 때 이차항을 빠뜨렸다"],
    [k * f[0]!, `f(${a}) 대신 f(0)의 값을 썼다`],
    [-k * fa, "위끝과 아래끝을 바꾸어 뺐다"],
  ];
  if (p.facts.n === undefined)
    return {
      branch: inline ? "피적분함수가 식으로 주어짐" : "x가 다가가는 극한",
      mistakes: rank(p, common(1)),
    };
  const [low, up] = read(/\\int_\{([^{}]*)\}\^\{([^{}]*)\}/, p.content) as [
    string,
    string,
  ];
  const k = Number((read(/\+(\d+)h$/, up) as [string])[0]);
  const both = low.endsWith("h");
  const m = n - k;
  return {
    branch: both ? "양 끝에 h가 있음" : "위끝에 h가 있음",
    mistakes: rank(p, [
      ...(both
        ? ([
            [(k - m) * fa, "아래끝의 h의 계수를 더하지 않고 뺐다"],
            [k * fa, "아래끝에 있는 h를 보지 않았다"],
          ] as const)
        : []),
      [fa, "h의 계수를 곱하지 않았다"],
      ...common(n),
      [evalAt(f, a + k), `h=1로 보아 f(${a + k})의 값을 구했다`],
    ]),
  };
}

// ── CA-038 절댓값이 있는 이차식의 정적분 ──
function absolute(p: HighProblem): FivePatch {
  const [r1, r2, k, lo, hi] = ["r1", "r2", "k", "lo", "hi"].map((n) =>
    fact(p, n),
  ) as [number, number, number, number, number];
  const f = [k * r1 * r2, -k * (r1 + r2), k];
  const cuts = [lo, ...[r1, r2].filter((r) => lo < r && r < hi), hi];
  /** 원함수의 계수를 받아 구간마다 부호를 바르게 붙인 값 */
  const pieces = (F: readonly Q[]) => {
    const at = (x: number) =>
      F.reduce((s, c, i) => qAdd(s, qMul(c, q(x ** (i + 1)))), q(0));
    return cuts.slice(1).map((b, i) => {
      const a = cuts[i]!;
      const mid = (a + b) / 2;
      const sign = f[0]! + f[1]! * mid + f[2]! * mid * mid < 0 ? -1 : 1;
      return { a, b, sign, v: qMul(q(sign), qSub(at(b), at(a))) };
    });
  };
  const sum = (xs: readonly Q[]) => xs.reduce(qAdd, q(0));
  const F = [q(f[0]!), q(f[1]!, 2), q(f[2]!, 3)];
  const parts = pieces(F);
  const total = sum(parts.map((x) => x.v));
  const flat = sum(parts.map((x) => qMul(q(x.sign), x.v)));
  const list: Cand[] = [
    flat.n < 0
      ? [qNeg(flat), "절댓값 기호 없이 적분한 뒤 그 값의 절댓값을 답했다"]
      : [flat, "절댓값 기호를 무시하고 그대로 적분했다"],
    [
      sum(parts.filter((x) => x.sign > 0).map((x) => x.v)),
      "식의 값이 음수인 구간을 빠뜨렸다",
    ],
    [
      sum(parts.filter((x) => x.sign < 0).map((x) => x.v)),
      "식의 값이 양수인 구간을 빠뜨렸다",
    ],
  ];
  if (parts.length > 2)
    for (const x of [parts[2]!, parts[0]!])
      list.push([
        qSub(total, x.v),
        `구간 [${x.a}, ${x.b}]의 정적분을 더하지 않았다`,
      ]);
  list.push(
    [
      evalAt(f, hi) - evalAt(f, lo),
      "적분하지 않고 식에 위끝과 아래끝을 넣어 뺐다",
    ],
    [
      sum(pieces([F[0]!, F[1]!, q(f[2]!)]).map((x) => x.v)),
      "이차항을 적분할 때 3으로 나누지 않았다",
    ],
    [
      sum(pieces([F[0]!, q(f[1]!), F[2]!]).map((x) => x.v)),
      "일차항을 적분할 때 2로 나누지 않았다",
    ],
    [
      sum(pieces([q(0), F[1]!, F[2]!]).map((x) => x.v)),
      "상수항을 적분하지 않았다",
    ],
  );
  return {
    branch: parts.length > 2 ? "부호가 두 번 바뀜" : "부호가 한 번 바뀜",
    mistakes: rank(
      p,
      list.filter(([v]) => toQ(v).n > 0),
      true,
    ),
  };
}

// ── CA-017 구간별 함수의 미분가능 ──
/** `ax^{2}+bx-3` → a · b · 수의 계수 배열 */
function symbolic(tex: string): { a: number[]; b: number[]; n: number[] } {
  const out = { a: [0, 0, 0, 0], b: [0, 0, 0, 0], n: [0, 0, 0, 0] };
  for (const [all, sign, n, s, x, pow] of tex.matchAll(
    /([+-]?)(\d*)([ab]?)(x?)(?:\^\{(\d+)\})?/g,
  )) {
    if (!all) continue;
    const key = s === "a" ? "a" : s === "b" ? "b" : "n";
    out[key][x ? Number(pow ?? 1) : 0]! +=
      (sign === "-" ? -1 : 1) * (n ? Number(n) : 1);
  }
  return out;
}
function differentiable(p: HighProblem): FivePatch {
  const [lt, rt] = read(
    /\\begin\{cases\}(.*?) & .*?\\\\(.*?) & /,
    p.content,
  ) as [string, string];
  const [c, A, B, x0] = ["c", "A", "B", "x0"].map((n) => fact(p, n)) as [
    number,
    number,
    number,
    number,
  ];
  const [L, R] = [symbolic(lt), symbolic(rt)];
  const flat = (f: Poly) => f.slice(1); // 지수를 곱하지 않은 도함수
  /** 두 조건을 세워 푼다 — 정수로 떨어지지 않으면 `null` */
  const solve = (
    nl: Poly,
    nr: Poly,
    dl: Poly,
    dr: Poly,
    at = c,
  ): [number, number] | null => {
    const e = (x: Poly) => evalAt(x, at);
    const [a1, b1, r1] = [e(L.a) - e(R.a), e(L.b) - e(R.b), e(nr) - e(nl)];
    const [a2, b2, r2] = [
      e(derive(L.a)) - e(derive(R.a)),
      e(derive(L.b)) - e(derive(R.b)),
      e(dr) - e(dl),
    ];
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return null;
    const a = (r1 * b2 - r2 * b1) / det;
    const b = (a1 * r2 - a2 * r1) / det;
    return Number.isInteger(a) && Number.isInteger(b) ? [a + 0, b + 0] : null;
  };
  const right = solve(L.n, R.n, derive(L.n), derive(R.n));
  if (!right || right[0] !== A || right[1] !== B)
    throw new Error("두 조건을 못 읽었다");
  const ask = p.content.includes("$a+b$")
    ? "sum"
    : p.content.includes("$ab$")
      ? "product"
      : "value";
  const inLeft = x0 < c;
  const piece = (S: typeof L, a: number, b: number) =>
    evalAt(S.n, x0) + a * evalAt(S.a, x0) + b * evalAt(S.b, x0);
  const goal = ([a, b]: [number, number]) =>
    ask === "sum"
      ? a + b
      : ask === "product"
        ? a * b
        : piece(inLeft ? L : R, a, b);
  const known = [L, R].find((S) => [...S.a, ...S.b].every((x) => x === 0));
  const list: Cand[] = [];
  const add = (ab: [number, number] | null, why: string) => {
    if (ab) list.push([goal(ab), why]);
  };
  if (ask === "value") {
    list.push([
      piece(inLeft ? R : L, A, B),
      "묻는 점이 속하지 않은 구간의 식에 넣었다",
    ]);
  }
  add(
    solve(L.n, R.n, flat(L.n), flat(R.n)),
    "a, b가 없는 항을 미분할 때 지수를 곱하지 않았다",
  );
  add(
    solve(without(L.n, 0), without(R.n, 0), derive(L.n), derive(R.n)),
    "연속 조건을 세울 때 상수항을 빠뜨렸다",
  );
  if (known)
    add(
      solve(
        L.n,
        R.n,
        known === L ? derive(without(L.n, 1)) : derive(L.n),
        known === R ? derive(without(R.n, 1)) : derive(R.n),
      ),
      "a, b가 없는 쪽 식의 일차항을 미분하면 0이 된다고 보았다",
    );
  add([A, -B], "b의 값의 부호를 반대로 구했다");
  add([-A, B], "a의 값의 부호를 반대로 구했다");
  if (ask === "sum")
    list.push(
      [A * B, "a+b 대신 ab의 값을 구했다"],
      [A, "a의 값만 답했다"],
      [B, "b의 값만 답했다"],
    );
  if (ask === "product")
    list.push(
      [A + B, "ab 대신 a+b의 값을 구했다"],
      [B, "b의 값만 답했다"],
      [A, "a의 값만 답했다"],
    );
  if (ask === "value") list.push([A + B, `f(${x0}) 대신 a+b의 값을 구했다`]);
  add(
    solve(L.n, R.n, derive(L.n), derive(R.n), -c),
    `두 조건에 x=${c} 대신 x=${-c}${eul(String(-c))} 넣었다`,
  );
  return {
    branch: { sum: "a+b", product: "ab", value: "함숫값" }[ask],
    mistakes: rank(p, list),
  };
}

// ── CA-018 분수식 · 무리식의 연속 ──
function removable(p: HighProblem): FivePatch {
  const [top] = read(
    /\\begin\{cases\}\\dfrac\{(.*)\}\{x[+-]\d+\} & \(x\\ne/,
    p.content,
  ) as [string];
  const [c, A] = [fact(p, "c"), fact(p, "A")];
  const B = q(fact(p, "bn"), fact(p, "bd"));
  const [ask] = read(/때, \$([^$]*)\$의 값을/, p.content) as [string];
  const goal = (a: Q | number, b: Q | number): Q => {
    const [x, y] = [toQ(a), toQ(b)];
    return ask === "ab" ? qMul(x, y) : ask === "a+b" ? qAdd(x, y) : qDiv(x, y);
  };
  const swapped: Cand[] =
    ask === "ab"
      ? [
          [qAdd(q(A), B), "ab 대신 a+b의 값을 구했다"],
          [qDiv(q(A), B), "ab 대신 a를 b로 나눈 값을 구했다"],
        ]
      : ask === "a+b"
        ? [[qMul(q(A), B), "a+b 대신 ab의 값을 구했다"]]
        : [
            [qMul(q(A), B), "a를 b로 나누지 않고 곱했다"],
            [qAdd(q(A), B), "a를 b로 나누지 않고 더했다"],
          ];
  const root = /^(a?)\\sqrt\{(\d*)x([+-](?:\d+|a))\}-(\d+)$/.exec(top);
  if (!root) {
    // 분자의 다른 근 r : (x-c)(x-r)
    const both = top.includes("+b");
    if (both) {
      const v = Number((read(/\\\\(-?\d+) & \(x=/, p.content) as [string])[0]);
      const pair = (r: number): [number, number] => [-(c + r), c * r];
      const [a, b] = pair(c - v);
      if (a !== A || b !== B.n) throw new Error("분자를 못 읽었다");
      return {
        branch: "분수식, 분자의 두 계수",
        mistakes: rank(p, [
          [
            goal(...pair(v - c)),
            "약분하고 남은 인수의 상수항의 부호를 반대로 했다",
          ],
          [goal(...pair(c)), "f(x)의 극한값을 0으로 놓고 분자의 인수를 정했다"],
          [
            goal(a, -c * a),
            `(분자)=0에 x=${c}${eul(String(c))} 넣을 때 이차항을 빠뜨렸다`,
          ],
          ...swapped,
        ]),
      };
    }
    const r = c - B.n;
    return {
      branch: "분수식, 분자의 한 계수와 함숫값",
      mistakes: rank(p, [
        [
          goal(A, -r),
          `약분하고 남은 인수에 x=${c}${eul(String(c))} 넣지 않고 상수항만 썼다`,
        ],
        [
          goal(A + c * c, B),
          `(분자)=0에 x=${c}${eul(String(c))} 넣을 때 이차항을 빠뜨렸다`,
        ],
        [goal(A, c + r), "약분하고 남은 인수의 상수항의 부호를 반대로 했다"],
        ...swapped,
      ]),
    };
  }
  const m = Number(root[4]) / (root[1] ? A : 1);
  const k = root[2] ? Number(root[2]) : 1;
  const inner = `${root[2]}x${root[3]}`;
  const content = p.content.replace(
    "(단, $a$, $b$는 상수이다.)",
    `(단, $a$, $b$는 상수이고, $x$는 $${inner}\\ge 0$인 실수이다.)`,
  );
  if (content === p.content) throw new Error("단서를 못 찾았다");
  const list: Cand[] = root[1]
    ? [
        [goal(A, q(A, m)), "유리화한 분모의 두 항 가운데 하나만 셈했다"],
        [goal(A, q(1, 2 * m)), "유리화하여 극한값을 구할 때 a를 곱하지 않았다"],
        [goal(A, 0), "(분자)→0이므로 극한값도 0이라고 보았다"],
        [
          goal(q(A, m), q(A, 2 * m * m)),
          `근호의 값 ${m} 대신 근호 안의 값 ${m * m}${eul(String(m * m))} 써서 a의 값을 구했다`,
        ],
      ]
    : [
        [goal(A, q(k, m)), "유리화한 분모의 두 항 가운데 하나만 셈했다"],
        ...(k > 1
          ? ([
              [
                goal(A, q(1, 2 * m)),
                `유리화한 분자에서 x의 계수 ${k}${eul(String(k))} 빠뜨렸다`,
              ],
            ] as const)
          : []),
        [
          goal(m * m + k * c, B),
          "a의 값을 구할 때 이항하면서 부호를 바꾸지 않았다",
        ],
        ...(m > 1
          ? ([
              [
                goal(m - k * c, B),
                `근호를 없앨 때 오른쪽 변의 ${m}${eul(String(m))} 제곱하지 않았다`,
              ],
            ] as const)
          : []),
        [goal(A, q(2 * m, k)), "b의 값에서 분자와 분모를 바꾸었다"],
      ];
  return {
    branch: root[1] ? "무리식, 근호 앞의 계수" : "무리식, 근호 안의 상수",
    content,
    mistakes: rank(p, [...list, ...swapped]),
  };
}

// ── CA-033 주기가 있는 구간별 함수 ──
function periodic(p: HighProblem): FivePatch {
  const [lineTex, curve, at] = read(
    /\\begin\{cases\}(.*?) & .*?\\\\(.*?) & .*일 때, \$f(?:\\left)?\((.*?)(?:\\right)?\)\$의 값/,
    p.content,
  ) as [string, string, string];
  const [P, c, turns] = [fact(p, "P"), fact(p, "c"), fact(p, "turns")];
  const line = poly(lineTex);
  const half = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(at);
  const N = half
    ? q((half[1] ? -1 : 1) * Number(half[2]), Number(half[3]))
    : q(Number(at));
  const R = qSub(N, q(turns * P));
  const shift = /^a\((x(?:[+-]\d+)?)\)\^\{2\}\+b$/.exec(curve);
  const e = shift ? -(poly(shift[1]!)[0] ?? 0) : 0;
  const [end, start] = [evalAt(line, c), evalAt(line, 0)];
  type Pair = readonly [a: Q, b: Q];
  const solve = (left: number, right: number): Pair => {
    if (shift) {
      const [u, w] = [(c - e) ** 2, (P - e) ** 2];
      const a = q(right - left, w - u);
      return [a, qSub(q(right), qMul(a, q(w)))];
    }
    const a = q(right - left - (P * P - c * c), P - c);
    return [a, qSub(q(right - P * P), qMul(a, q(P)))];
  };
  const put = ([a, b]: Pair, x: Q): Q => {
    if (!shift) return qAdd(qMul(x, x), qAdd(qMul(a, x), b));
    const d = qSub(x, q(e));
    return qAdd(qMul(a, qMul(d, d)), b);
  };
  const onLine = (x: Q) => qAdd(qMul(q(line[1]!), x), q(line[0]!));
  const ab = solve(end, start);
  const f = (x: Q) => (qValue(x) <= c ? onLine(x) : put(ab, x));
  const [a, b] = ab;
  const ans = answerOf(p);
  if (qTex(f(R)) !== qTex(ans)) throw new Error("구간의 식을 못 읽었다");
  const other = qSub(q(P), R);
  /** x=c 에서의 조건으로 b 를 구하며 a 의 항을 그대로 옮긴 값 */
  const lost = shift
    ? qAdd(q(end), qMul(a, q((c - e) ** 2)))
    : qAdd(q(end - c * c), qMul(a, q(c)));
  const rest: Cand[] = shift
    ? [
        [qAdd(qMul(a, qSub(R, q(e))), b), "괄호의 제곱을 빠뜨리고 셈했다"],
        [
          qSub(b, qMul(a, qMul(qSub(R, q(e)), qSub(R, q(e))))),
          "a의 부호를 반대로 넣었다",
        ],
      ]
    : [
        [qAdd(qMul(R, R), qMul(a, R)), "b의 값을 더하지 않았다"],
        [qAdd(qSub(qMul(R, R), qMul(a, R)), b), "a의 부호를 반대로 넣었다"],
      ];
  return {
    branch: shift ? "꼭짓점 꼴의 이차식" : "전개한 꼴의 이차식",
    mistakes: rank(p, [
      [
        onLine(R),
        `x=${qText(R)}${ga(qTex(R))} 속한 구간을 확인하지 않고 앞의 일차식에 넣었다`,
      ],
      [
        f(other),
        turns < 0
          ? `음의 부호를 빼고 주기만큼 옮겨 x=${qText(other)}에서의 값을 구했다`
          : `${qText(N)}에서 ${P * (turns + 1)}까지 모자라는 만큼인 x=${qText(other)}에서의 값을 구했다`,
      ],
      ...(turns >= 0 && turns <= P
        ? ([
            [
              f(q(turns)),
              `${P}${ro(String(P))} 나눈 나머지 대신 몫인 x=${turns}에서의 값을 구했다`,
            ],
          ] as const)
        : []),
      ...rest,
      [put(solve(end, 0), R), `f(0)=f(${P}) 대신 f(${P})=0으로 놓았다`],
      // 꼭짓점이 구간의 끝이면 b 가 이항 없이 바로 나와 이 실수를 할 자리가 없다
      ...(shift && e === P
        ? []
        : ([
            [
              put([a, lost], R),
              "b의 값을 구할 때 이항하면서 부호를 바꾸지 않았다",
            ],
          ] as const)),
      [b, "함숫값 대신 b의 값을 답했다"],
      [put([b, a], R), "a와 b의 값을 바꾸어 넣었다"],
    ]),
  };
}
const qText = (x: Q): string => (x.d === 1 ? `${x.n}` : `${x.n}/${x.d}`);

export const BOOK: FiveBook = {
  "CA-002": { section: "미분계수", patch: averageRate },
  "CA-004": { section: "속도와 가속도", patch: motion },
  "CA-005": {
    section: "도함수와 미분법(1)",
    patch: additive,
    drop: { 6: "v2 와 같은 함수에서 같은 미분계수를 묻는다" },
    extra: [104],
  },
  "CA-008": { section: "정적분의 계산과 성질", patch: definite },
  "CA-010": {
    section: "부정적분의 계산",
    patch: fromDerivative,
    shortOnly: {
      8: "f(1)의 값을 그대로 적분상수로 써도 정답이 나온다",
    },
    extra: [100],
  },
  "CA-013": {
    section: "도함수의 부등식에서의 활용",
    patch: quarticAlways,
    drop: { 7: "v2 와 상수항만 다른 사차식이다" },
    extra: [102],
  },
  "CA-017": { section: "도함수와 미분법(2)", patch: differentiable },
  "CA-018": { section: "함수의 연속", patch: removable },
  "CA-028": {
    section: "부정적분의 계산",
    patch: relation,
    drop: {
      5: "v4 와 등식의 오른쪽이 같아 f'(x)까지의 풀이가 같다",
      9: "v0 과 등식이 같아 f'(x)까지의 풀이가 같다",
    },
    extra: [101, 108],
  },
  "CA-029": {
    section: "정적분으로 정의된 함수",
    patch: integralLimit,
    drop: { 9: "v6 과 이차항의 계수만 다르다" },
    extra: [107],
  },
  "CA-033": {
    section: "함수의 연속",
    patch: periodic,
    shortOnly: {
      4: "음의 부호를 빼고 옮겨 f(1)을 구해도 정답이 나온다",
      5: "음의 부호를 빼고 옮겨 f(1)을 구해도 정답이 나온다",
    },
    extra: [196],
  },
  "CA-035": {
    section: "도함수의 방정식에서의 활용",
    patch: threeRoots,
    drop: {
      8: "v4 의 x 를 -x 로 바꾼 방정식이다",
      9: "v0 의 x 를 -x 로 바꾸고 상수항만 달리한 방정식이다",
    },
    shortOnly: {
      2: "v0 과 극값의 차가 4로 같아 답과 보기가 모두 같다",
      5: "v3 과 극값의 차가 108로 같아 답이 같다",
      6: "v0 과 극값의 차가 4로 같아 답과 보기가 모두 같다",
      7: "v3 과 극값의 차가 108로 같아 답이 같다",
    },
    extra: [100, 104, 107, 114],
  },
  "CA-036": {
    section: "도함수의 부등식에서의 활용",
    patch: twoFunctions,
    drop: {
      8: "v1 과 두 함수의 차가 상수항만 다르다",
      9: "v3 과 두 함수의 차가 상수항만 다르다",
    },
    shortOnly: {
      7: "v4 와 두 함수의 차가 상수항을 빼면 3배이다",
    },
    extra: [100, 105, 127],
  },
  "CA-038": {
    section: "정적분의 여러 계산",
    patch: absolute,
    drop: { 0: "v5 와 같은 이차식이고 구간만 다르다" },
    shortOnly: {
      7: "x 를 4-x 로 바꾸면 v2 와 같은 정적분이라 구간별 값과 답이 모두 같다",
    },
    extra: [102, 113],
  },
  "CA-039": { section: "부정적분의 계산", patch: fromTangent },
  "CA-046": { section: "부정적분의 계산", patch: piecewise },
};
