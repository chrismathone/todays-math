import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { endpoint, readEndpoint } from "./kit";
import { plot } from "../../plot";
import { withGraph } from "../../graph";
import { E } from "../../check";
import { expr, read, tex, list, sum, span, wrong, xy, radical } from "./kit";
import { conclusionRule } from "../HC20304/conclusionRule";
type A = [
  i: number,
  h: number,
  k: number,
  l: number,
  r: number,
  u: number,
  v: number,
];
const branches = [
  "출력의 상한에서 잘림",
  "입력 범위와 짝수 조건",
  "두 부분으로 나뉜 출력",
];
function solve(
  i: number,
  h: number,
  k: number,
  l: number,
  r: number,
  u: number,
  v: number,
) {
  const m = i === 1 ? -2 : 1,
    s = i === 1 ? -1 : 1;
  const tMax = Math.floor(Math.sqrt(m * ((m > 0 ? r : l) - h)));
  const tested = span(0, tMax).map((t) => ({
    t,
    x: h + (t * t) / m,
    y: k + s * t,
  }));
  const allow = (y: number) => (i ? y <= u || y >= v : y <= v);
  const points = tested.filter(
    ({ x, y }) => Number.isInteger(x) && l <= x && x <= r && allow(y),
  );
  const ys = points.map((p) => p.y),
    answer = sum(ys);
  const second = tested
    .filter(
      ({ x, t }) =>
        t > 0 && Number.isInteger(x) && x >= l && x <= r && allow(k - s * t),
    )
    .map(({ t }) => k - s * t);
  const errors = [
    answer + sum(second),
    sum(second),
    sum(points.map((p) => p.x)),
    sum(points.map((p) => p.t)),
    sum(
      tested
        .filter(({ x }) => Number.isInteger(x) && x >= l && x <= r)
        .map((p) => p.y),
    ),
    ...ys.filter(Boolean).map((y) => answer - y),
  ];
  if (!i) {
    const linear = span(l, r)
      .map((x) => x - h + k)
      .filter((y) => y <= v);
    errors.push(
      sum(linear),
      sum(span(k, v)),
      sum(ys.filter((y) => y < v)),
      sum(points.filter((p) => p.x > l).map((p) => p.y)),
    );
  } else if (i === 2)
    errors.push(
      sum(ys.filter((y) => y >= v)),
      sum(ys.filter((y) => y <= u)),
      sum(ys.filter((y) => y < u || y > v)),
    );
  if (i === 1)
    errors.push(
      sum(points.filter((p) => p.x > l).map((p) => p.y)),
      sum(ys.filter((y) => Math.abs(y) > v)),
      sum(
        tested
          .filter(({ x, y }) => l <= x && x <= r && allow(y))
          .map((p) => p.y),
      ),
    );
  return { m, s, points, ys, answer, errors, tMax };
}
export const latticeWindow = spec<A>({
  key: "integer-points-on-one-branch",
  title: "근호 곡선의 일부에 있는 정수점",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "그림의 끝점에서 근호 안의 식을 정한다. 근호의 값을 정수로 놓고 좌표에 붙은 경계와 부호 조건을 함께 적용한다.",
  why: "한 좌표가 정수가 되어도 다른 좌표가 정수인지, 제곱하기 전의 가지와 범위에 맞는지 따져야 한다.",
  concepts: [2, 6],
  pre: [],
  bundle: "그래프의 위치",
  figure: { only: "끝점의 두 좌표와 그래프의 방향" },
  prompt: ["\\sqrt{x+a}+b", "-\\sqrt{-2x+a}+b", "\\sqrt{x+a}+b"].map(
    (f, i) =>
      "무리함수 $y=" +
      f +
      "$의 그래프 일부가 그림과 같이 주어져 있다. 이 그래프 위의 점 $(x, y)$ 중 두 좌표가 모두 정수이고 다음 조건을 만족시키는 점의 $y$좌표의 합을 구하는 과정을 서술하시오.\n\n" +
      (i === 2
        ? "$x\\le @$이고, $y$는 $y\\le @$ 또는 $y\\ge @$를 만족시킨다."
        : i
          ? "$x\\ge @$이고 $|y|\\ge @$이다."
          : "$@\\le x\\le @$이고 $y\\le @$이다."),
  ),
  args: [],
  more: {
    domain:
      "이름표에서 읽는 끝점과 주어진 부등식으로 후보를 유한 개로 제한한다.",
    when: "반대쪽 가지의 점을 더하거나 경계의 점을 빼면 합이 바뀐다.",
    branch: branches.join(" / "),
    load: "끝점 읽기, 정수 조건, 경계와 제곱 전 부호",
    each: (): A[] => [
      [0, -5, 3, 4, 20, -2, 7],
      [1, 4, -1, -4, 4, -3, 3],
      [2, -4, -4, -4, 21, -3, 1],
    ],
    test: (...g) => {
      const { answer, points, errors } = solve(...g);
      if (!points.length || !Number.isInteger(answer)) return "정수점";
      return wrong(answer, errors);
    },
    same: (i, h, k, l, r, u, v) => [
      "격자:" + i + ":" + (r - h) + ":" + (v - u),
    ],
    twin: (...g) => g.join("|"),
    count: 3,
    drop: (...g) => tex(solve(...g).errors[0]!),
    audit: (...g) => {
      const [i, h, k, l, r, u, v] = g,
        { m, s, answer, errors, points } = solve(...g);
      const both = span(l, r).flatMap((x) =>
        span(k - 10, k + 10)
          .filter(
            (y) =>
              (i ? y <= u || y >= v : y <= v) && (y - k) ** 2 === m * (x - h),
          )
          .map((y) => ({ x, y })),
      );
      if (
        sum(both.map((p) => p.y)) !== errors[0] ||
        both.filter((p) => s * (p.y - k) >= 0).length !== points.length ||
        sum(both.filter((p) => s * (p.y - k) >= 0).map((p) => p.y)) !== answer
      )
        return "제곱식";
      return wrong(answer, errors);
    },
  },
  make(...g) {
    const [i, h, k, l, r, u, v] = g,
      { m, s, points, ys, answer } = solve(...g);
    const b = -m * h,
      root = "\\sqrt{" + expr(m, b) + "}";
    return {
      form: i,
      branch: branches[i]!,
      slots: i === 2 ? [r, u, v] : i ? [l, v] : [l, r, v],
      answer: tex(answer),
      figure: plot({
        reach: i === 1 ? [[h + 9, 0]] : [],
        curves: [
          {
            type: "radical",
            xScale: m,
            amplitude: s,
            xShift: h,
            yShift: k,
            on: i === 1 ? [h - 12.5, h] : [h, h + 25],
          },
        ],

        dots: [endpoint(h, k)],
      }),
      answerError: "세로 좌표의 합을 잘못 적었다. " + conclusionRule,
      steps: [
        "끝점에서 함수의 식을 정한다.",
        [
          "그림의 끝점은 $" +
            xy(h, k) +
            "$이다. 이 점에서 근호 안이 $0$이므로 $a=" +
            b +
            "$, $b=" +
            k +
            "$이다. 따라서 $y=" +
            radical(m, h, s, k) +
            "$이다.",
          "끝점에서 상수 하나만 옳게 정했다.",
          "정의역과 치역의 경계를 각각 이용해도 된다.",
          "끝점의 가로 좌표를 근호 안의 상수로 썼다.",
          [],
          { evidence: "끝점과 두 상수" },
        ],
        [
          "$t=" +
            root +
            "$라 하면 $y=" +
            k +
            (s < 0 ? "-" : "+") +
            "t$이므로 $t$는 음이 아닌 정수이다. $t^2=" +
            expr(m, b) +
            "$에서 $x=" +
            h +
            (m > 0 ? "+t^2" : "-\\dfrac{t^2}{2}") +
            "$이다. 제곱한 식만 만족하는 $t<0$은 근호의 값이 될 수 없다.",
          "두 좌표를 근호의 값으로 나타냈으나 부호를 확인하지 않았다.",
          "먼저 정수인 세로 좌표를 나열하고 원래 식으로 확인해도 된다.",
          "제곱한 식만 보고 음인 수도 근호의 값으로 썼다.",
          undefined,
          { evidence: "근호의 값과 좌표" },
        ],
        [
          (i === 0
            ? "$4\\le x\\le 20$에서 $9\\le t^2\\le 25$이므로 $3\\le t\\le 5$이다. $y\\le 7$에서 $t\\le 4$이다."
            : i === 1
              ? "$x\\ge -4$에서 $t^2\\le 16$, $|y|=1+t\\ge 3$에서 $t\\ge 2$이다. $t=3$이면 $x$가 정수가 아니고 $t=4$이면 $x=4-8=-4$이므로 조건에 맞는다."
              : "$x\\le 21$에서 $t^2\\le 25$이므로 $0\\le t\\le 5$이다. $y\\le -3$ 또는 $y\\ge 1$에서 $t\\le 1$ 또는 $t\\ge 5$이다.") +
            " 따라서 $t$의 값은 " +
            list(points.map((p) => p.t)) +
            "이고, 구하는 점은 " +
            points.map(({ x, y }) => "$" + xy(x, y) + "$").join(", ") +
            "이다.",
          "두 조건을 적용하고 정수 여부나 경계를 한 번만 틀렸다.",
          "가능한 $y$를 모두 구하고 각 $x$가 정수임을 식이나 표로 보이면 좌표쌍 없이도 만점이다.",
          "경계의 점 $" +
            xy(i === 2 ? r : l, i === 2 ? v : ys[i === 1 ? 1 : 0]!) +
            "$을 빠뜨렸다. 앞서 감점한 부호 오류는 거듭 감점하지 않는다.",
          undefined,
          { evidence: "두 조건을 모두 만족하는 정수점" },
        ],
        "따라서 " + list(ys) + "의 합은 " + tex(answer) + "이다.",
      ],
    };
  },
  check(slots, i, _, graph) {
    const [h, k] = readEndpoint(graph.names);
    const [l, r, u, v] = (
      i === 2
        ? [h, ...slots.map(read)]
        : i
          ? [read(slots[0]!), h, -read(slots[1]!), read(slots[1]!)]
          : [read(slots[0]!), read(slots[1]!), k, read(slots[2]!)]
    ) as [number, number, number, number];
    const down = i === 1,
      a = down ? 2 * h : -h;
    const ys = span(l, r).flatMap((x) => {
      const y = k + (down ? -1 : 1) * Math.sqrt(down ? a - 2 * x : x + a);
      return Number.isInteger(y) && (i ? y <= u || v <= y : u <= y && y <= v)
        ? [y]
        : [];
    });
    need(ys.length > 1, "정수점");
    return withGraph(
      res(
        n(sum(ys)),
        [eq("a", a), eq("b", k)],
        eq("t^2", E(expr(down ? -2 : 1, a))),
        [...ys.map((y) => Math.abs(y - k)), down ? 2 * (h - l) : r - h],
      ),
      {
        dots: [{ at: [h, k], name: "$" + xy(h, k) + "$" }],
        curves: [
          {
            type: "radical",
            xShift: h,
            yShift: k,
            xScale: down ? -2 : 1,
            amplitude: down ? -1 : 1,
            on: down ? [h - 12.5, h] : [h, h + 25],
          },
        ],
      },
    );
  },
});
