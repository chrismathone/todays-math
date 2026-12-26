import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { plot, type Pt } from "../../plot";
import { withGraph } from "../../graph";
import { tex, span, list, sum, xy } from "./kit";
type A = [i: number, h: number, k: number];
const branches = ["세로축과만 만남", "가로축과만 만남"];
function solve(i: number, h: number, k: number) {
  const a = i ? k : -k / 2,
    b = i ? -h / 2 : -h;
  const ts = span(a + (1 - i), b - i),
    answer = sum(ts);
  const closed = i ? a : b,
    open = i ? b : a;
  const errors: [number, string][] = [
    [answer + open, "두 축과 모두 만나는 $t=" + open + "$까지 포함하였다."],
    [
      answer - closed,
      "한 축에만 닿는 끝점도 빼고 $t=" + closed + "$을 제외하였다.",
    ],
    [answer + open - closed, "두 부등식에서 등호가 붙는 쪽을 바꾸었다."],
    [
      sum(i ? span(a, -h - 1) : span(1 - k, b)),
      "이동량 $2t$를 $t$로 잘못 읽었다.",
    ],
  ];
  return { a, b, ts, answer, errors };
}
export const axisShift = spec<A>({
  key: "shift-to-one-axis",
  title: "평행이동한 무리함수와 두 좌표축",
  format: "객관식",
  difficulty: "응용",
  ability: "reasoning",
  plan: "그림에서 끝점과 방향을 읽고 옮긴 끝점의 두 좌표로 각 축과 만나는 조건을 세운다.",
  why: "한 축과 만나고 다른 축과 만나지 않아야 하므로 두 부등식의 등호가 다르다.",
  concepts: [2, 3],
  pre: [],
  bundle: "그래프의 위치",
  figure: { only: "끝점과 근호 곡선이 뻗는 방향" },
  prompt: ["$t$", "$2t$"].map(
    (p, i) =>
      "무리함수 $y=\\sqrt{ax+b}+c$의 그래프가 그림과 같이 주어져 있다. 이 그래프를 $x$축의 방향으로 " +
      p +
      ", $y$축의 방향으로 " +
      (i ? "$-t$" : "$2t$") +
      "만큼 평행이동한 그래프가 $" +
      (i ? "x" : "y") +
      "$축과 만나고 $" +
      (i ? "y" : "x") +
      "$축과 만나지 않도록 하는 모든 정수 $t$의 합은?",
  ),
  args: [],
  more: {
    domain: "두 축을 만나는 조건의 경계가 모두 영이 아닌 정수이다.",
    when: "등호를 붙이는 곳이 달라지면 합도 바뀐다.",
    branch: branches.join(" / "),
    load: "그림의 끝점, 이동, 부등식 두 개와 합",
    each: (): A[] => [
      [0, -4, 4],
      [1, 4, -5],
    ],
    test: (...g) => {
      const { answer, errors } = solve(...g);
      if (new Set([answer, ...errors.map((e) => e[0])]).size !== 5)
        return "보기";
    },
    same: (i, h, k) => ["축이동:" + i + ":" + Math.abs(h / k)],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).errors[0]![0]),
    audit: (...g) => {
      const [i, h, k] = g,
        { errors, answer } = solve(...g);
      const amounts = span(-15, 15).map((t) => {
        const y = k + (i ? -t : 2 * t),
          x = h + (i ? 2 * t : t);
        return [
          i ? x <= 0 && y <= 0 : x <= 0 && y >= 0,
          i ? x < 0 && y < 0 : x < 0 && y > 0,
          i ? x <= 0 && y < 0 : x < 0 && y >= 0,
          i ? h + t < 0 && k - t <= 0 : h + t <= 0 && k + t > 0,
        ].map((ok) => (ok ? t : 0));
      });
      return (
        errors.some(
          ([z], j) => z === answer || sum(amounts.map((v) => v[j]!)) !== z,
        ) && "보기의 등호와 배수"
      );
    },
  },
  make(...g) {
    const [i, h, k] = g,
      { a, b, ts, answer, errors } = solve(...g);
    return {
      form: i,
      branch: branches[i]!,
      slots: [],
      answer: tex(answer),
      wrong: errors.map(([v, w]) => [tex(v), w] as const),
      figure: plot({
        curves: [
          {
            type: "radical",
            xShift: h,
            yShift: k,
            xScale: i ? -1 : 1,
            on: i ? [h - 9, h] : [h, h + 9],
          },
        ],
        x: [h],
        y: [k],
        dots: [{ at: [h, k], guide: "xy" }],
      }),
      steps: [
        "그림에서 끝점은 $" +
          xy(h, k) +
          "$이고 그래프는 이 점에서 " +
          (i ? "왼쪽" : "오른쪽") +
          " 위로 뻗는다.",
        i
          ? "옮긴 그래프의 끝점은 $(" +
            h +
            "+2t," +
            k +
            "-t)$이다. $x$축과 만나려면 $" +
            k +
            "-t\\le 0$, $y$축과 만나지 않으려면 $" +
            h +
            "+2t<0$이어야 한다."
          : "옮긴 그래프의 끝점은 $(" +
            h +
            "+t," +
            k +
            "+2t)$이다. $y$축과 만나려면 $" +
            h +
            "+t\\le 0$, $x$축과 만나지 않으려면 $" +
            k +
            "+2t>0$이어야 한다.",
        "따라서 $" +
          a +
          (i ? "\\le t<" : "<t\\le ") +
          b +
          "$이므로 정수 " +
          list(ts) +
          "의 합은 " +
          tex(answer) +
          "이다.",
      ],
    };
  },
  check(_, i, choices, graph) {
    need(graph.marks.length === 1, "끝점");
    const [h, k] = graph.marks[0]!;
    const possible = span(-20, 20).filter((t) => {
      const vertical = (i ? -1 : 1) * (-h - (i ? 2 : 1) * t) >= 0;
      const horizontal = -(k + (i ? -1 : 2) * t) >= 0;
      return i ? horizontal && !vertical : vertical && !horizontal;
    });
    const answer = sum(possible);
    need(choices.includes(tex(answer)), "보기");
    const on: Pt = i ? [h - 9, h] : [h, h + 9];
    return withGraph(res(tex(answer), [answer]), {
      x: [h],
      y: [k],
      dots: [{ at: [h, k] }],
      curves: [
        { type: "radical", xShift: h, yShift: k, xScale: i ? -1 : 1, on },
      ],
    });
  },
});
