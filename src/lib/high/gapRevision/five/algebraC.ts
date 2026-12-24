/**
 * 다섯 과목 새 판 — 대수(처음 판 `gap2/algebra2.ts`)의 열네 유형.
 *
 * 로그의 계산 · 로그가 정의되는 정수 · 지수로그 그래프 · 두 동경 · 부채꼴 · 삼각함수의 값 · 사인법칙과 코사인법칙 · 삼각형의 넓이.
 */
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qSub,
  qValue,
  surd,
} from "../../numbers";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
} from "./shared";

type One = readonly [Wrong, string];

// ───────────── 근호 하나짜리 수 `c√r` — 처음 판의 답과 같은 꼴로 적는다 ─────────────

type Mono = { readonly c: Q; readonly r: number };

function mono(c: Q | number, r = 1): Mono {
  const k = typeof c === "number" ? q(c) : c;
  const s = surd(0, k.n, r, k.d);
  return s.b === 0 ? { c: q(s.a, s.d), r: 1 } : { c: q(s.b, s.d), r: s.r };
}
const mMul = (a: Mono, b: Mono): Mono => mono(qMul(a.c, b.c), a.r * b.r);
const mDiv = (a: Mono, b: Mono): Mono =>
  mono(qDiv(a.c, qMul(b.c, q(b.r))), a.r * b.r);
const mTimes = (a: Mono, n: number, d = 1): Mono =>
  mono(qMul(a.c, q(n, d)), a.r);
const mSq = (a: Mono): Q => qMul(qMul(a.c, a.c), q(a.r));
const mVal = (a: Mono): number => qValue(a.c) * Math.sqrt(a.r);
/** 유리수의 양의 제곱근 */
const root = (x: Q): Mono => mono(q(1, x.d), x.n * x.d);

function mTex(a: Mono, tail = ""): string {
  if (a.c.n === 0) return "0";
  const n = Math.abs(a.c.n);
  const body = `${a.r === 1 ? "" : `\\sqrt{${a.r}}`}${tail}`;
  const top = body === "" ? String(n) : `${n === 1 ? "" : n}${body}`;
  return `${a.c.n < 0 ? "-" : ""}${a.c.d === 1 ? top : `\\dfrac{${top}}{${a.c.d}}`}`;
}
const PI = "\\pi";
const piTex = (x: Q): string => mTex(mono(x), PI);

/** 처음 판이 적은 `-\dfrac{3\sqrt{2}}{2}` · `4\sqrt{3}` · `9` 를 수로 되읽는다. */
function toMono(tex: string): Mono {
  const m =
    /^(-?)(?:\\dfrac\{(\d*)(?:\\sqrt\{(\d+)\})?\}\{(\d+)\}|(\d*)(?:\\sqrt\{(\d+)\})?)$/.exec(
      tex.replaceAll("$", ""),
    );
  if (!m) throw new Error(`수로 못 읽음: ${tex}`);
  const c = q(Number(m[2] || m[5] || 1), Number(m[4] || 1));
  return mono(m[1] ? qNeg(c) : c, Number(m[3] || m[6] || 1));
}

const HALF = mono(q(1, 2));
const ROOT2 = mono(q(1, 2), 2);
const ROOT3 = mono(q(1, 2), 3);
/** 특수각의 사인값과 까닭에 쓰는 글자(조사까지) */
const SINES: readonly (readonly [Mono, string, readonly number[]])[] = [
  [HALF, "1/2로", [30, 150]],
  [ROOT3, "√3/2으로", [60, 120]],
  [ROOT2, "√2/2로", [45, 135]],
];
function sinOf(deg: number): Mono {
  const hit = SINES.find(([, , ds]) => ds.includes(deg));
  if (!hit) throw new Error(`특수각이 아니다: ${deg}`);
  return hit[0];
}
/** 그 각의 것이 아닌 사인값 — 30° 와 60° 를 바꾸는 것이 먼저다. */
const wrongSines = (deg: number) =>
  SINES.filter(([, , ds]) => !ds.includes(deg));

// ── AL-007 두 동경의 위치 관계 ──
const RELATIONS = [
  ["일치", "두 동경이 일치할 때"],
  ["원점", "원점에 대하여 대칭일 때"],
  ["$x$축", "x축에 대하여 대칭일 때"],
  ["$y$축", "y축에 대하여 대칭일 때"],
] as const;

function terminalSides(p: HighProblem): FivePatch {
  const [b, sum] = [fact(p, "b"), fact(p, "sum")];
  const ends = read(/^\$(.+?)<\\theta<(.+?)\$/, p.content).map((s) => {
    if (s === "0") return q(0);
    const m = /^(?:\\dfrac\{(\d*)\\pi\}\{(\d+)\}|(\d*)\\pi)$/.exec(s);
    if (!m) throw new Error(`범위를 못 읽음: ${s}`);
    return q(Number(m[1] || m[3] || 1), Number(m[2] || 1));
  }) as [Q, Q];
  const [lo, hi] = ends;
  const when = read(/동경이 (.+?) 구하시오/, p.content)[0]!;
  const mine = RELATIONS.findIndex(([mark]) => when.startsWith(mark));
  if (mine < 0) throw new Error("위치 관계를 못 읽었다");
  /** `mθ = (2n·π) + add·π` 의 해 가운데 범위 안의 것 — `step` 은 n 이 1 늘 때 느는 양 */
  const inside = (m: number, step: number, add: Q, closed = false): Q[] => {
    const out: Q[] = [];
    for (let n = 0; n <= 2 * m; n += 1) {
      const th = qDiv(qAdd(q(step * n), add), q(m));
      const v = qValue(th);
      const [l, h] = [qValue(lo), qValue(hi)];
      if (closed ? v >= l && v <= h : v > l && v < h) out.push(th);
    }
    return out;
  };
  const rule = (i: number, closed = false) =>
    inside(i < 2 ? b - 1 : b + 1, 2, q(i % 2), closed);
  const total = (xs: readonly Q[]) => xs.reduce(qAdd, q(0));
  const others = [0, 1, 2, 3].filter((i) => i !== mine);
  if (sum) {
    const right = rule(mine);
    return {
      branch: `${RELATIONS[mine]![1]}, 합`,
      mistakes: [
        ...others
          .map((i) => [total(rule(i)), i] as const)
          .filter(([v]) => v.n > 0)
          .map(([v, i]): One => [
            piTex(v),
            `${RELATIONS[i]![1]}의 조건을 썼다`,
          ]),
        [piTex(total(rule(mine, true))), "범위의 끝에 있는 각까지 더했다"],
        [piTex(right[0]!), "조건에 맞는 각을 하나만 찾았다"],
      ],
    };
  }
  const pick = (xs: readonly Q[], why: string): One[] =>
    xs.length === 1
      ? [[piTex(xs[0]!), `${why}을 썼다`]]
      : xs.map((x, i): One => [
          piTex(x),
          `${why}을 쓰고 나온 각 가운데 ${xs.length > 2 ? `${i + 1}번째로 작은` : i ? "큰" : "작은"} 것을 답했다`,
        ]);
  return {
    branch: `${RELATIONS[mine]![1]}, 한 각`,
    mistakes: [
      ...others.flatMap((i) => pick(rule(i), `${RELATIONS[i]![1]}의 조건`)),
      ...pick(inside(b, 1, q(0)), `${b}θ의 동경이 x축 위에 있다는 조건`),
      ...pick(inside(b + 1, 2, q(1, 2)), "직선 y=x에 대하여 대칭일 때의 조건"),
    ],
  };
}

// ── AL-009 한 삼각비와 사분면으로 다른 값 ──
function otherRatio(p: HighProblem): FivePatch {
  const askTan = fact(p, "askTan") === 1;
  const giveSin = fact(p, "giveSin") === 1;
  const g = toMono(read(/\\(?:sin|cos)\\theta=([^$]+)\$일 때/, p.content)[0]!);
  const ans = toMono(p.answer);
  const [G, O] = giveSin ? ["sin", "cos"] : ["cos", "sin"];
  const neg = mTimes(ans, -1);
  if (askTan) {
    const o = giveSin ? mDiv(g, ans) : mMul(g, ans);
    return {
      branch: "탄젠트의 값",
      mistakes: [
        [mTex(neg), `사분면에서 ${O}θ의 부호를 반대로 정했다`],
        [mTex(mDiv(mono(1), ans)), "코사인을 사인으로 나누었다"],
        [mTex(o), `tanθ 대신 ${O}θ의 값을 답했다`],
        [mTex(mMul(g, o)), "사인을 코사인으로 나누지 않고 곱했다"],
      ],
    };
  }
  const tan = giveSin ? mDiv(g, ans) : mDiv(ans, g);
  const sign = ans.c.n < 0 ? -1 : 1;
  const plain: One[] =
    g.r === 1 && g.c.n > 0
      ? [
          [
            mTex(mTimes(root(qSub(q(1), g.c)), sign)),
            `${G}θ의 값을 제곱하지 않고 1에서 뺐다`,
          ],
        ]
      : [];
  return {
    branch: "사인 · 코사인의 값",
    mistakes: [
      [mTex(neg), `사분면에서 ${O}θ의 부호를 반대로 정했다`],
      ...plain,
      [
        mTex(mTimes(g, Math.sign(g.c.n) * sign)),
        `${O}θ와 ${G}θ는 부호만 다르다고 보았다`,
      ],
      [
        qMul(mSq(ans), q(sign)),
        sign < 0
          ? `${O}²θ의 값에서 제곱근을 구하지 않고 음의 부호만 붙였다`
          : `${O}²θ의 값에서 제곱근을 구하지 않았다`,
      ],
      [mTex(tan), `${O}θ 대신 tanθ의 값을 답했다`],
    ],
  };
}

// ── AL-014 밑이 다른 로그 ──
function mixedLogs(p: HighProblem): FivePatch {
  const [form, base, k, i] = ["form", "p", "k", "i"].map((x) => fact(p, x)) as [
    number,
    number,
    number,
    number,
  ];
  if (form === 1) {
    const top = base ** i;
    const less = q(i, k);
    const wide: One[] = [[top, "로그를 벗기고 진수끼리 곱한 값을 답했다"]];
    const part: One = [
      less,
      "첫째 로그의 분자의 로그까지 둘째 로그의 밑으로 셈했다",
    ];
    return {
      branch: "분수의 로그와 밑이 거듭제곱인 로그의 합",
      mistakes: [
        [i - 1, "거듭제곱의 지수를 곱하기의 횟수로 하나 적게 세었다"],
        [i * k, "밑을 바꾸며 식 전체에 지수를 곱하고 되돌리지 않았다"],
        [base ** (i - 1), "로그의 값을 진수 나누기 밑으로 셈했다"],
        ...(less.d === 1 ? [part] : []),
        ...(top <= 6 * i ? wide : []),
        part,
        ...wide,
      ],
    };
  }
  if (form === 0) {
    const [j, e] = [fact(p, "j"), fact(p, "e")];
    const tail = q(e, k);
    const to = (n: number, x: Q) => qAdd(q(n), x);
    return {
      branch: "근호가 든 로그와 밑이 거듭제곱인 로그",
      mistakes: [
        [to(i + j, qNeg(tail)), "마지막 로그의 값의 부호를 반대로 했다"],
        [
          to(i - j, tail),
          "둘째 로그를 뺄 때 분모의 로그의 부호를 바꾸지 않았다",
        ],
        [
          to(i + j - 1, tail),
          "앞의 두 로그를 정리한 거듭제곱의 지수를 하나 적게 세었다",
        ],
        [to(i + j, q(e)), "마지막 로그의 밑을 앞의 밑과 같다고 보았다"],
        [i + j, "마지막 로그를 빠뜨렸다"],
      ],
    };
  }
  const e = fact(p, "e");
  const tail = q(e, k);
  const to = (x: Q) => qAdd(q(i), x);
  const all: One[] = [
    [to(qNeg(tail)), "마지막 로그의 값의 부호를 반대로 했다"],
    [to(q(e)), "마지막 로그의 밑을 앞의 밑과 같다고 보았다"],
    [
      qAdd(q(i - 1), tail),
      i === 1
        ? "밑과 진수가 같은 로그의 값을 0으로 보았다"
        : "앞의 두 로그를 정리한 거듭제곱의 지수를 하나 적게 세었다",
    ],
    [to(q(k, e)), "마지막 로그의 밑과 진수의 지수를 바꾸어 나누었다"],
    [i, "마지막 로그를 빠뜨렸다"],
    [to(q(e * k)), "마지막 로그에서 밑의 지수를 나누지 않고 곱했다"],
  ];
  // 정답이 양수일 때 0 이하인 값은 뒤로 미룬다.
  const plus = ([v]: One) => (typeof v === "number" ? v > 0 : (v as Q).n > 0);
  return {
    branch: "역수로 적은 로그와 밑이 거듭제곱인 로그",
    mistakes: [...all.filter(plus), ...all.filter((x) => !plus(x))],
  };
}

// ── AL-015 평행이동과 직선 y=x 대칭 ──
function shiftedInverse(p: HighProblem): FivePatch {
  const [a, k, e, c, both] = ["a", "k", "e", "c", "both"].map((x) =>
    fact(p, x),
  ) as [number, number, number, number, number];
  const mn = p.content.includes("$mn$");
  const out = (m: number, n = c) => (!both ? m : mn ? m * n : m + n);
  const m = k + e;
  /** 진수의 계수 a^k 의 로그를 a^k÷a 로 셈한 값 */
  const quotient = k > 0 ? a ** (k - 1) : -(a ** (-k - 1));
  const sign: One = [
    out(e - k),
    "역함수의 지수에서 상수항의 부호를 바꾸지 않았다",
  ];
  const back: One = [out(-m), "지수함수의 그래프를 반대 방향으로 평행이동했다"];
  return {
    branch: !both ? "m" : mn ? "mn" : "m+n",
    mistakes: [
      sign,
      ...(both
        ? [back]
        : ([
            [
              m + c,
              "로그함수의 평행이동을 역함수에서도 x축의 방향으로 옮긴 것으로 보았다",
            ],
            back,
          ] as const)),
      [out(k - e), "지수를 견준 식에서 이항하며 부호를 바꾸지 않았다"],
      ...(both
        ? ([
            [
              mn ? m + c : m * c,
              mn ? "곱 대신 합을 구했다" : "합 대신 곱을 구했다",
            ],
          ] as const)
        : []),
      [out(k), "지수함수의 지수에 있는 상수항을 빠뜨렸다"],
      [out(e + quotient), "진수의 계수의 로그를 계수 나누기 밑으로 셈했다"],
      [out(e), "로그함수의 진수에 있는 계수를 빠뜨렸다"],
    ],
  };
}

// ── 사인법칙으로 변의 길이 구하기(AL-016 · AL-034 의 한 갈래) ──
function sideWrongs(x: Mono, X: number, Y: number): One[] {
  const y = mDiv(mMul(x, sinOf(Y)), sinOf(X));
  /** 45° 가 아닌 쪽의 사인값을 30° 와 60° 사이에서 바꾼다. */
  const [bad] = wrongSines(Y % 45 === 0 ? X : Y);
  const mixed =
    Y % 45 === 0
      ? mDiv(mMul(x, sinOf(Y)), bad![0])
      : mDiv(mMul(x, bad![0]), sinOf(X));
  const all: (readonly [Mono, string])[] = [
    [
      mDiv(mMul(x, sinOf(X)), sinOf(Y)),
      "사인법칙에서 두 각의 사인을 서로 바꾸어 썼다",
    ],
    [mMul(x, sinOf(Y)), "주어진 변을 그 대각의 사인으로 나누지 않았다"],
    [mDiv(x, sinOf(X)), "구하는 변의 대각의 사인을 곱하지 않았다"],
    [mixed, `${Y % 45 === 0 ? X : Y}°의 사인값을 ${bad![1]} 잘못 썼다`],
    [mTimes(y, 1, 2), "외접원의 지름 대신 반지름에 사인을 곱했다"],
    [mTimes(y, 2), "사인법칙의 값을 반지름으로 보고 다시 2를 곱했다"],
  ];
  /** 큰 각의 대변이 더 길다 — 주어진 변과 견주어 바로 지워지는 값은 둘까지만 앞에 둔다. */
  const fits = (v: Mono) => (Y > X ? mVal(v) > mVal(x) : mVal(v) < mVal(x));
  const front: One[] = [];
  const back: One[] = [];
  const seen = new Set([mTex(y)]);
  let easy = 0;
  for (const [v, why] of all) {
    const tex = mTex(v);
    if (seen.has(tex)) continue;
    seen.add(tex);
    if (!fits(v)) easy += 1;
    (fits(v) || easy <= 2 ? front : back).push([tex, why]);
  }
  return [...front, ...back];
}

// ── AL-016 두 각과 한 변 ──
function sineRule(p: HighProblem): FivePatch {
  const x = toMono(read(/\}=([^$]+)\$인 삼각형/, p.content)[0]!);
  return {
    branch: "두 각과 한 변",
    mistakes: sideWrongs(x, fact(p, "X"), fact(p, "Y")),
  };
}

// ── 한 변과 그 대각으로 외접원의 넓이(AL-034 · AL-035 의 한 갈래) ──
function circleWrongs(x: Mono, X: number): One[] {
  const R = mDiv(x, mTimes(sinOf(X), 2));
  const [bad] = wrongSines(X);
  return [
    [piTex(qMul(mSq(R), q(4))), "사인법칙으로 구한 지름을 반지름으로 썼다"],
    [piTex(qMul(mSq(x), q(1, 4))), "주어진 변을 외접원의 지름으로 보았다"],
    [mTex(mTimes(R, 2), PI), "넓이 대신 외접원의 둘레의 길이를 구했다"],
    [
      piTex(mSq(mDiv(x, mTimes(bad![0], 2)))),
      `${X}°의 사인값을 ${bad![1]} 잘못 썼다`,
    ],
    [
      piTex(qMul(mSq(mMul(x, sinOf(X))), q(1, 4))),
      "변의 길이를 사인으로 나누지 않고 곱했다",
    ],
  ];
}

// ── AL-034 남은 각을 거치는 사인법칙 ──
function sineRuleThird(p: HighProblem): FivePatch {
  const [X, Y] = [fact(p, "X"), fact(p, "Y")];
  const x = toMono(read(/=([^$]+)\$, \$\\angle/, p.content)[0]!);
  return fact(p, "form") === 0
    ? { branch: "변의 길이", mistakes: sideWrongs(x, X, Y) }
    : { branch: "외접원의 넓이", mistakes: circleWrongs(x, X) };
}

// ── AL-035 외접원의 넓이 ──
function circumcircle(p: HighProblem): FivePatch {
  const X = fact(p, "X");
  if (fact(p, "form") === 0)
    return {
      branch: "한 변과 그 대각",
      mistakes: circleWrongs(
        toMono(read(/\}=([^$]+)\$이고/, p.content)[0]!),
        X,
      ),
    };
  const [m, k] = [fact(p, "m"), fact(p, "k")];
  const wide = X === 45 || X === 135;
  const squares = m * m + (wide ? 2 : 1) * k * k;
  /** 2×(두 변의 곱)×cos */
  const twice = (X > 90 ? -1 : 1) * (wide ? 2 : 1) * m * k;
  const den = wide ? 2 : 3;
  const right = squares - twice;
  const all: { area: Q; why: string }[] = [
    {
      area: q(squares + twice, den),
      why: "코사인법칙에서 마지막 항의 부호를 반대로 했다",
    },
    {
      area: q(2 * squares - twice, 2 * den),
      why: "코사인법칙에서 마지막 항에 2를 곱하지 않았다",
    },
    {
      area: q(squares, den),
      why: "대변의 제곱을 두 변의 제곱의 합으로 보았다",
    },
    { area: q(right, 4), why: "대변을 외접원의 지름으로 보았다" },
    {
      area: q(4 * right, den),
      why: "사인법칙으로 구한 지름을 반지름으로 썼다",
    },
  ];
  // 넓이가 자연수로 떨어지면 «q/p» 꼴과 어긋나 눈에 띈다 — 뒤로 미룬다.
  const line = (xs: typeof all): One[] =>
    xs.map(({ area, why }) => [area.n + area.d, why]);
  return {
    branch: "두 변과 끼인각",
    mistakes: [
      ...line(all.filter((x) => x.area.d > 1)),
      ...line(all.filter((x) => x.area.d === 1)),
    ],
  };
}

// ── AL-021 각의 이등분선의 길이 ──
function bisector(p: HighProblem): FivePatch {
  const [T, b, c] = [fact(p, "T"), fact(p, "b"), fact(p, "c")];
  if (fact(p, "reverse")) throw new Error("낸 적이 없는 꼴이다");
  const long = Math.max(b, c);
  const short = Math.min(b, c);
  const s = q(b * c, b + c);
  const ad = toMono(p.answer);
  const median = mTimes(
    mono(1, b * b + c * c + (T === 60 ? 1 : -1) * b * c),
    1,
    2,
  );
  const mid: One = [
    mTex(median),
    "점 D를 변 BC의 중점으로 보고 AD의 길이를 구했다",
  ];
  const all: [Mono, One][] = [
    ...(T === 60
      ? ([
          [
            mono(s),
            [
              mTex(mono(s)),
              "나눈 두 삼각형의 넓이에도 30°가 아니라 60°의 사인을 썼다",
            ],
          ],
          [
            mono(short, 3),
            [
              mTex(mono(short, 3)),
              "넓이의 식에서 나눈 두 삼각형 가운데 작은 쪽을 빠뜨렸다",
            ],
          ],
          [median, mid],
        ] as [Mono, One][])
      : ([
          [
            mono(short),
            [short, "넓이의 식에서 나눈 두 삼각형 가운데 작은 쪽을 빠뜨렸다"],
          ],
          [mono(s, 3), [mTex(mono(s, 3)), "60°의 사인값을 1/2로 잘못 썼다"]],
          [median, mid],
        ] as [Mono, One][])),
    [
      mTimes(ad, 1, 2),
      [mTex(mTimes(ad, 1, 2)), "나눈 두 삼각형의 넓이의 식에서 1/2을 빠뜨렸다"],
    ],
    [
      mono(qMul(s, q(1, 3)), 3),
      [
        mTex(mono(qMul(s, q(1, 3)), 3)),
        T === 60
          ? "60°와 30°의 사인값을 서로 바꾸어 썼다"
          : "120°의 사인값을 1/2로 잘못 썼다",
      ],
    ],
  ];
  return {
    branch: `끼인각 ${T}°`,
    // AD 는 긴 변보다 짧다 — 그보다 긴 값은 그림만 보고 지워진다.
    mistakes: all.filter(([v]) => mVal(v) < long).map(([, one]) => one),
  };
}

// ── AL-023 둘레가 일정한 부채꼴 ──
function maxSector(p: HighProblem): FivePatch {
  const [L, ask] = [fact(p, "L"), fact(p, "ask")];
  const h = L / 2;
  const R = q(L, 4);
  const third = q(L, 3);
  if (ask === 0)
    return {
      branch: "반지름의 길이",
      mistakes: [
        [h, "이차함수의 축을 구할 때 2로 나누지 않았다"],
        [third, "두 반지름과 호의 길이가 모두 같을 때 넓이가 최대라고 보았다"],
        [q(L, 8), "이차함수의 축을 구할 때 2로 한 번 더 나누었다"],
        [`\\dfrac{${L}}{\\pi+2}`, "반원일 때 넓이가 최대라고 보았다"],
      ],
    };
  if (ask === 2)
    return {
      branch: "넓이의 최댓값",
      mistakes: [
        [qMul(q(2), qMul(R, R)), "넓이의 공식에서 1/2을 빠뜨렸다"],
        [
          qMul(q(1, 2), qMul(third, third)),
          "두 반지름과 호의 길이가 모두 같을 때 넓이가 최대라고 보았다",
        ],
        [
          qMul(q(1, 2), qMul(R, R)),
          "정리한 이차식에 넓이의 공식의 1/2을 한 번 더 곱했다",
        ],
        [h * h, "완전제곱으로 고칠 때 일차항의 계수를 2로 나누지 않았다"],
      ],
    };
  if (R.d !== 1) throw new Error("반지름이 자연수인 발문만 낸다");
  const r = R.n;
  return {
    branch: "반지름의 길이와 중심각의 크기의 합",
    // 발문의 r 은 넓이가 최대일 때의 반지름이다 — 변하는 반지름은 x 로 적는다.
    solution: [
      `부채꼴의 반지름의 길이를 $x$라 하면 호의 길이는 $${L}-2x$이다. (단, $0<x<${h}$)`,
      `부채꼴의 넓이는 $\\dfrac{1}{2}x(${L}-2x)=-x^{2}+${h}x=-(x-${r})^{2}+${r * r}$`,
      `즉 넓이는 $x=${r}$일 때 최대이므로 $r=${r}$이다.`,
      `이때 호의 길이는 $${L}-2\\times ${r}=${h}$이므로 $${r}\\theta=${h}$에서 $\\theta=2$이다.`,
      `따라서 $r+\\theta=${r}+2=${r + 2}$`,
    ].join("\n"),
    mistakes: [
      [
        h + 1,
        "둘레의 길이에서 반지름의 길이를 한 번만 빼서 호의 길이를 구했다",
      ],
      [
        qAdd(third, q(1)),
        "두 반지름과 호의 길이가 모두 같을 때 넓이가 최대라고 보았다",
      ],
      [r + 1, "넓이의 공식에서 1/2을 빠뜨리고 중심각의 크기를 구했다"],
      [r + h, "중심각의 크기 대신 호의 길이를 더했다"],
    ],
  };
}

// ── AL-024 세 변으로 외접원의 반지름 ──
function threeSides(p: HighProblem): FivePatch {
  if (!fact(p, "wantRadius"))
    throw new Error("넓이를 묻는 발문은 옮기지 않는다");
  // 해설이 고른 각 — cos V = (x²+y²-z²)/(2xy)
  const [V, ...sides] = read(
    /\\cos ([ABC])=\\dfrac\{(\d+)\^\{2\}\+(\d+)\^\{2\}-(\d+)\^\{2\}\}/,
    p.solution,
  );
  const [x, y, z] = sides.map(Number) as [number, number, number];
  const cos = q(x * x + y * y - z * z, 2 * x * y);
  const sin = root(qSub(q(1), qMul(cos, cos)));
  const over = (side: number, s: Mono) => mDiv(mono(side), mTimes(s, 2));
  const R = over(z, sin);
  const twoCos = qMul(cos, q(2));
  const all: [Mono, string][] = [
    [mTimes(R, 2), "외접원의 지름의 길이를 답했다"],
    [
      over(Math.max(x, y), sin),
      `각 ${V}의 대변이 아닌 변을 ${V}의 사인으로 나누었다`,
    ],
    [
      over(z, mono(mSq(sin))),
      "코사인값으로 사인값을 구할 때 제곱근을 빠뜨렸다",
    ],
    ...(Math.abs(qValue(twoCos)) < 1
      ? ([
          [
            over(z, root(qSub(q(1), qMul(twoCos, twoCos)))),
            "코사인법칙의 식에서 분모의 2를 빠뜨렸다",
          ],
        ] as [Mono, string][])
      : []),
    ...(cos.n > 0
      ? ([[over(z, mono(cos)), "사인 대신 코사인의 값으로 나누었다"]] as [
          Mono,
          string,
        ][])
      : []),
    [
      over(Math.min(x, y), sin),
      `각 ${V}의 대변이 아닌 변을 ${V}의 사인으로 나누었다`,
    ],
    [
      mTimes(mMul(mono(z), sin), 1, 2),
      "변의 길이를 사인으로 나누지 않고 곱했다",
    ],
  ];
  return {
    branch: "세 변으로 외접원의 반지름",
    // 분모가 세 자리를 훌쩍 넘는 값은 지면에서 혼자 튄다.
    mistakes: all
      .filter(([v]) => v.c.d <= 300 && mVal(v) < 6 * mVal(R))
      .map(([v, why]): One => [mTex(v), why]),
  };
}

// ── AL-025 동경 위의 점 ──
function pointOnSide(p: HighProblem, variant: number): FivePatch {
  const [x, y, ask] = [fact(p, "x"), fact(p, "y"), fact(p, "ask")];
  const N = x * x + y * y;
  const L = Math.abs(x) + Math.abs(y);
  const over = (n: number) => mTex(mono(q(n, N), N));
  if (ask === 2)
    return {
      branch: "사인과 코사인의 곱",
      mistakes: [
        [
          q(-x * y, N),
          x * y > 0
            ? "두 음수의 곱을 음수로 셈했다"
            : "음수인 좌표의 부호를 빠뜨렸다",
        ],
        [over(x + y), "두 값을 곱하지 않고 더했다"],
        [q(x * y, L * L), "선분 OP의 길이를 두 좌표의 절댓값의 합으로 보았다"],
        [q(y, x), "사인과 코사인의 곱 대신 탄젠트의 값을 구했다"],
      ],
    };
  // 합을 묻는 발문의 처음 판 오답에는 지적이 없다.
  if (variant < 100)
    return { branch: "사인과 코사인의 합 · 차", mistakes: "first" };
  if (ask !== 1) throw new Error("채운 발문은 차를 묻는다");
  return {
    branch: "사인과 코사인의 합 · 차",
    mistakes: [
      [over(y + x), "음수인 cosθ를 빼면서 부호를 바꾸지 않았다"],
      [over(x - y), "사인과 코사인의 뜻을 서로 바꾸었다"],
      [q(y - x, L), "선분 OP의 길이를 두 좌표의 절댓값의 합으로 보았다"],
      [q(y - x, N), "선분 OP의 길이가 아니라 그 제곱으로 나누었다"],
    ],
  };
}

// ── AL-028 로그가 정의되는 정수 ──
function logDefined(p: HighProblem): FivePatch {
  const [lo, hi, e] = [fact(p, "lo"), fact(p, "hi"), fact(p, "e")];
  const up = fact(p, "up") === 1;
  const count = p.content.includes("개수");
  const one = up ? e + 1 : e - 1;
  const ints = (from: number, to: number, ok: (n: number) => boolean) => {
    const out: number[] = [];
    for (let n = from; n <= to; n += 1) if (ok(n)) out.push(n);
    return out;
  };
  const value = (xs: readonly number[]) =>
    count ? xs.length : xs.reduce((a, b) => a + b, 0);
  const positive = (n: number) => (up ? n > e : n < e);
  const [a, z] = [lo + 1, hi - 1];
  const right = ints(a, z, (n) => positive(n) && n !== one);
  return {
    branch: count ? "정수의 개수" : "정수의 합",
    mistakes: [
      [value(ints(a, z, positive)), "밑이 1이 아니라는 조건을 빠뜨렸다"],
      [value(ints(a, z, (n) => n !== one)), "밑이 양수라는 조건을 빠뜨렸다"],
      ...(count
        ? ([
            [
              right.length - 1,
              "가장 큰 정수에서 가장 작은 정수를 빼고 1을 더하지 않았다",
            ],
          ] as const)
        : []),
      [
        value(ints(lo, hi, (n) => positive(n) && n !== one)),
        "진수가 0이어도 된다고 보았다",
      ],
      [
        value(ints(a, z, (n) => (positive(n) || n === e) && n !== one)),
        "밑이 0이어도 된다고 보았다",
      ],
      [value(ints(a, z, () => true)), "진수의 조건만 따졌다"],
      count
        ? [right.reduce((s, n) => s + n, 0), "개수 대신 합을 구했다"]
        : [right.length, "합 대신 개수를 구했다"],
    ],
  };
}

// ── AL-032 두 변과 끼인각 ──
function twoSidesArea(p: HighProblem): FivePatch {
  const T = fact(p, "T");
  const [x, y] = read(
    /^\$\\overline\{\\mathrm\{..\}\}=([^$]+)\$, \$\\overline\{\\mathrm\{..\}\}=([^$]+)\$/,
    p.content,
  ).map(toMono) as [Mono, Mono];
  const xy = mMul(x, y);
  const S = mTimes(mMul(xy, sinOf(T)), 1, 2);
  const bad = wrongSines(T).map(([v, name]): One => [
    mTex(mTimes(mMul(xy, v), 1, 2)),
    `${T}°의 사인값을 ${name} 잘못 썼다`,
  ]);
  return {
    branch: T < 90 ? "끼인각이 예각" : "끼인각이 둔각",
    mistakes: [
      [mTex(mTimes(S, 2)), "넓이의 공식에서 1/2을 빠뜨렸다"],
      [mTex(mTimes(xy, 1, 2)), "넓이의 공식에서 사인을 빠뜨렸다"],
      bad[0]!,
      [mTex(mTimes(S, 1, 2)), "넓이의 공식의 1/2을 두 번 곱했다"],
      bad[1]!,
    ],
  };
}

// ── AL-033 두 근이 사인 · 코사인 ──
function rootsSinCos(p: HighProblem): FivePatch {
  const a = fact(p, "a");
  if (fact(p, "form") === 1) {
    const [c, k] = [fact(p, "c"), fact(p, "k")];
    const s = Math.sign(k);
    const by = (n: number) => mTex(mono(s, n));
    return {
      branch: "일차항의 계수",
      mistakes: [
        [s * (a + 2 * c), "합의 식의 양변을 제곱할 때 우변을 제곱하지 않았다"],
        [s * a, "sinθ+cosθ의 절댓값이 1이라고 보았다"],
        [by(a * a - 2 * a * c), "합의 제곱을 1-2sinθcosθ로 썼다"],
        [by(a + 2 * c), "합의 제곱에서 우변의 분모를 제곱하지 않았다"],
        [by(a * a + a * c), "합의 제곱을 1+sinθcosθ로 썼다"],
      ],
    };
  }
  const [b, sg] = [fact(p, "b"), fact(p, "sg")];
  const s2 = q(b * b, a * a);
  const prod = qMul(qSub(s2, q(1)), q(1, 2));
  const k = qMul(prod, q(sg * a));
  return {
    branch: "상수항",
    mistakes: [
      [
        qNeg(k),
        sg > 0
          ? "합의 제곱을 1-2sinθcosθ로 썼다"
          : "두 근의 곱에서 상수항의 음의 부호를 빠뜨렸다",
      ],
      [qMul(k, q(2)), "2sinθcosθ의 값을 2로 나누지 않았다"],
      [qMul(q(sg * a), qMul(s2, q(1, 2))), "합의 제곱에서 1을 빼지 않았다"],
      [
        qMul(prod, q(sg)),
        "두 근의 곱을 이차항의 계수로 나누지 않고 상수항으로 보았다",
      ],
    ],
  };
}

const 사인코사인 = "사인법칙과 코사인법칙";
const 삼각형넓이 = "삼각형과 사각형의 넓이";
const 사이관계 = "삼각함수 사이의 관계";

export const BOOK: FiveBook = {
  "AL-007": {
    section: "호도법",
    patch: terminalSides,
    drop: {
      3: "v4와 같은 두 동경(θ와 5θ, 원점 대칭)이다. x축 대칭의 조건을 써도 합이 π로 같아 잘못 풀어도 맞는다",
      8: "v4와 같은 두 동경(θ와 5θ, 원점 대칭)이고 범위만 다르다",
    },
    extra: [102, 165],
  },
  "AL-009": { section: 사이관계, patch: otherRatio },
  "AL-014": {
    section: "로그의 성질(2)",
    patch: mixedLogs,
    shortOnly: {
      5: "v2와 풀이의 줄 · 답이 같고 밑과 약분되는 수만 다르다",
      9: "v0과 풀이의 줄 · 답이 같고 밑만 다르다",
    },
    extra: [188, 213],
  },
  "AL-015": {
    section: "로그함수의 뜻과 그래프",
    patch: shiftedInverse,
    drop: { 6: "v9와 밑 · 지수가 같아 m을 구하는 식까지 같다" },
    extra: [104],
  },
  "AL-016": {
    section: 사인코사인,
    patch: sineRule,
    // 단답형이 모두 이미 열려 있어 객관식만 내지 않는다.
    shortOnly: {
      3: "v2와 주어진 각(45°) · 구하는 변의 대각(120°)이 같은 닮은 삼각형이다",
      7: "v6과 주어진 각(45°) · 구하는 변의 대각(30°)이 같은 닮은 삼각형이다",
      8: "이미 연 v5와 주어진 각(120°) · 구하는 변의 대각(30°)이 같은 닮은 삼각형이다",
      9: "v0과 주어진 각(135°) · 구하는 변의 대각(30°)이 같은 닮은 삼각형이다",
    },
  },
  "AL-021": { section: 삼각형넓이, patch: bisector },
  "AL-023": {
    section: "호도법",
    patch: maxSector,
    drop: {
      1: "v0과 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      3: "v2와 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      4: "v2와 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      6: "v2와 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      7: "v2와 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      8: "이미 연 v5와 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
      9: "v0과 묻는 것 · 풀이가 같고 둘레의 길이만 다르다",
    },
  },
  "AL-024": {
    section: 삼각형넓이,
    target: 사인코사인,
    patch: threeSides,
    drop: { 7: "v1과 세 변이 같은 삼각형에서 같은 것을 묻는다" },
    extra: [104],
  },
  "AL-025": {
    section: "삼각함수의 뜻과 부호",
    patch: pointOnSide,
    drop: { 8: "v3의 점과 원점에 대하여 대칭인 점이고 묻는 식이 같다" },
    extra: [118],
  },
  "AL-028": { section: "로그의 뜻", patch: logDefined },
  "AL-032": {
    section: 삼각형넓이,
    patch: twoSidesArea,
    drop: { 2: "v4와 두 변 · 사인값 · 답이 모두 같다" },
    extra: [110],
  },
  "AL-033": {
    section: 사이관계,
    patch: rootsSinCos,
    drop: { 5: "v8과 부호만 다르고 셈이 같다" },
    shortOnly: {
      9: "은행에 이미 있는 교과서 문항과 이차방정식 · 묻는 것이 같다",
      10: "은행에 이미 있는 교과서 문항과 이차방정식 · 묻는 것이 같다",
    },
    extra: [114, 157, 191],
  },
  "AL-034": {
    section: 사인코사인,
    patch: sineRuleThird,
    shortOnly: {
      7: "v0과 세 각 · 묻는 변이 같고 주어진 변의 길이만 다르다",
      8: "이미 연 v2와 꼭짓점의 이름만 바뀐 닮은 삼각형이다",
    },
    extra: [103],
  },
  "AL-035": {
    section: 사인코사인,
    patch: circumcircle,
    drop: { 7: "v3과 변의 길이 · 사인값 · 답이 모두 같다" },
    extra: [108],
  },
};
