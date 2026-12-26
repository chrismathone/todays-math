import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, signed, xy, tex, wrong, read, span } from "./kit";
import { E, at } from "../../check";
type A = [i: number, m: number, h: number, k: number, x: number, y: number];
const branches = ["이동 후 세로축 대칭", "가로축 대칭 후 이동"];
function solve(
  i: number,
  m: number,
  h: number,
  k: number,
  x: number,
  y: number,
) {
  const d = (y - k) ** 2,
    z = h + d / m,
    b = Math.sqrt(m * (x - h));
  const p = i ? y + k - b : -x - z;
  return {
    z,
    b,
    p,
    errors: i
      ? [-p, y + k + b, y - k + b, y - b, y + k - m * (x - h), y - k - b]
      : [-p, x - z, -x - h, -x - h - d, -x - h - (y + k) ** 2 / m],
  };
}
export const undoMove = spec<A>({
  key: "undo-radical-moves",
  title: "두 번 옮긴 무리함수와 한 점",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "나중 변환부터 되돌려 옮기기 전 점의 좌표를 식에 대입한다.",
  why: "대칭이동을 거치면 이동량의 부호가 적용되는 곳이 달라진다.",
  concepts: [3],
  pre: [],
  bundle: "점과 식",
  prompt: [
    "무리함수 $y=\\sqrt{@}+@$의 그래프를 먼저 $x$축의 방향으로 $p$만큼 평행이동하고 그다음 $y$축에 대하여 대칭이동하였다.",
    "무리함수 $y=-\\sqrt{@}+@$의 그래프를 먼저 $x$축에 대하여 대칭이동하고 그다음 $y$축의 방향으로 $p$만큼 평행이동하였다.",
  ].map(
    (s) => s + " 옮긴 그래프가 점 $(@, @)$을 지날 때, $p$의 값을 구하시오.",
  ),
  signed: true,
  args: [],
  more: {
    domain: "두 이동을 모두 적용해야 주어진 점을 지난다.",
    when: "이동 순서를 바꾸거나 기준축을 바꾸면 답이 달라진다.",
    branch: branches.join(" / "),
    load: "대응점 결정, 근호식 대입",
    each: (): A[] => [
      [0, 2, 3, 1, -7, 5],
      [1, -3, 4, -2, 1, -1],
    ],
    test: (...g) => {
      const [i, m, h, k, x, y] = g,
        { p, errors } = solve(...g);
      if (
        !p ||
        !Number.isInteger(p) ||
        (!i && y <= k) ||
        (m * (x - h) >= 0 && k + (i ? -1 : 1) * Math.sqrt(m * (x - h)) === y)
      )
        return "점";
      return wrong(p, errors);
    },
    same: (i, m, h, k, x, y) => [
      "변환:" +
        i +
        ":" +
        Math.abs(m) +
        ":" +
        Math.abs(x - h) +
        ":" +
        Math.abs(y - k),
    ],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(-solve(...g).p),
  },
  make(...g) {
    const [i, m, h, k, x, y] = g,
      { z, b, p } = solve(...g),
      f = expr(m, -m * h);
    return {
      form: i,
      branch: branches[i]!,
      slots: [f, k, x, y],
      answer: tex(p),
      steps: i
        ? [
            "처음 그래프에서 $x=" +
              x +
              "$일 때 $y=-\\sqrt{" +
              b * b +
              "}" +
              signed(k) +
              "=" +
              (k - b) +
              "$이다.",
            "$x$축에 대하여 대칭이동하면 이 점은 $" +
              xy(x, b - k) +
              "$이 된다.",
            "$y$축의 방향으로 $p$만큼 옮기면 $" +
              (b - k) +
              "+p=" +
              y +
              "$이므로 $p=" +
              p +
              "$이다.",
          ]
        : [
            "$y$축에 대한 대칭이동을 되돌리면 점 $" +
              xy(x, y) +
              "$은 $" +
              xy(-x, y) +
              "$이 된다.",
            "처음 그래프에서 $y=" +
              y +
              "$이면 $\\sqrt{" +
              f +
              "}=" +
              (y - k) +
              "$이므로 $" +
              f +
              "=" +
              (y - k) ** 2 +
              "$에서 $x=" +
              z +
              "$이다.",
            "점 $" +
              xy(z, y) +
              "$을 $x$축의 방향으로 $p$만큼 옮긴 점이 $" +
              xy(-x, y) +
              "$이므로 $" +
              z +
              "+p=" +
              -x +
              "$에서 $p=" +
              p +
              "$이다.",
          ],
    };
  },
  check([f, b, u, v], i) {
    const F = E(f!),
      k = read(b!),
      x = read(u!),
      y = read(v!);
    const ps = span(-25, 25).filter((p) => {
      const d = at(F, "x", i ? x : -x - p);
      return d >= 0 && (i ? Math.sqrt(d) - k + p : Math.sqrt(d) + k) === y;
    });
    need(ps.length === 1, "이동량");
    return res(n(ps[0]!), [
      i ? k - Math.sqrt(at(F, "x", x)) : eq("x", -x - ps[0]!),
    ]);
  },
});
