import { E, at, n, res, eq, need } from "../../check";
import { spec } from "../../spec";
import { expr, span, read, signed, tex, ratio, bounded } from "./kit";
type A = [a: number, b: number, l: number, r: number, u: number, v: number];
const branches = ["꼭짓점이 안에 있음", "꼭짓점이 밖에 있음"];
const stem =
  "함수 $f$의 정의역은 $\\{x\\mid @\\le x\\le @\\}$이고 $f(x)=@$이다. 함수 $g$의 정의역은 $\\{x\\mid @<x\\le @\\}$이다. 정의역이 $f$의 정의역과 같은 합성함수 $g\\circ f$가 정의되도록 하는 정수 $k$의 합을 구하시오.";
function solve(
  a: number,
  b: number,
  l: number,
  r: number,
  u: number,
  v: number,
) {
  const L = a * l * l + b * l,
    R = a * r * r + b * r,
    h = -b / (2 * a),
    V = a * h * h + b * h;
  const inside = l < h && h < r;
  const values = inside ? [L, R, V] : [L, R];
  const m = Math.min(...values),
    M = Math.max(...values);
  const lo = u - m,
    hi = v - M,
    answer = ((hi - lo) * (lo + 1 + hi)) / 2;
  const total = (l: number, h: number) => ((h - l) * (l + 1 + h)) / 2;
  return {
    L,
    R,
    h,
    V,
    inside,
    m,
    M,
    lo,
    hi,
    answer,
    errors: [
      total(lo - 1, hi - 1),
      total(lo - 1, hi),
      total(lo, hi - 1),
      total(u, v),
      total(u - Math.min(L, R), v - Math.max(L, R)),
      total(u - Math.min(L, R, V), v - Math.max(L, R, V)),
      hi - lo,
      total(u - L, v - R),
      total(u - R, v - L),
    ],
  };
}
function integerSum(start: number, end: number, answer: number) {
  const terms = (a: number, b: number) =>
    span(a, b)
      .filter(Boolean)
      .map((t, i) => (i && t > 0 ? "+" + t : String(t)))
      .join("");
  if (end - start < 10)
    return (
      (start <= 0 && end >= 0 ? "$0$은 합에 영향을 주지 않으므로 " : "") +
      "정수 $k$의 합은 $" +
      terms(start, end) +
      "=" +
      answer
    );
  const m = Math.min(-start, end);
  const tail = -start > end ? terms(start, -m - 1) : terms(m + 1, end);
  return (
    "$0$을 가운데 두고 $1$부터 $" +
    m +
    "$까지는 부호가 반대인 수와 짝지으면 각각 합이 $0$이다. 남은 정수의 합은 $" +
    tail +
    "=" +
    answer
  );
}
export const fitDomain = spec<A>({
  key: "integer-shifts-for-composition",
  title: "합성함수가 정의되도록 하는 정수의 합",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "안쪽 이차함수의 최솟값과 최댓값을 구한 다음 두 끝이 모두 바깥 함수의 정의역에 들어가도록 부등식을 푼다.",
  why: "축과 구간을 견주고, 두 끝값의 크기와 등호를 허용하는 쪽을 구별해 정수를 모두 더한다.",
  concepts: [4],
  pre: ["h1-02-12-c1"],
  prompt: stem,
  args: [],
  more: {
    domain:
      "이차항의 계수는 1 또는 그 반대수, 축은 절댓값 1 이상 4 이하인 정수, 정의역의 끝은 정수이다.",
    when: "끝값만 넣는 풀이와 꼭짓점을 무조건 포함하는 풀이 중 하나는 틀리며 양 끝을 모두 넣거나 모두 빼도 답이 다르다.",
    branch: branches.join(" / "),
    load: "세 함숫값 이하를 비교하고 연립부등식을 푼다.",
    each: (): A[] => [
      [-1, 6, 2, 5, -7, 10],
      [1, -6, -1, 2, -7, 12],
      [1, -4, -1, 3, -3, 12],
      [1, -2, -3, -1, -9, 8],
      [1, -2, -1, 4, -7, 10],
      [1, -6, -2, -1, -3, 10],
    ],
    test: (...g) => {
      const [, , l, r] = g;
      const { L, R, h, inside, answer, errors, lo, hi } = solve(...g);
      if (
        l >= r ||
        !l ||
        !r ||
        !L ||
        !R ||
        l === h ||
        (l > 0 ? l + 1 : l - 1) >= r ||
        r === h ||
        L === R ||
        !lo ||
        !hi ||
        lo < -15 ||
        hi > 22 ||
        hi - lo < 3 ||
        hi - lo > 15 ||
        (!inside && L < R)
      )
        return "구간 또는 범위";
      return bounded(
        answer,
        errors.filter(
          (_, i) => ![inside ? 5 : 4, ...(!inside ? [8] : [])].includes(i),
        ),
      );
    },
    same: (a, b, l, r, u, v) => [
      "정의범위:" +
        ratio(2 * a * l + b, 2 * a * r + b)
          .split(":")
          .sort()
          .join(":") +
        ":" +
        ratio((2 * a * l + b) ** 2, v - u),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
  },
  make(...g) {
    const [a, b, l, r, u, v] = g;
    const { L, R, h, V, inside, m, M, lo, hi, answer } = solve(...g);
    const form = (x: number) =>
      "$f(" + x + ")=" + expr(1, a * x * x + b * x).replace("x", "k") + "$";
    const shift = (v: number) => "k" + signed(v);
    return {
      branch: branches[Number(!inside)]!,
      slots: [l, r, expr(a, b, 0) + "+k", u, v],
      answer: tex(answer),
      steps: [
        "$g\\circ f$가 주어진 정의역 전체에서 정의되려면 $f$의 치역이 $g$의 정의역에 포함되어야 한다.",
        "$f(x)=" +
          (a < 0 ? "-" : "") +
          "(" +
          expr(1, -h) +
          ")^2" +
          signed(V) +
          "+k$이므로 축은 직선 $x=" +
          h +
          "$이다.",
        "양 끝에서 " +
          form(l) +
          ", " +
          form(r) +
          "이다. " +
          (inside
            ? "축이 구간 안에 있으므로 " + form(h) + "도 비교한다."
            : "축이 구간 밖에 있으므로 꼭짓점은 제외한다. 두 끝 중 왼쪽 끝의 함숫값이 더 크므로 이 점에서 최댓값을 얻는다.") +
          " 따라서 " +
          (a > 0 ? "아래" : "위") +
          "로 볼록한 이 그래프에서 최솟값은 $" +
          shift(m) +
          "$, 최댓값은 $" +
          shift(M) +
          "$이다.",
        "그러므로 $" +
          u +
          "<" +
          shift(m) +
          "$, $" +
          shift(M) +
          "\\le " +
          v +
          "$에서 $" +
          lo +
          "<k\\le " +
          hi +
          "$이다.",
        "$" +
          lo +
          "$은 제외하고 $" +
          hi +
          "$는 포함한다. 따라서 $" +
          (lo + 1) +
          "\\le k\\le " +
          hi +
          "$이다. " +
          integerSum(lo + 1, hi, answer) +
          "$이다.",
      ],
    };
  },
  check([ls, rs, f, us, vs]) {
    const l = read(ls!),
      r = read(rs!),
      u = read(us!),
      v = read(vs!);
    need(
      f!.endsWith("+k") &&
        l < r &&
        !!l &&
        !!r &&
        Math.abs(l) <= 5 &&
        Math.abs(r) <= 5 &&
        Boolean(l * r),
      "입력",
    );
    const P = E(f!.slice(0, -2));
    const y = (x: number) => at(P, "x", x);
    // 끝점과 축이 정수이고 이차항의 계수가 정수인 조건을 확인한다.
    need((y(1) - y(-1)) % 4 === 0 && Math.abs(y(1) + y(-1)) === 2, "정수인 축");
    const values = span(l, r).map(y);
    const count = span(u - Math.max(...values), v - Math.min(...values))
      .filter((k) => values.every((y) => u < k + y && k + y <= v))
      .reduce((a, b) => a + b, 0);
    need(
      l !== -(y(1) - y(-1)) / (2 * (y(1) + y(-1))) &&
        r !== -(y(1) - y(-1)) / (2 * (y(1) + y(-1))),
      "꼭짓점과 양 끝이 다름",
    );
    return res(
      n(count),
      [eq("f(" + l + ")", E("k" + signed(y(l))))],
      [eq("f(" + r + ")", E("k" + signed(y(r))))],
    );
  },
});
