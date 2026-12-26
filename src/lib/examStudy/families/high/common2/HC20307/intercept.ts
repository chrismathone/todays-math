import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import {
  tex,
  read,
  ratio,
  nonzero,
  span,
  grid,
  spread,
  wrong,
  wrap,
} from "./kit";
type A = [i: number, p: number, q: number, u: number, v: number];
const branches = ["두 점 사이에서 만남", "두 점 바깥에서 만남"];
const forms = ["$x$", "$y$"].map(
  (axis) =>
    "일차함수 $f$에 대하여 $f(@)=@$, $f^{-1}(@)=@$이다. $y=f^{-1}(x)$의 그래프가 " +
    axis +
    "축과 만나는 점의 " +
    axis +
    "좌표를 구하시오.",
);
function solve(i: number, p: number, q: number, u: number, v: number) {
  const cut = (x: number, y: number, z: number, w: number) =>
    i ? (y * z - x * w) / (z - x) : (x * w - z * y) / (w - y);
  const answer = cut(q, p, u, v);
  return {
    answer,
    inside: i ? q * u < 0 : p * v < 0,
    errors: [
      cut(p, q, u, v),
      cut(q, p, v, u),
      cut(p, q, v, u),
      cut(q, p, u, -v),
      cut(-q, p, u, v),
      cut(q, -p, u, v),
      -answer,
      (q + u) / 2,
      (p + v) / 2,
      (u - q) / (v - p),
      (v - p) / (u - q),
    ],
  };
}
export const intercept = spec<A>({
  key: "intercept-from-opposite-pairs",
  title: "서로 다른 방향으로 준 두 조건과 역함수의 절편",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "두 조건을 역함수 위의 두 점으로 고친 뒤 직선 위에서 한 좌표가 영인 점을 찾는다.",
  why: "두 점 중 하나만 맞바꾸고 절편이 두 점 사이에 있는지 연장선에 있는지 판정한다.",
  concepts: [1],
  pre: [],
  bundle: "대응점",
  prompt: forms,
  args: [],
  more: {
    domain: "주어진 입력과 출력의 절댓값은 1부터 7까지이다.",
    when: "두 점을 그대로 잇거나 둘 다 맞바꾸거나 축을 잘못 고른 결과와 다르다.",
    branch: branches.join(" / "),
    load: "절편 하나에 대한 방정식",
    each: () =>
      spread(
        grid([0, 1], nonzero(7), nonzero(7), nonzero(7), nonzero(7)),
        "절편 입력",
      ).slice(0, 1600),
    test: (...g) => {
      const [i, p, q, u, v] = g;
      const { answer, errors } = solve(...g);
      if (
        new Set(g.slice(1).map(Math.abs)).size !== 4 ||
        !Number.isInteger(answer) ||
        Math.abs(answer) > 23 ||
        !answer ||
        Math.abs(u - q) === Math.abs(p - v) ||
        (i && answer === v)
      )
        return "두 점";
      return wrong(answer, errors);
    },
    same: (i, p, q, u, v) => [
      "절편비:" +
        ratio(
          ...[Math.abs(u - q), Math.abs(v - p)]
            .sort((a, b) => a - b)
            .concat([Math.abs(i ? q : p), Math.abs(i ? u : v)]),
        ),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, p, q, u, v] = g;
    const { inside, answer } = solve(...g);
    const [a, b, c, d] = i ? [q, p, u, v] : [p, q, v, u];
    return {
      form: i,
      branch: branches[Number(!inside)]!,
      slots: [p, q, u, v],
      answer: tex(answer),
      steps: [
        "$f(" +
          p +
          ")=" +
          q +
          "$이므로 $f^{-1}(" +
          q +
          ")=" +
          p +
          "$이다. 따라서 역함수의 그래프는 두 점 $(" +
          q +
          ", " +
          p +
          ")$, $(" +
          u +
          ", " +
          v +
          ")$를 지나는 직선이다.",
        "두 점의 " +
          (i ? "$x$" : "$y$") +
          "좌표의 부호가 " +
          (inside
            ? "서로 다르므로 두 점 사이에"
            : "같으므로 두 점을 잇는 선분의 연장선에") +
          " " +
          (i ? "$y$" : "$x$") +
          "축과의 교점이 있다.",
        "그 점을 $" +
          (i ? "(0, t)" : "(t, 0)") +
          "$라 하면 세 점이 한 직선 위에 있으므로 $" +
          (c - a) +
          "(" +
          ("t" + (b < 0 ? "+" : "-") + Math.abs(b)) +
          ")=" +
          -a +
          "\\times " +
          wrap(d - b) +
          "$이다.",
        "그러므로 $t=" + answer + "$이다.",
      ],
    };
  },
  check(slots, i) {
    const [p, q, u, v] = slots.map(read) as [number, number, number, number];
    need(u !== q && p !== v, "직선");
    const ok = span(-30, 30).filter(
      (x) => (v - p) * ((i ? 0 : x) - q) === (u - q) * ((i ? x : 0) - p),
    );
    need(ok.length === 1, "절편 하나");
    return res(n(ok[0]!), [eq("f^{-1}(" + q + ")", p)], [eq("t", ok[0]!)]);
  },
});
