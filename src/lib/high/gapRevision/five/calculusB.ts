/**
 * 다섯 과목 새 판 — 미적분1 보강 2차(`gap2/calculus.ts`)의 열다섯 유형.
 *
 * 오답은 모두 실수 하나로 끝까지 셈한 값이다. 셈하지 않고 지워지는 값(10배 넘게 먼 값, 있을 수 없는 부호)은
 * 후보의 뒤로 민다(`near`).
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
  quadRoots,
  qValue,
  surdTex,
} from "../../numbers";
import { evalAt, type Poly, polyTex, sub } from "../../poly";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
} from "./shared";

type Cand = readonly [value: Wrong, why: string];

const toQ = (x: Q | number): Q => (typeof x === "number" ? q(x) : x);
const abs = (x: Q): Q => (x.n < 0 ? qNeg(x) : x);
const total = (xs: readonly Q[]): Q => xs.reduce((s, x) => qAdd(s, x), q(0));
/** 분모가 0 이면 `null` */
const over = (a: Q, b: Q): Q | null => (b.n === 0 ? null : qDiv(a, b));
/** 셈이 안 되는 후보를 걷는다. */
const some = (xs: readonly (readonly [Wrong | null, string])[]): Cand[] =>
  xs.filter((x): x is Cand => x[0] !== null);

/** 앞에 둘 만한 후보를 앞으로 — 차례는 그대로 두고 `ok` 가 아닌 것만 뒤로 민다. */
function first(cands: readonly Cand[], ok: (v: number) => boolean): Cand[] {
  const good = ([v]: Cand) =>
    typeof v === "string" ? true : ok(qValue(toQ(v)));
  return [...cands.filter(good), ...cands.filter((c) => !good(c))];
}
/** 정답과 크기가 10배 안쪽인 것을 앞으로. 0 은 그대로 둔다. */
function near(ans: Q | number, cands: readonly Cand[]): Cand[] {
  const a = Math.abs(qValue(toQ(ans)));
  return first(cands, (v) => {
    const r = Math.abs(v) / a;
    return v === 0 || (r <= 10 && r >= 0.1);
  });
}

/** `-x^{3}+2x-5` → `[-5, 2, 0, -1]` */
function polyOf(tex: string, v = "x"): number[] {
  const out: number[] = [];
  let rest = tex;
  const re = new RegExp(`^([+-]?)(\\d*)(${v}(?:\\^\\{(\\d+)\\})?)?`);
  while (rest) {
    const m = re.exec(rest);
    if (!m || !m[0]) throw new Error(`다항식을 못 읽었다: ${tex}`);
    const deg = m[3] ? Number(m[4] ?? 1) : 0;
    while (out.length <= deg) out.push(0);
    out[deg]! += (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
    rest = rest.slice(m[0].length);
  }
  if (polyTex(out, v) !== tex) throw new Error(`다항식을 잘못 읽었다: ${tex}`);
  return out;
}
const fOf = (p: HighProblem): number[] =>
  polyOf(read(/f\(x\)=([^$]+)\$/, p.content)[0]!);
const derive = (f: Poly): number[] => f.slice(1).map((c, i) => c * (i + 1));

type Prim = readonly Q[];
/** 부정적분의 계수(상수항 0) */
const primitive = (f: Poly): Q[] => [q(0), ...f.map((c, i) => q(c, i + 1))];
const at = (F: Prim, x: number): Q =>
  F.reduce((s, c, i) => qAdd(s, qMul(c, q(x ** i))), q(0));
function primTex(F: Prim, v: string): string {
  let out = "";
  for (let i = F.length - 1; i > 0; i -= 1) {
    const c = F[i]!;
    if (c.n === 0) continue;
    const t = qTex(abs(c));
    out += `${c.n < 0 ? "-" : out ? "+" : ""}${t === "1" ? "" : t}${v}${i > 1 ? `^{${i}}` : ""}`;
  }
  return out;
}
/** 마디마다 나눈 정적분의 값 */
const pieces = (F: Prim, marks: readonly number[]): Q[] =>
  marks.slice(1).map((b, i) => qSub(at(F, b), at(F, marks[i]!)));

// ── CA-001 그래프에서 한쪽 극한 읽기 ──
function sidedLimits(p: HighProblem): FivePatch {
  const pts = (p.figureSpec as { points: Record<string, unknown> }).points;
  const y = (name: string): number | null => {
    const P = pts[name] as [number, number] | { y: number } | undefined;
    if (!P) return null;
    return Math.round(-(Array.isArray(P) ? P[1] : P.y) / 34) + 0;
  };
  const signs = [...p.content.matchAll(/\\to (-?\d)([+-])\}/g)].map((m) => ({
    x: Number(m[1]),
    s: m[2]!,
  }));
  const [P, R] = signs.map(({ x, s }) => {
    const k = x + 2;
    const here = y(`d${k}`)!;
    const left = y(`o${k}lc`) ?? here;
    const right = y(`o${k}rc`) ?? here;
    return s === "-"
      ? { x, here, lim: left, other: right }
      : { x, here, lim: right, other: left };
  }) as [
    { x: number; here: number; lim: number; other: number },
    { x: number; here: number; lim: number; other: number },
  ];
  if (P.lim !== fact(p, "Lp") || R.lim !== fact(p, "Lr"))
    throw new Error("그림에서 읽은 극한이 다르다");
  return {
    branch: "좌극한과 우극한의 합",
    mistakes: [
      [P.other + R.other, "두 극한 모두 좌극한과 우극한을 서로 바꾸어 읽었다"],
      [P.here + R.here, "극한값 대신 두 점에서의 함숫값을 더했다"],
      [P.other + R.lim, `x=${P.x}에서 좌극한과 우극한을 서로 바꾸어 읽었다`],
      [P.lim + R.other, `x=${R.x}에서 좌극한과 우극한을 서로 바꾸어 읽었다`],
      [P.here + R.lim, `x=${P.x}에서 극한값 대신 함숫값을 읽었다`],
      [P.lim + R.here, `x=${R.x}에서 극한값 대신 함숫값을 읽었다`],
      [P.lim, `x=${R.x}에서의 극한값을 더하지 않았다`],
      [R.lim, `x=${P.x}에서의 극한값을 더하지 않았다`],
      [P.lim - R.lim, "두 극한값을 더하지 않고 뺐다"],
    ],
  };
}

// ── CA-003 평균값 정리 ──
function meanValue(p: HighProblem): FivePatch {
  const [lo, hi, m, cubic] = [
    fact(p, "lo"),
    fact(p, "hi"),
    fact(p, "slope"),
    fact(p, "cubic"),
  ];
  const f = fOf(p);
  const [c0, c1, c2] = f as [number, number, number];
  const mid: Cand = [
    q(lo + hi, 2),
    "이차함수일 때처럼 구간의 한가운데를 답했다",
  ];
  const half: Cand = [
    q(hi - lo, 2),
    "구간의 길이의 절반을 구간의 한가운데로 보았다",
  ];
  if (cubic) {
    if (p.distractors) return { branch: "삼차함수, 무리수", mistakes: "first" };
    // 3c₃c²+2c₂c+(c₁-m)=0 — 두 근이 유리수인 것만 남는다
    const c3 = f[3]!;
    const roots = (B: number, C: number) =>
      quadRoots(3 * c3, B, C).roots.map(
        (s) => [surdTex(s), (s.a + s.b * Math.sqrt(s.r)) / s.d] as const,
      );
    const inside = (B: number, C: number, why: string): Cand[] =>
      (B * B - 12 * c3 * C < 0 ? [] : roots(B, C))
        .filter(([, v]) => v > lo && v < hi)
        .map(([t]) => [t, why]);
    const C = c1 - m;
    const other = roots(2 * c2, C).filter(([, v]) => v <= lo || v >= hi);
    // 정답이 정수이면 정수인 오답을 하나 둔다 — 곱은 C 로 맞지만 일차항이 어긋나는 인수분해
    const lead = 3 * c3;
    const misfactored = Array.from(
      { length: hi - lo - 1 },
      (_, i) => lo + 1 + i,
    )
      .filter(
        (r) =>
          r > 0 &&
          C !== 0 &&
          C % r === 0 &&
          lead * r * r + 2 * c2 * r + C !== 0,
      )
      .map((r): Cand => {
        const s = -C / r;
        return [
          r,
          `이차방정식을 인수분해할 때 일차항을 확인하지 않고 좌변을 (${lead}c${s < 0 ? "-" : "+"}${Math.abs(s)})(c-${r})${ro(String(r))} 놓았다`,
        ];
      });
    return {
      branch: "삼차함수, 유리수",
      mistakes: [
        mid,
        ...inside(
          -2 * c2,
          C,
          "이차방정식을 인수분해할 때 일차항의 부호를 반대로 보았다",
        ),
        ...misfactored,
        ...other.map(([t]): Cand => [
          t,
          "이차방정식의 두 근 중 열린구간에 속하지 않는 근을 답했다",
        ]),
        ...inside(
          2 * c2,
          -c1 - m,
          "f'(x)의 상수항을 이항할 때 부호를 바꾸지 않았다",
        ),
        ...inside(c2, C, "이차항을 미분할 때 지수 2를 곱하지 않았다"),
        half,
      ],
    };
  }
  // 2c₂c+c₁=m
  const solve = (slope: Q, one = c1, two = 2 * c2) =>
    qDiv(qSub(slope, q(one)), q(two));
  const s = q(m);
  const [fa, fb] = [evalAt(f, lo), evalAt(f, hi)];
  const all: Cand[] = [
    [solve(q(0)), "f'(c)=0으로 놓고 풀었다"],
    [solve(s, -c1), "f'(x)의 상수항을 이항할 때 부호를 바꾸지 않았다"],
    [solve(s, 0), "일차항을 미분한 값을 f'(x)에서 빠뜨렸다"],
    [solve(s, c1, c2), "이차항을 미분할 때 지수 2를 곱하지 않았다"],
    [solve(q(m - 2 * c1)), "함숫값을 구할 때 일차항의 부호를 반대로 썼다"],
    [solve(qNeg(s)), "평균변화율의 부호를 반대로 구했다"],
    [
      solve(q(fa + fb, hi - lo)),
      "평균변화율의 분자에서 두 함숫값을 빼지 않고 더했다",
    ],
    half,
    [solve(q(m - c0)), "상수항을 미분하지 않고 f'(x)에 그대로 남겼다"],
  ];
  return {
    branch: "이차함수",
    mistakes: first(all, (v) => v > lo && v < hi),
  };
}

// ── CA-011 두 함수 차의 극한 ──
function ratioFromDifference(p: HighProblem): FivePatch {
  const [a, b, m, n, s, t] = ["a", "b", "m", "n", "s", "t"].map((x) =>
    fact(p, x),
  ) as [number, number, number, number, number, number];
  const k = q(-a, b);
  const line = (u: number, v: number, r: Q) => qAdd(q(u), qMul(q(v), r));
  const put = (r: Q, w = r) => over(line(m, n, r), line(s, t, w));
  const ans = put(k)!;
  return {
    branch: t === 0 ? "분모가 f(x)만" : "분모도 두 함수",
    mistakes: near(
      ans,
      first(
        some([
          [
            put(qDiv(q(1), k)),
            "g(x)/f(x)의 극한 대신 그 역수인 f(x)/g(x)의 극한을 넣었다",
          ],
          [put(qNeg(k)), "g(x)/f(x)의 극한의 부호를 반대로 구했다"],
          [q(m, s), "g(x)/f(x)의 극한을 0으로 보고 f(x)의 계수끼리만 나누었다"],
          [
            put(q(1)),
            "f(x)와 g(x)의 비의 극한을 1로 보고 계수의 합끼리 나누었다",
          ],
          [
            t === 0 ? null : q(n, t),
            "f(x)의 항을 무시하고 g(x)의 계수끼리만 나누었다",
          ],
          [put(qNeg(k), k), "분자에 넣을 때만 극한값의 부호를 반대로 썼다"],
          [
            t === 0 ? null : put(k, qNeg(k)),
            "분모에 넣을 때만 극한값의 부호를 반대로 썼다",
          ],
        ]),
        (v) => v !== 0 && v > 0 === ans.n > 0,
      ),
    ),
  };
}

// ── CA-015 움직인 거리와 위치 ──
function travelled(p: HighProblem, variant: number): FivePatch {
  const v = polyOf(read(/v\(t\)=([^$]+)\$/, p.content)[0]!, "t");
  const V = primitive(v);
  const turns = Array.from({ length: 12 }, (_, t) => t).filter(
    (t) => t > 0 && evalAt(v, t) === 0,
  );
  if (fact(p, "place")) {
    const [T, start] = [fact(p, "T"), fact(p, "start")];
    const move = at(V, T);
    const dist = total(pieces(V, [0, ...turns]).map(abs));
    const from = (x: Q) => qAdd(q(start), x);
    return {
      branch: "운동 방향을 바꾸는 시각에서의 위치",
      mistakes: [
        [move, "시각 t=0에서의 위치를 더하지 않았다"],
        ...(turns.length > 1
          ? ([
              [
                from(at(V, turns[0]!)),
                "처음으로 운동 방향을 바꾸는 시각에서의 위치를 구했다",
              ],
            ] as const)
          : []),
        [qSub(move, q(start)), "시각 t=0에서의 위치를 더하지 않고 뺐다"],
        [from(dist), "위치의 변화량 대신 움직인 거리를 더했다"],
        [qSub(q(start), move), "위치의 변화량의 부호를 반대로 하여 더했다"],
      ],
    };
  }
  const [from, to] = [fact(p, "from"), fact(p, "to")];
  const marks = [from, ...turns.filter((t) => t > from && t < to), to];
  const go = (F: Prim, ms = marks) => pieces(F, ms);
  const dist = (F: Prim, ms = marks) => total(go(F, ms).map(abs));
  const parts = go(V).map(abs);
  const ans = total(parts);
  const moved = total(go(V));
  const net: Cand = [
    abs(moved),
    `속도의 부호가 바뀌는 시각에서 구간을 나누지 않고 위치의 변화량을 ${moved.n < 0 ? "구한 뒤 음의 부호를 떼었다" : "구했다"}`,
  ];
  // 넓은 토막부터 — 하나만 구한 값
  const only = parts
    .map((w, i) => ({ w, a: marks[i]!, b: marks[i + 1]! }))
    .sort((x, y) => qValue(y.w) - qValue(x.w))
    .map(({ w, a, b }): Cand => [
      w,
      `시각 t=${a}에서 t=${b}까지 움직인 거리만 구했다`,
    ]);
  const fromZero: Cand[] =
    from === 0
      ? []
      : [
          [
            dist(V, [0, ...turns.filter((t) => t < to), to]),
            "구간의 시작을 t=0으로 잡고 움직인 거리를 구했다",
          ],
        ];
  if (v.length === 2) {
    const [big, small] = [only[0]!, only[1]!];
    return {
      branch: "일차함수인 속도의 거리",
      mistakes: near(ans, [
        net,
        big,
        ...fromZero,
        [
          qAdd(toQ(big[0] as Q), qMul(q(2), small[0] as Q)),
          `${/t=\d+에서 t=\d+까지/.exec(small[1])![0]}의 거리를 삼각형의 넓이로 구할 때 1/2을 곱하지 않았다`,
        ],
        [qMul(q(2), ans), "두 삼각형의 넓이에 모두 1/2을 곱하지 않았다"],
        small,
      ]),
    };
  }
  const values = marks.map((t) => `$F(${t})=${qTex(at(V, t))}$`).join(", ");
  const diffs = marks
    .slice(1)
    .map((b, i) => `|F(${b})-F(${marks[i]!})|`)
    .join("+");
  const lines = p.solution.split("\n");
  // v1 · v3 은 위치를 묻는다. 여기는 이차식을 토막 내어 적분하는 거리 문항뿐이다.
  if (lines.length !== 3) throw new Error(`v${variant}: 해설의 줄 수가 다르다`);
  return {
    branch: "이차함수인 속도의 거리",
    solution: [
      ...lines.slice(0, 2),
      `$F(t)=${primTex(V, "t")}$라 하면 $F'(t)=v(t)$이고 ${values}`,
      `따라서 구하는 거리는 $${diffs}=${parts.map(qTex).join("+")}=${qTex(ans)}$`,
    ].join("\n"),
    mistakes: near(ans, [
      net,
      only[0]!,
      ...fromZero,
      ...only.slice(1),
      [
        dist([q(0), q(0), ...V.slice(2)]),
        "속도의 상수항을 적분할 때 t를 붙이지 않았다",
      ],
      [
        dist([...V.slice(0, 3), qMul(q(3), V[3]!)]),
        "속도의 이차항을 적분할 때 3으로 나누지 않았다",
      ],
    ]),
  };
}

// ── CA-016 일차식 사이에 갇힌 함수의 거듭제곱 ──
function squeezedPower(p: HighProblem): FivePatch {
  const [a, n, lo, d, e, h] = ["a", "n", "lo", "d", "e", "h"].map((x) =>
    fact(p, x),
  ) as [number, number, number, number, number, number];
  const ans = q(a ** n, d);
  return {
    branch: n === 2 ? "제곱" : "세제곱",
    mistakes: near(ans, [
      ...(d === 1
        ? []
        : ([[q(a ** n), "분모의 최고차항의 계수로 나누지 않았다"]] as const)),
      [
        q(a, d),
        `f(x)/x의 극한값 ${a}${eul(String(a))} ${n === 2 ? "제곱" : "세제곱"}하지 않았다`,
      ],
      [q(a * n, d), `${a}의 거듭제곱을 ${a}×${n}${ro(String(n))} 셈했다`],
      ...(n === 3
        ? ([[q(a * a, d), "세제곱해야 할 극한값을 제곱만 했다"]] as const)
        : []),
      [q(a ** n, d ** n), "분모의 최고차항의 계수까지 거듭제곱했다"],
      [q(n ** a, d), "거듭제곱의 밑과 지수를 서로 바꾸어 셈했다"],
      [
        q(a ** n, d + e + h),
        "분모의 계수와 상수항을 모두 더한 값으로 나누었다",
      ],
      [
        q((a + lo) ** n, d),
        `${a}x+${lo}의 계수와 상수항을 더한 값을 거듭제곱했다`,
      ],
    ]),
  };
}

// ── CA-019 · CA-020 극한 조건으로 다항함수 정하기 ──
/** `(t-p)(kt²+ut+v)` 에서 남은 인수의 값 */
const quadAt = (k: number, u: number, v: number, t: number) =>
  k * t * t + u * t + v;

function polyFromTwoLimits(p: HighProblem): FivePatch {
  const [P, s, M, k, t] = ["p", "s", "M", "k", "t"].map((x) => fact(p, x)) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const L = Number(read(/=(-?\d+)\$/, p.content)[0]);
  const g = M * (P - s);
  const d = t - P;
  const factor = P === 0 ? "x" : P > 0 ? `x-${P}` : `x+${-P}`;
  const rest = s === 0 ? "x" : s > 0 ? `x-${s}` : `x+${-s}`;
  const common = (value: (at: number) => number, ans: number): Cand[] => [
    [value(M), `둘째 극한에서 분모의 남은 인수 ${rest}의 값을 곱하지 않았다`],
    [
      value(-g),
      `둘째 극한에서 분모의 남은 인수 ${rest}에 x=${P}${eul(String(P))} 대입한 값의 부호를 반대로 썼다`,
    ],
    [ans / d, `인수 ${factor}의 값을 곱하지 않았다`],
  ];
  if (fact(p, "cubic")) {
    const e = fact(p, "e");
    /** 남은 인수의 값이 x=P 에서 `to` 가 되게 상수를 정한 f(t) */
    const make = (k3: number, u: number, to: number) =>
      d * quadAt(k3, u, to - k3 * P * P - u * P, t);
    const u = e + k * P;
    const ans = make(k, u, g);
    const a = g - k * P * P - u * P;
    const [one, flip, bare] = common((to) => make(k, u, to), ans) as [
      Cand,
      Cand,
      Cand,
    ];
    return {
      branch: "삼차함수",
      mistakes: near(ans, [
        one,
        [
          make(k, e, g),
          "f(x)의 이차항의 계수를 남은 인수의 일차항의 계수로 그대로 썼다",
        ],
        ...(e === L
          ? []
          : ([
              [
                make(k, L + k * P, g),
                "첫째 극한값에 분모의 이차항의 계수를 곱하지 않았다",
              ],
            ] as const)),
        [make(0, e, g), "f(x)의 삼차항을 빠뜨리고 이차함수로 놓았다"],
        flip,
        bare,
        [d * quadAt(k, u, -a, t), "a의 값의 부호를 반대로 구했다"],
      ]),
    };
  }
  const make = (k1: number, to: number) => d * (k1 * t + to - k1 * P);
  const ans = make(k, g);
  const [one, flip, bare] = common((to) => make(k, to), ans) as [
    Cand,
    Cand,
    Cand,
  ];
  return {
    branch: "이차함수",
    mistakes: near(ans, [
      one,
      ...(k === L
        ? []
        : ([
            [make(L, g), "첫째 극한값에 분모의 이차항의 계수를 곱하지 않았다"],
          ] as const)),
      [d * (k * t + g), "a를 구할 때 일차항에 대입한 값을 빼지 않았다"],
      flip,
      bare,
      [d * (k * t - (g - k * P)), "a의 값의 부호를 반대로 구했다"],
    ]),
  };
}

function polyFromConditions(p: HighProblem): FivePatch {
  const [P, M, k, t] = ["p", "M", "k", "t"].map((x) => fact(p, x)) as [
    number,
    number,
    number,
    number,
  ];
  const L = Number(read(/\(가\) .*?=(-?\d+)\$/, p.content)[0]);
  const d = t - P;
  const factor = P > 0 ? `x-${P}` : `x+${-P}`;
  if (fact(p, "square")) {
    const make = (k1: number) => d * d * (k1 * t + M - k1 * P);
    const ans = make(k);
    return {
      branch: "제곱인 인수",
      mistakes: near(ans, [
        [
          d * d * (k * t + M),
          "a를 구할 때 일차항에 대입한 값을 빼지 않고 a를 (나)의 극한값으로 놓았다",
        ],
        ...(k === L
          ? []
          : ([
              [make(L), "(가)의 극한값에 분모의 삼차항의 계수를 곱하지 않았다"],
            ] as const)),
        [ans / d, `(${factor})²을 곱할 자리에 ${factor}의 값을 한 번만 곱했다`],
        [
          d * d * (k * t + M + k * P),
          "a를 구할 때 이항하는 항의 부호를 바꾸지 않았다",
        ],
        [
          M * d * d,
          `(가)를 쓰지 않고 f(x)를 (나)의 극한값과 (${factor})²의 곱으로 놓았다`,
        ],
        [ans / (d * d), `(${factor})²의 값을 곱하지 않았다`],
        [make(1), "f(x)의 최고차항의 계수를 1로 보았다"],
      ]),
    };
  }
  const e = fact(p, "e");
  const make = (k3: number, u: number, to = M) =>
    d * quadAt(k3, u, to - k3 * P * P - u * P, t);
  const u = e + k * P;
  const ans = make(k, u);
  const a = M - k * P * P - u * P;
  return {
    branch: "일차인 인수",
    mistakes: near(ans, [
      ...(e === L
        ? []
        : ([
            [
              make(k, L + k * P),
              "(가)의 극한값에 분모의 이차항의 계수를 곱하지 않았다",
            ],
          ] as const)),
      ...(k === 1
        ? []
        : ([[make(1, e + P), "f(x)의 삼차항의 계수를 1로 보았다"]] as const)),
      [
        make(k, e),
        "f(x)의 이차항의 계수를 남은 인수의 일차항의 계수로 그대로 썼다",
      ],
      [
        d * quadAt(k, u, M, t),
        "a를 구할 때 이차항과 일차항에 대입한 값을 빼지 않았다",
      ],
      [ans / d, `인수 ${factor}의 값을 곱하지 않았다`],
      ...(e === 0
        ? ([
            [
              k * (t ** 3 - P ** 3),
              "(가)의 극한값이 0이라 삼차항을 뺀 나머지를 상수로 보았다",
            ],
          ] as const)
        : ([
            [make(0, e), "f(x)의 삼차항을 빠뜨리고 이차함수로 놓았다"],
          ] as const)),
      [d * quadAt(k, u, -a, t), "a의 값의 부호를 반대로 구했다"],
    ]),
  };
}

// ── CA-021 무리식 차의 극한 ──
function radicalDifference(p: HighProblem): FivePatch {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((x) => fact(p, x)) as [
    number,
    number,
    number,
    number,
  ];
  const top = b - 2 * a * d;
  const ans = q(top, 2 * a);
  const twice: Cand = [
    qMul(q(2), ans),
    "유리화한 분모의 두 항 중 하나만 더했다",
  ];
  if (d === 0)
    return {
      branch: "일차식에 상수항이 없음",
      mistakes: near(ans, [
        twice,
        ...(a === 1
          ? []
          : ([
              [
                q(b, a * a + a),
                `근호 안의 ${a * a}x²을 근호 밖으로 꺼낼 때 ${a * a}x로 썼다`,
              ],
              [
                q(b, 1 + a),
                `근호 안의 ${a * a}x²을 근호 밖으로 꺼낼 때 x로 썼다`,
              ],
            ] as const)),
        [q(0), "∞-∞를 0으로 보았다"],
        ...(c === 0
          ? []
          : ([
              [
                q(b + c, 2 * a),
                "유리화한 분자의 극한을 일차항의 계수와 상수항의 합으로 보았다",
              ],
            ] as const)),
        [qNeg(ans), "유리화한 분자에서 빼는 차례를 바꾸었다"],
      ]),
    };
  return {
    branch: "일차식에 상수항이 있음",
    mistakes: near(ans, [
      [q(b, 2 * a), "빼는 일차식의 상수항을 빠뜨렸다"],
      twice,
      [
        q(-d),
        `근호가 있는 식을 ${a === 1 ? "" : a}x와 같다고 보고 상수항만 남겼다`,
      ],
      [
        q(b + 2 * a * d, 2 * a),
        "빼는 일차식의 괄호를 풀 때 상수항의 부호를 바꾸지 않았다",
      ],
      [q(b - a * d, 2 * a), "일차식을 제곱할 때 가운데 항에 2를 곱하지 않았다"],
    ]),
  };
}

// ── CA-022 극대 · 극소 조건으로 극댓값 ──
function maxFromExtrema(p: HighProblem): FivePatch {
  const [k, x1, x2, m, a, b, c] = ["k", "x1", "x2", "m", "a", "b", "c"].map(
    (x) => fact(p, x),
  ) as [number, number, number, number, number, number, number];
  const [top, bot] = k > 0 ? [x1, x2] : [x2, x1];
  /** 상수항 없이 */
  const body = (A: number, B: number, x: number) => evalAt([0, B, A, k], x);
  /** 극솟값으로 c 를 다시 정한 극댓값 */
  const again = (A: number, B: number) => m + body(A, B, top) - body(A, B, bot);
  const ans = body(a, b, top) + c;
  return {
    branch: k > 0 ? "최고차항의 계수가 양수" : "최고차항의 계수가 음수",
    mistakes: first(
      near(ans, [
        [body(a, b, top), "상수항 c를 더하지 않았다"],
        [body(a, b, top) + m, "c의 값을 극솟값으로 놓았다"],
        [ans - m, "극댓값과 극솟값의 차를 답했다"],
        ...(m < 0
          ? ([[ans - 2 * m, "극솟값의 음의 부호를 빠뜨렸다"]] as const)
          : []),
        [again(2 * a, b), "ax²을 미분할 때 2를 곱하지 않았다"],
        [again(a, b / 3), "b를 구할 때 두 근의 곱에 3을 곱하지 않았다"],
        ...(Math.abs(k) === 1 || a % k !== 0 || b % k !== 0
          ? []
          : ([
              [
                again(a / k, b / k),
                "f'(x)의 최고차항의 계수를 3으로 놓고 a, b를 구했다",
              ],
            ] as const)),
        [again(-a, b), "근과 계수의 관계에서 a의 부호를 반대로 구했다"],
        [again(a, -b), "근과 계수의 관계에서 b의 부호를 반대로 구했다"],
        [body(a, b, top) - c, "상수항 c의 부호를 반대로 썼다"],
        [c, "c의 값을 답했다"],
      ]),
      // 삼차함수의 극댓값은 극솟값보다 크다
      (v) => v > m && Math.abs(v) <= 10 * Math.abs(ans),
    ),
  };
}

// ── CA-024 두 함수 사이에 낀 함수 ──
function squeezedAtPoint(p: HighProblem): FivePatch {
  const [x, v] = [fact(p, "p"), fact(p, "v")];
  const [low, high] = read(
    /대하여 \$(.+?)\\le f\(x\)\\le (.+?)\$/,
    p.content,
  ) as [string, string];
  const [lo, hi] = [polyOf(low), polyOf(high)];
  const both = lo.length === 3 && hi.length === 3;
  const sides = [lo, hi].map((g, i) => ({
    g,
    quad: g.length === 3,
    name: both
      ? `${i === 0 ? "왼쪽" : "오른쪽"} 이차식`
      : g.length === 3
        ? "이차식"
        : "일차식",
  }));
  const quads = sides.filter((s) => s.quad);
  const all = [...quads, ...sides.filter((s) => !s.quad)];
  const cands: Cand[] = [
    ...quads.map(({ g, name }): Cand => [
      v - g[2]! * x * x + g[2]! * 2 * x,
      `${name}에 대입할 때 ${x}의 제곱을 ${x}의 2배로 셈했다`,
    ]),
    ...(x < 0
      ? quads.map(({ g }): Cand => [
          v - 2 * g[2]! * x * x,
          `음수 ${x}${eul(String(x))} 제곱한 값을 음수로 썼다`,
        ])
      : []),
    ...all
      .filter(({ g }) => g[1] !== 0)
      .map(({ g, name }): Cand => [
        v - 2 * g[1]! * x,
        `${name}에 대입할 때 일차항의 값의 부호를 반대로 썼다`,
      ]),
    ...all.map(({ g, name }): Cand => [
      v - g[0]!,
      `${name}에 대입할 때 상수항을 더하지 않았다`,
    ]),
    ...all.map(({ g, name }): Cand => [
      g[0]!,
      `x=${x}${ga(String(x))} 아니라 x=0일 때의 ${name}의 값을 구했다`,
    ]),
  ];
  // 가까운 값부터 — 한 자리 셈에서 멀리 벗어난 값은 눈에 띈다
  const dist = ([w]: Cand) => Math.abs((w as number) - v);
  return {
    branch: both ? "두 이차식 사이" : "일차식과 이차식 사이",
    mistakes: [...cands].sort((s, t) => dist(s) - dist(t)),
  };
}

// ── CA-030 두 곡선으로 둘러싸인 넓이 ──
function areaBetween(p: HighProblem): FivePatch {
  const [t1, t2] = read(/\$y=([^$]+)\$, \$y=([^$]+)\$/, p.content) as [
    string,
    string,
  ];
  const [y1, y2] = [polyOf(t1), polyOf(t2)];
  const D = sub(y1, y2);
  const F = primitive(D);
  const roots = Array.from({ length: 21 }, (_, i) => i - 10).filter(
    (x) => evalAt(D, x) === 0,
  );
  const parts = pieces(F, roots).map(abs);
  const ans = total(parts);
  const cube = (w: number, k = 1) => q(k * w ** 3, 6);
  const width = roots[roots.length - 1]! - roots[0]!;
  if (roots.length === 2) {
    const k = Math.abs(D[2]!);
    const flipped = abs(qSub(at(F, -roots[0]!), at(F, -roots[1]!)));
    const lead = [y1, y2].map((y) => Math.abs(y[2]!));
    return {
      branch: "두 이차함수의 그래프",
      mistakes: near(ans, [
        [cube(width), `두 식의 차에서 이차항의 계수를 1로 보고 넓이를 구했다`],
        ...lead.map((w): Cand => [
          cube(width, w),
          "두 식의 차가 아니라 한 곡선의 이차항의 계수만 써서 넓이를 구했다",
        ]),
        [cube(width, 2 * k), "넓이의 공식에서 6으로 나눌 것을 3으로 나누었다"],
        [flipped, "두 교점의 x좌표의 부호를 모두 반대로 구했다"],
        [
          q(k * width ** 2, 6),
          "넓이의 공식에서 두 교점의 x좌표의 차를 세제곱하지 않고 제곱했다",
        ],
      ]),
    };
  }
  const net = abs(total(pieces(F, roots)));
  const sum = (G: Prim) => total(pieces(G, roots).map(abs));
  const only = parts
    .map((w, i) => ({ w, a: roots[i]!, b: roots[i + 1]! }))
    .sort((x, y) => qValue(y.w) - qValue(x.w))
    .map(({ w, a, b }): Cand => [
      w,
      `닫힌구간 [${a}, ${b}]에 있는 부분의 넓이만 구했다`,
    ]);
  const lines = p.solution.split("\n");
  if (lines.length !== 4) throw new Error("해설의 줄 수가 다르다");
  const brackets = pieces(F, roots)
    .map((w, i) => {
      const G = w.n > 0 ? F : F.map(qNeg);
      return `\\left[${primTex(G, "x")}\\right]_{${roots[i]!}}^{${roots[i + 1]!}}`;
    })
    .join("+");
  return {
    branch: "삼차함수와 이차함수의 그래프",
    solution: [...lines.slice(0, 3), `$=${brackets}$`, lines[3]!].join("\n"),
    mistakes: near(ans, [
      ...(net.n === 0
        ? []
        : ([
            [net, "가운데 교점에서 구간을 나누지 않고 한꺼번에 적분했다"],
          ] as const)),
      ...only,
      [
        cube(width),
        "두 식의 차가 이차식일 때의 넓이의 공식을 양 끝 교점에 그대로 썼다",
      ],
      [
        total(roots.slice(1).map((b, i) => cube(b - roots[i]!))),
        "두 식의 차가 이차식일 때의 넓이의 공식을 구간마다 썼다",
      ],
      [
        sum([...F.slice(0, 4), qMul(q(4, 3), F[4]!)]),
        "삼차항을 적분할 때 4가 아니라 3으로 나누었다",
      ],
      [
        sum([F[0]!, F[1]!, qMul(q(2), F[2]!), ...F.slice(3)]),
        "일차항을 적분할 때 2로 나누지 않았다",
      ],
    ]),
  };
}

// ── CA-031 · CA-032 닫힌구간의 최대 · 최소 ──
function closedInterval(p: HighProblem): FivePatch {
  const minus = p.facts.minus === 1;
  const f = fOf(p);
  const D = derive(f);
  const [lo, hi, M, m] = [
    fact(p, "lo"),
    fact(p, "hi"),
    fact(p, "max"),
    fact(p, "min"),
  ];
  const crit = Array.from({ length: 21 }, (_, i) => i - 10).filter(
    (x) => evalAt(D, x) === 0,
  );
  const inside = crit.filter((x) => x > lo && x < hi);
  const pts = [lo, ...inside, hi];
  const get = (xs: readonly number[], g: Poly = f) => {
    const ys = xs.map((x) => evalAt(g, x));
    const [a, b] = [Math.max(...ys), Math.min(...ys)];
    return minus ? a - b : a + b;
  };
  const ans = get(pts);
  if (ans !== (minus ? M - m : M + m))
    throw new Error("다시 셈한 최대 · 최소가 다르다");
  const spot = (y: number) => pts.find((x) => evalAt(f, x) === y)!;
  const outside = crit.length > inside.length;
  const cands: Cand[] = [
    ...(minus && evalAt(f, lo) === evalAt(f, hi)
      ? []
      : ([[get([lo, hi]), "구간의 양 끝 값만 비교했다"]] as const)),
    ...(minus
      ? M + m > 0
        ? ([[M + m, "최댓값에서 최솟값을 빼지 않고 더했다"]] as const)
        : []
      : ([[M - m, "최댓값과 최솟값의 차를 구했다"]] as const)),
    ...(minus && M > 0 && m < 0
      ? ([
          [
            Math.abs(M + m),
            "음수인 최솟값의 부호를 떼고 두 값의 크기의 차를 구했다",
          ],
        ] as const)
      : []),
    ...(crit.length > 1
      ? ([
          [
            get(crit),
            outside
              ? "구간의 양 끝 값을 빼고 구간 밖의 극값까지 넣어 비교했다"
              : "구간의 양 끝 값을 빼고 극값만 비교했다",
          ],
        ] as const)
      : []),
    ...pts.map((x): Cand => [
      get(pts.filter((y) => y !== x)),
      `x=${x}에서의 함숫값을 비교하지 않았다`,
    ]),
    ...(minus && M < 0
      ? ([[-M - m, "음수인 두 값의 부호를 떼고 더했다"]] as const)
      : []),
    ...(minus && m < 0
      ? ([[-m, "최댓값을 셈에 넣지 않고 최솟값의 부호만 바꾸었다"]] as const)
      : []),
    [M, "최댓값만 답했다"],
    [m, "최솟값만 답했다"],
    [get(pts, D), "함숫값 대신 f'(x)의 값을 비교했다"],
    ...(minus
      ? ([
          [
            Math.abs(spot(M) - spot(m)),
            "최댓값과 최솟값을 갖는 x의 값의 차를 구했다",
          ],
        ] as const)
      : []),
  ];
  return {
    branch: `${f.length === 5 ? "사차함수" : "삼차함수"}의 ${minus ? "차" : "합"}`,
    mistakes: minus
      ? first(near(ans, cands), (v) => v > 0 && v <= 10 * ans && v >= ans / 10)
      : near(ans, cands),
  };
}

// ── CA-040 극한의 성질로 값 계산 ──
function limitAlgebra(p: HighProblem): FivePatch {
  const [x, A, B, a, b, k, kind, hidden] = [
    "p",
    "A",
    "B",
    "a",
    "b",
    "k",
    "kind",
    "hidden",
  ].map((n) => fact(p, n)) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const value = (g: Q): Q | null => {
    const two = qAdd(q(a * A), qMul(q(b), g));
    if (kind === 0) return over(two, q(A * A));
    if (kind === 2) return over(two, qAdd(qMul(q(A), g), q(k)));
    if (kind === 3) return qAdd(q(A * A), qMul(q(k), g));
    return over(q(x * A + k), qAdd(g, q(x)));
  };
  const ans = value(q(B))!;
  const two = a * A + b * B;
  const twist = a * A - b * B;
  const squared: (readonly [Q | null, string])[] =
    A < 0 && kind !== 2
      ? [
          [
            kind === 0 ? q(two, -A * A) : q(-A * A + k * B),
            `음수 ${A}${eul(String(A))} 제곱한 값을 음수로 썼다`,
          ],
        ]
      : [];
  const given: (readonly [Q | null, string])[] = [];
  if (hidden) {
    const [mix, C] = read(/\\\{([^$]*?)\\\}=(-?\d+)\$일 때/, p.content) as [
      string,
      string,
    ];
    const [, c, d] = /^(-?\d*)f\(x\)([+-]\d*)g\(x\)$/
      .exec(mix)!
      .map((s) => (/\d$/.test(s) ? Number(s) : Number(`${s}1`))) as [
      number,
      number,
      number,
    ];
    const gap = Number(C) - c * A;
    if (gap !== d * B) throw new Error("둘째 조건을 잘못 읽었다");
    given.push(
      [
        value(q(Number(C) + c * A, d)),
        "g(x)의 극한값을 구할 때 f(x)의 극한값을 이항하면서 부호를 바꾸지 않았다",
      ],
      [
        Math.abs(d) === 1 ? null : value(q(gap)),
        `g(x)의 극한값을 구할 때 g(x)의 계수 ${d}${ro(String(d))} 나누지 않았다`,
      ],
      [value(q(-B)), "g(x)의 극한값의 부호를 반대로 구했다"],
    );
  }
  const own: (readonly [Q | null, string])[] =
    kind === 0
      ? [
          [q(two, A), "분모의 f(x)를 제곱하지 않았다"],
          [q(twist, A * A), "분자에서 g(x)의 항의 부호를 반대로 썼다"],
          [q(a * A, A * A), "분자에서 g(x)의 항을 빠뜨렸다"],
          [q(a * B + b * A, A * A), "분자에 두 극한값을 서로 바꾸어 넣었다"],
          [q(two, 2 * A), "분모의 제곱을 2배로 셈했다"],
        ]
      : kind === 2
        ? [
            [over(q(two), q(A * B)), "분모의 상수항을 빠뜨렸다"],
            [
              over(q(two), q(-A * B + k)),
              "분모에서 두 극한값의 곱의 부호를 반대로 썼다",
            ],
            [over(q(two), q(A * B - k)), "분모의 상수항의 부호를 반대로 썼다"],
            [over(q(a * A), q(A * B + k)), "분자에서 g(x)의 항을 빠뜨렸다"],
            [
              over(q(twist), q(A * B + k)),
              "분자에서 g(x)의 항의 부호를 반대로 썼다",
            ],
          ]
        : kind === 3
          ? [
              [q(A * A - k * B), "g(x)의 항의 부호를 반대로 썼다"],
              [
                q(A * A + Math.sign(k) * B),
                "g(x)의 극한값에 계수를 곱하지 않았다",
              ],
              [q(A * A), "g(x)의 항을 빠뜨렸다"],
              [q(2 * A + k * B), "f(x)의 극한값의 제곱을 2배로 셈했다"],
            ]
          : [
              [over(q(x * A + k), q(B)), "분모에서 x의 극한값을 빠뜨렸다"],
              [
                over(q(A + k), q(B + x)),
                "분자의 f(x)에 x의 극한값을 곱하지 않았다",
              ],
              [
                over(q(x * A - k), q(B + x)),
                "분자의 상수항의 부호를 반대로 썼다",
              ],
              [
                over(q(-x * A + k), q(B + x)),
                "분자에서 x와 f(x)의 극한값의 곱의 부호를 반대로 썼다",
              ],
            ];
  if (kind === 1) throw new Error("맡은 변형에 없는 꼴이다");
  const pool = hidden
    ? [
        given[0]!,
        own[0]!,
        given[1]!,
        ...squared.slice(0, kind === 4 ? 0 : 1),
        own[1]!,
        given[2]!,
        ...own.slice(2),
      ]
    : [own[0]!, ...(kind === 4 ? [] : squared), ...own.slice(1)];
  return {
    branch: `${hidden ? "g(x)의 극한을 먼저 구하기" : "바로 넣기"}, ${["분모가 제곱", "", "분모가 곱", "제곱과 차", "x가 든 분수식"][kind]}`,
    mistakes: near(ans, some(pool)),
  };
}

// ── CA-041 늘 증가 · 감소할 조건 ──
function alwaysMonotone(p: HighProblem): FivePatch {
  const kind = fact(p, "kind");
  if (kind === 1) return { branch: "계수의 범위", mistakes: "first" };
  const k = fact(p, "k");
  if (kind === 2) {
    const m = fact(p, "m");
    const end = Math.abs(3 * k * m);
    return {
      branch: "정수의 개수",
      mistakes: [
        [end, "범위의 양 끝 값 중 하나를 세지 않았다"],
        [end - 1, "판별식이 0인 경우를 빼고 세었다"],
        [Math.abs(k * m) + 1, "삼차항을 미분할 때 지수 3을 곱하지 않았다"],
        [
          Math.floor(end / 4) + 1,
          "D/4를 구할 때 a²을 써야 할 자리에 (2a)²을 썼다",
        ],
        [4 * end + 1, "ax²을 미분할 때 지수 2를 곱하지 않았다"],
      ],
    };
  }
  const c = fact(p, "p");
  const up = k > 0;
  const cut = (e: Q) => (up ? Math.ceil(qValue(e)) : Math.floor(qValue(e))) + 0;
  const edge = q(c * c, 3 * k);
  const ans = cut(edge);
  const sign = up ? 1 : -1;
  return {
    branch: "정수의 최댓값 또는 최솟값",
    mistakes: near(ans, [
      edge.d === 1
        ? [ans + sign, "판별식이 0인 경우를 빼고 구했다"]
        : [
            ans - sign,
            up
              ? "경곗값보다 작은 정수를 최솟값으로 답했다"
              : "경곗값보다 큰 정수를 최댓값으로 답했다",
          ],
      [cut(q(c * c, 12 * k)), "이차항을 미분할 때 지수 2를 곱하지 않았다"],
      [cut(q(c * c, k)), "삼차항을 미분할 때 지수 3을 곱하지 않았다"],
      [
        cut(q(4 * c * c, 3 * k)),
        "D/4를 구할 때 일차항의 계수의 절반이 아니라 일차항의 계수를 제곱했다",
      ],
      [sign * c * c, "부등식의 양변을 a의 계수로 나누지 않았다"],
      [
        cut(q(3 * k, c * c)),
        "부등식을 풀 때 나누는 수와 나누어지는 수를 바꾸어 경곗값을 역수로 썼다",
      ],
    ]),
  };
}

export const BOOK: FiveBook = {
  "CA-001": { section: "함수의 좌극한과 우극한", patch: sidedLimits },
  "CA-003": { section: "롤의 정리와 평균값 정리", patch: meanValue },
  "CA-011": { section: "함수의 극한값의 계산", patch: ratioFromDifference },
  "CA-015": {
    section: "정적분의 활용_속도와 거리",
    patch: travelled,
    shortOnly: {
      3: "위치의 변화량이 0이라 적분하지 않고 처음 위치를 그대로 답해도 맞는다",
      6: "v2 의 속도에 -3을 곱한 것이고 구간이 같아 보기 다섯까지 모두 3배다",
    },
  },
  "CA-016": {
    section: "함수의 극한의 활용",
    patch: squeezedPower,
    drop: {
      3: "v1 과 일차항의 계수 · 지수 · 분모의 최고차항의 계수가 모두 같아 풀이와 답이 같다",
    },
    extra: [116],
  },
  "CA-019": { section: "함수의 극한의 활용", patch: polyFromTwoLimits },
  "CA-020": { section: "함수의 극한의 활용", patch: polyFromConditions },
  "CA-021": { section: "함수의 극한값의 계산", patch: radicalDifference },
  "CA-022": { section: "함수의 극대와 극소", patch: maxFromExtrema },
  "CA-024": { section: "함수의 극한의 활용", patch: squeezedAtPoint },
  "CA-030": {
    section: "정적분의 활용_넓이(2)",
    patch: areaBetween,
    drop: {
      5: "v2 를 x축의 방향으로 옮기고 두 식의 차의 부호만 바꾼 것이라 구간의 넓이와 답이 모두 같다",
      8: "v5 와 두 식의 차가 같아 v2 와 구간의 넓이와 답이 모두 같다",
    },
    extra: [115, 223],
  },
  "CA-031": {
    section: "함수의 그래프",
    patch: closedInterval,
    drop: {
      5: "v0 과 구간이 같고 함수의 부호와 상수항만 다르다",
      4: "v1 과 상수항만 다른 함수이고 구간이 v1 을 좌우로 뒤집은 것의 일부라 최댓값과 최솟값의 자리가 같다",
      7: "v1 과 부호와 상수항만 다른 함수이고 구간이 v1 을 좌우로 뒤집은 것의 일부다",
    },
    shortOnly: {
      9: "v8 을 좌우로 뒤집고 상수항만 바꾼 것이라 비교하는 값이 모두 12씩만 다르다",
    },
    extra: [102, 120],
  },
  "CA-032": { section: "함수의 그래프", patch: closedInterval },
  "CA-040": { section: "함수의 극한값의 계산", patch: limitAlgebra },
  "CA-041": {
    section: "함수의 증가와 감소",
    patch: alwaysMonotone,
    drop: {
      2: "이미 연 v5 와 함수의 부호와 상수항만 달라 판별식의 풀이가 같다",
      9: "v2 와 상수항만 달라 풀이와 답이 같다",
    },
    extra: [103, 108],
  },
};
