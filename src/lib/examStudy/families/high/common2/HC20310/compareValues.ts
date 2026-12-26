/** 10-7 수평인 점근선의 높이를 포함하여 크기를 비교한다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { general, normal, readGeneral, shape, minusText } from "./kit";
type Args = [p: number, q: number, k: number, u: number, v: number, w: number];
const CASES: Args[] = [
  [5, 6, 23, 1, -3, 10],
  [5, -6, -25, 1, -4, 3],
  [-5, 6, -29, -7, -1, 3],
  [-6, -6, 31, -4, -1, 2],
  [-6, -6, 33, -7, -2, -11],
  [6, -7, -34, -3, 1, 4],
];
const BRANCH = [
  "두 점이 한쪽이고 한 점이 반대쪽",
  "세 점이 모두 같은 쪽",
] as const;
const ABC = ["a", "b", "c"];
const order = (seq: string[]) => `$${seq.join("<")}$`;
function locate(p: number, q: number, k: number, xs: number[]) {
  const across = xs.some((t) => t < p) && xs.some((t) => t > p);
  // 먼저 높이 q 아래와 위를 나눈다. 각 쪽에서만 분모가 클 때의 순서를 따진다.
  const side = (below: boolean) =>
    xs
      .map((x, i) => ({ x, name: ABC[i]! }))
      .filter(({ x }) => (x - p) * k < 0 === below)
      .sort((a, b) => Math.sign(k) * (b.x - a.x))
      .map((e) => e.name);
  return {
    form: across ? 0 : 1,
    answer: order([...side(true), String(q), ...side(false)]),
  };
}
function bad(p: number, q: number, k: number, ...xs: [number, number, number]) {
  const b = k - p * q;
  if (
    !k ||
    !p ||
    !q ||
    !b ||
    new Set(xs).size !== 3 ||
    xs.some((x) => [p, -p, 0].includes(x))
  )
    return "함수 또는 입력 조건";
  const { form, answer } = locate(p, q, k, xs);
  const errors = [
    locate(p, q, -k, xs),
    locate(-p, q, k, xs),
    locate(0, q, k, xs),
    locate(p, q, b, xs),
  ];
  if (errors.some((e) => e.answer === answer))
    return "위치나 부호를 잘못 읽어도 정답";
  const seq = xs
    .map((x, i) => ({ x, name: ABC[i]! }))
    .sort((r, s) => Math.sign(k) * (s.x - r.x))
    .map((t) => t.name);
  if (!form && seq.join("") === answer.replace(/[^abc]/g, ""))
    return "다른 쪽까지 같은 순서";
  return false;
}
export const compareValues = spec<Args>({
  key: "compare-values",
  format: "단답형",
  difficulty: "응용",
  title: "함숫값과 가로 점근선의 높이 비교",
  ability: "calculation",
  plan: "각 입력이 분모의 근의 어느 쪽에 있는지 나눈 다음 같은 쪽에 있는 함숫값끼리 비교한다.",
  why: "같은 쪽에서는 역수의 대소를 쓰고 다른 쪽에 있을 때는 기준값과의 차의 부호를 쓴다.",
  concepts: [1, 3],
  pre: [],
  bundle: "가지의 위치",
  idle: {
    slots: [1, 2, 3],
    why: "세 입력은 각각 분모의 부호와 같은 쪽에서의 순서를 정한다. 한 수가 조금 달라져도 분모의 근이나 다른 입력을 넘지 않으면 답이 유지된다.",
  },
  prompt:
    "유리함수 $f(x)=@$에 대하여 $a=f(@)$, $b=f(@)$, $c=f(@)$이다. 세 수 $a$, $b$, $c$와 수 $@$의 대소 관계를 부등호를 써서 나타내시오.",
  args: [],
  more: {
    domain:
      "입력의 절댓값은 11 이하이고 두 점근선의 상수의 절댓값은 7 이하인 정수이다.",
    when: "점근선의 위치나 남는 분자의 부호를 거꾸로 보면 순서가 달라진다. 한쪽에만 점이 있는 경우도 포함한다.",
    branch: BRANCH.join(" / "),
    load: "분모의 부호와 역수 비교",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_p, _q, k) => [shape(k)],
    drop: (p, q, k, ...xs) => locate(0, q, k, xs).answer,
  },
  make(p, q, k, ...xs) {
    if (bad(p, q, k, ...xs)) throw Error("비교 조건");
    const { form, answer } = locate(p, q, k, xs);
    const sorted = xs.slice().sort((u, v) => u - v);
    const relation = [...sorted, p].sort((u, v) => u - v).join("<");
    const describe = (left: boolean) => {
      const side = sorted.filter((x) => (left ? x < p : x > p));
      if (!side.length) return [];
      const which = left ? "<" : ">";
      const labels = side.map((x) => ABC[xs.indexOf(x)]!);
      const increasing = k < 0 ? labels : labels.slice().reverse();
      const chain = (left ? k > 0 : k < 0)
        ? [...increasing, q]
        : [q, ...increasing];
      const reason =
        side.length === 1
          ? "분수의 부호를 보면"
          : `$${minusText("x", p)}$의 부호가 같고 $x$가 클수록 그 역수는 작으므로`;
      return [`$x${which}${p}$인 쪽에서는 ${reason} $${chain.join("<")}$이다.`];
    };
    return {
      branch: BRANCH[form],
      slots: [general(q, k - p * q, 1, -p), ...xs, q],
      answer,
      steps: [
        `$y=f(x)$로 놓으면 $(${minusText("x", p)})(${minusText("y", q)})=${k}$이므로 $f(x)=${normal(p, q, k)}$이다. 분모가 $0$이 되는 값과 주어진 세 수를 비교하면 $${relation}$이다.`,
        `$a$, $b$, $c$에 대응하는 분모의 값은 차례로 ${xs.map((x) => `$${x - p}$`).join(", ")}이다.`,
        ...describe(true),
        ...describe(false),
        ...(form ? [] : [`따라서 $${answer.slice(1, -1)}$이다.`]),
      ],
    };
  },
  check(s) {
    const { a, b, c, d } = readGeneral(s[0]!);
    const xs = s.slice(1, 4).map(Number),
      y = Number(s[4]);
    need(y === a / c && xs.every((x) => c * x + d !== 0), "정의역 확인");
    const values = [...xs.map((x) => (a * x + b) / (c * x + d)), y];
    need(new Set(values).size === 4, "같은 함숫값");
    const sorted = [0, 1, 2, 3].sort((i, j) => values[i]! - values[j]!);
    return res(order(sorted.map((i) => (i === 3 ? String(y) : ABC[i]!))), [
      ...xs.map((x) => x + d / c),
      (b * c - a * d) / (c * c),
      -d / c,
      a / c,
    ]);
  },
});
