import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { tex, expr, span, read, sum, list, wrong, ratio } from "./kit";
import { at, E } from "../../check";
type A = [side: number, l: number, r: number, m: number, c: number];
const branches = ["기울기가 양수", "기울기가 음수"];
const forms = ["@\\le x<@", "@<x\\le @"].map(
  (cond) =>
    "집합 $X=\\{x\\mid " +
    cond +
    "\\}$에서 정의된 함수 $f(x)=@$에 대하여 $f : X\\to Y$가 일대일대응이다. 역함수 $f^{-1}$의 정의역을 $A$, 치역을 $B$라 할 때, $A-B$에 속하는 모든 정수의 " +
    "합을 구하시오.",
);
function solve(side: number, l: number, r: number, m: number, c: number) {
  const left = m * l + c,
    right = m * r + c;
  const u = Math.min(left, right),
    v = Math.max(left, right);
  const open = Number(m > 0 ? side : 1 - side);
  const range = (lo: number, hi: number, i: number) => span(lo + i, hi - 1 + i);
  const xs = range(l, r, side);
  const count = (ys: number[], domain = xs) => {
    const items = ys.filter((x) => !domain.includes(x));
    return sum(items);
  };
  const ys = range(u, v, open);
  const answer = count(ys);
  return {
    u,
    v,
    open,
    left,
    right,
    answer,
    items: ys.filter((t) => !xs.includes(t)),
    errors: [
      count(xs, ys),
      count(ys, []),
      count(range(u, v, 1 - open)),
      count(span(u, v)),
      count(span(u + 1, v - 1)),
      count(ys, range(l, r, 1 - side)),
      count(range(left, right, side)),
      count(xs),
      count(ys, span(l, r)),
      count(ys, span(l + 1, r - 1)),
      count(range(u, v, 1 - open), range(l, r, 1 - side)),
    ],
  };
}
const bounds = (l: number, r: number, open: number) =>
  l + (open ? "<" : "\\le ") + "x" + (open ? "\\le " : "<") + r;
export const inverseInterval = spec<A>({
  key: "inverse-domain-integers",
  title: "역함수의 정의역에만 속하는 정수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "원래 치역이 새 정의역이므로 구간을 먼저 옮기고 원래 정의역에 속한 정수를 뺀다.",
  why: "기울기의 부호에 따라 등호가 옮겨 가는 쪽을 정하고 차집합을 계산해야 한다.",
  concepts: [2],
  pre: [],
  bundle: "정의역과 치역",
  prompt: forms,
  args: [],
  more: {
    domain:
      "구간의 끝은 절댓값 6 이하의 정수, 기울기는 절댓값 2 이상 4 이하의 정수이다.",
    when: "정의역과 치역을 맞바꾸지 않거나 포함하는 끝을 잘못 보면 값이 다르다.",
    branch: branches.join(" / "),
    load: "끝값 둘을 구하고 정수를 열거한다.",
    each: (): A[] => [
      [0, -4, 3, -2, -1],
      [1, -4, 5, 2, 1],
      [0, -3, 1, -2, -4],
      [0, -6, -2, 2, 3],
      [1, -1, 1, -4, -1],
      [0, -2, 1, 3, 3],
    ],
    test: (...g) => {
      const [i, l, r, m] = g;
      const { u, v, answer, items, errors } = solve(...g);
      if (
        ![l, r, u, v].every(Boolean) ||
        !r ||
        l >= r ||
        !u ||
        !v ||
        items.length < 2 ||
        items.length > 9 ||
        !answer ||
        Math.abs(answer) > 70 ||
        items.includes(0)
      )
        return "구간";
      return wrong(
        answer,
        errors.filter((_, j) => !(m > 0 && j === 6)),
      );
    },
    same: (i, l, r, m, c) => [
      "끝점:" +
        Math.abs(m) +
        ":" +
        ratio(r - l, (m - 1) * l + c, (m - 1) * r + c),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, l, r, m, c] = g;
    const { u, v, open, left, right, answer, items } = solve(...g);
    return {
      form: i,
      branch: branches[Number(m < 0)]!,
      slots: [l, r, expr(m, c)],
      answer: tex(answer),
      steps: [
        "$f$가 일대일대응이므로 역함수의 정의역 $A$는 $f$의 치역 $Y$이고 역함수의 치역 $B$는 $X$이다.",
        "일차식 $" +
          expr(m, c) +
          "$에 $x=" +
          l +
          "$, $x=" +
          r +
          "$을 각각 넣은 값은 $" +
          left +
          "$, $" +
          right +
          "$이다. 기울기가 " +
          (m > 0
            ? "양수이므로 두 끝의 순서가 그대로이다."
            : "음수이므로 양 끝의 대소 관계가 바뀐다."),
        "따라서 $" +
          bounds(l, r, i) +
          "$에서 $" +
          bounds(u, v, open).replace("x", "f(x)") +
          "$이므로 $A=\\{x\\mid " +
          bounds(u, v, open) +
          "\\}$이다.",
        "이 중 $B$에 속하는 정수를 제외하면 " +
          list(items) +
          "이므로 구하는 " +
          "합은 " +
          tex(answer) +
          "이다.",
      ],
    };
  },
  check([l, r, m], i) {
    const a = read(l!),
      b = read(r!),
      F = E(m!);
    const inside = (x: number) => (i ? a < x && x <= b : a <= x && x < b);
    const slope = at(F, "x", 1) - at(F, "x", 0);
    need(a < b && slope !== 0, "일차식");
    const ints = span(-60, 60).filter(
      (y) => !inside(y) && inside((y - at(F, "x", 0)) / slope),
    );
    return res(n(sum(ints)), [eq("x", a)], [eq("x", b)]);
  },
});
