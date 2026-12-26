import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { plot, type Pt } from "../../plot";
import { withGraph } from "../../graph";
import { xy, tex, signed, wrong, expr, read, span, radical } from "./kit";
type A = [i: number, m: number, h: number, k: number];
const branches = ["끝점의 높이가 주어짐", "근호 안의 기울기가 주어짐"];
function solve(i: number, m: number, h: number, k: number) {
  const s = i ? -1 : 1,
    b = -m * h;
  const x = h + (i ? 36 : 4) / m,
    u = h + 16 / m,
    y = k + (i ? -6 : 2),
    v = k + s * 4;
  const t = h + (i ? 64 : 36) / m,
    answer = k + s * (i ? 8 : 6);
  const errors = [
    answer - k,
    2 * k - answer,
    k + s * Math.sqrt(m * t),
    k + s * Math.sqrt(m * t - b),
    y + ((v - y) * (t - x)) / (u - x),
  ];
  return { x, y, u, v, t, b, s, answer, errors };
}
export const readTwoPoints = spec<A>({
  key: "radical-through-two-dots",
  title: "두 점을 지나는 무리함수의 식",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "두 점을 식에 대입하고 제곱한 식끼리 빼서 미지수 하나를 먼저 구한다.",
  why: "주어진 계수에 따라 두 일차식을 풀거나 제곱식의 차에서 이차항을 지워야 한다.",
  concepts: [4],
  pre: [],
  bundle: "점과 식",
  figure: { only: "무리함수의 그래프에 표시된 두 점의 좌표" },
  prompt: ["\\sqrt{ax+b}+@", "-\\sqrt{@x+b}+c"].map(
    (f) =>
      "무리함수 $f(x)=" +
      f +
      "$의 그래프가 그림과 같이 주어져 있다. 그래프에 표시된 두 점을 이용하여 $f(@)$의 값을 구하시오.",
  ),
  args: [],
  more: {
    domain: "두 점은 끝점이 아니고 각 점의 두 좌표를 축에 표시한다.",
    when: "한 점만 고정하면 다른 점에서 실제로 다른 값이 나오는 두 식이 있다.",
    branch: branches.join(" / "),
    load: "좌표 두 쌍, 연립, 함숫값",
    each: (): A[] => [
      [0, 2, -3, 1],
      [1, -4, 5, 1],
    ],
    test: (...g) => {
      const [i, m, , k] = g,
        { x, y, u, v, b, answer, t, errors } = solve(...g);
      if (
        ![x, y, u, v].every(Boolean) ||
        (!i && [y, v].some((z) => z <= k)) ||
        (i && [y, v].some((z) => z >= k))
      )
        return "가지";
      for (const [p, q, r, w] of [
        [x, y, u, v],
        [u, v, x, y],
      ] as const) {
        const altK = i ? k + 1 : k,
          altM = i ? m : m + 1,
          altB = (q - altK) ** 2 - altM * p;
        if (
          altB === b ||
          altM * r + altB === (w - altK) ** 2 ||
          altM * t + altB < 0 ||
          altM * t + altB === (answer - altK) ** 2
        )
          return "한 점만 사용";
      }
      return wrong(answer, errors);
    },
    same: (i, m, h, k) => ["두점:" + i + ":" + Math.abs(m)],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, m, h, k] = g,
      { x, y, u, v, t, b, s, answer } = solve(...g);
    return {
      form: i,
      branch: branches[i]!,
      slots: [i ? m : k, t],
      answer: tex(answer),
      figure: plot({
        x: [x, u],
        y: [y, v],
        dots: [
          { at: [x, y], guide: "xy" },
          { at: [u, v], guide: "xy" },
        ],
        curves: [
          {
            type: "radical",
            xShift: h,
            yShift: k,
            xScale: m,
            amplitude: s,
            on: i ? [h - 48 / -m, h] : [h, h + 36 / m],
          },
        ],
      }),
      steps: [
        "그림의 두 점은 $" + xy(x, y) + "$, $" + xy(u, v) + "$이다.",
        ...(i
          ? [
              "근호의 값이 음이 아니므로 $c\\ge " +
                v +
                "$이다. 두 점을 대입하여 제곱하면 $(c+" +
                -y +
                ")^2=b" +
                signed(m * x) +
                "$, $(c+" +
                -v +
                ")^2=b" +
                signed(m * u) +
                "$이다.",
              "두 식을 빼면 $" +
                2 * (v - y) +
                "c" +
                signed(y * y - v * v) +
                "=" +
                m * (x - u) +
                "$이므로 $c=" +
                k +
                "$, $b=" +
                b +
                "$이다. 두 근호의 값은 각각 $" +
                (k - y) +
                "$, $" +
                (k - v) +
                "$로 모두 양수이다.",
            ]
          : [
              "두 점을 대입하면 $\\sqrt{" +
                expr(x, 0).replace("x", "a") +
                "+b}=" +
                (y - k) +
                "$, $\\sqrt{" +
                u +
                "a+b}=" +
                (v - k) +
                "$이다.",
              "따라서 $" +
                expr(x, 0).replace("x", "a") +
                "+b=" +
                (y - k) ** 2 +
                "$, $" +
                u +
                "a+b=" +
                (v - k) ** 2 +
                "$이다. 두 식을 빼면 $" +
                (u - x) +
                "a=" +
                m * (u - x) +
                "$이므로 $a=" +
                m +
                "$, $b=" +
                b +
                "$이다.",
            ]),
        "따라서 $f(x)=" +
          radical(m, h, s, k) +
          "$이므로 $f(" +
          t +
          ")=" +
          (i ? "-" : "") +
          "\\sqrt{" +
          (i ? 64 : 36) +
          "}" +
          signed(k) +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([slot, x0], i, _, graph) {
    need(graph.marks.length === 2, "두 점");
    const [[x, y], [u, v]] = graph.marks as [Pt, Pt],
      p = read(slot!),
      t = read(x0!);
    const s = i ? -1 : 1;
    const fits = span(-15, 15).flatMap((z) => {
      const m = i ? p : z,
        k = i ? z : p,
        b = (v - k) ** 2 - m * u;
      if (
        !m ||
        s * (y - k) < 0 ||
        s * (v - k) < 0 ||
        m * x + b !== (y - k) ** 2 ||
        m * t + b < 0
      )
        return [];
      return [{ m, k, b, h: -b / m, f: k + s * Math.sqrt(m * t + b) }];
    });
    need(fits.length === 1, "두 점의 해");
    const { m, k, b, h, f } = fits[0]!;
    return withGraph(res(n(f), [eq("b", b), i ? eq("c", k) : eq("a", m)]), {
      x: [x, u],
      y: [y, v],
      dots: graph.marks.map((at) => ({ at })),
      curves: [
        {
          type: "radical",
          xShift: h,
          yShift: k,
          xScale: m,
          amplitude: s,
          on: i ? [h + 48 / m, h] : [h, h + 36 / m],
        },
      ],
    });
  },
});
