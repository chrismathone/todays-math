import { E, at, n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { read, expr, tex, signed, wrong } from "./kit";
type A = [m: number, j: number, h: number, c: number, product?: number];
const branches = [
  "서로 바뀌는 두 점도 있음",
  "제자리인 점 하나",
  "세 점의 가로 좌표를 곱함",
];
const prompt =
  "실수 전체의 집합에서 자기 자신으로의 함수 $f$가\n\n$f(x)=\\begin{cases}@ & (x\\le @)\\\\ @ & (x>@)\\end{cases}$\n\n일 때, 두 그래프 $y=f(x)$, $y=f^{-1}(x)$의 모든 공통점의 $x$좌표의 합을 구하시오.";
function solve(m: number, j: number, h: number, c: number, multiply = 0) {
  const d = c - h;
  // p를 h에서 잰 값 u, q를 h에서 잰 값 v로 두고 v=d-mu, j(u-d)=-v를 함께 푼다.
  const l = d / (m + 1),
    r = (j * d) / (j + 1),
    p = (d * (j - 1)) / (j - m),
    q = (j * d * (1 - m)) / (j - m);
  const pair = p < 0 && q > 0,
    root = d < 0 ? l : r;
  const product = !!multiply;
  const answer = product
    ? (h + root) * (h + p) * (h + q)
    : h + root + (pair ? 2 * h + p + q : 0);
  return {
    d,
    l,
    r,
    p,
    q,
    pair,
    product,
    root,
    answer,
    errors: product
      ? [
          h + root,
          (h + p) * (h + q),
          (h + root) * (h + p),
          (h + root) * (h + q),
          3 * h + root + p + q,
          (h + l) * (h + r) * (h + p) * (h + q),
          root * p * q,
        ]
      : [
          h + (d < 0 ? r : l),
          h + l + r,
          p + q + 2 * h,
          root + (pair ? p + q : 0),
          ...(pair ? [h + root + p + h, h + root + q + h] : []),
          3 * h + l + r + p,
          2 * h + l + r + 2 * h + p + q,
        ],
  };
}
export const mutualPoints = spec<A>({
  key: "mutual-graph-points",
  title: "서로 자리를 바꾸는 두 점과 두 그래프의 공통점",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "두 좌표가 서로의 입력과 출력이 되게 놓고 두 좌표가 경계에 대해 어느 쪽에 있는지 나눈다.",
  why: "각 조각의 출력 범위와 경계의 포함 여부를 확인해야 한다. 서로 다른 입력이 맞바뀌는 두 점을 놓치기 쉽다.",
  concepts: [1, 3],
  pre: [],
  bundle: "두 번 대응",
  prompt: [prompt, prompt.replace("합을", "곱을")],
  args: [],
  more: {
    domain:
      "왼쪽 식의 기울기는 −m, 오른쪽 식의 기울기는 −1/j이고 두 자연수는 2 이상 6 이하이며 다르다.",
    when: "기울기가 음수이고 경계점에서 이어진다. 두 식을 잘못 고르거나 제자리 해만 사용하면 다른 답이 나온다.",
    branch: branches.join(" / "),
    load: "두 일차방정식의 해와 연립일차방정식 한 번",
    each: (): A[] => [
      [2, 4, -3, 7],
      [2, 3, 1, -5],
      [2, 5, -1, -4, 1],
      [3, 5, -3, -7],
    ],
    test: (...a) => {
      if (a[4] && !solve(...a).pair) return "서로 바뀌는 점";
      const [m, j, h, c] = a;
      if (m === j || h === c || !(m * h + c) || !(j * c + h))
        return "나누는 점 또는 일차항";
      const { answer, pair, root, p, q, errors } = solve(...a);
      if (
        !Number.isInteger(root) ||
        !Number.isInteger(p) ||
        !Number.isInteger(q) ||
        !answer ||
        [h + root, p + h, q + h].some((x) => !x || Math.abs(x) > 35)
      )
        return "좌표";
      return wrong(answer, [
        ...errors,
        ...(pair ? [h + root] : [3 * h + root + p + q]),
      ]);
    },
    twin: (...a) => a.join("|"),
    same: (m, j) => ["두기울기:" + [m, j].sort().join("/")],
    count: 4,
    drop: (...a) => {
      const { pair, product, root, p, q } = solve(...a);
      if (product) return tex(a[2] + root);
      return tex(a[2] + root + (pair ? 0 : 2 * a[2] + p + q));
    },
  },
  make(...a) {
    const [m, j, h, c] = a,
      { d, p, q, pair, root, answer, product } = solve(...a);
    const first = expr(-m, m * h + c),
      second = "\\dfrac{" + expr(-1, h) + "}{" + j + "}" + signed(c);
    const f = (x: number) =>
      "$f(" + x + ")=" + (x <= h ? c - m * (x - h) : c - (x - h) / j) + "$";
    const fixed = h + root;
    return {
      form: Number(product),
      branch: branches[product ? 2 : Number(!pair)]!,
      slots: [first, h, second, h],
      answer: tex(answer),
      steps: [
        "공통점 $(p,q)$는 $f(p)=q$, $f(q)=p$를 만족시키고 그 역도 성립한다.",
        "두 식에 $x=" +
          h +
          "$을 넣은 값은 모두 $" +
          c +
          "$이다. 두 기울기가 모두 음수이므로 왼쪽 치역은 $y\\ge " +
          c +
          "$, 오른쪽 치역은 $y<" +
          c +
          "$이다. 서로 겹치지 않고 실수 전체를 채우므로 $f$는 일대일대응이다.",
        "$p=q$이면 $f(x)=x$를 푼다. 왼쪽 식에서 $" +
          (m + 1) +
          "x=" +
          (m * h + c) +
          "$, 오른쪽 식에서 $" +
          (j + 1) +
          "x=" +
          (h + j * c) +
          "$이다. 각 입력 범위에 맞는 값은 $x=" +
          fixed +
          "$뿐이다.",
        "좌표를 맞바꾸어도 조건이 같으므로 서로 다른 두 좌표는 $p<q$인 경우만 먼저 본다. 두 입력이 같은 구간에 있으면 $q-p$가 $p$와 $q$의 차에 기울기를 곱한 값이어서 기울기가 $-1$이어야 한다. 그런 조각은 없다.",
        "$p\\le " +
          h +
          "<q$이면 $u=p" +
          signed(-h) +
          "$, $v=q" +
          signed(-h) +
          "$라 할 때 $v=" +
          expr(-m, d).replace("x", "u") +
          "$, $" +
          j +
          "u=" +
          expr(-1, j * d).replace("x", "v") +
          "$이다.",
        "첫 식을 둘째 식에 넣으면 $" +
          expr(j - m, 0).replace("x", "u") +
          "=" +
          (j - 1) * d +
          "$이므로 $p=" +
          (p + h) +
          "$, $q=" +
          (q + h) +
          "$이다.",
        pair
          ? "두 값이 구간에 맞고 " +
            f(p + h) +
            ", " +
            f(q + h) +
            "이다. 두 좌표를 바꾼 점도 공통점이다."
          : "$" +
            (p + h) +
            ">" +
            h +
            "$이므로 이 쌍은 조건에 맞지 않는다. 두 좌표를 바꾼 다른 쌍도 없다.",
        product
          ? "따라서 공통점의 $x$좌표의 곱은 $(" +
            fixed +
            ")\\times (" +
            (p + h) +
            ")\\times " +
            (q + h) +
            "=" +
            answer +
            "$이다."
          : "따라서 공통점의 $x$좌표의 합은 $" + answer + "$이다.",
      ],
    };
  },
  check([L, l, R, r], form) {
    const h = read(l!),
      re = /^\\dfrac\{(-x[+-]\d+)\}\{(\d+)\}([+-]\d+)$/.exec(R!);
    need(h === read(r!) && re !== null, "오른쪽 식");
    const lf = E(L!),
      rf = E(re![1]!),
      den = read(re![2]!),
      c = read(re![3]!);
    const line = (p: ReturnType<typeof E>) => {
      const b = at(p, "x", 0);
      const a = at(p, "x", 1) - b;
      return (x: number) => a * x + b;
    };
    const left = line(lf),
      right = (x: number) => line(rf)(x) / den + c;
    const f = (x: number) => (x <= h ? left(x) : right(x));
    need(at(lf, "x", h) === c && at(rf, "x", h) === 0 && den > 1, "경계");
    const roots = new Set<number>();
    // 네 쌍의 식을 각각 대입해 일차식의 영점을 찾고 실제 입력 범위에 넣어 확인한다.
    const parts = [left, right];
    for (const inF of parts)
      for (const out of parts) {
        const y0 = out(inF(0)),
          diff = out(inF(1)) - y0 - 1;
        need(Math.abs(diff) > 1e-8, "겹치는 두 직선");
        const x = Math.round(-y0 / diff);
        if (Math.abs(-y0 / diff - x) < 1e-7 && Math.abs(f(f(x)) - x) < 1e-7)
          roots.add(x);
      }
    return res(
      n([...roots].reduce((a, b) => (form ? a * b : a + b), form ? 1 : 0)),
      [
        eq(
          "x",
          [...roots].find((x) => f(x) === x)!,
        ),
      ],
    );
  },
});
