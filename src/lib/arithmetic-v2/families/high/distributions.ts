import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  listed,
  numberAnswer,
  plus,
  q,
  readSurd,
  shown,
  surd,
  surdAnswer,
  times,
  withEul,
  type Q,
} from "./algebraShared";
import { near, power, thin } from "./calculusShared";
import { rowsOf, view } from "./common2Shared";
import { namedAnswer, range, rational, readNamed, once } from "./core";
import { sumOf } from "./geometryShared";
import {
  B,
  between,
  C,
  choose,
  distribution,
  E,
  fr,
  is,
  it,
  ital,
  items,
  meanOf,
  Pr,
  SD,
  sentence,
  spread,
  SQ,
  tosses,
  unitOf,
  V,
  varianceOf,
} from "./statisticsShared";

const variable = unitOf("확률변수와 확률분포");
const discrete = unitOf("이산확률변수");
const continuous = unitOf("연속확률변수");
const binomial = unitOf("이항분포");

const X = it("X");
const total = (w: readonly number[]) => w.reduce((s, k) => s + k, 0);

// ───────────────────────── 평균 · 분산 · 표준편차 ─────────────────────────

/** 0 = 평균, 1 = 분산, 2 = 표준편차 */
const MOMENT = [E, V, SD];
const momentAnswer = (kind: number, v: Q) =>
  kind < 2 ? numberAnswer(...v) : surdAnswer(surd(0, 1, v[0] * v[1], v[1]));
/** kind 가 2 이면 x 는 분산이다. */
const momentIs = (answer: ArithmeticV2Answer, kind: number, x: number) =>
  kind < 2 ? is(answer, x) : near(readSurd(answer), Math.sqrt(x), 1e-9);
/** aX + b */
const linear = (a: number, b: number, t: boolean) =>
  sumOf([
    [a, ital("X", t)],
    [b, ""],
  ]);

// ───────────────────────── 확률분포표 ─────────────────────────

const VALUES: readonly number[][] = [
  [0, 1, 2],
  [1, 2, 3],
  [0, 1, 2, 3],
  [1, 2, 3, 4],
  [-1, 0, 1],
  [2, 4, 6],
  [-2, 0, 2],
  [0, 2, 4],
  [1, 3, 5],
  [0, 1, 3],
  [-1, 0, 1, 2],
];
/** [값의 번호, 무게 …]. 무게의 합이 분모다. */
const TABLES: () => readonly number[][] = once(() =>
  VALUES.flatMap((xs, i) =>
    [4, 5, 6, 8, 10, 12].flatMap((D) =>
      rowsOf(
        Array.from({ length: xs.length }, () => range(1, D - xs.length + 1)),
        (w) => total(w) === D && thin(D > 6 ? 3 : 1, i, ...w),
      )
        // 모두 약분되면 분모가 작은 표와 겹친다.
        .filter((w) => w.some((k) => q(k, D)[1] === D))
        .map((w) => [i, ...w]),
    ),
  ),
);
const tableOf = ([i, ...w]: readonly number[], t: boolean) =>
  distribution(
    VALUES[i],
    w.map((k) => fr(q(k, total(w)), t)),
    t,
  );
const shares = (w: readonly number[]) => w.map((k) => k / total(w));
const TABLE = `확률변수 ${X}의 확률분포가 다음 표와 같을 때,`;
const pickTables = (every: number, keep: (v: readonly number[]) => boolean) =>
  TABLES().filter((v) => keep(v) && thin(every, 9, ...v));

const cell = (k: number) => (k === 1 ? "a" : `${k}a`);
const missing = variable(
  "ps-pmf-missing-value",
  "확률분포표에서 상수 구하기",
  "확률의 총합이 1임을 이용하여 방정식을 세웁니다.",
  // [표 …, 문자가 있는 칸, 둘째 칸(-1 = 없음)]
  () =>
    TABLES().flatMap((v) => {
      const w = v.slice(1);
      return w.flatMap((_, i) =>
        [-1, ...range(i + 1, w.length - 1)]
          .filter(
            (j) =>
              j < 0 ||
              (w[j] % w[i] === 0 && w[j] / w[i] <= 3 && w.length > 3) ||
              (w[j] === 2 * w[i] && w.length === 3),
          )
          .filter((j) => thin(j < 0 ? 16 : 7, ...v, i, j))
          .map((j) => [...v, i, j]),
      );
    }),
  (row) => {
    const [i, j] = row.slice(-2);
    const [at, ...w] = row.slice(0, -2);
    const D = total(w);
    return view(
      `${TABLE} 상수 $a$의 값을 구하시오.`,
      (t) =>
        distribution(
          VALUES[at],
          w.map((k, c) =>
            c === i ? "a" : c === j ? cell(k / w[i]) : fr(q(k, D), t),
          ),
          t,
        ),
      () => {
        const known = w.reduce(
          (s, k, c) => (c === i || c === j ? s : s + k),
          0,
        );
        return numberAnswer(D - known, D * (j < 0 ? 1 : 1 + w[j] / w[i]));
      },
      (answer) => is(answer, w[i] / D),
    );
  },
);
const tableProbability = variable(
  "ps-pmf-interval-probability",
  "확률분포표에서 범위의 확률 구하기",
  "범위에 속하는 확률변수의 값의 확률을 모두 더합니다.",
  // [표 …, 종류(0 사이, 1 이상, 2 이하), 앞의 끝, 뒤의 끝]
  () =>
    TABLES()
      .filter((v) => v.length > 4)
      .flatMap((v) => {
        const xs = VALUES[v[0]];
        return rowsOf([range(0, 2), range(0, 3), range(0, 3)])
          .filter(
            ([kind, i, j]) =>
              (kind === 0
                ? i < j && j - i < 3
                : j === 0 && (kind === 1 ? i > 0 && i < 3 : i > 0 && i < 3)) &&
              j < xs.length &&
              thin(38, ...v, kind, i, j),
          )
          .map((r) => [...v, ...r]);
      }),
  (row) => {
    const [kind, i, j] = row.slice(-3);
    const [at, ...w] = row.slice(0, -3);
    const xs = VALUES[at];
    return view(
      `${TABLE} $${between(kind, String(xs[i]), String(xs[j]), true)}$의 값을 구하시오.`,
      (t) => tableOf([at, ...w], t),
      () =>
        numberAnswer(
          total(
            kind === 0
              ? w.slice(i, j + 1)
              : kind === 1
                ? w.slice(i)
                : w.slice(0, i + 1),
          ),
          total(w),
        ),
      (answer) => {
        const outside = xs.reduce(
          (s, x, k) =>
            s +
            ((kind === 0 && (x < xs[i] || x > xs[j])) ||
            (kind === 1 && x < xs[i]) ||
            (kind === 2 && x > xs[i])
              ? w[k] / total(w)
              : 0),
          0,
        );
        return is(answer, 1 - outside);
      },
    );
  },
);
/** 확률질량함수의 꼴 [식, k 를 뺀 값, k 가 나누는가] */
const FORMS: readonly (readonly [
  (c: number, t: boolean) => string,
  (x: number, c: number) => Q,
  boolean,
])[] = [
  [() => "kx", (x) => [x, 1], false],
  [(_, t) => `k${power("x", 2, t)}`, (x) => [x * x, 1], false],
  [
    (_, t) => (t ? "\\frac{k}{x(x + 1)}" : "k/(x(x + 1))"),
    (x) => [1, x * (x + 1)],
    false,
  ],
  [(c) => `k(x + ${c})`, (x, c) => [x + c, 1], false],
  [(c) => `k(${c} - x)`, (x, c) => [c - x, 1], false],
  [
    (_, t) => `k${t ? " \\times " : "×"}${t ? "2^{x}" : "2^x"}`,
    (x) => [2 ** x, 1],
    false,
  ],
  [(_, t) => (t ? "\\frac{x}{k}" : "x/k"), (x) => [x, 1], true],
  [
    (c, t) => (t ? `\\frac{x + ${c}}{k}` : `(x + ${c})/k`),
    (x, c) => [x + c, 1],
    true,
  ],
];
const xList = (n: number, t: boolean) => {
  const list =
    n > 5 ? [1, 2, 3, t ? "\\cdots" : "⋯", n] : range(1, n).map(String);
  const line = `(x=${list.join(t ? ",\\ " : ", ")})`;
  return t ? `{${line}}` : line;
};
const formula = (kind: number, n: number, c: number, t: boolean) =>
  `${Pr(`${ital("X", t)}=x`, t)}=${FORMS[kind][0](c, t)}${t ? "\\ \\ \\allowbreak " : " "}${xList(n, t)}`;
const FORMULA_ROWS = once(() =>
  rowsOf([range(0, 7), range(3, 9), range(0, 10)], ([kind, n, c]) =>
    kind === 3 || kind === 7
      ? c > 0 && c < 4
      : kind === 4
        ? c > n && c < n + 3
        : c === 0 && (kind !== 5 || n < 7),
  ),
);
const MASS = `확률변수 ${X}의 확률질량함수가 다음과 같을 때,`;
const pmfConstant = variable(
  "ps-pmf-formula-constant",
  "확률질량함수의 상수 구하기",
  "확률변수의 모든 값에 대한 확률의 합이 1임을 이용합니다.",
  () => FORMULA_ROWS(),
  ([kind, n, c]) =>
    view(
      `${MASS} 상수 $k$의 값을 구하시오.`,
      (t) => formula(kind, n, c, t),
      () => {
        const sum = range(1, n).reduce<Q>(
          (s, x) => plus(s, FORMS[kind][1](x, c)),
          [0, 1],
        );
        return FORMS[kind][2]
          ? numberAnswer(...sum)
          : numberAnswer(sum[1], sum[0]);
      },
      (answer) => {
        const sum = [
          (n * (n + 1)) / 2,
          (n * (n + 1) * (2 * n + 1)) / 6,
          n / (n + 1),
          (n * (n + 1)) / 2 + n * c,
          n * c - (n * (n + 1)) / 2,
          2 ** (n + 1) - 2,
          (n * (n + 1)) / 2,
          (n * (n + 1)) / 2 + n * c,
        ][kind];
        return is(answer, kind > 5 ? sum : 1 / sum);
      },
    ),
);
const pmfProbability = variable(
  "ps-pmf-formula-probability",
  "확률질량함수에서 확률 구하기",
  "확률의 총합으로 상수를 먼저 구한 뒤 알맞은 확률을 더합니다.",
  // [꼴, n, c, 종류(1 이상, 2 이하), 끝]
  () =>
    FORMULA_ROWS().flatMap((v) =>
      rowsOf([[1, 2], range(2, 8)])
        .filter(([, e]) => e < v[1] && thin(5, ...v, e))
        .map((r) => [...v, ...r]),
    ),
  ([kind, n, c, side, e]) =>
    view(
      `${MASS} $${between(side, String(e), "", true)}$의 값을 구하시오. (단, $k$는 상수이다.)`,
      (t) => formula(kind, n, c, t),
      () => {
        const sum = (list: readonly number[]) =>
          list.reduce<Q>((s, x) => plus(s, FORMS[kind][1](x, c)), [0, 1]);
        const [part, all] = [
          sum(side === 1 ? range(e, n) : range(1, e)),
          sum(range(1, n)),
        ];
        return numberAnswer(part[0] * all[1], part[1] * all[0]);
      },
      (answer) => {
        const f = (x: number) =>
          [x, x * x, 1 / x - 1 / (x + 1), x + c, c - x, 2 ** x, x, x + c][kind];
        let [good, all] = [0, 0];
        for (let x = n; x >= 1; x--) {
          all += f(x);
          if (side === 1 ? x >= e : x <= e) good += f(x);
        }
        return is(answer, good / all);
      },
    ),
);
/** 확률 여러 개를 차례로 적는 답. */
const chances = shown(
  "expression",
  (v, t) =>
    v
      .flatMap((n, i) =>
        i % 2
          ? []
          : [`${Pr(`${ital("X", t)}=${i / 2}`, t)}=${fr([n, v[i + 1]], t)}`],
      )
      .map((p) => (t ? `{${p}}` : p))
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 3 &&
    v.length % 2 === 0 &&
    v.every((n, i) => i % 2 === 1 || (n > 0 && q(n, v[i + 1])[1] === v[i + 1])),
);
const pmfBalls = variable(
  "ps-pmf-from-trial",
  "시행에서 확률변수의 확률분포 구하기",
  "확률변수가 가질 수 있는 값마다 조합을 이용하여 확률을 구합니다.",
  // [흰 공, 검은 공, 꺼내는 수]
  () =>
    rowsOf(
      [range(2, 7), range(2, 7), [2, 3]],
      ([w, b, r]) => w + b <= 11 && w >= r && b >= r,
    ),
  ([w, b, r]) =>
    view(
      `다음 공이 들어 있는 주머니에서 임의로 $${r}$개의 공을 동시에 꺼낼 때, 나오는 흰 공의 개수를 확률변수 ${X}라 하자. ${range(
        0,
        r,
      )
        .map((k) => `$${Pr(`${ital("X", true)}=${k}`, true)}$`)
        .join(", ")}의 값을 각각 구하시오.`,
      (t) =>
        items(
          [
            ["흰 공", w, "개"],
            ["검은 공", b, "개"],
          ],
          t,
        ),
      () =>
        chances.write(
          ...range(0, r).flatMap((k) => [
            ...q(choose(w, k) * choose(b, r - k), choose(w + b, r)),
          ]),
        ),
      (answer) => {
        const v = chances.read(answer);
        if (!v || v.length !== 2 * r + 2) return false;
        // 한 개씩 차례로 꺼낸다고 보고 [꺼낸 흰 공의 수] 마다의 확률을 쌓는다.
        let row = [1];
        for (let i = 0; i < r; i++) {
          const next = Array<number>(i + 2).fill(0);
          row.forEach((p, k) => {
            const left = w + b - i;
            next[k + 1] += (p * (w - k)) / left;
            next[k] += (p * (b - (i - k))) / left;
          });
          row = next;
        }
        return row.every((p, k) => near(v[2 * k] / v[2 * k + 1], p, 1e-9));
      },
    ),
);

// ───────────────────────── 이산확률변수 ─────────────────────────

const momentTable = (
  id: string,
  title: string,
  help: string,
  kind: number,
  rows: () => readonly (readonly number[])[],
) =>
  discrete(
    id,
    title,
    help,
    () => rows().map((v) => [...v]),
    ([i, ...w]) =>
      view(
        `${TABLE} $${MOMENT[kind](ital("X", true), true)}$의 값을 구하시오.`,
        (t) => tableOf([i, ...w], t),
        () => momentAnswer(kind, (kind ? varianceOf : meanOf)(VALUES[i], w)),
        (answer) =>
          momentIs(answer, kind, spread(VALUES[i], shares(w))[kind ? 1 : 0]),
      ),
  );
const meanTable = momentTable(
  "ps-discrete-mean",
  "확률분포표에서 평균 구하기",
  "확률변수의 값과 그 확률을 각각 곱하여 모두 더합니다.",
  0,
  () => pickTables(3, () => true),
);
const varianceTable = momentTable(
  "ps-discrete-variance",
  "확률분포표에서 분산 구하기",
  "제곱의 평균에서 평균의 제곱을 뺍니다.",
  1,
  () => pickTables(1, ([i, ...w]) => meanOf(VALUES[i], w)[1] < 3),
);
const deviationTable = momentTable(
  "ps-discrete-standard-deviation",
  "확률분포표에서 표준편차 구하기",
  "분산을 구한 뒤 양의 제곱근을 구합니다.",
  2,
  () =>
    pickTables(1, ([i, ...w]) => {
      const [n, d] = varianceOf(VALUES[i], w);
      const [, , r, under] = surd(0, 1, n * d, d);
      return meanOf(VALUES[i], w)[1] < 3 && r < 40 && under < 7;
    }),
);
const meanBalls = discrete(
  "ps-discrete-mean-from-trial",
  "시행에서 확률변수의 평균 구하기",
  "확률분포를 구한 뒤 값과 확률을 각각 곱하여 더합니다.",
  // [흰 공, 검은 공, 꺼내는 수, 검은 공을 세는가]
  () =>
    rowsOf(
      [range(2, 6), range(2, 6), [2, 3], [0, 1]],
      ([w, b, r]) => w + b <= 9 && w >= r - 1 && b >= r - 1,
    ),
  ([w, b, r, black]) =>
    view(
      `다음 공이 들어 있는 주머니에서 임의로 $${r}$개의 공을 동시에 꺼낼 때, 나오는 ${black ? "검은" : "흰"} 공의 개수를 확률변수 ${X}라 하자. $${E(ital("X", true), true)}$의 값을 구하시오.`,
      (t) =>
        items(
          [
            ["흰 공", w, "개"],
            ["검은 공", b, "개"],
          ],
          t,
        ),
      () => {
        const [a, c] = black ? [b, w] : [w, b];
        const top = range(0, r).reduce(
          (s, k) =>
            k > a || r - k > c ? s : s + k * choose(a, k) * choose(c, r - k),
          0,
        );
        return numberAnswer(top, choose(w + b, r));
      },
      // 공 하나가 뽑힐 확률은 어느 공이나 r/(w+b) 다.
      (answer) => is(answer, (r * (black ? b : w)) / (w + b)),
    ),
);
const square = (t: boolean) => SQ(ital("X", t), t);
const SQUARES: readonly (readonly [readonly number[], number])[] = [
  // 0 = E(X), 1 = V(X), 2 = σ(X), 3 = E(X²)
  [[0, 3], 1],
  [[0, 3], 2],
  [[0, 1], 3],
  [[0, 2], 3],
];
const letterOf = (k: number, t: boolean) =>
  k === 3 ? E(square(t), t) : MOMENT[k](ital("X", t), t);
const squareMean = discrete(
  "ps-discrete-square-mean",
  "평균과 제곱의 평균, 분산의 관계",
  "분산은 제곱의 평균에서 평균의 제곱을 뺀 값입니다.",
  // [묻는 방식, 평균, 분산]
  () =>
    rowsOf(
      [range(0, 3), [-4, -3, -2, 2, 3, 4, 5, 6, 7, 8], range(1, 25)],
      ([mode, m, v]) =>
        (mode !== 3 || Number.isInteger(Math.sqrt(v))) &&
        thin(mode === 3 ? 1 : mode === 1 ? 3 : 4, mode, m, v),
    ),
  ([mode, m, v]) => {
    const [known, asked] = SQUARES[mode];
    const values: readonly string[] = [
      String(m),
      String(v),
      String(Math.sqrt(v)),
      String(m * m + v),
    ];
    return view(
      `확률변수 ${X}에 대하여 다음이 성립할 때, $${letterOf(asked, true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          known.map((k) => `${letterOf(k, t)}=${values[k]}`),
          t,
        ),
      () =>
        asked === 3 ? numberAnswer(m * m + v) : momentAnswer(asked, [v, 1]),
      (answer) => {
        // 평균에서 √v 만큼 떨어진 두 값을 반반으로 갖는 확률변수로 확인한다.
        const xs = [m - Math.sqrt(v), m + Math.sqrt(v)];
        const [, two] = spread(xs, [0.5, 0.5]);
        return asked === 3
          ? is(answer, (xs[0] ** 2 + xs[1] ** 2) / 2)
          : momentIs(answer, asked, two);
      },
    );
  },
);
const linearMoment = discrete(
  "ps-linear-transform-moments",
  "확률변수의 일차식의 평균, 분산, 표준편차 구하기",
  "평균은 같은 일차식에 대입하고, 분산에는 일차항의 계수의 제곱을, 표준편차에는 계수의 절댓값을 곱합니다.",
  // [종류, a, b, 주어진 값]
  () =>
    rowsOf(
      [
        range(0, 2),
        [-4, -3, -2, -1, 2, 3, 4, 5],
        [-5, -3, -2, -1, 1, 2, 4, 7],
        range(2, 12),
      ],
      ([kind, a, b, v]) =>
        thin(10, kind, a, b, v) && (a !== -1 || kind === 0 || b > 0),
    ),
  ([kind, a, b, v]) =>
    view(
      `확률변수 ${X}에 대하여 다음이 성립할 때, $${MOMENT[kind](linear(a, b, true), true)}$의 값을 구하시오.`,
      (t) => `${MOMENT[kind](ital("X", t), t)}=${v}`,
      () => numberAnswer([a * v + b, a * a * v, Math.abs(a) * v][kind]),
      (answer) => {
        // 두 값을 반반으로 갖는 확률변수를 옮겨 본다.
        const s = kind === 0 ? 1 : kind === 1 ? Math.sqrt(v) : v;
        const m = kind === 0 ? v : 3;
        const [mean, variance] = spread(
          [a * (m - s) + b, a * (m + s) + b],
          [0.5, 0.5],
        );
        return is(answer, [mean, variance, Math.sqrt(variance)][kind]);
      },
    ),
);
const linearTable = discrete(
  "ps-linear-transform-table",
  "확률분포표에서 일차식의 평균, 분산, 표준편차 구하기",
  "주어진 확률변수의 평균과 분산을 먼저 구한 뒤 일차식의 평균과 분산을 구합니다.",
  // [표 …, 종류, a, b]
  () =>
    TABLES()
      .filter((v) => {
        const w = v.slice(1);
        return meanOf(VALUES[v[0]], w)[1] < 3;
      })
      .flatMap((v) =>
        rowsOf([range(0, 2), [-3, -2, 2, 3, 4], [-3, -1, 1, 2, 5]])
          .filter(([kind, a, b]) => {
            if (!thin(70, ...v, kind, a, b)) return false;
            const [n, d] = varianceOf(VALUES[v[0]], v.slice(1));
            const [, , r, under] = surd(0, 1, n * d, d);
            return kind < 2 || (r < 30 && under < 7);
          })
          .map((r) => [...v, ...r]),
      ),
  (row) => {
    const [kind, a, b] = row.slice(-3);
    const [i, ...w] = row.slice(0, -3);
    return view(
      `${TABLE} $${MOMENT[kind](linear(a, b, true), true)}$의 값을 구하시오.`,
      (t) => tableOf([i, ...w], t),
      () =>
        momentAnswer(
          kind,
          kind === 0
            ? plus(times([a, 1], meanOf(VALUES[i], w)), [b, 1])
            : times([a * a, 1], varianceOf(VALUES[i], w)),
        ),
      (answer) =>
        momentIs(
          answer,
          kind,
          spread(
            VALUES[i].map((x) => a * x + b),
            shares(w),
          )[kind ? 1 : 0],
        ),
    );
  },
);
const AB = ["a", "b"];
const pairAnswer = (a: Q, b: Q) =>
  namedAnswer(AB, [rational(...a), rational(...b)]);
const readPair = (answer: ArithmeticV2Answer) =>
  readNamed(answer, AB)?.map(([n, d]) => Number(n) / Number(d)) ?? null;
const linearFind = discrete(
  "ps-linear-transform-find",
  "평균과 분산으로 일차식의 계수와 상수항 구하기",
  "분산의 관계에서 일차항의 계수를, 평균의 관계에서 상수항을 구합니다.",
  // [E(X), V(X), a, b]
  () =>
    rowsOf(
      [
        range(2, 9),
        [1, 2, 3, 4, 5, 6, 9],
        range(2, 5),
        [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5],
      ],
      (v) => thin(14, ...v),
    ),
  ([m, v, a, b]) => {
    const Y = (t: boolean) => ital("Y", t);
    return view(
      `두 확률변수 ${X}, ${it("Y")}에 대하여 $${Y(true)}=a${ital("X", true)} + b$이고 다음이 성립할 때, 두 상수 $a$, $b$의 값을 각각 구하시오. (단, $a$는 양수이다.)`,
      (t) =>
        listed(
          [
            `${E(ital("X", t), t)}=${m}`,
            `${V(ital("X", t), t)}=${v}`,
            `${E(Y(t), t)}=${a * m + b}`,
            `${V(Y(t), t)}=${a * a * v}`,
          ],
          t,
        ),
      () => pairAnswer([a, 1], [b, 1]),
      (answer) => {
        const p = readPair(answer);
        if (!p || p[0] <= 0) return false;
        const s = Math.sqrt(v);
        const [mean, variance] = spread(
          [p[0] * (m - s) + p[1], p[0] * (m + s) + p[1]],
          [0.5, 0.5],
        );
        return near(mean, a * m + b, 1e-9) && near(variance, a * a * v, 1e-9);
      },
    );
  },
);
const tableUnknowns = discrete(
  "ps-discrete-mean-find-probabilities",
  "평균이 주어진 확률분포표에서 상수 구하기",
  "확률의 총합이 1이라는 식과 평균에 대한 식을 연립합니다.",
  // [표 …, 칸, 칸]
  () =>
    TABLES().flatMap((v) => {
      const xs = VALUES[v[0]];
      return rowsOf([range(0, 3), range(0, 3)])
        .filter(([i, j]) => i < j && j < xs.length && thin(20, ...v, i, j))
        .map((r) => [...v, ...r]);
    }),
  (row) => {
    const [i, j] = row.slice(-2);
    const [at, ...w] = row.slice(0, -2);
    const D = total(w);
    const xs = VALUES[at];
    const m = meanOf(xs, w);
    return view(
      `확률변수 ${X}의 확률분포가 다음 표와 같고 $${E(ital("X", true), true)}=${fr(m, true)}$일 때, 두 상수 $a$, $b$의 값을 각각 구하시오.`,
      (t) =>
        distribution(
          xs,
          w.map((k, c) => (c === i ? "a" : c === j ? "b" : fr(q(k, D), t))),
          t,
        ),
      () => pairAnswer(q(w[i], D), q(w[j], D)),
      (answer) => {
        const p = readPair(answer);
        if (!p) return false;
        const ps = w.map((k, c) => (c === i ? p[0] : c === j ? p[1] : k / D));
        return (
          near(
            ps.reduce((s, x) => s + x, 0),
            1,
            1e-9,
          ) && near(spread(xs, ps)[0], m[0] / m[1], 1e-9)
        );
      },
    );
  },
);

// ───────────────────────── 연속확률변수 ─────────────────────────

/** 확률밀도함수의 꼴: 식과 (a 를 뺀) 값. 범위는 lo ≤ x ≤ hi. */
const DENSITIES: readonly (readonly [
  (lo: number, hi: number) => string,
  (x: number, lo: number, hi: number) => number,
])[] = [
  [() => "", () => 1],
  [() => "x", (x) => x],
  [(_, hi) => `(${hi} - x)`, (x, _, hi) => hi - x],
  [(lo) => `(x ${lo < 0 ? "+" : "-"} ${Math.abs(lo)})`, (x, lo) => x - lo],
  [() => "|x|", (x) => Math.abs(x)],
];
const DENSITY_ROWS = once(() =>
  rowsOf(
    [range(0, 4), range(-6, 6), range(1, 10)],
    ([kind, lo, hi]) =>
      hi > lo &&
      (kind === 0
        ? hi - lo > 1 && hi - lo < 11 && lo > -4 && lo < 4 && thin(2, lo, hi)
        : kind === 1
          ? lo >= 0 && lo < 4 && hi < 9 && hi - lo > (lo ? 0 : 1)
          : kind === 2
            ? lo === 0 && hi > 1
            : kind === 3
              ? lo !== 0 && lo > -5 && hi - lo < 8 && hi - lo > 1 && lo < 5
              : lo === -hi && hi < 7),
  ),
);
/** 밀도의 넓이(a = 1) × 2. 삼각형과 사다리꼴의 넓이 공식으로. */
const doubled = (
  [kind, lo, hi]: readonly number[],
  from: number,
  to: number,
): number => {
  const f = (x: number) => DENSITIES[kind][1](x, lo, hi);
  // |x| 는 0 에서 꺾인다.
  return kind === 4 && from < 0 && to > 0
    ? (f(from) + f(0)) * -from + (f(0) + f(to)) * to
    : (f(from) + f(to)) * (to - from);
};
const strips = (
  [kind, lo, hi]: readonly number[],
  from: number,
  to: number,
) => {
  const n = 4000;
  const h = (to - from) / n;
  let sum = 0;
  for (let i = 0; i < n; i++)
    sum += h * DENSITIES[kind][1](from + (i + 0.5) * h, lo, hi);
  return sum;
};
const domain = (lo: number, hi: number, t: boolean) =>
  `(${lo}${t ? " \\le " : "≤"}x${t ? " \\le " : "≤"}${hi})`;
const density = (
  coefficient: string,
  [kind, lo, hi]: readonly number[],
  t: boolean,
) =>
  `f(x)=${coefficient}${DENSITIES[kind][0](lo, hi)}${t ? "\\ \\ \\allowbreak " : " "}${domain(lo, hi, t)}`;
const DENSITY = `연속확률변수 ${X}의 확률밀도함수가 다음과 같을 때,`;
const densityConstant = continuous(
  "ps-density-constant",
  "확률밀도함수의 상수 구하기",
  "확률밀도함수의 그래프와 x축 사이의 넓이가 1임을 이용합니다.",
  () => DENSITY_ROWS(),
  (v) =>
    view(
      `${DENSITY} 상수 $a$의 값을 구하시오.`,
      (t) => density("a", v, t),
      () => numberAnswer(2, doubled(v, v[1], v[2])),
      (answer) => {
        const a = strips(v, v[1], v[2]);
        return near(
          Number(answer.exact[0]) / Number(answer.exact[1]),
          1 / a,
          1e-6,
        );
      },
    ),
);
/** 구간의 확률 [꼴 셋, 종류, 끝, 끝]. 끝은 0.5 씩의 눈금이다. */
const densityRows = (every: number) =>
  DENSITY_ROWS().flatMap((v) => {
    const [, lo, hi] = v;
    return rowsOf([
      range(0, 2),
      range(2 * lo + 1, 2 * hi - 1),
      range(2 * lo + 1, 2 * hi - 1),
    ])
      .filter(
        ([kind, c, d]) =>
          (kind === 0 ? c < d : d === 2 * lo + 1) &&
          (c % 2 === 0 || hi - lo < 4) &&
          (kind > 0 || d % 2 === 0 || hi - lo < 4) &&
          thin(every, ...v, kind, c, d),
      )
      .map((r) => [...v, ...r]);
  });
const densityType = (
  id: string,
  title: string,
  help: string,
  known: boolean,
  every: number,
) =>
  continuous(
    id,
    title,
    help,
    () => densityRows(every),
    ([kind, lo, hi, side, c, d]) => {
      const form = [kind, lo, hi];
      const [from, to] = [
        side === 2 ? lo : c / 2,
        side === 0 ? d / 2 : side === 1 ? hi : c / 2,
      ];
      const end = (k: number, t: boolean) => fr(q(k, 2), t);
      return view(
        `${DENSITY} $${between(side, end(c, true), end(d, true), true)}$의 값을 구하시오.${known ? "" : " (단, $a$는 상수이다.)"}`,
        (t) => {
          if (!known) return density("a", form, t);
          const [n, m] = q(2, doubled(form, lo, hi));
          const body = kind === 0 || n !== m ? fr([n, m], t) : "";
          return density(!t && kind && m > 1 ? `(${body})` : body, form, t);
        },
        () => {
          // 끝이 0.5 의 배수라 네 배 하면 정수다.
          const part = doubled(form, from, to) * 4;
          return numberAnswer(part, doubled(form, lo, hi) * 4);
        },
        (answer) =>
          near(
            Number(answer.exact[0]) / Number(answer.exact[1]),
            strips(form, from, to) / strips(form, lo, hi),
            1e-5,
          ),
      );
    },
  );
const densityProbability = densityType(
  "ps-density-probability",
  "확률밀도함수에서 확률 구하기",
  "주어진 범위에서 확률밀도함수의 그래프와 x축 사이의 넓이를 구합니다.",
  true,
  9,
);
const densityUnknown = densityType(
  "ps-density-constant-probability",
  "상수가 있는 확률밀도함수에서 확률 구하기",
  "전체 넓이가 1임을 이용하여 상수를 먼저 구한 뒤 구하는 범위의 넓이를 구합니다.",
  false,
  9,
);

// ───────────────────────── 이항분포 ─────────────────────────

const CHANCES: readonly Q[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [1, 6],
  [5, 6],
  [1, 10],
  [9, 10],
];
const TOSSED = new Map<string, readonly number[]>();
/** 이항분포의 평균 · 분산을 확률을 하나씩 쌓아 구한다. */
const byTossing = (n: number, [a, b]: Q) => {
  const key = `${n}|${a}|${b}`;
  const v = TOSSED.get(key) ?? spread(range(0, n), tosses(n, a / b));
  TOSSED.set(key, v);
  return v;
};
const meanB = (n: number, [a, b]: Q) => q(n * a, b);
const varB = (n: number, [a, b]: Q) => q(n * a * (b - a), b * b);
/** [확률의 번호, 시행 횟수] — 평균이 정수이고 표준편차가 간단한 것. */
const BINOMIALS = once(() =>
  rowsOf([range(0, CHANCES.length - 1), range(6, 225)], ([i, n]) => {
    const p = CHANCES[i];
    if (meanB(n, p)[1] > 1 || varB(n, p)[1] > 4) return false;
    const [a, b] = varB(n, p);
    return surd(0, 1, a * b, b)[2] < 12;
  }),
);
const follows = (n: number | string, i: number, t: boolean) =>
  B(n, fr(CHANCES[i], t), t);
const LAW = `확률변수 ${X}가 다음 이항분포를 따를 때,`;
const binomialMoments = binomial(
  "ps-binomial-moments",
  "이항분포의 평균, 분산, 표준편차 구하기",
  "평균은 시행 횟수와 확률의 곱, 분산은 여기에 여사건의 확률을 곱한 값, 표준편차는 분산의 양의 제곱근입니다.",
  () =>
    rowsOf([range(0, 2), range(0, BINOMIALS().length - 1)], ([kind, k]) =>
      thin(3, kind, ...BINOMIALS()[k]),
    ).map(([kind, k]) => [kind, ...BINOMIALS()[k]]),
  ([kind, i, n]) =>
    view(
      `${LAW} $${MOMENT[kind](ital("X", true), true)}$의 값을 구하시오.`,
      (t) => follows(n, i, t),
      () => momentAnswer(kind, (kind ? varB : meanB)(n, CHANCES[i])),
      (answer) =>
        momentIs(answer, kind, byTossing(n, CHANCES[i])[kind ? 1 : 0]),
    ),
);
const COUNTS: readonly (readonly [string, string, number])[] = [
  ["한 개의 동전을", "앞면이 나오는 횟수", 0],
  ["한 개의 주사위를", "6의 눈이 나오는 횟수", 9],
  ["한 개의 주사위를", "3의 배수의 눈이 나오는 횟수", 1],
  ["한 개의 주사위를", "4 이하의 눈이 나오는 횟수", 2],
  ["한 개의 주사위를", "1이 아닌 눈이 나오는 횟수", 10],
  ["서로 다른 두 개의 동전을 동시에", "모두 앞면이 나오는 횟수", 3],
  ["서로 다른 두 개의 동전을 동시에", "적어도 한 개는 앞면이 나오는 횟수", 4],
];
const binomialCounts = binomial(
  "ps-binomial-from-trial",
  "횟수를 나타내는 확률변수의 평균, 분산, 표준편차 구하기",
  "한 번의 시행에서 일어날 확률을 구하여 이항분포로 나타냅니다.",
  // [상황, 종류, 횟수]
  () =>
    rowsOf(
      [range(0, 6), range(0, 2), range(6, 225)],
      ([k, kind, n]) =>
        BINOMIALS().some((v) => v[0] === COUNTS[k][2] && v[1] === n) &&
        thin(3, k, kind, n),
    ),
  ([k, kind, n]) => {
    const [who, what, i] = COUNTS[k];
    return view(
      `${who} $${n}$번 던질 때, 다음 횟수를 확률변수 ${X}라 하자. $${MOMENT[kind](ital("X", true), true)}$의 값을 구하시오.`,
      (t) => sentence(what, t),
      () => momentAnswer(kind, (kind ? varB : meanB)(n, CHANCES[i])),
      (answer) => {
        // 눈 · 면을 직접 세어 한 번의 확률을 구한다.
        const share = [
          1 / 2,
          range(1, 6).filter((x) => x === 6).length / 6,
          range(1, 6).filter((x) => x % 3 === 0).length / 6,
          range(1, 6).filter((x) => x <= 4).length / 6,
          range(1, 6).filter((x) => x !== 1).length / 6,
          1 / 4,
          3 / 4,
        ][k];
        return momentIs(
          answer,
          kind,
          spread(range(0, n), tosses(n, share))[kind ? 1 : 0],
        );
      },
    );
  },
);
const binomialFind = binomial(
  "ps-binomial-find-parameters",
  "평균과 분산으로 이항분포 구하기",
  "분산을 평균으로 나누면 여사건의 확률이 됩니다.",
  () =>
    BINOMIALS().filter(
      (v) => varB(v[1], CHANCES[v[0]])[1] === 1 && thin(2, 5, ...v),
    ),
  ([i, n]) => {
    const p = CHANCES[i];
    const names = ["n", "p"];
    return view(
      `이항분포 $${B("n", "p", true)}$를 따르는 확률변수 ${X}에 대하여 다음이 성립할 때, $n$, $p$의 값을 각각 구하시오.`,
      (t) =>
        listed(
          [
            `${E(ital("X", t), t)}=${meanB(n, p)[0]}`,
            `${V(ital("X", t), t)}=${varB(n, p)[0]}`,
          ],
          t,
        ),
      () => namedAnswer(names, [rational(n), rational(...p)]),
      (answer) => {
        const v = readNamed(answer, names)?.map(
          ([a, b]) => Number(a) / Number(b),
        );
        if (!v || !Number.isInteger(v[0]) || v[1] <= 0 || v[1] >= 1)
          return false;
        const [m, s] = spread(range(0, v[0]), tosses(v[0], v[1]));
        return near(m, meanB(n, p)[0], 1e-8) && near(s, varB(n, p)[0], 1e-8);
      },
    );
  },
);
const binomialSize = binomial(
  "ps-binomial-find-number-of-trials",
  "평균이나 분산으로 시행 횟수 구하기",
  "평균이나 분산을 시행 횟수에 대한 식으로 나타내어 방정식을 풉니다.",
  // [종류, 확률, n]
  () =>
    rowsOf([range(0, 2), range(0, BINOMIALS().length - 1)])
      .map(([kind, k]) => [kind, ...BINOMIALS()[k]])
      .filter(([kind, i, n]) => {
        const [a, b] = varB(n, CHANCES[i]);
        return (
          (kind !== 1 || b === 1) &&
          (kind !== 2 || surd(0, 1, a * b, b)[2] === 1) &&
          thin(kind === 2 ? 1 : 3, 7, kind, i, n)
        );
      }),
  ([kind, i, n]) =>
    view(
      `이항분포 $${follows("n", i, true)}$${withEul(CHANCES[i][0])} 따르는 확률변수 ${X}에 대하여 다음이 성립할 때, 자연수 $n$의 값을 구하시오.`,
      (t) => {
        const v = (kind ? varB : meanB)(n, CHANCES[i]);
        const s = surd(0, 1, v[0] * v[1], v[1]);
        return `${MOMENT[kind](ital("X", t), t)}=${kind < 2 ? fr(v, t) : fr([s[0], s[3]], t)}`;
      },
      () => numberAnswer(n),
      (answer) => {
        const [p, r] = [
          CHANCES[i][0] / CHANCES[i][1],
          1 - CHANCES[i][0] / CHANCES[i][1],
        ];
        const f = (x: number) => [x * p, x * p * r, Math.sqrt(x * p * r)][kind];
        const works = range(1, 300).filter((x) => near(f(x), f(n), 1e-9));
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);
const binomialProbability = binomial(
  "ps-binomial-probability",
  "이항분포에서 확률 구하기",
  "이항분포의 확률질량함수에 값을 대입합니다.",
  // [확률, n, 종류(0 = 값 하나, 1 이상, 2 이하), r]
  () =>
    rowsOf(
      [range(0, 10), range(3, 7), range(0, 2), range(0, 7)],
      ([i, n, kind, r]) =>
        r <= n &&
        CHANCES[i][1] ** n <= 16000 &&
        (kind === 0 || (kind === 1 ? r >= n - 1 && r < n : r === 1)) &&
        thin(kind ? 2 : 3, i, n, kind, r),
    ),
  ([i, n, kind, r]) =>
    view(
      `${LAW} $${kind ? between(kind, String(r), "", true) : Pr(`${ital("X", true)}=${r}`, true)}$의 값을 구하시오.`,
      (t) => follows(n, i, t),
      () => {
        const [a, b] = CHANCES[i];
        const top = range(0, n)
          .filter((x) => (kind === 0 ? x === r : kind === 1 ? x >= r : x <= r))
          .reduce((s, x) => s + choose(n, x) * a ** x * (b - a) ** (n - x), 0);
        return numberAnswer(top, b ** n);
      },
      (answer) =>
        is(
          answer,
          tosses(n, CHANCES[i][0] / CHANCES[i][1]).reduce(
            (s, v, x) =>
              (kind === 0 ? x === r : kind === 1 ? x >= r : x <= r) ? s + v : s,
            0,
          ),
        ),
    ),
);
const binomialMass = binomial(
  "ps-binomial-mass-function",
  "확률질량함수를 보고 이항분포의 평균, 분산, 표준편차 구하기",
  "확률질량함수의 꼴에서 시행 횟수와 확률을 읽어 이항분포로 나타냅니다.",
  () =>
    rowsOf([range(0, 2), range(0, BINOMIALS().length - 1)])
      .map(([kind, k]) => [kind, ...BINOMIALS()[k]])
      .filter(([kind, i, n]) => i > 0 && n < 151 && thin(3, 11, kind, i, n)),
  ([kind, i, n]) =>
    view(
      `${MASS} $${MOMENT[kind](ital("X", true), true)}$의 값을 구하시오.`,
      (t) => {
        const [a, b] = CHANCES[i];
        const raised = (v: Q, e: string) =>
          t
            ? `\\left(${fr(v, t)}\\right)^{${e}}`
            : `(${fr(v, t)})^${e.length > 1 ? `(${e})` : e}`;
        const list = [0, 1, 2, t ? "\\cdots" : "⋯", n].join(t ? ",\\ " : ", ");
        return `${Pr(`${ital("X", t)}=x`, t)}=${C(n, "x", t)}${raised([a, b], "x")}${raised([b - a, b], `${n}-x`)}${t ? `\\ \\ \\allowbreak {(x=${list})}` : ` (x=${list})`}`;
      },
      () => momentAnswer(kind, (kind ? varB : meanB)(n, CHANCES[i])),
      (answer) =>
        momentIs(answer, kind, byTossing(n, CHANCES[i])[kind ? 1 : 0]),
    ),
);
const binomialLinear = binomial(
  "ps-binomial-linear-transform",
  "이항분포를 따르는 확률변수의 일차식의 평균과 분산",
  "이항분포의 평균과 분산을 먼저 구한 뒤 일차식의 평균과 분산을 구합니다.",
  // [종류(0 ~ 2, 3 = E(X²)), 확률, n, a, b]
  () =>
    rowsOf([
      range(0, 3),
      range(0, BINOMIALS().length - 1),
      [-3, -2, 2, 3, 4],
      [-5, -1, 1, 3, 4],
    ])
      .map(([kind, k, a, b]) => [kind, ...BINOMIALS()[k], a, b])
      .filter(
        ([kind, i, n, a, b]) =>
          n < 151 &&
          (kind < 3
            ? thin(110, kind, i, n, a, b)
            : a === 2 &&
              b === 1 &&
              varB(n, CHANCES[i])[1] === 1 &&
              thin(5, i, n)),
      ),
  ([kind, i, n, a, b]) =>
    view(
      `${LAW} $${kind === 3 ? E(square(true), true) : MOMENT[kind](linear(a, b, true), true)}$의 값을 구하시오.`,
      (t) => follows(n, i, t),
      () => {
        const [m, v] = [meanB(n, CHANCES[i]), varB(n, CHANCES[i])];
        if (kind === 3) return numberAnswer(...plus(times(m, m), v));
        return momentAnswer(
          kind,
          kind ? times([a * a, 1], v) : plus(times([a, 1], m), [b, 1]),
        );
      },
      (answer) => {
        const ps = tosses(n, CHANCES[i][0] / CHANCES[i][1]);
        if (kind === 3)
          return is(
            answer,
            ps.reduce((s, p, x) => s + p * x * x, 0),
          );
        return momentIs(
          answer,
          kind,
          spread(
            range(0, n).map((x) => a * x + b),
            ps,
          )[kind ? 1 : 0],
        );
      },
    ),
);

export const HIGH_DISTRIBUTION_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    missing,
    tableProbability,
    pmfConstant,
    pmfProbability,
    pmfBalls,
    meanTable,
    varianceTable,
    deviationTable,
    meanBalls,
    squareMean,
    linearMoment,
    linearTable,
    linearFind,
    tableUnknowns,
    densityConstant,
    densityProbability,
    densityUnknown,
    binomialMoments,
    binomialCounts,
    binomialFind,
    binomialSize,
    binomialProbability,
    binomialMass,
    binomialLinear,
  ];
