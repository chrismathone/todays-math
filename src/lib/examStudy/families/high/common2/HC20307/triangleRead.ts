import { withGraph } from "../../graph";
import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { plot } from "../../plot";
import { conclusionRule } from "../HC20304/conclusionRule";
import { ratio, tex, wrong, read } from "./kit";
type A = [i: number, a: number, c: number, b: number];
const branches = ["대칭축에 놓인 꼭짓점", "가로축에 놓인 꼭짓점"];
function extra(a: number): [number, number][] {
  switch (a) {
    case -2:
      return [
        [-4, 2],
        [2, -2],
      ];
    case 2:
      return [
        [-5, 2],
        [4, -2],
      ];
    case 5:
      return [
        [-3, -4],
        [2, 3],
      ];
    case 1:
      return [
        [-4, 2],
        [3, -5],
      ];
    default:
      throw Error("점의 입력");
  }
}
const prompts = [
  "직선 $y=x$ 위에서 $y$좌표가 $f(0)$인 점을 $\\mathrm{R}$이라 하자.",
  "$y=f^{-1}(x)$의 그래프가 $x$축과 만나는 점의 $x$좌표를 $k$라 하고, 점 $(2k+2,0)$을 $\\mathrm{R}$이라 하자.",
].map(
  (t) =>
    "두 집합 $X$, $Y$에 대하여 일대일대응 $f:X\\to Y$의 그래프는 다음 그림의 네 점 전체이다. 이 그래프 위에서 $x$좌표가 $@$인 점 $\\mathrm{P}$를 직선 $y=x$에 대하여 대칭이동한 점을 $\\mathrm{Q}$라 하자. " +
    t +
    " 삼각형 $\\mathrm{PQR}$의 넓이를 구하는 과정을 서술하시오.",
);
function solve(i: number, a: number, c: number, b: number) {
  const t = i ? 0 : b,
    r = i ? 2 * b + 2 : b;
  const d = Math.abs(a - c),
    h = Math.abs(a + c - r - t),
    answer = (d * h) / 2;
  return {
    t,
    d,
    h,
    answer,
    errors: [
      0,
      ...(i
        ? [(d * Math.abs(a + c - b)) / 2, (d * Math.abs(a + c - b - 2)) / 2]
        : []),
      answer / 2,
      2 * answer,
      (d * d) / 2,
      (h * h) / 2,
      (d * h) / 4,
      (d * Math.abs(a + c)) / 2,
      (d * Math.abs(a + c - b - (i ? b : 0))) / 2,
      (Math.abs(a - r) * Math.abs(c - t)) / 2,
      (d * Math.abs(a + c + r + t)) / 2,
    ],
  };
}
export const triangleRead = spec<A>({
  key: "triangle-from-symmetric-points",
  title: "역함수 그래프로 정하는 꼭짓점과 넓이",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "그림에서 두 점을 읽고 대칭인 점을 찾는다. 두 점 사이의 거리와 나머지 한 점에서 직선까지의 거리로 넓이를 구한다.",
  why: "한 점을 대칭이동하고 다른 점을 조건에 맞게 옮긴 뒤 길이 둘을 계산한다.",
  concepts: [1],
  pre: [],
  bundle: "대응점",
  figure: { only: "네 점의 좌표" },
  prompt: prompts,
  args: [],
  more: {
    domain: "세 좌표는 절댓값 7 이하의 정수",
    when: "대칭인 두 점을 겹치게 놓거나 셋째 꼭짓점을 원점으로 보거나 높이를 잘못 구해도 같은 답이 되지 않는다.",
    branch: branches.join(" / "),
    load: "대칭점과 두 거리 및 넓이",
    each: (): A[] => [
      [0, -2, 4, 5],
      [1, 2, -4, 6],
      [0, 5, 1, -2],
      [1, 1, 7, -3],
    ],
    test: (...g) => {
      const [, a, c, b] = g,
        { answer, errors } = solve(...g);
      return !answer ||
        !Number.isInteger(answer) ||
        a === c ||
        b === c ||
        [a, b, c].map(Math.abs).includes(answer)
        ? "점 위치"
        : wrong(answer, errors);
    },
    audit: (...g) => {
      const [i, a, c, b] = g,
        t = i ? 0 : b;
      const area = (y: number, x = b) =>
        Math.abs((a - y) * (a - x) - (c - y) * (c - x)) / 2;
      const { answer, errors } = solve(...g);
      const readWrong = extra(a).some(
        ([x, y]) =>
          (Math.abs(a - c) * Math.abs(a + c - (i ? 2 * y + 2 : 2 * y))) / 2 ===
            answer ||
          (Math.abs(x - y) * Math.abs(x + y - (i ? 2 * b + 2 : 2 * b))) / 2 ===
            answer,
      );
      return readWrong ||
        area(t, i ? 2 * b + 2 : b) !== answer ||
        area(0) === answer ||
        area(i ? b : 0) === answer ||
        errors[0] !== 0 ||
        wrong(answer, errors)
        ? "다른 점의 넓이"
        : "";
    },
    same: (i, a, c, b) => ["대칭삼각:" + i + ":" + ratio(a, c, b)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(2 * solve(...g).answer),
  },
  make(...g) {
    const [i, a, c, b] = g,
      { t, d, h, answer } = solve(...g);
    const R = "\\mathrm{R}(" + (i ? 2 * b + 2 : b) + ", " + t + ")";
    const rest = extra(a);
    return {
      form: i,
      branch: branches[i]!,
      slots: [a],
      answer: tex(answer),
      figure: plot({
        equal: true,
        dots: [
          { at: [a, c], guide: "xy" },
          { at: [0, b] },
          ...rest.map((at) => ({ at, guide: "xy" as const })),
        ],
        x: [a, ...rest.map((p) => p[0])].sort((u, v) => u - v),
        y: [b, c, ...rest.map((p) => p[1])].sort((u, v) => u - v),
      }),
      answerError: "넓이를 다른 값으로 썼다. " + conclusionRule,
      steps: [
        "그림에서 구하는 데 필요한 두 점을 찾는다.",
        [
          "그림에서 $f(" +
            a +
            ")=" +
            c +
            "$이므로 $\\mathrm{P}(" +
            a +
            ", " +
            c +
            ")$이다. 두 좌표를 바꾸면 $\\mathrm{Q}(" +
            c +
            ", " +
            a +
            ")$이다.",
          "그림에서 점을 읽었으나 대칭점을 쓰지 않았다.",
          "역함수의 그래프에서 대응하는 점을 찾아도 된다.",
          "$\\mathrm{P}$와 $\\mathrm{Q}$를 같은 점으로 보았다.",
          undefined,
          { evidence: "대칭인 두 점" },
        ],
        [
          "$f(0)=" +
            b +
            "$이므로 " +
            (i
              ? "$f^{-1}(" +
                b +
                ")=0$에서 $k=" +
                b +
                "$이고 $2k+2=" +
                (2 * b + 2) +
                "$이다. "
              : "$\\mathrm{R}$의 두 좌표는 모두 $" + b + "$이다. ") +
            "따라서 $" +
            R +
            "$이다.",
          "셋째 점의 조건만 식으로 나타냈다.",
          "대응표를 써도 된다.",
          "셋째 꼭짓점을 원점으로 두었다.",
          [],
          { evidence: "세 번째 꼭짓점" },
        ],
        [
          "$\\mathrm{PQ}=" +
            d +
            "\\sqrt{2}$이다. 직선 $\\mathrm{PQ}$의 방정식은 $x+y=" +
            (a + c) +
            "$이므로 $\\mathrm{R}$에서 이 직선까지의 거리는 $\\dfrac{" +
            h +
            "}{\\sqrt{2}}$이다.",
          "밑변과 높이 중 하나만 구했다.",
          "중점을 이용하거나 좌표로 넓이를 구해도 된다. 길이의 대입식이 옳으면 계산 실수와 따로 본다.",
          "중점에서 끝점까지의 길이를 밑변으로 썼다.",
          undefined,
          { evidence: "밑변과 높이 또는 넓이 식" },
        ],
        "따라서 구하는 넓이는 $\\dfrac{1}{2}\\times " +
          d +
          "\\sqrt{2}\\times\\dfrac{" +
          h +
          "}{\\sqrt{2}}=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([x], i, _choices, graph, figure) {
    const dots =
      (figure as { points?: { at: number[]; open?: boolean }[] })?.points ?? [];
    const find = (u: number) =>
      dots.find((p) => p.at[0] === u && !p.open)?.at[1];
    const a = read(x!),
      c = find(a),
      b = find(0);
    need(
      dots.length === 4 &&
        new Set(dots.map((p) => p.at[0])).size === 4 &&
        new Set(dots.map((p) => p.at[1])).size === 4 &&
        a !== 0 &&
        c !== undefined &&
        b !== undefined &&
        b !== c,
      "네 점의 일대일대응",
    );
    const rest = dots.filter((p) => p.at[0] !== a && p.at[0] !== 0);
    const t = i ? 0 : b!,
      r = i ? 2 * b! + 2 : b!;
    const area = Math.abs((a - r) * (a - t) - (c! - t) * (c! - r)) / 2;
    return withGraph(
      res(
        n(area),
        [eq("f(" + a + ")", c!)],
        [eq("f(0)", b!)],
        [eq("x+y", a + c!)],
      ),
      {
        dots: [
          { at: [a, c!] },
          { at: [0, b!] },
          ...rest.map((p) => ({ at: [p.at[0]!, p.at[1]!] as const })),
        ],
        equal: true,
        x: [a, ...rest.map((p) => p.at[0]!)].sort((u, v) => u - v),
        y: [b!, c!, ...rest.map((p) => p.at[1]!)].sort((u, v) => u - v),
      },
    );
  },
});
