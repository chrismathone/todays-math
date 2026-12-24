/**
 * HC10402 행렬의 덧셈, 뺄셈과 실수배 — 기본 · 응용.
 *
 * 같은 크기의 두 행렬의 덧셈과 뺄셈, 실수배, 그 성질과 행렬의 등식만 쓴다. 행렬의 곱셈은 쓰지 않는다.
 */
import {
  coef,
  E,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  put,
  rat,
  res,
  same,
  scale,
  solve,
  type Sum,
  times,
  trySolve,
  val,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  chain,
  entryEqs,
  entrywise,
  ints,
  readM,
  readTable,
  showM,
  solveMats,
} from "./check";
import {
  add,
  boxed,
  comboT,
  each,
  frT,
  kx,
  linT,
  mat,
  plugT,
  row,
  sgn,
  sub,
  sumT,
  table,
  wrongMats,
  wrongs,
  type M,
} from "./kit";
import { EQUAL, LINEAR, MATRIX, SYSTEM, TABLE } from "./names";

/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────── */

/** 유리수인 식의 값 */
export const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
/** 분수일 수 있는 수를 식의 값으로 */
export function exact(v: number): Sum {
  for (let d = 1; d <= 1000; d++) {
    const k = Math.round(v * d);
    if (Math.abs(k / d - v) < 1e-9) return n(k, d);
  }
  throw Error(`분수로 나타낼 수 없습니다. ${v}`);
}
/** `k`배 한 행렬. 앞에 오지 않으면 부호를 붙여 빼는 꼴로 쓴다. */
export const scaledT = (terms: readonly (readonly [number, M])[]) =>
  terms
    .map(([k, m], i) =>
      i === 0
        ? mat(kx(k, m))
        : `${k < 0 ? "-" : "+"}${mat(kx(Math.abs(k), m))}`,
    )
    .join("");
/** 행렬들의 일차결합 */
export const combine = (terms: readonly (readonly [number, M])[]) =>
  terms.reduce<number[][]>(
    (s, [k, m]) => add(s, kx(k, m)),
    terms[0][1].map((r) => r.map(() => 0)),
  );
/** 문자가 든 성분의 식을 문자 차례대로 정리한 글. 계수는 정수여야 한다. */
export function linOf(s: Sum, letters: readonly string[]) {
  const c = num(letters.reduce((v, L) => put(v, L, 0), s));
  const terms = letters
    .map((L) => [num(coef(s, L, 1)), L] as [number, string])
    .filter(([k]) => k !== 0);
  need(
    terms.every(([k]) => Number.isInteger(k)) &&
      letters.every((L) => num(coef(coef(s, L, 1), L, 1)) === 0),
    "정수 계수의 일차식이 아닙니다.",
  );
  return terms.length ? comboT(terms) + (c ? sgn(c) : "") : `${c}`;
}
/** 문자가 든 행렬의 일차결합을 성분마다 정리한 식 */
export const symbolic = (
  terms: readonly (readonly [
    number,
    readonly (readonly (string | number)[])[],
  ])[],
): Sum[][] =>
  terms[0][1].map((r, i) =>
    r.map((_, j) =>
      terms.reduce<Sum>(
        (s, [k, m]) => plus(s, scale(E(`${m[i][j]}`), k)),
        E("0"),
      ),
    ),
  );
/** 발문의 `$@$` 자리에 넣는 성분의 자리 */
const pt = (i: number, j: number) => `(${i}, ${j})`;
/** 풀이의 글에 쓰는 성분의 자리 */
const place = (i: number, j: number) => `$${pt(i, j)}$`;
const readPlace = (t: string) => {
  const m = /^\((\d), (\d)\)$/.exec(t.trim());
  need(!!m, "성분의 자리를 읽을 수 없습니다.");
  return [Number(m![1]) - 1, Number(m![2]) - 1] as const;
};

export const m02a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "combination-of-two",
    format: "객관식",
    difficulty: "기본",
    title: "두 행렬의 실수배의 합과 차",
    ability: "calculation",
    plan: "각 행렬의 모든 성분에 수를 곱한 뒤 같은 자리의 성분끼리 더하거나 뺀다.",
    why: "실수배와 덧셈, 뺄셈의 정의를 한 번씩 쓰면 된다.",
    concepts: [1, 3],
    pre: [MATRIX],
    prompt: `두 행렬 $A=@$, $B=@$의 실수배를 더하고 빼어 만든 행렬 $@$와 같은 것은?`,
    args: [
      [
        [
          [1, -2],
          [3, 0],
        ],
        [
          [2, 1],
          [-1, 4],
        ],
        2,
        -3,
      ],
      [
        [
          [-1, 4],
          [2, -3],
        ],
        [
          [3, -2],
          [0, 1],
        ],
        -2,
        3,
      ],
      [
        [
          [2, 0],
          [-3, 1],
        ],
        [
          [-1, 2],
          [4, -2],
        ],
        3,
        -2,
      ],
      [
        [
          [0, 3],
          [-2, 5],
        ],
        [
          [2, -1],
          [1, -3],
        ],
        -1,
        -2,
      ],
      [
        [
          [3, -1],
          [1, 2],
        ],
        [
          [-2, 3],
          [-4, 0],
        ],
        4,
        -1,
      ],
    ] as [A: M, B: M, p: number, q: number][],
    make(A: M, B: M, p: number, q: number) {
      const R = combine([
        [p, A],
        [q, B],
      ]);
      const expr = comboT([
        [p, "A"],
        [q, "B"],
      ]);
      const flip = comboT([
        [p, "A"],
        [-q, "B"],
      ]);
      return {
        branch: p < 0 ? "앞의 계수가 음수" : "앞의 계수가 양수",
        slots: [mat(A), mat(B), expr],
        answer: `$${mat(R)}$`,
        steps: [
          `행렬의 실수배는 모든 성분에 그 수를 곱하고, 같은 크기의 두 행렬의 덧셈과 뺄셈은 같은 자리의 성분끼리 계산한다.`,
          `$${expr}=${scaledT([
            [p, A],
            [q, B],
          ])}$이다.`,
          `같은 자리의 성분끼리 계산하면 $${expr}=${mat(R)}$이다.`,
        ],
        wrong: wrongMats(R, [
          [
            combine([
              [p, A],
              [-q, B],
            ]),
            `$${expr}$ 대신 $${flip}$를 계산하여 $B$ 앞의 부호를 반대로 하였다.`,
          ],
          [
            combine([
              [q, A],
              [p, B],
            ]),
            "두 행렬에 곱할 수를 서로 바꾸었다.",
          ],
          [
            each(A, (a, i, j) =>
              q < 0 && B[i][j] < 0 ? p * a + q * -B[i][j] : p * a + q * B[i][j],
            ),
            `$B$의 음수인 성분에 $${q}$를 곱할 때 음수끼리의 곱을 음수로 계산했다.`,
          ],
          ...(Math.abs(p) === 1
            ? []
            : ([
                [
                  combine([
                    [Math.sign(p), A],
                    [q, B],
                  ]),
                  `$A$의 성분에 $${Math.abs(p)}$를 곱하지 않았다.`,
                ],
              ] as const)),
          ...(Math.abs(q) === 1
            ? []
            : ([
                [
                  combine([
                    [p, A],
                    [Math.sign(q), B],
                  ]),
                  `$B$의 성분에 $${Math.abs(q)}$를 곱하지 않았다.`,
                ],
              ] as const)),
          [
            each(A, (a, i, j) =>
              i === 0 ? p * a + q * B[i][j] : a + B[i][j] * Math.sign(q),
            ),
            "실수배를 제$1$행의 성분에만 하였다.",
          ],
        ]),
      };
    },
    check([a, b, expr]) {
      const R = entrywise(expr, { A: readM(a), B: readM(b) });
      return res(showM(ints(R)));
    },
  }),
  spec({
    key: "equation-entry-sum",
    format: "객관식",
    difficulty: "기본",
    title: "행렬의 등식을 만족시키는 행렬의 성분의 합",
    ability: "calculation",
    plan: "모르는 행렬이 든 항을 한쪽으로, 나머지 항을 다른 쪽으로 옮겨 정리한 뒤 계수로 나눈다.",
    why: "일차방정식을 풀듯이 항을 옮기고 실수배를 한 번 하면 된다.",
    concepts: [3, 4],
    pre: [LINEAR, MATRIX],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 등식 $@=@$를 만족시키는 행렬 $X$의 모든 성분의 합은?`,
    args: [
      [
        [
          [-4, -1],
          [0, -4],
        ],
        [
          [-2, 6],
          [-2, -4],
        ],
        2,
        -1,
        1,
        3,
        0,
      ],
      [
        [
          [2, -1],
          [-3, 1],
        ],
        [
          [6, 0],
          [3, 2],
        ],
        4,
        1,
        3,
        -2,
        1,
      ],
      [
        [
          [2, 2],
          [0, -2],
        ],
        [
          [2, 2],
          [5, 5],
        ],
        3,
        -1,
        1,
        -2,
        2,
      ],
      [
        [
          [-4, -2],
          [3, -3],
        ],
        [
          [-4, 4],
          [3, 1],
        ],
        3,
        2,
        1,
        2,
        3,
      ],
      [
        [
          [-3, -2],
          [0, -1],
        ],
        [
          [0, 5],
          [2, 1],
        ],
        2,
        1,
        1,
        3,
        4,
      ],
    ] as [
      A: M,
      B: M,
      p: number,
      sa: number,
      q: number,
      r: number,
      under: number,
    ][],
    make(
      A: M,
      B: M,
      p: number,
      sa: number,
      q: number,
      r: number,
      under: number,
    ) {
      const d = p - q;
      need(d > 0, "X의 계수가 양수가 아닙니다.");
      const rest = combine([
        [r, B],
        [-sa, A],
      ]);
      const X = rest.map((row) => row.map((v) => v / d));
      need(X.flat().every(Number.isInteger), "X의 성분이 정수가 아닙니다.");
      const [left, right] = [
        comboT([
          [p, "X"],
          [sa, "A"],
        ]),
        comboT([
          [q, "X"],
          [r, "B"],
        ]),
      ];
      const S = X.flat().reduce((s, v) => s + v, 0);
      const [sA, sB] = [A, B].map((m) => m.flat().reduce((s, v) => s + v, 0));
      const restT = comboT([
        [-sa, "A"],
        [r, "B"],
      ]);
      const dX = comboT([[d, "X"]]);
      return {
        branch: d === 1 ? "X의 계수가 1" : "X의 계수로 나눔",
        slots: [mat(A), mat(B), left, right],
        answer: `$${S}$`,
        steps: [
          `$X$가 든 항을 좌변으로, 나머지 항을 우변으로 옮기면 $${dX}=${restT}$이다.`,
          `$${restT}=${scaledT([
            [-sa, A],
            [r, B],
          ])}=${mat(rest)}$이다.`,
          ...(d === 1
            ? []
            : [`양변에 $\\frac{1}{${d}}$을 곱하면 $X=${mat(X)}$이다.`]),
          `따라서 $X$의 모든 성분의 합은 $${sumT(X.flat())}=${S}$이다.`,
        ],
        wrong: wrongs(
          S,
          [
            [
              (r * sB + sa * sA) / d,
              "$A$를 우변으로 옮길 때 부호를 바꾸지 않았다.",
            ],
            [
              (r * sB - sa * sA) / (p + q),
              `$${comboT([[q, "X"]])}$를 좌변으로 옮길 때 부호를 바꾸지 않아 $X$의 계수를 $${p + q}$로 놓았다.`,
            ],
            ...(d === 1
              ? []
              : ([
                  [
                    r * sB - sa * sA,
                    `양변을 $X$의 계수 $${d}$로 나누지 않았다.`,
                  ],
                ] as const)),
            ...(Math.abs(r) === 1
              ? []
              : ([
                  [
                    (Math.sign(r) * sB - sa * sA) / d,
                    `$B$에 $${Math.abs(r)}$를 곱하지 않았다.`,
                  ],
                ] as const)),
            [
              -S,
              `$X$가 든 항을 우변으로 모아 $${comboT([
                [sa, "A"],
                [-r, "B"],
              ])}=${comboT([[-d, "X"]])}$를 얻고도 음의 부호를 빠뜨려 $${comboT([[d, "X"]])}=${comboT(
                [
                  [sa, "A"],
                  [-r, "B"],
                ],
              )}$로 놓았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, left, right]) {
      const { X } = solveMats(
        [`${left}=${right}`],
        { A: readM(a), B: readM(b) },
        ["X"],
      );
      const S = ints(X)
        .flat()
        .reduce((s, v) => s + v, 0);
      return res(S, [eq("", S)]);
    },
  }),
  spec({
    key: "formula-combination-sum",
    format: "단답형",
    difficulty: "기본",
    title: "식으로 정한 두 행렬의 실수배의 합",
    ability: "calculation",
    plan: "두 행렬의 (i, j) 성분의 식을 실수배하여 더한 식을 먼저 정리한 뒤 i, j에 수를 넣는다.",
    why: "성분의 식을 정리하고 수를 넣어 모두 더하면 된다.",
    concepts: [1, 3],
    pre: [MATRIX, "h1-04-01-c2", "m1-03-06-c5"],
    prompt: `$@\\times @$ 행렬 $A$, $B$의 $(i, j)$ 성분을 각각 $a_{ij}$, $b_{ij}$라 하자. $a_{ij}=@$, $b_{ij}=@$일 때, 행렬 $@$의 모든 성분의 합을 구하시오.`,
    args: [
      [2, 2, "i+2j", "i-j", 2, -3, "-i+7j"],
      [2, 3, "ij+i", "ij-j", 1, -1, "i+j"],
      [3, 2, "2i-j", "i+j", -1, 2, "3j"],
      [2, 3, "i^2-j", "j-2i", 3, 1, "3i^2-2i-2j"],
      [3, 2, "3i-ij", "ij+j", 1, 1, "3i+j"],
    ] as [
      m: number,
      n: number,
      f: string,
      g: string,
      p: number,
      q: number,
      merged: string,
    ][],
    make(
      m: number,
      n: number,
      f: string,
      g: string,
      p: number,
      q: number,
      merged: string,
    ) {
      const s = plus(scale(E(f), p), scale(E(g), q));
      need(same(s, E(merged)), "정리한 식이 다릅니다.");
      const at = (i: number, j: number) => num(put(put(s, "i", i), "j", j));
      const R = Array.from({ length: m }, (_, i) =>
        Array.from({ length: n }, (_, j) => at(i + 1, j + 1)),
      );
      const v = R.flat().reduce((a, b) => a + b, 0);
      const expr = comboT([
        [p, "A"],
        [q, "B"],
      ]);
      const times = (k: number, t: string, head: boolean) =>
        `${head ? (k === 1 ? "" : k === -1 ? "-" : k) : k === 1 ? "+" : k === -1 ? "-" : sgn(k)}(${t})`;
      const both = `${times(p, f, true)}${times(q, g, false)}`;
      const nameT = comboT([
        [p, "a_{ij}"],
        [q, "b_{ij}"],
      ]);
      return {
        branch: /ij|\^/.test(merged)
          ? "정리한 식에 차수가 2인 항이 남음"
          : "정리한 식이 일차식",
        slots: [m, n, f, g, expr],
        answer: `$${v}$`,
        steps: [
          `행렬 $${expr}$의 $(i, j)$ 성분은 $${nameT}=${both}=${merged}$이다.`,
          `$i=1, 2${m === 3 ? ", 3" : ""}$, $j=1, 2${n === 3 ? ", 3" : ""}$을 넣으면 $${expr}=${mat(R)}$이다.`,
          `따라서 모든 성분의 합은 $${sumT(R.flat())}=${v}$이다.`,
        ],
      };
    },
    check([m, n, f, g, expr]) {
      const [r, c] = [int(m), int(n)];
      need(
        r >= 2 && r <= 3 && c >= 2 && c <= 3,
        "행렬의 크기가 알맞지 않습니다.",
      );
      const e = E(expr);
      const s = plus(
        scale(E(f), num(coef(e, "A", 1))),
        scale(E(g), num(coef(e, "B", 1))),
      );
      const all = Array.from({ length: r }, (_, i) =>
        Array.from({ length: c }, (_, j) =>
          int(put(put(s, "i", i + 1), "j", j + 1)),
        ),
      ).flat();
      return res(
        all.reduce((a, b) => a + b, 0),
        [eq("", s)],
      );
    },
  }),
  spec({
    key: "scalars-combination",
    format: "단답형",
    difficulty: "기본",
    title: "두 행렬의 실수배의 합으로 나타낸 행렬",
    ability: "calculation",
    plan: "xA+yB를 성분으로 나타내어 주어진 행렬과 같은 자리의 성분을 비교하고, 두 등식을 연립한다.",
    why: "성분을 비교한 등식 가운데 둘을 골라 연립하면 된다.",
    concepts: [2, 4],
    pre: [SYSTEM, EQUAL],
    prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 $xA+yB=C$일 때, 실수 $x$, $y$에 대하여 $@$의 값을 구하시오.`,
    args: [
      [
        [
          [1, 2],
          [0, -1],
        ],
        [
          [2, -1],
          [1, 3],
        ],
        3,
        -2,
        "x+y",
      ],
      [
        [
          [2, 1],
          [-1, 3],
        ],
        [
          [1, -2],
          [2, 1],
        ],
        -1,
        4,
        "xy",
      ],
      [
        [
          [3, -1],
          [2, 0],
        ],
        [
          [-1, 2],
          [1, 2],
        ],
        2,
        5,
        "x-y",
      ],
      [
        [
          [1, -3],
          [2, 1],
        ],
        [
          [2, 1],
          [-1, 0],
        ],
        -3,
        -2,
        "2x+y",
      ],
      [
        [
          [2, 3],
          [1, -2],
        ],
        [
          [-1, 1],
          [0, 2],
        ],
        4,
        -3,
        "x-2y",
      ],
    ] as [A: M, B: M, x: number, y: number, ask: string][],
    make(A: M, B: M, x: number, y: number, ask: string) {
      const C = combine([
        [x, A],
        [y, B],
      ]);
      const cells = A.flatMap((r, i) =>
        r.map((a, j) => [a, B[i][j], C[i][j]] as const),
      );
      need(
        cells.every(([a, b]) => a || b),
        "두 문자가 다 없는 성분이 있습니다.",
      );
      const eqs = cells.map(([a, b, c]) => `${linT([a, b, 0], "x", "y")}=${c}`);
      // 문자가 하나뿐인 등식이 있으면 그것과, 없으면 첫 등식과 연립한다.
      const single = cells.findIndex(([a, b]) => !a || !b);
      const first = single >= 0 ? single : 0;
      const second = cells.findIndex(
        ([a, b], k) =>
          k !== first && a * cells[first][1] - b * cells[first][0] !== 0,
      );
      const v = num(put(put(E(ask), "x", x), "y", y));
      return {
        branch:
          single >= 0
            ? "문자가 하나뿐인 성분이 있음"
            : "모든 성분에 두 문자가 있음",
        slots: [mat(A), mat(B), mat(C), ask],
        answer: `$${v}$`,
        steps: [
          `$xA+yB=${mat(A.map((r, i) => r.map((a, j) => linT([a, B[i][j], 0], "x", "y"))))}$이다.`,
          `이 행렬이 $C$와 같으므로 같은 자리의 성분을 비교하면 $${eqs.join("$, $")}$이다.`,
          single >= 0
            ? (() => {
                const [L, O] = cells[first][0] ? ["x", "y"] : ["y", "x"];
                const [lv, ov] = L === "x" ? [x, y] : [y, x];
                const lead =
                  eqs[first] === `${L}=${lv}`
                    ? `$${eqs[first]}$이고`
                    : `$${eqs[first]}$에서 $${L}=${lv}$이고`;
                return `${lead}, 이를 $${eqs[second]}$에 넣으면 $${O}=${ov}$이다. 이 값은 나머지 등식도 만족시킨다.`;
              })()
            : `$${eqs[first]}$, $${eqs[second]}$를 연립하여 풀면 $x=${x}$, $y=${y}$이고, 이 값은 나머지 등식도 만족시킨다.`,
          `따라서 $${ask}=${v}$이다.`,
        ],
      };
    },
    check([a, b, c, ask]) {
      const list = entryEqs("xA+yB=C", {
        A: readM(a),
        B: readM(b),
        C: readM(c),
      }).flat();
      const [x, y] = solve(list, ["x", "y"]).map(rat);
      const v = int(put(put(E(ask), "x", x), "y", y));
      return res(v, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "combination-equal-unknowns",
    format: "서술형",
    difficulty: "기본",
    title: "실수배의 합이 주어진 행렬과 같을 때의 미지수",
    ability: "calculation",
    plan: "행렬을 실수배하여 더한 것을 성분으로 나타내고, 같은 자리의 성분끼리 같다고 놓아 미지수를 하나씩 구한다.",
    why: "실수배와 덧셈을 성분으로 계산하고 등식을 세워 차례로 풀면 된다.",
    concepts: [1, 2, 3],
    pre: [LINEAR, EQUAL],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $@=@$일 때, 상수 $a$, $b$, $c$, $d$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          ["a", "a+1"],
          [2, "b"],
        ],
        [
          ["c", 3],
          ["d", -1],
        ],
        2,
        -1,
        { a: 3, b: -2, c: 4, d: 1 },
      ],
      [
        [
          ["a+2", -1],
          ["b", "b-1"],
        ],
        [
          [2, "c"],
          ["d", 1],
        ],
        3,
        1,
        { a: -1, b: 2, c: 5, d: -4 },
      ],
      [
        [
          [1, "a"],
          ["b-2", "a"],
        ],
        [
          ["c", -2],
          [3, "d"],
        ],
        -1,
        2,
        { a: 4, b: 1, c: -3, d: 2 },
      ],
      [
        [
          ["a", 3],
          ["b+1", "b"],
        ],
        [
          [-1, "c"],
          ["d", "c"],
        ],
        2,
        3,
        { a: -2, b: 3, c: -1, d: 2 },
      ],
      [
        [
          ["a-1", "b"],
          [4, "a"],
        ],
        [
          ["c", 2],
          ["d", -3],
        ],
        3,
        -2,
        { a: 2, b: -3, c: 1, d: 5 },
      ],
    ] as [
      A: (string | number)[][],
      B: (string | number)[][],
      p: number,
      q: number,
      v: Record<"a" | "b" | "c" | "d", number>,
    ][],
    make(
      A: (string | number)[][],
      B: (string | number)[][],
      p: number,
      q: number,
      v: Record<"a" | "b" | "c" | "d", number>,
    ) {
      const letters = ["a", "b", "c", "d"] as const;
      const at = (s: Sum) => num(letters.reduce((t, L) => put(t, L, v[L]), s));
      const S = symbolic([
        [p, A],
        [q, B],
      ]);
      const C = S.map((r) => r.map(at));
      const expr = comboT([
        [p, "A"],
        [q, "B"],
      ]);
      const eqText = (s: Sum, c: number) => `${linOf(s, letters)}=${c}`;
      const eqs = S.flatMap((r, i) => r.map((s, j) => eqText(s, C[i][j])));
      // 흔한 오류: pA를 구할 때 상수항에는 p를 곱하지 않은 것
      const slipA = A.map((r) =>
        r.map((t) => {
          const s = E(`${t}`);
          const c0 = letters.reduce((u, L) => put(u, L, 0), s);
          return plus(scale(s, p), scale(c0, 1 - p));
        }),
      );
      const slipS = slipA.map((r, i) =>
        r.map((s, j) => plus(s, scale(E(`${B[i][j]}`), q))),
      );
      const slipEqs = slipS.flatMap((r, i) =>
        r.map((s, j) => eqText(s, C[i][j])),
      );
      need(slipEqs.join() !== eqs.join(), "상수항이 있는 성분이 없습니다.");
      // 문자가 하나만 남은 등식부터 푼다.
      const solveFrom = (list: readonly Sum[], flip: boolean) => {
        const got: Partial<Record<string, number>> = {};
        const lines: string[] = [];
        let first = true;
        let firstK = -1;
        while (Object.keys(got).length < 4) {
          const k = list.findIndex(
            (s) =>
              letters.filter(
                (L) => got[L] === undefined && num(coef(s, L, 1)) !== 0,
              ).length === 1,
          );
          need(k >= 0, "차례로 풀 수 없습니다.");
          const L = letters.find(
            (L) => got[L] === undefined && num(coef(list[k], L, 1)) !== 0,
          )!;
          const known = letters.filter(
            (M) => M !== L && num(coef(list[k], M, 1)) !== 0,
          );
          const rest = letters.reduce(
            (t, M) => (M === L ? t : put(t, M, exact(got[M] ?? 0))),
            list[k],
          );
          const [cL, c0] = [num(coef(rest, L, 1)), num(put(rest, L, 0))];
          // 상수항을 옮길 때 부호를 바꾸지 않는 실수는 첫 등식에서만 한다.
          const value = flip && first ? c0 / cL : -c0 / cL;
          if (first) firstK = k;
          first = false;
          got[L] = value;
          lines.push(
            known.length
              ? `$${eqs[k]}$에 $${known.map((M) => `${M}=${got[M]}`).join("$, $")}$를 넣으면 $${L}=${frT(value)}$`
              : `$${eqs[k]}$에서 $${L}=${frT(value)}$`,
          );
        }
        return { got, lines, firstK };
      };
      const minusC = S.flatMap((r, i) =>
        r.map((s, j) => plus(s, E(`${-C[i][j]}`))),
      );
      const right = solveFrom(minusC, false);
      const slipped = solveFrom(minusC, true);
      const show = (got: Partial<Record<string, number>>) =>
        letters.map((L) => `${L}=${frT(got[L]!)}`).join(", ");
      need(
        letters.every((L) => right.got[L] === v[L]),
        "풀이가 정한 값과 다릅니다.",
      );
      return {
        branch:
          p < 0 || q < 0 ? "실수배한 행렬을 뺌" : "실수배한 두 행렬을 더함",
        slots: [mat(A), mat(B), expr, mat(C)],
        answer: `$a=${v.a}$, $b=${v.b}$, $c=${v.c}$, $d=${v.d}$`,
        steps: [
          `행렬의 실수배는 모든 성분에 그 수를 곱한 것이고, 두 행렬이 서로 같으면 같은 자리의 성분이 모두 같다.`,
          row(
            `$${expr}=${mat(S.map((r) => r.map((s) => linOf(s, letters))))}$이고, 이것이 주어진 행렬과 같으므로 같은 자리의 성분을 비교하면 $${eqs.join("$, $")}$이다.`,
            `행렬 $${expr}$를 성분으로 나타냈으나 같은 자리의 성분을 비교한 등식 가운데 일부만 세웠다.`,
            [
              `$${comboT([[p, "A"]])}$와 $${comboT([[q, "B"]])}$를 먼저 따로 구한 뒤 같은 자리의 성분끼리 더해도 같은 등식을 얻는다.`,
              eqs.join("; "),
            ],
            [
              `$${comboT([[p, "A"]])}$를 구할 때 문자와 상수항이 함께 있는 성분의 상수항에는 $${p}$를 곱하지 않았다.`,
              slipEqs.join("; "),
            ],
            eqs.join("; "),
          ),
          row(
            `${right.lines.join("이고, ")}이다.`,
            `네 상수 가운데 일부만 바르게 구했다.`,
            [
              `문자가 하나뿐인 등식을 모두 먼저 푼 뒤 나머지 등식에 넣어도 된다.`,
              show(right.got),
            ],
            [
              `$${eqs[right.firstK]}$에서 상수항을 우변으로 옮길 때 부호를 바꾸지 않았다.`,
              show(slipped.got),
            ],
            show(right.got),
          ),
          `구한 값을 넣으면 $${expr}$의 성분이 주어진 행렬의 같은 자리의 성분과 모두 같다.`,
          `따라서 $a=${v.a}$, $b=${v.b}$, $c=${v.c}$, $d=${v.d}$이다.`,
        ],
      };
    },
    check([a, b, expr, c]) {
      const known = { A: readM(a), B: readM(b), C: readM(c) };
      const S = entrywise(expr, { A: known.A, B: known.B });
      const got = chain(entryEqs(`${expr}=C`, known).flat(), [
        "a",
        "b",
        "c",
        "d",
      ]);
      const [va, vb, vc, vd] = ["a", "b", "c", "d"].map((L) =>
        int(got.get(L)!),
      );
      return res(
        `$a=${va}$, $b=${vb}$, $c=${vc}$, $d=${vd}$`,
        S.flat().map((s) => eq("", s)),
        [eq("a", va), eq("b", vb), eq("c", vc), eq("d", vd)],
      );
    },
  }),
  spec({
    key: "simplify-then-compute",
    format: "서술형",
    difficulty: "기본",
    title: "식을 간단히 한 뒤 계산하는 행렬",
    ability: "calculation",
    plan: "덧셈과 실수배의 성질로 괄호를 풀어 같은 행렬끼리 모은 뒤 성분을 계산한다.",
    why: "식을 먼저 간단히 하고 실수배와 덧셈을 한 번 하면 된다.",
    concepts: [3, 5],
    pre: [LINEAR, MATRIX],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $@$의 모든 성분의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [2, -1],
          [0, 3],
        ],
        [
          [-1, 2],
          [3, -2],
        ],
        "2(A+B)-(A-3B)",
        "2A+2B-A+3B",
        "A+5B",
        "A-B",
        "$-(A-3B)$의 괄호를 풀 때 $-3B$의 부호를 바꾸지 않았다.",
      ],
      [
        [
          [1, 3],
          [-2, 1],
        ],
        [
          [2, -1],
          [3, 0],
        ],
        "3(A-B)+2(B-2A)",
        "3A-3B+2B-4A",
        "-A-B",
        "-A+B",
        "$3(A-B)$의 괄호를 풀 때 $B$에 $3$을 곱하지 않았다.",
      ],
      [
        [
          [-2, 1],
          [3, 2],
        ],
        [
          [1, -3],
          [2, 2],
        ],
        "4A-3(A-B)+B",
        "4A-3A+3B+B",
        "A+4B",
        "A-2B",
        "$-3(A-B)$의 괄호를 풀 때 $-3B$로 놓았다.",
      ],
      [
        [
          [4, 0],
          [-1, 2],
        ],
        [
          [-2, 5],
          [-3, -1],
        ],
        "2(2A+B)-3(A+B)",
        "4A+2B-3A-3B",
        "A-B",
        "A+5B",
        "$-3(A+B)$의 괄호를 풀 때 $+3B$로 놓았다.",
      ],
      [
        [
          [1, -2],
          [2, 4],
        ],
        [
          [3, 1],
          [-1, 0],
        ],
        "-(A-2B)+2(A+B)",
        "-A+2B+2A+2B",
        "A+4B",
        "A",
        "$-(A-2B)$의 괄호를 풀 때 $2B$의 부호를 바꾸어 $-2B$로 놓았다.",
      ],
    ] as [
      A: M,
      B: M,
      expr: string,
      open: string,
      simple: string,
      slip: string,
      why: string,
    ][],
    make(
      A: M,
      B: M,
      expr: string,
      open: string,
      simple: string,
      slip: string,
      why: string,
    ) {
      const e = E(expr);
      need(same(e, E(open)) && same(e, E(simple)), "간단히 한 식이 다릅니다.");
      const [p, q] = ["A", "B"].map((L) => num(coef(E(simple), L, 1)));
      const R = combine([
        [p, A],
        [q, B],
      ]);
      const S = R.flat().reduce((s, v) => s + v, 0);
      const [sA, sB] = [A, B].map((m) => m.flat().reduce((s, v) => s + v, 0));
      need(!same(E(slip), E(simple)), "흔한 오류의 식이 맞는 식과 같습니다.");
      // 성분의 합을 구할 때 음수인 성분의 부호를 빠뜨린 값
      const lost = combine([
        [p, A],
        [q, B.map((r) => r.map(Math.abs))],
      ])
        .flat()
        .reduce((s, v) => s + v, 0);
      const terms = [
        [p, A],
        [q, B],
      ].filter(([k]) => k !== 0) as [number, M][];
      return {
        branch: q < 0 ? "B의 계수가 음수" : "B의 계수가 양수",
        slots: [mat(A), mat(B), expr],
        answer: `$${S}$`,
        steps: [
          `같은 크기의 행렬의 덧셈과 실수배에서는 수의 계산처럼 교환법칙, 결합법칙, 분배법칙이 성립한다.`,
          row(
            `행렬의 덧셈과 실수배의 성질에 따라 괄호를 풀고 같은 행렬끼리 모으면 $${expr}=${open}=${simple}$이다.`,
            `괄호를 풀었으나 같은 행렬끼리 모아 정리하지 못했다.`,
            [
              `식을 간단히 하지 않고 괄호마다 성분으로 계산한 뒤 더하거나 빼어 $${mat(R)}$를 바로 구해도 된다.`,
              simple,
            ],
            [why, slip],
            simple,
          ),
          row(
            `$${simple}=${terms.length > 1 ? `${scaledT(terms)}=` : ""}${mat(R)}$이므로 모든 성분의 합은 $${sumT(R.flat())}=${S}$이다.`,
            `$${simple}$를 성분으로 나타냈으나 모든 성분의 합을 구하지 않았다.`,
            [
              `$A$의 모든 성분의 합 $${sA}$와 $B$의 모든 성분의 합 $${sB}$로 $${plugT(
                [
                  [p, sA],
                  [q, sB],
                ].filter(([k]) => k !== 0) as [number, number][],
              )}$와 같이 구해도 된다.`,
              p * sA + q * sB,
            ],
            [`$B$의 음수인 성분의 부호를 빠뜨리고 계산했다.`, lost],
            S,
          ),
          `식을 먼저 간단히 하였으므로 처음 식의 괄호를 하나씩 계산하지 않아도 된다.`,
          `따라서 구하는 합은 $${S}$이다.`,
        ],
      };
    },
    check([a, b, expr]) {
      const [A, B] = [readM(a), readM(b)];
      const e = E(expr);
      const S = ints(entrywise(expr, { A, B }))
        .flat()
        .reduce((s, v) => s + v, 0);
      return res(S, [eq(expr, e)], [eq("", S)]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "zero-combination-letters",
    format: "객관식",
    difficulty: "응용",
    title: "실수배하여 더한 것이 영행렬인 두 행렬",
    ability: "problem_solving",
    plan: "문자가 없는 성분끼리의 등식에서 x를 먼저 구하고, 그 값을 나머지 성분의 등식에 넣어 문자를 구한다.",
    why: "x를 정하는 성분을 찾고, 그 값으로 나머지 세 등식을 풀어야 한다.",
    concepts: [1, 2, 4],
    pre: [LINEAR, EQUAL],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 $xA+B=O$를 만족시키는 실수 $x$가 존재할 때, 상수 $k$, $m$, $n$에 대하여 $@$의 값은? (단, $O$는 영행렬이다.)`,
    args: [
      [
        [
          [2, "k"],
          [-1, 3],
        ],
        [
          [-6, 12],
          ["m", "n"],
        ],
        { x: 3, k: -4, m: 3, n: -9 },
        "k+m+n",
        0,
      ],
      [
        [
          [3, -2],
          ["k", 1],
        ],
        [
          ["m", 4],
          [10, "n"],
        ],
        { x: 2, k: -5, m: -6, n: -2 },
        "k-m+n",
        1,
      ],
      [
        [
          ["k+1", 4],
          [2, -3],
        ],
        [
          [6, 8],
          ["m", "n"],
        ],
        { x: -2, k: 2, m: 4, n: -6 },
        "k+m-n",
        2,
      ],
      [
        [
          [1, 2],
          [-2, "k"],
        ],
        [
          ["m", 6],
          ["n", 12],
        ],
        { x: -3, k: 4, m: 3, n: -6 },
        "km+n",
        3,
      ],
      [
        [
          [-2, "k-3"],
          [4, 1],
        ],
        [
          [8, -12],
          ["m", "n"],
        ],
        { x: 4, k: 6, m: -16, n: -4 },
        "k+m+2n",
        4,
      ],
    ] as [
      A: (string | number)[][],
      B: (string | number)[][],
      v: Record<"x" | "k" | "m" | "n", number>,
      ask: string,
      under: number,
    ][],
    make(
      A: (string | number)[][],
      B: (string | number)[][],
      v: Record<"x" | "k" | "m" | "n", number>,
      ask: string,
      under: number,
    ) {
      const letters = ["k", "m", "n"] as const;
      const sums = A.flatMap((r, i) =>
        r.map((t, j) => plus(scale(E(`${t}`), v.x), E(`${B[i][j]}`))),
      );
      const fill = (s: Sum, w: Record<string, number>) =>
        num(letters.reduce((t, L) => put(t, L, w[L]), s));
      need(
        sums.every((s) => fill(s, v) === 0),
        "주어진 값이 등식을 만족시키지 않습니다.",
      );
      // x를 정하는 성분: 두 행렬의 성분이 모두 수인 자리
      const k0 = A.flat().findIndex(
        (t, i) => typeof t === "number" && typeof B.flat()[i] === "number",
      );
      const [a0, b0] = [A.flat()[k0] as number, B.flat()[k0] as number];
      need(-b0 / a0 === v.x, "x가 다릅니다.");
      /**
       * 실수 x를 받아 나머지 문자를 푼다. flip의 문자는 상수항을 옮길 때 부호를 바꾸지 않고, bare이면
       * A의 성분 가운데 문자에만 x를 곱하고 상수항에는 곱하지 않으며, once의 문자는 A의 성분에 x를 곱하지 않는다.
       */
      const solveWith = (
        x: number,
        {
          flip = [],
          bare = false,
          once = [],
        }: {
          flip?: readonly string[];
          bare?: boolean;
          once?: readonly string[];
        } = {},
      ) => {
        const w: Record<string, number> = {};
        A.flat().forEach((t, i) => {
          const a = E(`${t}`);
          const L = letters.find(
            (M) => `${t}`.includes(M) || `${B.flat()[i]}`.includes(M),
          );
          if (!L) return;
          const c = once.includes(L) ? 1 : x;
          const free = letters.reduce((u, M) => put(u, M, 0), a);
          const s = plus(
            bare && `${t}`.includes(L)
              ? plus(scale(a, c), scale(free, 1 - c))
              : scale(a, c),
            E(`${B.flat()[i]}`),
          );
          const [c1, c0] = [num(coef(s, L, 1)), num(put(s, L, 0))];
          w[L] = flip.includes(L) ? c0 / c1 : -c0 / c1;
        });
        return w;
      };
      const askOf = (w: Record<string, number>) =>
        num(letters.reduce((t, L) => put(t, L, exact(w[L])), E(ask)));
      const right = askOf(v);
      const inA = letters.find((L) =>
        A.flat().some((t) => `${t}`.includes(L)),
      )!;
      const inB = letters.filter((L) => L !== inA);
      const pos = (L: string) => {
        const i =
          [...A.flat(), ...B.flat()].findIndex((t) => `${t}`.includes(L)) % 4;
        return place(Math.floor(i / 2) + 1, (i % 2) + 1);
      };
      const lines = letters.map((L) => {
        const i =
          [...A.flat(), ...B.flat()].findIndex((t) => `${t}`.includes(L)) % 4;
        const s = plus(scale(E(`${A.flat()[i]}`), v.x), E(`${B.flat()[i]}`));
        return `${pos(L)} 성분에서 $${linOf(s, letters)}=0$이므로 $${L}=${v[L]}$`;
      });
      return {
        branch: A.flat().some((t) => /k[+-]\d/.test(`${t}`))
          ? "문자에 상수항이 붙은 성분"
          : "문자만 있는 성분",
        slots: [mat(A), mat(B), ask],
        answer: `$${right}$`,
        steps: [
          `$xA+B$의 각 성분은 $A$의 성분에 $x$를 곱하여 $B$의 같은 자리 성분과 더한 것이고, 이것이 모두 $0$이어야 한다.`,
          `두 성분이 모두 수인 ${place(Math.floor(k0 / 2) + 1, (k0 % 2) + 1)} 성분에서 $${linT([a0, 0, b0], "x")}=0$이므로 $x=${v.x}$이다.`,
          `$x=${v.x}$를 넣으면 ${lines.join(", ")}이다.`,
          `따라서 $${ask}=${right}$이다.`,
        ],
        wrong: wrongs(
          right,
          [
            [
              askOf(solveWith(-v.x)),
              `${place(Math.floor(k0 / 2) + 1, (k0 % 2) + 1)} 성분의 등식에서 $${b0}$를 옮길 때 부호를 바꾸지 않아 $x=${-v.x}$로 놓았다.`,
            ],
            [
              askOf(solveWith(v.x, { flip: [inA] })),
              `$${inA}$에 대한 등식에서 상수항을 옮길 때 부호를 바꾸지 않았다.`,
            ],
            [
              askOf(solveWith(v.x, { flip: inB })),
              `$${inB.join("$, $")}$에 대한 등식에서 상수항을 옮길 때 부호를 바꾸지 않았다.`,
            ],
            [
              askOf(solveWith(v.x, { bare: true })),
              `$xA$를 구할 때 $${inA}$가 든 성분의 상수항에는 $x$를 곱하지 않았다.`,
            ],
            [
              askOf(solveWith(v.x, { once: inB })),
              `$${inB.join("$, $")}$가 든 성분의 등식에서 $A$의 성분에 $x$를 곱하지 않았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([a, b, ask]) {
      const got = chain(
        entryEqs("xA+B=O", { A: readM(a), B: readM(b) }).flat(),
        ["x", "k", "m", "n"],
      );
      const v = int(
        ["k", "m", "n"].reduce((t, L) => put(t, L, got.get(L)!), E(ask)),
      );
      return res(v, [eq("x", got.get("x")!)]);
    },
  }),
  spec({
    key: "combination-statements",
    format: "객관식",
    difficulty: "응용",
    title: "행렬의 덧셈과 실수배에 대한 세 진술",
    ability: "reasoning",
    plan: "세 진술을 각각 성분으로 계산하여 확인하고, 실수 k가 있는지는 모든 성분에서 같은 k가 나오는지로 판단한다.",
    why: "진술마다 다른 연산을 해야 하고, 실수 k가 있는지는 성분 하나가 아니라 모든 성분을 확인해야 한다.",
    concepts: [1, 3, 4],
    pre: [LINEAR, EQUAL],
    idle: {
      slots: [3, 5],
      why: "옳지 않은 진술에 적힌 값은 다른 틀린 값으로 바꾸어도 그 진술이 옳지 않으므로 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $O$는 영행렬이다.)\n\n<보기>\nㄱ. 행렬 $@$의 $(1, 2)$ 성분은 $@$이다.\nㄴ. 등식 $@$를 만족시키는 행렬 $X$의 모든 성분의 합은 $@$이다.\nㄷ. 등식 $@$를 만족시키는 실수 $k$가 존재한다.`,
    args: [
      [
        [
          [2, -1],
          [3, 1],
        ],
        [
          [1, 2],
          [-2, 1],
        ],
        "2A-B",
        "X-A=2B",
        "kA-B=O",
        true,
        false,
        1,
      ],
      [
        [
          [1, 3],
          [-2, 2],
        ],
        [
          [3, -1],
          [2, 0],
        ],
        "3A+B",
        "2X+A=B",
        "A+kB=O",
        false,
        true,
        2,
      ],
      [
        [
          [2, 4],
          [-2, 6],
        ],
        [
          [3, 6],
          [-3, 9],
        ],
        "A+2B",
        "X+B=3A",
        "B-kA=O",
        true,
        false,
        3,
      ],
      [
        [
          [4, -2],
          [6, 2],
        ],
        [
          [-6, 3],
          [-9, -3],
        ],
        "2A+B",
        "X-2A=B",
        "A+kB=O",
        false,
        true,
        4,
      ],
      [
        [
          [3, -6],
          [0, 9],
        ],
        [
          [-1, 2],
          [0, -3],
        ],
        "A-3B",
        "2X+B=A",
        "kA+B=O",
        true,
        true,
        5,
      ],
    ] as [
      A: M,
      B: M,
      e1: string,
      e2: string,
      e3: string,
      t1: boolean,
      t2: boolean,
      place: number,
    ][],
    make(
      A: M,
      B: M,
      e1: string,
      e2: string,
      e3: string,
      t1: boolean,
      t2: boolean,
      at: number,
    ) {
      const k1 = (s: Sum, L: string) => num(coef(s, L, 1));
      // ㄱ
      const [p, q] = [k1(E(e1), "A"), k1(E(e1), "B")];
      const v1 = p * A[0][1] + q * B[0][1];
      const s1 = p * A[0][1] - q * B[0][1];
      need(v1 !== s1, "부호를 바꾸어도 같은 값입니다.");
      const flip = comboT([
        [p, "A"],
        [-q, "B"],
      ]);
      // ㄴ: X는 좌변에만 있고, 좌변의 다른 항을 옮길 때 부호를 바꾸지 않는 실수
      const [L2, R2] = e2.split("=").map((t) => E(t));
      const d = k1(L2, "X");
      need(d > 0 && k1(R2, "X") === 0, "X가 좌변에만 있지 않습니다.");
      const [aL, bL, aR, bR] = [
        k1(L2, "A"),
        k1(L2, "B"),
        k1(R2, "A"),
        k1(R2, "B"),
      ];
      const [sA, sB] = [A, B].map((m) => m.flat().reduce((s, v) => s + v, 0));
      const Xm = combine([
        [(aR - aL) / d, A],
        [(bR - bL) / d, B],
      ]);
      need(Xm.flat().every(Number.isInteger), "X의 성분이 정수가 아닙니다.");
      const S = Xm.flat().reduce((s, v) => s + v, 0);
      const S2 = ((aR + aL) * sA + (bR + bL) * sB) / d;
      need(S2 !== S, "부호를 바꾸지 않아도 같은 합입니다.");
      const moved = comboT(
        [
          [aL, "A"],
          [bL, "B"],
        ].filter(([c]) => c !== 0) as [number, string][],
      );
      const xT = comboT(
        [
          [aR - aL, "A"],
          [bR - bL, "B"],
        ].filter(([c]) => c !== 0) as [number, string][],
      );
      // ㄷ
      const cells = A.flatMap((r, i) =>
        r.map((_, j) =>
          put(
            put(
              put(E(e3.replace("=", "-(") + ")"), "A", A[i][j]),
              "B",
              B[i][j],
            ),
            "O",
            0,
          ),
        ),
      );
      const [c1, c0] = [k1(cells[0], "k"), num(put(cells[0], "k", 0))];
      need(c1 !== 0, "(1, 1) 성분에서 k가 정해지지 않습니다.");
      const k = -c0 / c1;
      const bad = cells.findIndex((s) => num(put(s, "k", n(-c0, c1))) !== 0);
      const t3 = bad < 0;
      need(
        !t3 || !Number.isInteger(k),
        "ㄷ이 옳을 때 k는 정수가 아니게 둡니다.",
      );
      const v2 = t2 ? S : S2;
      const claims: [string, boolean, string, string][] = [
        [
          "",
          t1,
          `행렬 $${e1}$의 $(1, 2)$ 성분은 $${plugT(
            [
              [p, A[0][1]],
              [q, B[0][1]],
            ].filter(([c]) => c !== 0) as [number, number][],
          )}$이다.`,
          `ㄱ에서 $${flip}$를 계산하듯 $B$ 앞의 부호를 반대로 하여 $(1, 2)$ 성분을 $${s1}$로 구하고 ${t1 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
        [
          "",
          t2,
          `$${e2}$에서 $${d === 1 ? "X" : `${d}X`}=${xT}$이므로 $X=${mat(Xm)}$이고, $X$의 모든 성분의 합은 $${sumT(Xm.flat())}=${S}$이다.`,
          `ㄴ에서 좌변의 $${moved}$를 우변으로 옮길 때 부호를 바꾸지 않아 성분의 합을 $${frT(S2)}$로 구하고 ${t2 ? "옳지 않다고" : "옳다고"} 판단했다.`,
        ],
        [
          "",
          t3,
          t3
            ? `$${e3}$에서 같은 자리의 성분을 비교하면 네 등식이 모두 $k=${frT(k)}$일 때 성립한다.`
            : `$${e3}$에서 $(1, 1)$ 성분을 비교하면 $k=${frT(k)}$이어야 하지만, 이때 ${place(Math.floor(bad / 2) + 1, (bad % 2) + 1)} 성분의 등식 $${linOf(cells[bad], ["k"])}=0$이 성립하지 않는다.`,
          t3
            ? `ㄷ에서 $k=${frT(k)}$가 정수가 아니어서 이를 만족시키는 실수 $k$가 없다고 보고 옳지 않다고 판단했다.`
            : `ㄷ에서 $(1, 1)$ 성분만 비교하여 $k=${frT(k)}$를 얻고 나머지 성분을 확인하지 않아 옳다고 판단했다.`,
        ],
      ];
      const { answer, wrong } = boxed(claims, at);
      return {
        branch: t3 ? "실수배가 되는 두 행렬" : "실수배가 되지 않는 두 행렬",
        slots: [mat(A), mat(B), e1, t1 ? v1 : s1, e2, v2, e3],
        answer,
        steps: [
          ...claims.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([a, b, e1, v1, e2, v2, e3]) {
      const known = { A: readM(a), B: readM(b) };
      const R = entrywise(e1, known);
      const g = int(R[0][1]) === int(E(v1));
      const { X } = solveMats([e2], known, ["X"]);
      const S = ints(X)
        .flat()
        .reduce((s, v) => s + v, 0);
      const n = S === int(E(v2));
      const cells = entryEqs(e3, known).flat();
      const sol = trySolve(cells, ["k"]);
      need(sol !== "many", "k가 하나로 정해지지 않습니다.");
      const c = sol !== "none";
      // 풀이는 (1, 1) 성분에서 정해지는 k를 쓴다.
      const k11 = solve([cells[0]], ["k"])[0];
      return res(
        ["ㄱ", "ㄴ", "ㄷ"].filter((_t, i) => [g, n, c][i]).join(", "),
        [eq("", R[0][1])],
        [eq("", S)],
        [eq("k", k11)],
      );
    },
  }),
  spec({
    key: "two-entry-conditions",
    format: "단답형",
    difficulty: "응용",
    title: "두 성분의 조건으로 정하는 실수배의 합",
    ability: "problem_solving",
    plan: "xA+yB를 성분으로 나타내고 주어진 두 성분의 조건으로 연립방정식을 세워 x, y를 구한 뒤 남은 성분을 계산한다.",
    why: "조건으로 x, y를 먼저 구하고, 그 값으로 다른 성분을 계산하는 두 단계를 거친다.",
    concepts: [1, 3],
    pre: [SYSTEM, MATRIX],
    idle: {
      slots: [0, 1],
      why: "조건과 묻는 것에 쓰이지 않는 자리의 성분은 바꾸어도 답이 그대로이다.",
    },
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $xA+yB$의 $@$ 성분은 $@$이고 $@$ 성분은 $@$이다. 행렬 $xA+yB$의 $@$ 성분을 구하시오. (단, $x$, $y$는 실수이다.)`,
    args: [
      [
        [
          [1, 2],
          [-1, 3],
        ],
        [
          [2, -1],
          [0, 1],
        ],
        [0, 0],
        [1, 0],
        [1, 1],
        3,
        -1,
      ],
      [
        [
          [2, 1],
          [3, -1],
        ],
        [
          [1, 3],
          [-2, 2],
        ],
        [0, 0],
        [1, 1],
        [0, 1],
        2,
        -3,
      ],
      [
        [
          [3, -2],
          [1, 4],
        ],
        [
          [-1, 1],
          [2, 0],
        ],
        [0, 1],
        [1, 1],
        [1, 0],
        -1,
        4,
      ],
      [
        [
          [1, -3],
          [2, 2],
        ],
        [
          [3, 2],
          [-1, 1],
        ],
        [1, 0],
        [0, 1],
        [0, 0],
        -2,
        -1,
      ],
      [
        [
          [-2, 1],
          [1, 3],
        ],
        [
          [1, -1],
          [3, 2],
        ],
        [1, 1],
        [0, 0],
        [1, 0],
        2,
        5,
      ],
    ] as [
      A: M,
      B: M,
      p1: [number, number],
      p2: [number, number],
      t: [number, number],
      x: number,
      y: number,
    ][],
    make(
      A: M,
      B: M,
      p1: [number, number],
      p2: [number, number],
      t: [number, number],
      x: number,
      y: number,
    ) {
      const R = combine([
        [x, A],
        [y, B],
      ]);
      const lin = (i: number, j: number) =>
        linT([A[i][j], B[i][j], 0], "x", "y");
      const [[i1, j1], [i2, j2], [it, jt]] = [p1, p2, t];
      const e1 = `${lin(i1, j1)}=${R[i1][j1]}`;
      const e2 = `${lin(i2, j2)}=${R[i2][j2]}`;
      const v = R[it][jt];
      const single = [p1, p2].some(([i, j]) => !A[i][j] || !B[i][j]);
      return {
        branch: single ? "한 조건에 문자가 하나뿐" : "두 조건에 모두 두 문자",
        slots: [
          mat(A),
          mat(B),
          pt(i1 + 1, j1 + 1),
          R[i1][j1],
          pt(i2 + 1, j2 + 1),
          R[i2][j2],
          pt(it + 1, jt + 1),
        ],
        answer: `$${v}$`,
        steps: [
          `$xA+yB=${mat(A.map((r, i) => r.map((_, j) => lin(i, j))))}$이다.`,
          `조건에서 $${e1}$, $${e2}$이다.`,
          `두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
          `따라서 ${place(it + 1, jt + 1)} 성분은 $${lin(it, jt)}=${plugT(
            [
              [A[it][jt], x],
              [B[it][jt], y],
            ].filter(([c]) => c !== 0) as [number, number][],
          )}$이다.`,
        ],
      };
    },
    check([a, b, q1, w1, q2, w2, qt]) {
      const R = entrywise("xA+yB", { A: readM(a), B: readM(b) });
      const [[i1, j1], [i2, j2], [it, jt]] = [q1, q2, qt].map(readPlace);
      need(
        new Set([q1, q2, qt]).size === 3,
        "같은 자리의 성분을 두 번 썼습니다.",
      );
      const [x, y] = solve(
        [plus(R[i1][j1], E(w1), -1), plus(R[i2][j2], E(w2), -1)],
        ["x", "y"],
      ).map(rat);
      const v = int(put(put(R[it][jt], "x", x), "y", y));
      return res(v, [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "price-rate-table",
    format: "단답형",
    difficulty: "응용",
    title: "같은 비율로 오른 값을 나타낸 행렬",
    ability: "problem_solving",
    plan: "표를 행렬로 나타내고, 한 물건의 오른 값에서 실수 k를 구한 뒤 다른 성분에 k를 곱한다.",
    why: "표에서 성분의 뜻을 읽고, 오른 값으로 실수배의 수를 구한 뒤 다른 성분에 적용해야 한다.",
    concepts: [1],
    pre: [TABLE, LINEAR],
    idle: {
      slots: [0],
      why: "오른 값이 주어진 물건과 묻는 물건이 아닌 칸의 값은 바꾸어도 답이 그대로이다.",
    },
    prompt: `다음 표는 두 가게 P, Q에서 파는 세 물건의 한 개의 값을 나타낸 것이다. (단위: 원)\n\n$@$\n\n표의 값을 차례대로 성분으로 하는 $2\\times 3$ 행렬을 $A$라 하자. 모든 물건의 값을 같은 비율로 올린 뒤의 값을 같은 방법으로 나타낸 행렬을 $B$라 하면 $B=kA$인 실수 $k$가 있다. 가게 @의 @ 값이 $@$원 올랐을 때, 행렬 $B$의 $@$ 성분을 구하시오.`,
    args: [
      [
        ["공책", "연필", "지우개"],
        [
          [1200, 400, 600],
          [1000, 500, 800],
        ],
        [0, 1],
        [7, 4],
        [1, 2],
      ],
      [
        ["우유", "빵", "주스"],
        [
          [900, 1500, 1200],
          [1000, 1800, 1100],
        ],
        [1, 1],
        [4, 3],
        [0, 2],
      ],
      [
        ["사과", "배", "귤"],
        [
          [800, 2000, 300],
          [1000, 2400, 500],
        ],
        [0, 0],
        [5, 4],
        [0, 1],
      ],
      [
        ["볼펜", "자", "풀"],
        [
          [700, 600, 900],
          [1200, 500, 1000],
        ],
        [0, 2],
        [4, 3],
        [0, 1],
      ],
      [
        ["김밥", "라면", "만두"],
        [
          [2500, 1500, 3200],
          [2000, 1200, 3500],
        ],
        [1, 1],
        [6, 5],
        [0, 0],
      ],
    ] as [
      items: string[],
      A: M,
      c: [number, number],
      k: [number, number],
      t: [number, number],
    ][],
    make(
      items: string[],
      A: M,
      [ci, cj]: [number, number],
      [kn, kd]: [number, number],
      [ti, tj]: [number, number],
    ) {
      const stores = ["P", "Q"];
      const rise = (A[ci][cj] * (kn - kd)) / kd;
      const v = (A[ti][tj] * kn) / kd;
      need(
        Number.isInteger(rise) && Number.isInteger(v),
        "값이 정수가 아닙니다.",
      );
      const k = `\\frac{${kn}}{${kd}}`;
      const name = `a_{${ci + 1}${cj + 1}}`;
      return {
        branch: ti === ci ? "같은 가게의 다른 물건" : "다른 가게의 물건",
        slots: [
          table(
            "가게",
            items,
            A.map((r, i) => [stores[i], r] as const),
          ),
          stores[ci],
          items[cj],
          rise,
          pt(ti + 1, tj + 1),
        ],
        answer: `$${v}$`,
        steps: [
          `행렬 $A$의 제$1$행은 가게 P, 제$2$행은 가게 Q의 값이고, 열은 차례대로 ${items.join(", ")}의 값이므로 $A=${mat(A)}$이다.`,
          `가게 ${stores[ci]}의 ${items[cj]} 값은 $${name}=${A[ci][cj]}$이고, 올린 뒤의 값은 $k${name}$이다.`,
          `오른 값은 $k${name}-${name}=(k-1)\\times ${A[ci][cj]}=${rise}$이므로 $k-1=\\frac{${kn - kd}}{${kd}}$, $k=${k}$이다.`,
          `따라서 $B$의 ${place(ti + 1, tj + 1)} 성분은 $ka_{${ti + 1}${tj + 1}}=${k}\\times ${A[ti][tj]}=${v}$이고, 이는 값을 올린 뒤 가게 ${stores[ti]}에서 파는 ${items[tj]} 한 개의 값이다.`,
        ],
      };
    },
    check([tab, store, item, rise, t]) {
      const T = readTable(tab);
      need(
        T.rows.length === 2 && T.columns.length === 3,
        "표의 크기가 다릅니다.",
      );
      const i = T.rows.findIndex((r) => r.name === store);
      const j = T.columns.indexOf(item);
      need(i >= 0 && j >= 0, "표에 없는 가게나 물건입니다.");
      const a = T.rows[i].cells[j];
      // k a - a = 오른 값
      const k = solve(
        [plus(minus(times(E("k"), a), a), E(rise), -1)],
        ["k"],
      )[0];
      const [ti, tj] = readPlace(t);
      need(ti < 2 && tj < 3, "없는 성분입니다.");
      const v = int(times(rat(k), T.rows[ti].cells[tj]));
      return res(v, [eq("k", k)]);
    },
  }),
  spec({
    key: "two-equations-two-matrices",
    format: "서술형",
    difficulty: "응용",
    title: "두 등식을 만족시키는 두 행렬",
    ability: "problem_solving",
    plan: "연립일차방정식처럼 한 행렬을 없애는 결합을 만들어 다른 행렬을 구하고, 구한 행렬을 한 등식에 넣는다.",
    why: "두 등식에서 한 행렬을 없앨 계수를 맞추고, 구한 행렬로 다른 행렬을 다시 구해야 한다.",
    concepts: [3, 4, 5],
    pre: [SYSTEM, MATRIX],
    prompt: `두 행렬 $A$, $B$에 대하여 $@=@$, $@=@$일 때, 두 행렬 $A$, $B$를 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [1, 2],
          [0, -1],
        ],
        [
          [2, -1],
          [1, 3],
        ],
        2,
        1,
      ],
      [
        [
          [2, -1],
          [3, 1],
        ],
        [
          [1, 1],
          [-2, 0],
        ],
        1,
        2,
      ],
      [
        [
          [0, 3],
          [-1, 2],
        ],
        [
          [2, -1],
          [1, 1],
        ],
        3,
        1,
      ],
      [
        [
          [1, 1],
          [2, -2],
        ],
        [
          [-1, 2],
          [0, 3],
        ],
        2,
        3,
      ],
      [
        [
          [3, 0],
          [1, -1],
        ],
        [
          [1, -2],
          [2, 1],
        ],
        1,
        3,
      ],
    ] as [A: M, B: M, k: number, m: number][],
    make(A: M, B: M, k: number, m: number) {
      const P = combine([
        [1, A],
        [k, B],
      ]);
      const Q = combine([
        [m, A],
        [-1, B],
      ]);
      need(m * k !== 1, "흔한 오류의 계수가 0입니다.");
      const c = m * k + 1;
      const cB = combine([
        [m, P],
        [-1, Q],
      ]);
      const mA = add(Q, B);
      const l1 = comboT([
        [1, "A"],
        [k, "B"],
      ]);
      const l2 = comboT([
        [m, "A"],
        [-1, "B"],
      ]);
      const fr = (x: M, d: number) =>
        mat(x.map((r) => r.map((v) => frT(v / d))));
      return {
        branch: m === 1 ? "두 등식을 그대로 뺌" : "한 등식에 수를 곱해 뺌",
        slots: [l1, mat(P), l2, mat(Q)],
        answer: `$A=${mat(A)}$, $B=${mat(B)}$`,
        steps: [
          `두 등식을 연립일차방정식처럼 다루어 한 행렬을 없앤다.`,
          row(
            `${m === 1 ? "첫째 등식에서 둘째 등식을 빼면" : `첫째 등식의 양변에 $${m}$을 곱한 것에서 둘째 등식을 빼면`} $${c}B=${m === 1 ? "" : m}${mat(P)}-${mat(Q)}=${mat(cB)}$이다. 따라서 $B=${mat(B)}$이다.`,
            `$A$를 없애는 등식을 세웠으나 $B$를 구하지 못했다.`,
            [
              `$B$를 먼저 없애 $A$를 구한 뒤 그 $A$를 한 등식에 넣어 $B$를 구해도 $B=${mat(B)}$를 얻는다.`,
              mat(B),
            ],
            [
              `둘째 등식을 뺄 때 $-B$를 빼면서 부호를 바꾸지 않아 $B$의 계수를 $${m * k - 1}$로 놓았다.`,
              fr(cB, m * k - 1),
            ],
            mat(B),
          ),
          row(
            m === 1
              ? `둘째 등식에서 $A=${mat(Q)}+${mat(B)}=${mat(A)}$이다.`
              : `둘째 등식에서 $${comboT([[m, "A"]])}=${mat(Q)}+${mat(B)}=${mat(mA)}$이므로 $A=${mat(A)}$이다.`,
            `$A$를 $B$와 주어진 행렬로 나타냈으나 $A$를 구하지 못했다.`,
            [
              `첫째 등식에서 $A=${mat(P)}-${k === 1 ? "" : k}${mat(B)}$로 구하거나, $B$를 먼저 없애 두 등식에서 바로 $A$를 구해도 된다.`,
              mat(A),
            ],
            [
              `둘째 등식의 $-B$를 우변으로 옮길 때 부호를 바꾸지 않았다.`,
              fr(sub(Q, B), m),
            ],
            mat(A),
          ),
          `구한 두 행렬을 첫째 등식에 넣으면 $${l1}=${mat(P)}$가 성립한다.`,
          `따라서 $A=${mat(A)}$, $B=${mat(B)}$이다.`,
        ],
      };
    },
    check([l1, p, l2, q]) {
      const known = { P: readM(p), Q: readM(q) };
      const { A, B } = solveMats([`${l1}=P`, `${l2}=Q`], known, ["A", "B"]);
      const [e1, e2] = [E(l1), E(l2)];
      const k1 = (s: Sum, L: string) => num(coef(s, L, 1));
      const c = k1(e2, "A") * k1(e1, "B") - k1(e1, "A") * k1(e2, "B");
      return res(
        `$A=${showM(ints(A)).slice(1, -1)}$, $B=${showM(ints(B)).slice(1, -1)}$`,
        [eq("", E(`${c}B`))],
        [eq("", E(`${k1(e2, "A")}A`))],
      );
    },
  }),
  spec({
    key: "bracket-equation",
    format: "서술형",
    difficulty: "응용",
    title: "괄호가 있는 행렬의 등식",
    ability: "calculation",
    plan: "덧셈과 실수배의 성질로 괄호를 풀고, X가 든 항을 한쪽으로 모아 X를 A, B로 나타낸 뒤 성분을 계산한다.",
    why: "괄호를 풀 때의 부호와 항을 옮길 때의 부호를 모두 지켜야 하고, 식을 세운 뒤 성분을 계산해야 한다.",
    concepts: [4, 5],
    pre: [LINEAR, MATRIX],
    prompt: `두 행렬 $A=@$, $B=@$에 대하여 등식 $@$를 만족시키는 행렬 $X$를 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        [
          [1, -1],
          [2, 0],
        ],
        [
          [-1, 2],
          [1, -2],
        ],
        "2(X-A)=X+3B",
        "2X-2A=X+3B",
        "2A+3B",
        "X=A+3B",
        "$2(X-A)$의 괄호를 풀 때 $A$에 $2$를 곱하지 않았다.",
      ],
      [
        [
          [1, 0],
          [-1, 2],
        ],
        [
          [2, -1],
          [-2, 1],
        ],
        "3(X+B)=2(X-A)",
        "3X+3B=2X-2A",
        "-2A-3B",
        "X=-2A-B",
        "$3(X+B)$의 괄호를 풀 때 $B$에 $3$을 곱하지 않았다.",
      ],
      [
        [
          [2, 1],
          [0, -1],
        ],
        [
          [-3, 1],
          [2, -1],
        ],
        "2(X+A)=X-B",
        "2X+2A=X-B",
        "-2A-B",
        "X=2A-B",
        "$2A$를 우변으로 옮길 때 부호를 바꾸지 않았다.",
      ],
      [
        [
          [0, 1],
          [-1, 1],
        ],
        [
          [1, -1],
          [-2, 0],
        ],
        "4(X-B)=3(X+A)",
        "4X-4B=3X+3A",
        "3A+4B",
        "7X=3A+4B",
        "$3X$를 좌변으로 옮길 때 부호를 바꾸지 않았다.",
      ],
      [
        [
          [1, 2],
          [-1, 0],
        ],
        [
          [-1, 3],
          [2, -2],
        ],
        "3(X-A)+2B=2X",
        "3X-3A+2B=2X",
        "3A-2B",
        "X=-3A-2B",
        "$-3A$를 우변으로 옮길 때 부호를 바꾸지 않았다.",
      ],
    ] as [
      A: M,
      B: M,
      equation: string,
      open: string,
      solved: string,
      slip: string,
      why: string,
    ][],
    make(
      A: M,
      B: M,
      equation: string,
      open: string,
      solved: string,
      slip: string,
      why: string,
    ) {
      const sides = (t: string) => {
        const [l, r] = t.split("=").map((s) => put(E(s), "O", 0));
        return plus(l, r, -1);
      };
      const D = sides(equation);
      need(same(D, sides(open)), "괄호를 푼 식이 다릅니다.");
      need(
        same(sides(`X=${solved}`), times(D, n(1, num(coef(D, "X", 1))))),
        "X를 나타낸 식이 다릅니다.",
      );
      const [p, q] = ["A", "B"].map((L) => num(coef(E(solved), L, 1)));
      const X = combine([
        [p, A],
        [q, B],
      ]);
      const lost = combine([
        [p, A],
        [q, B.map((r) => r.map(Math.abs))],
      ]);
      const terms = (
        [
          [p, A],
          [q, B],
        ] as [number, M][]
      ).filter(([c]) => c !== 0);
      return {
        branch: q < 0 ? "B의 계수가 음수" : "B의 계수가 양수",
        slots: [mat(A), mat(B), equation],
        answer: `$X=${mat(X)}$`,
        steps: [
          `행렬의 덧셈과 실수배에서는 분배법칙이 성립하므로 수의 식처럼 괄호를 풀 수 있다.`,
          row(
            `괄호를 풀면 $${open}$이고, $X$가 든 항을 좌변으로, 나머지 항을 우변으로 모으면 $X=${solved}$이다.`,
            `괄호를 풀었으나 $X$를 $A$, $B$로 나타내지 못했다.`,
            [
              `$X$의 $(i, j)$ 성분을 $x_{ij}$로 놓고 처음 등식의 같은 자리의 성분끼리 등식을 세워 풀면 이 식을 거치지 않아도 된다.`,
              `X=${solved}`,
            ],
            [why, slip],
            `X=${solved}`,
          ),
          row(
            `$X=${solved}=${scaledT(terms)}=${mat(X)}$이다.`,
            `$${scaledT(terms)}$와 같이 실수배한 행렬은 구했으나 ${terms.slice(1).every(([c]) => c < 0) ? "빼기" : terms.slice(1).every(([c]) => c > 0) ? "더하기" : "더하고 빼기"}를 마치지 못했다.`,
            [
              `$X$의 $(i, j)$ 성분을 $x_{ij}$로 놓고 처음 등식의 같은 자리의 성분끼리 등식을 세워 풀어도 된다.`,
              mat(X),
            ],
            [`$B$를 실수배할 때 음수인 성분의 부호를 빠뜨렸다.`, mat(lost)],
            mat(X),
          ),
          `구한 $X$를 처음 등식에 넣으면 양변의 같은 자리의 성분이 모두 같다.`,
          `따라서 $X=${mat(X)}$이다.`,
        ],
      };
    },
    check([a, b, equation]) {
      const known = { A: readM(a), B: readM(b) };
      const { X } = solveMats([equation], known, ["X"]);
      const [l, r] = equation.split("=").map((s) => put(E(s), "O", 0));
      const D = plus(l, r, -1);
      const rest = put(D, "X", 0);
      const Xs = times(rest, n(-1, num(coef(D, "X", 1))));
      return res(
        `$X=${showM(ints(X)).slice(1, -1)}$`,
        [eq("X", Xs)],
        [eq("X", Xs)],
      );
    },
  }),
];
