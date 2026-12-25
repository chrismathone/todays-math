import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import { numberAnswer, numberValue, poly, shown, tail } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  coprime,
  labelledSurds,
  oneValue,
  roster,
  rowsOf,
  same,
  setAnswer,
  setIs,
  surd,
  valuesAnswer,
  view,
} from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  agreesOnLine,
  holds,
  point,
  rangeAnswer,
  relationText,
  type Piece,
} from "./solutions";

const prop = typesOf("공통수학2", "집합·명제", "명제와 조건");
const mean = typesOf("공통수학2", "방정식·부등식", "절대부등식");

const ko = (s: string, t: boolean) => (t ? `\\text{${s}}` : s);
const rel = relationText;
const isPrime = (n: number) =>
  n > 1 && range(2, n).filter((d) => n % d === 0).length === 1;

// ───────────────────────── 명제와 조건 ─────────────────────────

type Condition = {
  text: (t: boolean) => string;
  has: (x: number) => boolean;
};
/** 전체집합 {1, …, n} 에서 보는 조건. 두 수 a, b 로 정한다. */
const condition = ([k, a, b]: readonly number[]): Condition => {
  switch (k) {
    case 0:
      return {
        text: (t) => `${poly([1, -a - b, a * b], t)}=0`,
        has: (x) => (x - a) * (x - b) === 0,
      };
    case 1:
      return {
        text: (t) => `${poly([1, -a - b, a * b], t)} ${rel(1, t)} 0`,
        has: (x) => (x - a) * (x - b) <= 0,
      };
    case 2:
      return {
        text: (t) => `${poly([1, -a - b, a * b], t)} ${rel(2, t)} 0`,
        has: (x) => (x - a) * (x - b) > 0,
      };
    case 3:
      return {
        text: (t) => `${poly([a, -b], t)} ${rel(3, t)} 0`,
        has: (x) => a * x >= b,
      };
    case 4:
      return {
        text: (t) => `|x - ${a}| ${rel(1, t)} ${b}`,
        has: (x) => Math.abs(x - a) <= b,
      };
    case 5:
      return {
        text: (t) => `x${ko(`는 ${a}의 약수`, t)}`,
        has: (x) => a % x === 0,
      };
    default:
      return {
        text: (t) => `x${ko(a ? "는 홀수" : "는 소수", t)}`,
        has: (x) => (a ? x % 2 === 1 : isPrime(x)),
      };
  }
};
const CONDITIONS = [
  ...rowsOf([[0], range(1, 9), range(-3, 9)], ([, a, b]) => b < a && b !== 0),
  ...rowsOf([[1, 2], range(1, 5), range(2, 9)], ([, a, b]) => b > a),
  ...rowsOf([[3], [2, 3], range(4, 20)], ([, a, b]) => b % a !== 0),
  ...rowsOf([[4], range(2, 7), range(1, 3)]),
  ...[6, 8, 10, 12, 15, 18, 20, 24].map((n) => [5, n, 0]),
  [6, 0, 0],
  [6, 1, 0],
];
const truthSet = prop(
  "h2-prop-truth-set",
  "조건의 진리집합",
  "전체집합의 원소 가운데 조건을 참이 되게 하는 것을 모두 모읍니다.",
  // n: 전체집합의 가장 큰 수, m = 1 이면 조건의 부정
  () =>
    CONDITIONS.flatMap((c) =>
      rowsOf(
        [
          [0, 1],
          [6, 8, 10],
        ],
        ([m, n]) => {
          const k = condition(c);
          const size = range(1, n).filter((x) => k.has(x) !== (m === 1)).length;
          return size > 0 && size < n && thin(m ? 2 : 1, m, n, ...c);
        },
      ).map((v) => [...v, ...c]),
    ),
  ([m, n, ...c]) => {
    const k = condition(c);
    const u = range(1, n);
    const p = m ? (t: boolean) => (t ? "\\sim p" : "~p") : () => "p";
    return view(
      `전체집합이 $U=${roster(u, true)}$일 때, 다음 조건 ${m ? `$p$에 대하여 $${p(true)}$의` : "$p$의"} 진리집합을 구하시오.`,
      (t) => `p:${t ? "\\ " : " "}${k.text(t)}`,
      () => setAnswer(u.filter((x) => k.has(x) !== (m === 1))),
      (answer) => setIs(answer, u, (x) => (m ? !k.has(x) : k.has(x))),
    );
  },
);

const inequality = (r: number, a: number, t: boolean) => `x ${rel(r, t)} ${a}`;
const spanText = (a: number, i: number, b: number, j: number, t: boolean) =>
  `${a} ${rel(i, t)} x ${rel(j, t)} ${b}`;
const OR = (t: boolean) => (t ? "\\ \\text{또는}\\ " : " 또는 ");
const AND = (t: boolean) => (t ? "\\ \\text{이고}\\ " : "이고 ");
/** x = a 또는(이고) y = b 꼴의 부정: [문자 둘, 같다/다르다, 또는/이고]. */
const equalPair = shown(
  "expression",
  ([m, a, i, b, j, k], t) => {
    const sign = (e: number) => (e ? (t ? " \\ne " : "≠") : "=");
    return `x${sign(i)}${a}${(k ? AND : OR)(t)}${m ? "y" : "x"}${sign(j)}${b}`;
  },
  (v) =>
    v.length === 6 && [v[0], v[2], v[4], v[5]].every((n) => n === 0 || n === 1),
);
const negation = prop(
  "h2-prop-negation",
  "조건의 부정",
  "＜는 ≥로, ＞는 ≤로 바꾸고, «또는»은 «이고»로, «이고»는 «또는»으로 바꿉니다.",
  () => [
    // 0: a ◦ x ◦ b · 1: x ◦ a 또는 x ◦ b · 2: x ◦ a
    ...rowsOf(
      [[0, 1], range(-5, 4), range(-3, 7), [0, 1], [0, 1]],
      ([, a, b]) => b - a > 1,
    ),
    ...rowsOf([[2], range(0, 3), nonzero(8), [0], [0]]),
    // 3: x = a 또는(이고) y = b
    ...rowsOf(
      [[3], range(-4, 5), range(-4, 5), range(0, 3), [0, 1]],
      ([, a, b, i, k]) => thin(4, a, b, i, k),
    ),
  ],
  ([m, a, b, i, j]) => {
    if (m === 3) {
      const [x, y] = [i & 1, i >> 1];
      return view(
        "다음 조건의 부정을 말하시오.",
        (t) => equalPairText([1, a, x, b, y, j], t),
        () => equalPair.write(1, a, 1 - x, b, 1 - y, 1 - j),
        (answer) => {
          const v = equalPair.read(answer);
          if (!v || v[0] !== 1) return false;
          const has = (
            [, p, s, n, w, k]: readonly number[],
            X: number,
            Y: number,
          ) => {
            const [e, f] = [(X === p) !== (s === 1), (Y === n) !== (w === 1)];
            return k ? e && f : e || f;
          };
          return range(-6, 6).every((X) =>
            range(-6, 6).every(
              (Y) => has(v, X, Y) !== has([1, a, x, b, y, j], X, Y),
            ),
          );
        },
      );
    }
    const truth = (x: number, n: number) =>
      m === 0
        ? (i ? x >= a * n : x > a * n) && (j ? x <= b * n : x < b * n)
        : m === 1
          ? (i ? x <= a * n : x < a * n) || (j ? x >= b * n : x > b * n)
          : holds(a, x - b * n);
    const out: Piece[] =
      m === 0
        ? [
            [null, false, point(a), !i],
            [point(b), !j, null, false],
          ]
        : m === 1
          ? [[point(a), !i, point(b), !j]]
          : a < 2
            ? [[point(b), a === 0, null, false]]
            : [[null, false, point(b), a === 2]];
    return view(
      "다음 조건의 부정을 말하시오.",
      (t) =>
        m === 0
          ? spanText(a, i, b, j, t)
          : m === 1
            ? `${inequality(i, a, t)}${OR(t)}${inequality(j + 2, b, t)}`
            : inequality(a, b, t),
      () => rangeAnswer(out),
      (answer) => agreesOnLine(answer, (x, n) => !truth(x, n)),
    );
  },
);
function equalPairText(v: readonly number[], t: boolean) {
  const a = equalPair.write(...v);
  return t ? a.latex : a.text;
}

/** 두 구간의 포함 — 끝 바로 안쪽까지 넣어 본다. */
type Test = (x: number) => boolean;
const E = 1e-6;
/** p 의 구간의 점(끝과 끝 바로 안쪽)이 모두 q 를 참이 되게 하는가. */
const implies = (
  [a, i, b, j]: readonly [number | null, number, number | null, number],
  has: Test,
) =>
  [
    ...(a === null ? [-1000] : i ? [a, a + E] : [a + E]),
    ...(b === null ? [1000] : j ? [b, b - E] : [b - E]),
  ].every(has);
const askK = (words: string) =>
  `실수 $x$에 대한 두 조건 $p$, $q$가 다음과 같을 때, ${words} 상수 $k$의 값의 범위를 구하시오.`;
const pq = (p: string, s: string, t: boolean) =>
  t ? `{p:\\ ${p}},\\quad\\allowbreak {q:\\ ${s}}` : `p: ${p}, q: ${s}`;
const kText = (u: number, k = 1) =>
  `${k === -1 ? "-" : k === 1 ? "" : k}k${tail(u)}`;
/** 묻는 말 셋: 참 · 충분조건 · 필요조건. 필요조건이면 p 와 q 의 자리를 바꾼다. */
const WORDS = [
  "명제 $p \\to q$가 참이 되도록 하는",
  "$p$가 $q$이기 위한 충분조건이 되도록 하는",
  "$p$가 $q$이기 위한 필요조건이 되도록 하는",
];
const placedPQ = (w: number, small: string, big: string, t: boolean) =>
  w === 2 ? pq(big, small, t) : pq(small, big, t);
const oneSided = (w: number) =>
  rowsOf(
    [[w], range(-4, 3), [2, 3, 4], range(0, 3), range(0, 3), range(-3, 3)],
    ([, a, d, i, r, u]) => thin(w ? 5 : 3, w, a, d, i, r, u),
  );
/** 작은 쪽: a ◦ x ◦ a + d (끝 i), 큰 쪽: x ◦ k + u (관계 r). */
const oneSidedView = ([w, a, d, i, r, u]: readonly number[]) => {
  const small = [a, i & 1, a + d, i >> 1] as const;
  // x ＜ k + u 이면 k + u 가 오른쪽 끝 이상, x ＞ k + u 이면 왼쪽 끝 이하
  const left = r < 2;
  const edge = (left ? a + d : a) - u;
  const inner = left ? small[3] : small[1];
  const closed = r % 2 === 1 || !inner;
  return view(
    askK(WORDS[w]),
    (t) => placedPQ(w, spanText(...small, t), `x ${rel(r, t)} ${kText(u)}`, t),
    () =>
      rangeAnswer(
        [
          left
            ? [point(edge), closed, null, false]
            : [null, false, point(edge), closed],
        ],
        "k",
      ),
    (answer) =>
      agreesOnLine(
        answer,
        (k, n) =>
          implies(small, (x) => {
            const gap = x - (k / n + u);
            return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
          }),
        { name: "k" },
      ),
  );
};
/** 두 끝에 모두 k 가 든 구간이 작은 쪽(m = 1) 또는 큰 쪽(m = 0). */
const twoSided = (w: number) =>
  rowsOf(
    [
      [w],
      [0, 1],
      range(-3, 2),
      [3, 4, 5],
      [-2, -1, 0, 1, 2],
      [1, 2],
      range(0, 3),
    ],
    ([, m, a, d, u, s, c]) => thin(w ? 6 : 4, w, m, a, d, u, s, c),
  );
const twoSidedView = ([w, m, a, d, u, s, c]: readonly number[]) => {
  const [i, j] = [c & 1, c >> 1];
  const wide = m ? d - s : d + s;
  const fixed = [a, i, a + d, i] as const;
  const moving = (k: number) => [k + u, j, k + u + wide, j] as const;
  const closed = m ? !j || !!i : !i || !!j;
  const ends = [a - u, a + d - u - wide].sort((x, y) => x - y);
  const text = (t: boolean) =>
    `${kText(u)} ${rel(j, t)} x ${rel(j, t)} ${kText(u + wide)}`;
  return view(
    askK(WORDS[w]),
    (t) => {
      const f = spanText(...fixed, t);
      return m ? placedPQ(w, text(t), f, t) : placedPQ(w, f, text(t), t);
    },
    () => rangeAnswer([[point(ends[0]), closed, point(ends[1]), closed]], "k"),
    (answer) =>
      agreesOnLine(
        answer,
        (k, n) => {
          const [small, big] = m
            ? [moving(k / n), fixed]
            : [fixed, moving(k / n)];
          return implies(small, (x) => {
            const [e, f] = [x - big[0], x - big[2]].map((g) =>
              Math.abs(g) < 1e-9 ? 0 : g,
            );
            return (big[1] ? e >= 0 : e > 0) && (big[3] ? f <= 0 : f < 0);
          });
        },
        { name: "k" },
      ),
  );
};
const tagged = (rows: readonly number[][], tag: number) =>
  rows.map((v) => [tag, ...v]);
const trueRange = prop(
  "h2-prop-true-range",
  "명제가 참이 되도록 하는 상수의 범위",
  "p의 진리집합이 q의 진리집합에 포함되도록 수직선 위에 나타냅니다.",
  () => [...tagged(oneSided(0), 0), ...tagged(twoSided(0), 1)],
  ([m, ...v]) => (m ? twoSidedView(v) : oneSidedView(v)),
);
const sufficientRange = prop(
  "h2-prop-sufficient-range",
  "충분조건 · 필요조건이 되도록 하는 상수의 범위",
  "충분조건이면 p의 진리집합이 q의 진리집합에 포함되고, 필요조건이면 그 반대입니다.",
  () => [
    ...tagged([...oneSided(1), ...oneSided(2)], 0),
    ...tagged([...twoSided(1), ...twoSided(2)], 1),
  ],
  ([m, ...v]) => (m ? twoSidedView(v) : oneSidedView(v)),
);

/** 실수 x 에 대한 두 조건의 짝. */
const themes = ([k, a, b]: readonly number[]): readonly [
  Condition,
  Condition,
] => {
  const eq = (n: number): Condition => ({
    text: () => `x=${n}`,
    has: (x) => x === n,
  });
  const sq = (t: boolean) => (t ? "x^{2}" : "x^2");
  switch (k) {
    case 0: // x = a, x² = a²
      return [
        eq(a),
        { text: (t) => `${sq(t)}=${a * a}`, has: (x) => x * x === a * a },
      ];
    case 1: // |x| = a, x² = a²
      return [
        { text: () => `|x|=${a}`, has: (x) => Math.abs(x) === a },
        { text: (t) => `${sq(t)}=${a * a}`, has: (x) => x * x === a * a },
      ];
    case 2: // x > a, x > b
      return [
        { text: (t) => inequality(2, a, t), has: (x) => x > a },
        { text: (t) => inequality(2, b, t), has: (x) => x > b },
      ];
    case 3: // |x| < a, x < b
      return [
        { text: (t) => `|x| ${rel(0, t)} ${a}`, has: (x) => Math.abs(x) < a },
        { text: (t) => inequality(0, b, t), has: (x) => x < b },
      ];
    case 4: // |x| < a, −a < x < a
      return [
        { text: (t) => `|x| ${rel(0, t)} ${a}`, has: (x) => Math.abs(x) < a },
        { text: (t) => spanText(-a, 0, a, 0, t), has: (x) => x > -a && x < a },
      ];
    case 5: // (x − a)(x − b) = 0, x = a
      return [
        {
          text: (t) => `${poly([1, -a - b, a * b], t)}=0`,
          has: (x) => (x - a) * (x - b) === 0,
        },
        eq(a),
      ];
    case 6: // x² ＜ a², x ＜ a
      return [
        {
          text: (t) => `${sq(t)} ${rel(0, t)} ${a * a}`,
          has: (x) => x * x < a * a,
        },
        { text: (t) => inequality(0, a, t), has: (x) => x < a },
      ];
    case 7: // (x − a)(x − b) ＜ 0, a ＜ x ＜ b
      return [
        {
          text: (t) => `${poly([1, -a - b, a * b], t)} ${rel(0, t)} 0`,
          has: (x) => (x - a) * (x - b) < 0,
        },
        { text: (t) => spanText(a, 0, b, 0, t), has: (x) => x > a && x < b },
      ];
    case 8: // x³ = a³, x = a — 실수에서 같다
      return [
        {
          text: (t) => `${t ? "x^{3}" : "x^3"}=${a ** 3}`,
          has: (x) => x ** 3 === a ** 3,
        },
        eq(a),
      ];
    default: // x² = ax, x = a
      return [
        {
          text: (t) => `${sq(t)}=${a === 1 ? "" : a === -1 ? "-" : a}x`,
          has: (x) => x * x === a * x,
        },
        eq(a),
      ];
  }
};
const KINDS = ["충분조건", "필요조건", "필요충분조건"];
const kindAnswer = shown(
  "expression",
  ([k], t) => ko(KINDS[k], t),
  (v) => v.length === 1 && v[0] >= 0 && v[0] <= 2,
);
const THEMES = [
  ...nonzero(7).map((a) => [0, a, 0]),
  ...range(1, 7).map((a) => [1, a, 0]),
  ...rowsOf(
    [[2], range(-3, 5), range(-3, 5)],
    ([, a, b]) => a < b && thin(3, a, b),
  ),
  ...rowsOf(
    [[3], range(1, 5), range(1, 8)],
    ([, a, b]) => b >= a && thin(2, a, b),
  ),
  ...range(1, 8).map((a) => [4, a, 0]),
  ...rowsOf(
    [[5], range(-4, 5), range(-4, 5)],
    ([, a, b]) => a !== b && a * b !== 0 && thin(4, a, b),
  ),
  ...range(1, 7).map((a) => [6, a, 0]),
  ...rowsOf(
    [[7], range(-4, 3), range(-2, 6)],
    ([, a, b]) => a < b && a + b !== 0 && thin(2, a, b),
  ),
  ...nonzero(4).map((a) => [8, a, 0]),
  ...nonzero(6).map((a) => [9, a, 0]),
];
const GRID = once(() => range(-120, 120).map((n) => n / 12));
const relationKind = (p: Condition, s: Condition) => {
  const [a, b] = [
    GRID().every((x) => !p.has(x) || s.has(x)),
    GRID().every((x) => !s.has(x) || p.has(x)),
  ];
  return a && b ? 2 : a ? 0 : b ? 1 : -1;
};
/** 만드는 쪽의 답: 짝마다 앞 조건에서 뒤 조건으로 가는 화살표를 손으로 적는다. */
const THEME_KIND = (k: number) => [0, 2, 1, 0, 2, 1, 0, 2, 2, 1][k];
const conditionKind = prop(
  "h2-prop-condition-kind",
  "충분조건 · 필요조건 · 필요충분조건",
  "두 조건의 진리집합의 포함 관계를 살핍니다.",
  () =>
    THEMES.flatMap((v) => [
      [0, ...v],
      [1, ...v],
    ]),
  ([swap, k, a, b]) => {
    const pair = themes([k, a, b]);
    const [p, s] = swap ? [pair[1], pair[0]] : pair;
    return view(
      "실수 $x$에 대한 두 조건 $p$, $q$가 다음과 같을 때, $p$는 $q$이기 위한 어떤 조건인지 말하시오.",
      (t) => pq(p.text(t), s.text(t), t),
      () => {
        const kind = THEME_KIND(k);
        return kindAnswer.write(kind === 2 ? 2 : swap ? 1 - kind : kind);
      },
      (answer) => kindAnswer.read(answer)?.[0] === relationKind(p, s),
    );
  },
);

const quantifier = prop(
  "h2-prop-quantifier-range",
  "«모든»과 «어떤»이 있는 명제",
  "«모든»이면 언제나 성립해야 하고, «어떤»이면 하나라도 있으면 됩니다.",
  // 0 모든 x² + 2ax + k ◦ 0 · 1 어떤 x² + 2ax + k ◦ 0 · 2 모든 (정의역이 유한집합) x + a ◦ k · 3 어떤
  () => [
    ...rowsOf([[0, 1], nonzero(6), [0, 1], [0]]),
    ...rowsOf(
      [[2, 3], range(-4, 4), range(0, 3), range(1, 4)],
      ([m, a, r, n]) => thin(2, m, a, r, n),
    ),
  ],
  ([m, a, r, n]) => {
    if (m < 2) {
      const some = m === 1;
      // 모든: ≥ 0 이면 k ≥ a², ＞ 0 이면 k ＞ a². 어떤: ＜ 0 이면 k ＜ a², ≤ 0 이면 k ≤ a².
      const relation = some ? r : r + 2;
      return view(
        `${some ? "어떤" : "모든"} 실수 $x$에 대하여 다음 부등식이 성립할 때, 상수 $k$의 값의 범위를 구하시오.`,
        (t) => `${poly([1, 2 * a, 0], t)} + k ${rel(relation, t)} 0`,
        () =>
          rangeAnswer(
            [
              some
                ? [null, false, point(a * a), r === 1]
                : [point(a * a), r === 1, null, false],
            ],
            "k",
          ),
        (answer) =>
          agreesOnLine(
            answer,
            (k, s) => {
              const f = GRID().map((x) =>
                holds(relation, x * x + 2 * a * x + k / s),
              );
              return some ? f.some(Boolean) : f.every(Boolean);
            },
            { name: "k" },
          ),
      );
    }
    const U = [-n, 0, 1, n + 1];
    const some = m === 3;
    const f = U.map((x) => 2 * x + a);
    const [low, high] = [Math.min(...f), Math.max(...f)];
    // 2x + a ◦ k
    const edge = some === r < 2 ? low : high;
    return view(
      `집합 $${roster(U, true)}$의 ${some ? "어떤" : "모든"} 원소 $x$에 대하여 다음 부등식이 성립할 때, 상수 $k$의 값의 범위를 구하시오.`,
      (t) => `${poly([2, a], t)} ${rel(r, t)} k`,
      () =>
        rangeAnswer(
          [
            r < 2
              ? [point(edge), r === 1, null, false]
              : [null, false, point(edge), r === 3],
          ],
          "k",
        ),
      (answer) =>
        agreesOnLine(
          answer,
          (k, s) => {
            const v = U.map((x) => holds(r, (2 * x + a) * s - k));
            return some ? v.some(Boolean) : v.every(Boolean);
          },
          { name: "k" },
        ),
    );
  },
);

const NE = (t: boolean) => (t ? " \\ne " : "≠");
const contrapositive = prop(
  "h2-prop-contrapositive",
  "대우를 이용하여 상수 구하기",
  "대우로 바꾸어, 결론의 부정에서 가정의 부정이 나오도록 하는 값을 구합니다.",
  () => [
    // 0: x² + ax + c ≠ 0 이면 x ≠ b 이다 → b² + ab + c = 0
    ...rowsOf(
      [[0], nonzero(5), nonzero(12)],
      ([, b, c]) => (b * b + c) % b === 0 && b * b + c !== 0,
    ),
    // 1: x + y ＞ c 이면 x ＞ k 또는 y ＞ b 이다 → k 의 최댓값 c − b
    ...rowsOf([[1, 2], range(-4, 5), range(-3, 10)], ([m, b, c]) =>
      thin(2, m, b, c),
    ),
  ],
  ([m, b, c]) =>
    m
      ? view(
          `실수 $x$, $y$에 대하여 다음 명제가 참이 되도록 하는 실수 $k$의 ${m === 1 ? "최댓값" : "최솟값"}을 구하시오.`,
          (t) => {
            const r = m === 1 ? 2 : 0;
            return `x+y ${rel(r, t)} ${c}${ko("이면 ", t)}x ${rel(r, t)} k${OR(t)}y ${rel(r, t)} ${b}${ko("이다.", t)}`;
          },
          () => numberAnswer(c - b),
          // 대우: x ≤ k 이고 y ≤ b 이면 x + y ≤ c (m = 2 는 부등호가 반대)
          (answer) => {
            const k = numberValue(answer);
            const s = m === 1 ? 1 : -1;
            const works = (n: number) =>
              range(0, 8).every((i) =>
                range(0, 8).every((j) => s * (n - s * i + b - s * j - c) <= 0),
              );
            return works(k) && !works(k + s * 0.25);
          },
        )
      : view(
          "실수 $x$에 대하여 다음 명제가 참이 되도록 하는 상수 $a$의 값을 구하시오.",
          (t) =>
            `${t ? "x^{2}" : "x^2"} + ax${tail(c)}${NE(t)}0${ko("이면 ", t)}x${NE(t)}${b}${ko("이다.", t)}`,
          () => numberAnswer(-(b * b + c), b),
          (answer) => same(b * b + numberValue(answer) * b + c, 0),
        ),
);

// ───────────────────────── 절대부등식 ─────────────────────────

/** 열린 구간에서 골이 하나인 함수의 최솟값. */
function lowest(f: (x: number) => number, low: number, high: number) {
  let [a, b] = [low, high];
  for (let i = 0; i < 200; i++) {
    const [m, n] = [a + (b - a) / 3, b - (b - a) / 3];
    if (f(m) < f(n)) b = n;
    else a = m;
  }
  return f((a + b) / 2);
}
const nearTo = (answer: ArithmeticV2Answer, x: number) =>
  oneValue(answer, x) ||
  (oneValue(answer, Math.round(x * 1e6) / 1e6) &&
    same(x, Math.round(x * 1e6) / 1e6, 1e-6));
const term = (k: number, x: string) => `${k === 1 ? "" : k}${x}`;
const over = (top: string | number, bottom: string, t: boolean) =>
  t
    ? `\\frac{${top}}{${bottom}}`
    : `${typeof top === "string" && /[ +]/.test(top) ? `(${top})` : top}/${/[ +-]/.test(bottom) ? `(${bottom})` : bottom}`;
const positive = (...names: string[]) =>
  names.map((n) => `$${n} \\gt 0$`).join(", ");

const reciprocal = mean(
  "h2-mean-reciprocal",
  "산술평균과 기하평균의 관계 — 역수가 있는 식",
  "두 양수의 합은 그 곱의 양의 제곱근의 2배보다 작지 않습니다.",
  // ax + b/x, 또는 a·x/y + b·y/x (m = 1)
  () =>
    rowsOf([[0, 1], range(1, 9), range(1, 36)], ([m, a, b]) => {
      const n = Math.sqrt(a * b);
      return (
        b > 1 &&
        a !== b &&
        (Number.isInteger(n) ? true : thin(m ? 40 : 14, m, a, b)) &&
        (!m || b <= 16)
      );
    }),
  ([m, a, b]) =>
    view(
      `${m ? positive("x", "y") : positive("x")}일 때, 다음 식의 최솟값을 구하시오.`,
      (t) =>
        m
          ? `${over(term(a, "x"), "y", t)} + ${over(term(b, "y"), "x", t)}`
          : `${term(a, "x")} + ${over(b, "x", t)}`,
      () => valuesAnswer(surd(0, 2, a * b, 1)),
      (answer) =>
        nearTo(
          answer,
          lowest((x) => a * x + b / x, 1e-3, 60),
        ),
    ),
);
const shifted = mean(
  "h2-mean-shifted",
  "산술평균과 기하평균의 관계 — 식을 고쳐 쓰기",
  "분모와 같은 식이 나타나도록 더하고 뺀 다음 최솟값을 구합니다.",
  () => [
    // 0: ax + b/(x − p), x ＞ p
    ...rowsOf(
      [[0], [1, 2, 3, 4], range(1, 25), nonzero(5)],
      ([, a, b, p]) => Number.isInteger(Math.sqrt(a * b)) && thin(1, a, b, p),
    ),
    // 1: (x² + ux + v)/(x − p) = (x − p) + b/(x − p) + a
    ...rowsOf([[1], range(-4, 6), [1, 4, 9, 16], nonzero(3)], ([, a, b, p]) =>
      thin(1, a, b, p),
    ),
  ],
  ([m, a, b, p]) => {
    const bottom = `x ${p < 0 ? "+" : "-"} ${Math.abs(p)}`;
    // (x − p)² + a(x − p) + b
    const top = [1, a - 2 * p, p * p - a * p + b];
    return view(
      `$x \\gt ${p}$일 때, 다음 식의 최솟값을 구하시오.`,
      (t) =>
        m
          ? over(poly(top, t), bottom, t)
          : `${term(a, "x")} + ${over(b, bottom, t)}`,
      () =>
        valuesAnswer([(m ? a : a * p) + 2 * Math.sqrt(m ? b : a * b), 0, 1, 1]),
      (answer) =>
        nearTo(
          answer,
          lowest(
            (x) =>
              m ? (x * x + top[1] * x + top[2]) / (x - p) : a * x + b / (x - p),
            p + 1e-3,
            p + 60,
          ),
        ),
    );
  },
);
const productForm = mean(
  "h2-mean-product",
  "산술평균과 기하평균의 관계 — 두 식의 곱",
  "먼저 전개한 다음, 곱이 일정한 두 항에 산술평균과 기하평균의 관계를 씁니다.",
  // (ax + b/y)(cy + d/x) = ac·xy + bd/(xy) + ad + bc · m = 1: (ax + by)(c/x + d/y) = ac + bd + ad·x/y + bc·y/x
  () =>
    rowsOf(
      [[0, 1], range(1, 5), range(1, 9), range(1, 5), range(1, 9)],
      ([m, a, b, c, d]) =>
        Number.isInteger(Math.sqrt(a * b * c * d)) &&
        !(a === 1 && b === 1 && c === 1 && d === 1) &&
        thin(3, m, a, b, c, d),
    ),
  ([m, a, b, c, d]) =>
    view(
      `${positive("x", "y")}일 때, 다음 식의 최솟값을 구하시오.`,
      (t) => {
        const [l, r] = t ? ["\\left(", "\\right)"] : ["(", ")"];
        return m
          ? `(${term(a, "x")} + ${term(b, "y")})${l}${over(c, "x", t)} + ${over(d, "y", t)}${r}`
          : `${l}${term(a, "x")} + ${over(b, "y", t)}${r}${l}${term(c, "y")} + ${over(d, "x", t)}${r}`;
      },
      () =>
        valuesAnswer([
          (m ? a * c + b * d : a * d + b * c) + 2 * Math.sqrt(a * b * c * d),
          0,
          1,
          1,
        ]),
      // y = 1 로 두어도 값은 비(또는 곱)만으로 정해진다.
      (answer) =>
        nearTo(
          answer,
          lowest(
            (x) => (m ? (a * x + b) * (c / x + d) : (a * x + b) * (c + d / x)),
            1e-3,
            200,
          ),
        ),
    ),
);
const sumText = (a: number, b: number) => `${term(a, "x")} + ${term(b, "y")}`;
const fixedSum = mean(
  "h2-mean-fixed-sum",
  "합이 일정할 때 곱의 최댓값",
  "두 항의 합이 일정하면 두 항이 같을 때 곱이 가장 큽니다.",
  () =>
    rowsOf(
      [range(1, 6), range(1, 6), range(2, 24)],
      ([a, b, c]) =>
        coprime(a, b, c) &&
        ((c * c) % (4 * a * b) === 0 ||
          (thin(24, a, b, c) && (c * c) % (a * b) === 0)),
    ),
  ([a, b, c]) =>
    view(
      `${positive("x", "y")}이고 다음이 성립할 때, $xy$의 최댓값을 구하시오.`,
      () => `${sumText(a, b)}=${c}`,
      () => numberAnswer(c * c, 4 * a * b),
      (answer) =>
        same(
          numberValue(answer),
          -lowest((x) => (-x * (c - a * x)) / b, 0, c / a),
          1e-6,
        ),
    ),
);
const fixedProduct = mean(
  "h2-mean-fixed-product",
  "곱이 일정할 때 합의 최솟값",
  "두 항의 곱이 일정하면 두 항이 같을 때 합이 가장 작습니다.",
  () =>
    rowsOf([range(1, 6), range(1, 6), range(1, 30)], ([a, b, c]) =>
      Number.isInteger(Math.sqrt(a * b * c)) ? true : thin(24, a, b, c),
    ),
  ([a, b, c]) =>
    view(
      `${positive("x", "y")}이고 다음이 성립할 때, $${sumText(a, b)}$의 최솟값을 구하시오.`,
      () => `xy=${c}`,
      () => valuesAnswer(surd(0, 2, a * b * c, 1)),
      (answer) =>
        nearTo(
          answer,
          lowest((x) => a * x + (b * c) / x, 1e-3, 200),
        ),
    ),
);
const reciprocalSum = mean(
  "h2-mean-reciprocal-sum",
  "합이 일정할 때 역수의 합의 최솟값",
  "구하는 식에 일정한 합을 곱하여 전개하고, 산술평균과 기하평균의 관계를 이용합니다.",
  // x + y = c (또는 px + sy = c), a/x + b/y
  () =>
    rowsOf(
      [[1, 2, 3], [1, 2], [1, 4, 9, 2, 8], [1, 4, 9, 2, 3], range(1, 10)],
      ([p, s, a, b, c]) =>
        coprime(p, s) &&
        Number.isInteger(Math.sqrt(a * b * p * s)) &&
        thin(2, p, s, a, b, c),
    ),
  ([p, s, a, b, c]) =>
    view(
      `${positive("x", "y")}이고 다음이 성립할 때, $${over(a, "x", true)} + ${over(b, "y", true)}$의 최솟값을 구하시오.`,
      () => `${sumText(p, s)}=${c}`,
      () => numberAnswer(a * p + b * s + 2 * Math.sqrt(a * b * p * s), c),
      (answer) =>
        same(
          numberValue(answer),
          lowest((x) => a / x + (b * s) / (c - p * x), 1e-6, c / p - 1e-6),
          1e-6,
        ),
    ),
);

const EXTREMA = labelledSurds("최댓값", "최솟값");
const signed = (a: number, b: number) =>
  `${term(a, "x")} ${b < 0 ? "-" : "+"} ${term(Math.abs(b), "y")}`;
const cauchy = mean(
  "h2-cauchy-linear",
  "코시-슈바르츠의 부등식 — 일차식의 최대와 최소",
  "(a²+b²)(x²+y²)≥(ax+by)²에서 ax+by의 범위를 구합니다.",
  () =>
    rowsOf([range(1, 5), nonzero(5), range(1, 30)], ([a, b, c]) => {
      if (!coprime(a, b) || (a === 1 && Math.abs(b) === 1 && c < 2))
        return false;
      const w = c * (a * a + b * b);
      return Number.isInteger(Math.sqrt(w)) || (w <= 150 && thin(4, a, b, c));
    }),
  ([a, b, c]) =>
    view(
      `실수 $x$, $y$에 대하여 다음이 성립할 때, $${signed(a, b)}$의 최댓값과 최솟값을 구하시오.`,
      (t) => (t ? `x^{2} + y^{2}=${c}` : `x^2 + y^2=${c}`),
      () => {
        const w = c * (a * a + b * b);
        return EXTREMA.write(surd(0, 1, w, 1), surd(0, -1, w, 1));
      },
      // 원 위를 한 바퀴 돌며 값을 잰다.
      (answer) => {
        const v = EXTREMA.read(answer);
        const f = range(0, 7199).map(
          (n) =>
            Math.sqrt(c) *
            (a * Math.cos((n * Math.PI) / 3600) +
              b * Math.sin((n * Math.PI) / 3600)),
        );
        return (
          v !== null &&
          same(v[0], Math.max(...f), 1e-6) &&
          same(v[1], Math.min(...f), 1e-6)
        );
      },
    ),
);
const cauchyReverse = mean(
  "h2-cauchy-square-sum",
  "코시-슈바르츠의 부등식 — 제곱의 합의 최솟값",
  "(a²+b²)(x²+y²)≥(ax+by)²에서 x²+y²의 최솟값을 구합니다.",
  () =>
    rowsOf([range(1, 5), nonzero(5), range(1, 30)], ([a, b, c]) => {
      const n = a * a + b * b;
      return (
        coprime(a, b, c) && n > 2 && ((c * c) % n === 0 || thin(60, a, b, c))
      );
    }),
  ([a, b, c]) =>
    view(
      "실수 $x$, $y$에 대하여 다음이 성립할 때, $x^{2}+y^{2}$의 최솟값을 구하시오.",
      () => `${signed(a, b)}=${c}`,
      () => numberAnswer(c * c, a * a + b * b),
      (answer) =>
        same(
          numberValue(answer),
          lowest((x) => x * x + ((c - a * x) / b) ** 2, -60, 60),
          1e-6,
        ),
    ),
);

export const HIGH_PROPOSITION_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  truthSet,
  negation,
  trueRange,
  conditionKind,
  sufficientRange,
  quantifier,
  contrapositive,
  reciprocal,
  shifted,
  productForm,
  fixedSum,
  fixedProduct,
  reciprocalSum,
  cauchy,
  cauchyReverse,
];
