import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { conclusionRule } from "../HC20304/conclusionRule";
import { span, tex, read, frac, gcd, fraction } from "./kit";
type A = [gap: number, start: number, count: number, coef: number];
const lanes = ["남는 항이 양끝 한 개씩", "남는 항이 양끝 두 개씩"];
const product = (...xs: (string | number)[]) => xs.join("\\times ");
const terms = (m: number) =>
  Array.from({ length: m }, (_, i) => frac("@", product("@", "@", "@"))).join(
    "+",
  );
const prompts = [6, 5, 4].map(
  (m) =>
    "다음 식의 값을 기약분수 $" +
    frac("p", "q") +
    "$로 나타낼 때, $p+q$의 값을 구하는 과정을 서술하시오. (단, $p$, $q$는 자연수이다.)\n\n$" +
    terms(m) +
    "$",
);
function calc(j: number, a: number, m: number, k: number) {
  const starts = span(a, a + m - 1);
  const div = (t: number) => t * (t + j) * (t + 2 * j);
  const den = starts.reduce((q, v) => (q * div(v)) / gcd(q, div(v)), 1);
  const num = starts.reduce((t, x) => t + k * (den / div(x)), 0);
  const d = gcd(num, den),
    p = num / d,
    q = den / d;
  const value = (s: number) => (den * k) / (s * (s + j) * 2 * j);
  const left = span(a, a + j - 1).map(value),
    right = span(a + m, a + m + j - 1).map(value);
  const add = (t: number[]) => t.reduce((s, x) => s + x, 0);
  const score = (t: number, h = den) => {
    const g = gcd(t, h);
    return (t + h) / g;
  };
  const answer = p + q;
  const bad = [
    p,
    q,
    q - p,
    p * q,
    num + den,
    score(2 * j * num),
    ...(k === 1 ? [] : [score(num, den * k)]),
    score(add(left)),
    score(add(left) + add(right)),
    ...left.map((x) => score(num - x)),
    ...right.map((x) => score(num + x)),
    ...(j === 2
      ? [
          score(left[0]! - right[0]!),
          score(left[0]! - right[1]!),
          score(2 * num, den * k),
        ]
      : []),
  ];
  return { starts, p, q, answer, bad, den, num };
}
export const adjacentTriple = spec<A>({
  key: "sum-of-reciprocal-triples",
  title: "세 인수를 가진 분수의 합에서 남는 부분",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "분모의 양 끝 수의 차를 이용하여 두 분수의 차로 나타낸다. 두 분모의 간격에 맞추어 같은 항만 지운다.",
  why: "주어진 항에서 첫 수는 하나씩 커지지만 안쪽의 인수 간격은 한 칸 또는 두 칸이다. 두 쪽의 남을 항을 가린다.",
  concepts: [5],
  pre: [],
  bundle: "분수의 재구성",
  prompt: prompts,
  args: [],
  more: {
    domain: "첫 수 1 이상 3 이하, 항 수 4 이상 6 이하",
    when: "한 끝을 누락하거나 차에 곱할 수를 빠뜨리거나 약분하지 않은 경우를 확인한다.",
    branch: lanes.join(" / "),
    load: "세 분모 항의 분리와 끝부분 통분",
    each: (): A[] => [
      [1, 2, 4, 1],
      [2, 1, 4, 8],
      [1, 3, 5, 3],
      [2, 3, 6, 12],
    ],
    test: (...g) => {
      const { p, q, answer, bad } = calc(...g);
      return !p || !q || gcd(p, q) !== 1 || bad.includes(answer)
        ? "약분과 상쇄"
        : "";
    },
    same: (j, a, m) => ["세인수합:" + j + ":" + a + ":" + m],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(calc(...g).bad[2]!),
    audit: (...g) => {
      const [j, a, m, k] = g,
        { p, q, answer, bad } = calc(...g);
      const T = (v: number) => 1 / v / (v + j);
      const edge = (t: number) =>
        span(t, t + j - 1).reduce((s, x) => s + T(x), 0);
      return Math.abs(((edge(a) - edge(a + m)) * k) / (2 * j) - p / q) >
        1e-10 || bad.includes(answer)
        ? "양 끝"
        : "";
    },
  },
  make(...g) {
    const [j, a, m, k] = g,
      { starts, p, q, answer } = calc(...g);
    const f = (v: number) => frac(1, product(v, v + j));
    const head = span(a, a + j - 1)
        .map(f)
        .join("+"),
      end = span(a + m, a + m + j - 1)
        .map(f)
        .join("-");
    return {
      form: 6 - m,
      branch: lanes[j - 1]!,
      slots: starts.flatMap((x) => [k, x, x + j, x + 2 * j]),
      answer: tex(answer),
      answerError: "합을 잘못 썼다. " + conclusionRule,
      steps: [
        "주어진 합을 $S$라 하고 $t$를 각 항의 분모에 적힌 첫 수로 놓는다.",
        [
          "$A=" +
            fraction(k, 2 * j) +
            "$라 놓으면 $" +
            frac(k, "t(t+" + j + ")(t+" + 2 * j + ")") +
            "=A\\left(" +
            frac(1, "t(t+" + j + ")") +
            "-" +
            frac(1, "(t+" + j + ")(t+" + 2 * j + ")") +
            "\\right)$이다. 괄호 안을 통분한 분자가 $" +
            2 * j +
            "$이기 때문이다.",
          "두 분수의 차를 바르게 썼으나 곱해야 할 계수가 틀렸다.",
          "전체를 통분해도 공통분모와 각 분자의 근거가 바르면 만점이다.",
          "앞뒤 두 수의 차로 나누지 않았다.",
          undefined,
          { evidence: "두 분수의 차 또는 공통분모" },
        ],
        [
          "$t=" +
            a +
            "$부터 $t=" +
            (a + m - 1) +
            "$까지 차례로 넣는다. 처음 괄호에서 빼는 $" +
            f(a + j) +
            "$을 $t=" +
            (a + j) +
            "$인 괄호에서 더한다. 같은 분수를 한 번 빼고 한 번 더한 부분을 지우면 $S=A(" +
            head +
            "-" +
            end +
            ")$이다.",
          "남는 항을 일부만 옳게 썼다.",
          "전체 통분에서 각 항의 분자를 옳게 더한 식도 만점이다.",
          "처음 한 항만 남겼다.",
          undefined,
          { evidence: "남는 항 또는 통분한 분자의 합" },
        ],
        [
          "남은 항을 계산해 기약분수로 나타내면 $S=" +
            fraction(p, q) +
            "$이므로 $p=" +
            p +
            "$, $q=" +
            q +
            "$이다.",
          "공통분모를 구했으나 두 수를 바르게 정하지 못했다.",
          "처음부터 기약분수인 계산도 인정한다. 통분식이 옳으면 계산 실수와 따로 본다.",
          "공약수가 남는 분자와 분모를 두 수로 삼았다.",
          undefined,
          { evidence: "기약분수와 두 수" },
        ],
        "구하는 값은 $p+q=" + p + "+" + q + "=" + answer + "$이다.",
      ],
    };
  },
  check(slots) {
    const args = slots.map(read);
    let p = 0,
      q = 1;
    for (let i = 0; i < args.length; i += 4) {
      const [k, s, t, w] = args.slice(i, i + 4) as A;
      need(
        s > 0 &&
          w - t === t - s &&
          s < t &&
          k === args[0] &&
          w - s === args[3]! - args[1]! &&
          s === args[1]! + i / 4,
        "항의 간격",
      );
      const v = s * t * w;
      p = p * v + k * q;
      q *= v;
      let f = p,
        b = q;
      while (b) [f, b] = [b, f % b];
      p /= f;
      q /= f;
    }
    return res(
      n(p + q),
      [eq("A", n(args[0]!, args[3]! - args[1]!))],
      [eq("t", args[1]!), eq("t", args[args.length - 3]!)],
      [eq("p", p), eq("q", q)],
    );
  },
});
