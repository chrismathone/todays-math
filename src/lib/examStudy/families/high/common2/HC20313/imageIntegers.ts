import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, read, sum, list, tex, signed, span, wrong } from "./kit";
import { E, at } from "../../check";
type A = [m: number, c: number, k: number, l: number, r: number];
const branches = ["양 끝의 순서 유지", "양 끝의 순서 반전"];
function image(m: number, c: number, k: number, l: number, r: number) {
  const a = Math.sqrt(m * l + c),
    b = Math.sqrt(m * r + c),
    u = k + a,
    v = k + b;
  const ints = m > 0 ? span(u, v - 1) : span(v + 1, u),
    answer = sum(ints);
  return {
    a,
    b,
    u,
    v,
    ints,
    answer,
    errors: [
      answer + v,
      answer - u,
      answer + v - u,
      sum(ints.map((y) => 2 * k - y)),
      sum([...new Set(ints.flatMap((y) => [y, 2 * k - y]))]),
      sum(ints.map((y) => y - k)),
      sum(span(l, r - 1)),
    ],
  };
}
export const imageIntegers = spec<A>({
  key: "integers-in-radical-image",
  title: "한쪽 끝만 포함한 정의역과 치역의 정수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "근호 안의 식이 커지는 쪽을 찾아 치역에서 등호가 붙는 쪽을 정한다.",
  why: "입력의 한쪽 끝을 뺄 때 출력의 어느 끝을 빼야 하는지가 달라진다.",
  concepts: [1],
  pre: [],
  bundle: "경계와 범위",
  prompt:
    "무리함수 $f(x)=\\sqrt{@}+@$의 정의역이 $\\{x\\mid @\\le x<@\\}$일 때, 치역에 속하는 모든 정수의 합을 구하시오.",
  signed: true,
  args: [],
  more: {
    domain: "입력 구간의 양 끝에서 근호 안이 서로 다른 제곱수다.",
    when: "등호를 바꾸거나 근호 앞에 두 부호를 모두 쓰면 합이 달라진다.",
    branch: branches.join(" / "),
    load: "양 끝 비교, 정수의 합",
    each: (): A[] => [
      [2, 7, 3, -3, 9],
      [-2, 10, -7, -3, 5],
    ],
    test: (...g) => {
      const { u, v, answer, errors } = image(...g);
      if (!u || !v || ![u, v].every(Number.isInteger)) return "끝";
      return wrong(answer, errors);
    },
    same: (m, c, k, l, r) => {
      const { a, b } = image(m, c, k, l, r);
      return ["치역:" + a + ":" + b];
    },
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(image(...g).errors[2]!),
  },
  make(...g) {
    const [m, c, k, l, r] = g,
      i = Number(m < 0),
      f = expr(m, c),
      { a, b, u, v, answer, ints } = image(...g);
    return {
      branch: branches[i]!,
      slots: [f, k, l, r],
      answer: tex(answer),
      steps: [
        "$x$가 커질수록 $" +
          f +
          "$의 값이 " +
          (i ? "작아지므로 " : "커지므로 ") +
          "$f(x)$의 값도 " +
          (i ? "작아진다." : "커진다."),
        "$x=" +
          l +
          "$일 때 $f(" +
          l +
          ")=" +
          a +
          signed(k) +
          "=" +
          u +
          "$이다. $x=" +
          r +
          "$은 정의역에 속하지 않으므로 근호 안이 $" +
          b * b +
          "$일 때의 값 $" +
          b +
          signed(k) +
          "=" +
          v +
          "$은 치역에 속하지 않는다.",
        "따라서 $" +
          (i ? v + "<y\\le " + u : u + "\\le y<" + v) +
          "$이므로 정수 " +
          list(ints) +
          "의 합은 " +
          tex(answer) +
          "이다.",
      ],
    };
  },
  check([f, k, l, r]) {
    const F = E(f!),
      b = read(k!),
      a = read(l!),
      z = read(r!);
    const m = at(F, "x", 1) - at(F, "x", 0);
    need(
      m !== 0 && a < z && Math.min(at(F, "x", a), at(F, "x", z)) >= 0,
      "구간",
    );
    const ys = span(-30, 30).filter((y) => {
      const x = ((y - b) ** 2 - at(F, "x", 0)) / m;
      return y >= b && a <= x && x < z;
    });
    return res(n(sum(ys)), [
      eq("x", a),
      eq("f(" + a + ")", Math.sqrt(at(F, "x", a)) + b),
    ]);
  },
});
