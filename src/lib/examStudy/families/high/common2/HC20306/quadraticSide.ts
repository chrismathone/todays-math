import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E, at } from "../../check";
import { expr, tex, read, ratio, wrong, signed, wrap } from "./kit";
type A = [side: number, h: number, c: number, t: number, p: number];
const branches = ["축의 왼쪽", "축의 오른쪽"];
const prompts = ["\\le ", "\\ge "].map(
  (op) =>
    "집합 $X=\\{x\\mid x" +
    op +
    "@\\}$에서 정의된 일대일함수 $f(x)=@$의 치역을 $Y$라 하자. 함수 $f : X\\to Y$에 대하여 $f^{-1}(@)=k$일 때, $f(@)$의 값을 구하시오.",
);
prompts.push(
  prompts[0]!.replace(
    ")=k$일 때, $f(@)$의 값을",
    ")=k$이고 양수 $a$에 대하여 $f(k-a)=@$일 때, $a$의 값을",
  ),
);
function solve(i: number, h: number, c: number, t: number, p: number) {
  const f = (x: number) => (x - h) ** 2 + c;
  const k = i ? h + t : h - t,
    y = t * t + c,
    other = 2 * h - k;
  if (i === 0 && p < 0 && t < -p + 2)
    return {
      k,
      y,
      other,
      answer: -p,
      errors: [
        other - (k + p),
        k - (2 * h - k - p),
        p,
        y - (k + p),
        f(y) - (k + p),
        1 / f(y) - (k + p),
        k,
        k + p,
        f(k + p),
      ],
    };
  return {
    k,
    y,
    other,
    answer: f(k + p),
    errors: [
      f(other + p),
      f(k - p),
      f(y + p),
      k + p,
      k,
      y,
      other + p,
      f(k) + p,
      f(k + p) - c,
      f(k + p) - 2 * h * h,
      f(k + p) - 2 * c,
    ],
  };
}
export const quadraticSide = spec<A>({
  key: "select-root-before-evaluation",
  title: "원래 함수의 정의역에서 고르는 근",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "두 근 가운데 주어진 정의역에 속하는 값만 택하고 바뀐 입력이 정의역에 속하는지 확인한다.",
  why: "두 후보가 나올 때 정의역으로 하나를 고르고 이동한 입력의 함숫값을 구하거나 두 입력 사이의 거리를 구한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "정의역과 치역",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "축과 상수의 절댓값은 1부터 5까지, 축에서 입력까지 거리는 2부터 6까지이다.",
    when: "다른 근을 넣거나 처음 출력에 상수를 더한 값은 정답과 다르다.",
    branch: branches.join(" / "),
    load: "완전제곱식으로 고치고 정수 한 개를 대입한다.",
    each: (): A[] => [
      [1, -3, 5, 4, -2],
      [0, 3, -4, 5, -4],
      [1, -1, 4, 6, 4],
      [0, 2, -5, 6, -1],
    ],
    test: (...g) => {
      const [i, h, c, t, p] = g;
      const { k, y, other, answer, errors } = solve(...g);
      if (
        !k ||
        !y ||
        !other ||
        !(h * h + c) ||
        !(k + p) ||
        p === t ||
        Math.abs(p) === t ||
        !(t + (i ? p : -p) > 0) ||
        !(t - (i ? p : -p) > 0) ||
        Math.abs(k + p) > 10
      )
        return "경계 또는 수";
      return wrong(answer, errors);
    },
    twin: (...g) => g.join("|"),
    same: (_i, _h, c, t, p) => [
      "제곱근:" + ratio(t, p),
      "제곱꼴:" + ratio(t * t, c),
    ],
    count: 4,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, h, c, t, p] = g;
    const { k, y, answer } = solve(...g);
    const op = i ? "\\ge " : "\\le ",
      l = h - t,
      r = h + t,
      form = "(" + expr(1, -h) + ")^2" + signed(c);
    if (!i && p < 0 && t < -p + 2) {
      const z = (k + p - h) ** 2 + c;
      return {
        form: 2,
        branch: branches[0]!,
        slots: [h, expr(1, -2 * h, h * h + c), y, z],
        answer: tex(answer),
        steps: [
          "$f^{-1}(" +
            y +
            ")=k$이므로 $f(k)=" +
            y +
            "$이고 $k\\le " +
            h +
            "$이다.",
          "$f(x)=" +
            form +
            "$이므로 $(k-" +
            h +
            ")^2=" +
            t * t +
            "$이다. 따라서 $k=" +
            k +
            "$이다.",
          "$f(k-a)=" +
            z +
            "$에서 $(k-a-" +
            h +
            ")^2=" +
            (z - c) +
            "$이다. $k-a\\le " +
            h +
            "$이므로 $k-a=" +
            (k + p) +
            "$이다.",
          "따라서 $a=" + k + "-(" + (k + p) + ")=" + answer + "$이다.",
        ],
      };
    }
    return {
      form: i,
      branch: branches[i]!,
      slots: [h, expr(1, -2 * h, h * h + c), y, "k" + signed(p)],
      answer: tex(answer),
      steps: [
        "$f^{-1}(" + y + ")=k$이므로 $f(k)=" + y + "$이고 $k$는 $X$에 속한다.",
        "$f(x)=" +
          form +
          "$이므로 $(" +
          expr(1, -h).replace("x", "k") +
          ")^2=" +
          t * t +
          "$에서 $k=" +
          l +
          "$ 또는 $k=" +
          r +
          "$이다.",
        "$k" +
          op +
          h +
          "$이므로 $k=" +
          k +
          "$이다. 또 $k" +
          signed(p) +
          "=" +
          (k + p) +
          op +
          h +
          "$이므로 이 값도 $X$에 속한다.",
        "따라서 $f(k" +
          signed(p) +
          ")=f(" +
          (k + p) +
          ")=" +
          wrap(k + p - h) +
          "^2" +
          signed(c) +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([hs, fs, ys, ks], form) {
    const h = read(hs!),
      F = E(fs!),
      y = read(ys!),
      k = E(ks!);
    const inX = (x: number) => (form === 1 ? x >= h : x <= h);
    const roots = Array.from({ length: 61 }, (_, i) => i - 30).filter(
      (x) => inX(x) && at(F, "x", x) === y,
    );
    need(
      roots.length === 1 && at(F, "x", h - 1) === at(F, "x", h + 1),
      "정의역의 근",
    );
    if (form === 2) {
      const moves = Array.from({ length: 61 }, (_, i) => i + 1).filter(
        (a) =>
          inX(roots[0]! - a) &&
          at(F, "x", roots[0]! - a) === at(k, "k", roots[0]! - a),
      );
      need(moves.length === 1, "이동량");
      return res(
        n(moves[0]!),
        [eq("k", roots[0]!)],
        [eq("k-a", roots[0]! - moves[0]!)],
        [eq("f(k-a)", at(k, "k", roots[0]!))],
      );
    }
    const input = at(k, "k", roots[0]!);
    need(inX(input), "입력과 축");
    return res(n(at(F, "x", input)), [eq("k", roots[0]!)], [eq(ks!, input)]);
  },
});
