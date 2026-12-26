import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { plot, type Pt } from "../../plot";
import { withGraph } from "../../graph";
import { sum, span, list, tex, wrong, xy } from "./kit";
type A = [i: number, h: number, k: number, v: number];
const branches = ["높이와 세로축 위의 점 비교", "가로축 위의 점과 끝점 비교"];
function solve(i: number, h: number, k: number, v: number) {
  const a = i ? -v : k,
    b = i ? -h : v;
  const ts = span(a + 1, b - 1),
    answer = sum(ts);
  return {
    a,
    b,
    ts,
    answer,
    errors: [
      answer + a,
      answer + b,
      answer + a + b,
      sum(span(a + 2, b - 1)),
      -answer,
      sum(span(-b, -a)),
    ],
  };
}
export const threeQuadrants = spec<A>({
  key: "three-quadrants-after-shift",
  title: "세 사분면을 지나는 무리함수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "옮긴 끝점과 축 위의 점을 읽고 사분면마다 두 좌표가 모두 영이 아닌 점이 있는지 확인한다.",
  why: "축을 지나는 것만으로는 그 축 양쪽의 사분면을 모두 지난다고 할 수 없다.",
  concepts: [2, 3],
  pre: [],
  bundle: "그래프의 위치",
  figure: { only: "끝점과 한 축 위의 점, 무리함수가 뻗는 방향" },
  prompt: ["y=f(x)-t", "y=f(x-t)"].map(
    (f, i) =>
      "무리함수 $f(x)=" +
      (i ? "-" : "") +
      "\\sqrt{ax+b}+c$의 그래프가 그림과 같이 주어져 있다. 함수 $" +
      f +
      "$의 그래프가 제$1$, 제$2$, 제$" +
      (i ? 4 : 3) +
      "$사분면을 모두 지나고 제$" +
      (i ? 3 : 4) +
      "$사분면을 지나지 않도록 하는 모든 정수 $t$의 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "끝점이나 절편이 축 위에 오는 두 경계에서 사분면 하나가 빠진다.",
    when: "축을 사분면에 넣거나 끝점이 있는 쪽만 보면 합이 다르다.",
    branch: branches.join(" / "),
    load: "한 절편의 위치와 끝점, 축 위의 점을 구분한다.",
    each: (): A[] => [
      [0, -4, 2, 6],
      [1, -9, 4, -5],
    ],
    test: (...g) => {
      const [i, h, k, v] = g,
        { answer, errors, a, b } = solve(...g);
      if (a >= b - 2 || (i ? k * k !== 4 * (v - h) : (v - k) ** 2 !== -4 * h))
        return "절편";
      return wrong(answer, errors);
    },
    same: (i, h, k, v) => [
      "사분면:" + i + ":" + Math.abs(h) + ":" + Math.abs(v),
    ],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, h, k, v] = g,
      { a, b, ts, answer } = solve(...g);
    return {
      form: i,
      branch: branches[i]!,
      slots: [],
      answer: tex(answer),
      figure: plot({
        curves: [
          {
            type: "radical",
            xScale: 4,
            xShift: h,
            yShift: k,
            amplitude: i ? -1 : 1,
            on: [h, h + 12],
          },
        ],
        dots: [{ at: [h, k], guide: "xy" }, { at: i ? [v, 0] : [0, v] }],
        x: i ? [h, v] : [h],
        y: i ? [k] : [k, v],
      }),
      steps: [
        "그림에서 끝점은 $" +
          xy(h, k) +
          "$이고 " +
          (i
            ? "$x$축과 만나는 점은 $" +
              xy(v, 0) +
              "$이다. 오른쪽으로 갈수록 함숫값이 작아진다."
            : "$f(0)=" + v + "$이다. 오른쪽으로 갈수록 함숫값이 커진다."),
        ...(i
          ? [
              "$x$축의 방향으로 $t$만큼 옮긴 그래프에서 $y>0$인 부분은 $" +
                h +
                "+t\\le x<" +
                v +
                "+t$이다.",
              "제$2$사분면과 제$1$사분면을 모두 지나려면 $" +
                h +
                "+t<0<" +
                v +
                "+t$이므로 $t<" +
                b +
                "$, $t>" +
                a +
                "$이어야 한다. 왼쪽 끝이 $0$이면 제$2$사분면이 빠지고 오른쪽 끝이 $0$이면 제$1$사분면이 빠진다.",
              "이때 $y<0$인 부분은 $x>" +
                v +
                "+t>0$이므로 제$4$사분면만 지난다.",
            ]
          : [
              "$x<0$인 부분에서 옮긴 그래프의 높이는 $" +
                k +
                "-t\\le y<" +
                v +
                "-t$이다. 제$3$사분면과 제$2$사분면을 모두 지나려면 $" +
                k +
                "-t<0<" +
                v +
                "-t$이어야 한다.",
              "$x>0$이면 $y>" +
                v +
                "-t$이다. 제$4$사분면을 지나지 않으려면 $" +
                v +
                "-t\\ge 0$이어야 한다. $" +
                v +
                "-t=0$인 경우에는 $x<0$에서 제$2$사분면을 지나지 않는다.",
            ]),
        "따라서 $" +
          a +
          "<t<" +
          b +
          "$이므로 정수 " +
          list(ts) +
          "의 합은 " +
          tex(answer) +
          "이다.",
      ],
    };
  },
  check(_, i, __, graph) {
    need(graph.marks.length === 1, "끝점");
    const [h, k] = graph.marks[0]!;
    const v = (i ? graph.x : graph.y).find((u) => u !== (i ? h : k))!;
    need(Number.isFinite(v) && h < 0, "절편");
    const m = i ? (k * k) / (v - h) : (v - k) ** 2 / -h;
    const ts = span(-20, 20).filter((t) => {
      const qs = new Set<number>();
      // 매개변수 r=√(m(x-h))의 양 끝과 두 축을 만나는 자리 사이에서는 부호가 일정하다.
      const stops = [0, Math.sqrt(-m * (h + (i ? t : 0))), i ? k : t - k]
        .filter((r) => r >= 0)
        .sort((a, b) => a - b);
      for (const [j, left] of stops.entries()) {
        const r = (left + (stops[j + 1] ?? left + 2)) / 2,
          x = h + (r * r) / m + (i ? t : 0),
          y = k + (i ? -r : r - t);
        if (x && y) qs.add(x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3);
      }
      return qs.size === 3 && !qs.has(i ? 3 : 4);
    });
    const p: Pt = i ? [v, 0] : [0, v];
    return withGraph(res(n(sum(ts)), [i ? -h : v]), {
      x: i ? [h, v] : [h],
      y: i ? [k] : [k, v],
      dots: [{ at: [h, k] }, { at: p }],
      curves: [
        {
          type: "radical",
          xScale: m,
          xShift: h,
          yShift: k,
          amplitude: i ? -1 : 1,
          on: [h, h + 12],
        },
      ],
    });
  },
});
