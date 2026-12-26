import { E, at, eq, res, poly, need } from "../../check";
import { spec } from "../../spec";
import { plot, type Pt } from "../../plot";
import { withGraph } from "../../graph";
import { expr, grid, tex, read, signed, bounded } from "./kit";
type A = [side: number, a: number, b: number, x: number, ys: number[]];
const xs = [1, 2, 3, 4, 5, 6];
const rows = [
  [4, 6, 2, 5, 1, 3],
  [3, 1, 6, 2, 4, 5],
  [5, 3, 6, 1, 4, 2],
  [2, 6, 3, 1, 5, 4],
  [6, 3, 5, 2, 1, 4],
  [4, 2, 5, 1, 6, 3],
  [3, 5, 1, 4, 6, 2],
  [2, 5, 3, 6, 4, 1],
  [6, 1, 4, 2, 5, 3],
];
const branches = ["그림을 먼저 읽기", "식에 먼저 넣기"];
const forms = ["g\\circ f", "f\\circ g"].map(
  (pair) =>
    "정의역이 $\\{x\\mid 1\\le x\\le 6\\}$인 함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. 함수 $g(x)=@$에 대하여 $(" +
    pair +
    ")(@)$의 값은?",
);
function graph(y: number[]) {
  return plot({
    equal: true,
    reach: [
      [0, 0],
      [6.4, 6.4],
    ],
    curves: y.slice(1).map((v, i) => ({
      c: [v - y[i]!, y[i]! - (v - y[i]!) * (i + 1)],
      on: [i + 1, i + 2] as const,
    })),
    dots: xs.map((x, i) => ({ at: [x, y[i]!] as Pt, guide: "xy" as const })),
    x: xs,
    y: xs,
  });
}
function solve(i: number, a: number, b: number, x: number, y: number[]) {
  const u = y[x - 1]!,
    v = a * x + b,
    p = a * u + b,
    q = y[v - 1]!;
  const answer = i ? q : p;
  const errors: [number, string][] = [
    [
      i ? p : q,
      "두 함수의 차례를 바꾸어 $" +
        (i ? "g(f(" : "f(g(") +
        x +
        "))=" +
        (i ? p : q) +
        "$을 구하였다.",
    ],
    [u, "함수 $f$만 적용하여 $f(" + x + ")=" + u + "$을 구하였다."],
    [v, "함수 $g$만 적용하여 $g(" + x + ")=" + v + "$을 구하였다."],
    [
      u + v,
      "두 함숫값을 더하여 $f(" +
        x +
        ")+g(" +
        x +
        ")=" +
        (u + v) +
        "$을 구하였다.",
    ],
  ];
  return { u, v, p, q, answer, errors };
}
const candidates: A[] = [];
for (const y of rows)
  for (const [i, a, x, v] of grid(
    [0, 1],
    [-2, -1, 1, 2],
    [2, 3, 4, 5],
    [2, 3, 4, 5],
  )) {
    const b = v - a * x;
    const g: A = [i, a, b, x, y];
    const { u, p, q, answer, errors } = solve(...g);
    const choices = [answer, ...errors.map((e) => e[0])];
    if (
      !b ||
      u === x ||
      x === v ||
      new Set(choices).size < 5 ||
      choices.some((c) => c < 1 || c > 12) ||
      [x, Math.abs(a), Math.abs(b), 1, 6].includes(answer) ||
      p === x ||
      q === x
    )
      continue;
    candidates.push(g);
  }
export const readGraph = spec<A>({
  key: "read-two-function-values",
  title: "그래프와 식에서 순서에 맞게 구하는 합성값",
  format: "객관식",
  difficulty: "기본",
  ability: "understanding",
  plan: "오른쪽 함수의 값을 먼저 찾고 그 값을 다른 함수의 입력으로 쓴다.",
  why: "그림에서 읽는 입력과 식에 넣는 입력을 구별해야 한다.",
  concepts: [1],
  pre: [],
  bundle: "순서와 대입",
  figure: { only: "꺾은선의 점과 눈금" },
  prompt: forms,
  args: [],
  more: {
    domain:
      "입력과 안쪽 함숫값은 2부터 5 사이, 그래프의 모든 꼭짓점은 정수 눈금에 둔다.",
    when: "차례를 바꿔도 그래프의 범위에 들고 값은 다르며 한 단계만 계산하거나 두 값을 더한 값도 서로 다르다.",
    branch: branches.join(" / "),
    load: "눈금 하나와 일차식 대입 한 번",
    each: () => candidates,
    test: (...g) => {
      const { answer, errors } = solve(...g);
      return bounded(
        answer,
        errors.map((e) => e[0]),
      );
    },
    same: (i, a, b, x, y) => [
      "꺾은선:" +
        [
          y,
          y.map((v) => 7 - v),
          y.slice().reverse(),
          y.map((v) => 7 - v).reverse(),
        ]
          .map((r) => r.join(""))
          .sort()[0],
      "그래프대입:" + Math.abs(a) + ":" + x + ":" + Math.abs(b),
    ],
    twin: (...g) => g.flat().join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[0]![0]),
    audit: (...g) => {
      const [i, a, b, t, y] = g;
      const F = (v: number) => y[v - 1]!,
        G = (v: number) => a * v + b;
      const { answer, errors } = solve(...g);
      const other = [i ? G(F(t)) : F(G(t)), F(t), G(t), G(t) + F(t)];
      return (
        errors.some(([v], j) => v !== other[j] || v === answer) && "보기 재계산"
      );
    },
  },
  make(...g) {
    const [i, a, b, x, y] = g;
    const { u, v, p, q, answer, errors } = solve(...g);
    const readAt = (t: number) =>
      "그래프에서 $x=" +
      t +
      "$일 때 $y=" +
      y[t - 1] +
      "$이므로 $f(" +
      t +
      ")=" +
      y[t - 1] +
      "$이다.";
    const put = (t: number) =>
      "$g(" +
      t +
      ")=" +
      (a === 1 ? "" : a === -1 ? "-" : a + "\\times ") +
      t +
      signed(b) +
      "=" +
      (a * t + b) +
      "$이다.";
    return {
      form: i,
      branch: branches[i]!,
      slots: [expr(a, b), x],
      answer: tex(answer),
      wrong: errors.map(([v, why]) => [tex(v), why] as const),
      steps: i
        ? [
            "$(f\\circ g)(" + x + ")=f(g(" + x + "))$이므로 " + put(x),
            readAt(v),
            "따라서 $(f\\circ g)(" + x + ")=" + q + "$이다.",
          ]
        : [
            "$(g\\circ f)(" + x + ")=g(f(" + x + "))$이다. " + readAt(x),
            put(u),
            "따라서 $(g\\circ f)(" + x + ")=" + p + "$이다.",
          ],
      figure: graph(y),
    };
  },
  check([slot, input], form, choices, axes, figure) {
    const curves = (
      figure as {
        curves: { coefficients: number[]; domain: [number, number] }[];
      }
    ).curves;
    need(curves.length === 5, "선분 수");
    const values = xs.map((x) => {
      const vals = curves
        .filter((c) => c.domain[0] <= x && x <= c.domain[1])
        .map((c) => c.coefficients.reduce((a, b) => a * x + b, 0));
      need(vals.length > 0 && new Set(vals).size === 1, "연결");
      return vals[0]!;
    });
    const x = read(input!),
      g = E(slot!),
      v = at(g, "x", x);
    need(xs.includes(v) && xs.includes(x), "합성할 입력");
    const answer = form ? values[v - 1]! : at(g, "x", values[x - 1]!);
    need(choices.includes(tex(answer)), "보기");
    return withGraph(
      res(tex(answer), [
        eq("f(" + (form ? v : x) + ")", values[(form ? v : x) - 1]!),
      ]),
      {
        equal: true,
        curves: curves.map((c) => ({ f: poly(c.coefficients), on: c.domain })),
        dots: values.map((v, i) => ({ at: [i + 1, v] as Pt })),
        x: axes.x,
        y: axes.y,
      },
    );
  },
});
