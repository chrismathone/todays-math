import { int, range, res } from "../../check";
import { set, sum } from "./witness";
import { spec } from "../../spec";

function chart(a: number, b: number, d: number, k: number) {
  const P = k ? range(1, a).filter((x) => a % x === 0) : range(a, b);
  const W = P.filter((x) => (k ? x - a / x >= b : d % x !== 0)),
    G = P.filter((x) => !W.includes(x));
  const ys = P.map((x) => a / x),
    delta = P.map((x, i) => x - ys[i]);
  const draw = W.map((x) => "(" + x + ", " + a / x + ")").join(", ");
  return { P, W, G, draw, ys, delta, value: sum(W) };
}
function avoid(a: number, b: number, d: number, k: number) {
  const { P, W, G, value } = chart(a, b, d, k);
  const errors = [
    sum(P),
    sum(G),
    W.length,
    value - W[0],
    value - W.at(-1)!,
    k ? sum(W.map((x) => a / x)) : sum(P.filter((x) => x % d !== 0)),
    k
      ? sum(P.filter((x) => x - a / x > b))
      : sum(P.slice(1, -1).filter((x) => d % x)),
  ];
  if (
    !k &&
    sum(range(1, d).filter((x) => d % x === 0 && !P.includes(x))) === value
  )
    return "방향을 바꾸어도 같은 합";
  return errors.includes(value) || !G.length || W.length < 2
    ? "반례 누락"
    : false;
}
type Row = [a: number, b: number, d: number, k: number];
const rows: Row[] = [
  [3, 6, 25, 0],
  [24, 5, 0, 1],
  [5, 8, 12, 0],
  [30, 7, 0, 1],
];

export const witnessProof = spec<Row>({
  key: "witness-proof",
  title: "반례가 되는 정수와 순서쌍을 빠짐없이 찾기",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-09-c3"],
  plan: "가정에서 후보를 빠짐없이 나열하고 각 후보에서 결론의 참거짓을 확인한다.",
  why: "후보의 범위를 정당화하고 가정이 참이면서 결론이 거짓임을 개별적으로 확인해야 한다.",
  prompt: [
    "정수 $x$에 대한 두 조건은 다음과 같다.\n$p:x^2-@x+@\\le 0$\n$q:$ $x$는 $@$의 양의 약수이다.\n명제 $p\\to q$의 반례를 모두 찾고 그 합을 구하시오. 각각이 반례인 까닭과 다른 반례가 없는 이유를 쓰시오.",
    "자연수 $x$, $y$에 대한 두 조건은 다음과 같다.\n$p:xy=@$\n$q:x-y<@$\n명제 $p\\to q$의 반례가 되는 순서쌍 $(x,y)$를 모두 찾고, 그 순서쌍들의 첫째 성분의 합을 구하시오. 각각이 반례인 까닭과 다른 반례가 없는 이유를 쓰시오.",
  ],
  args: [],
  more: {
    domain: "정수 부등식의 두 끝은 3부터 8까지, 두 자연수의 곱은 24 또는 30",
    when: "끝을 버리거나 등호를 잘못 처리해도 같은 답이 나오지 않는다.",
    branch: "부등식으로 후보 제한 / 양의 약수로 순서쌍 완성",
    load: "최대 여덟 순서쌍",
    count: 4,
    each: () => rows,
    test(a, b, d, k) {
      return avoid(a, b, d, k);
    },
    audit: avoid,
    twin: (a, b, d) => [a, b, d].join("/"),
    same: (a, b, d, k) => ["explain:" + (k ? [a, b] : [a, b, d]).join("/")],
  },
  make(a, b, d, k) {
    const { P, W, G, value, draw, ys, delta } = chart(a, b, d, k);
    return {
      form: k,
      branch: k ? "두 자연수의 곱" : "정수 부등식",
      slots: k ? [a, b] : [a + b, a * b, d],
      answer: `$${value}$`,
      answerError: `반례의 개수 $${W.length}$를 적었다. 앞에서 감점한 수치 오류만 이어졌으면 다시 깎지 않는다. 답만 쓴 경우는 정답일 때만 $1$점이다.`,
      steps: [
        "반례는 가정이 참이면서 결론이 거짓인 경우이다.",
        [
          k
            ? `$xy=${a}$에서 $x$는 $${a}$의 양의 약수이고 $y$는 그 몫이다. 따라서 후보는 $${P.length}$쌍이다.`
            : `$x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 가정은 $${a}\\le x\\le ${b}$이다. 정수 후보는 $${P.length}$개이다.`,
          k
            ? "양의 약수로 범위를 정했으나 짝을 일부 빠뜨렸다."
            : "인수분해나 완전제곱은 했으나 정수 범위를 잘못 정했다.",
          k
            ? `$x-y\\ge ${b}$와 $y\\ge 1$에서 $x\\ge ${b + 1}$로 좁혀 그 범위의 약수만 빠짐없이 조사해도 된다.`
            : "완전제곱식으로 범위와 정수 후보를 빠짐없이 구해도 된다.",
          k
            ? `두 수의 순서를 무시해 $x\\le y$인 $${P.length / 2}$쌍만 남겼다.`
            : `양 끝을 모두 빼서 $${P.length - 2}$개로 보았다.`,
          [],
          { points: 2, evidence: "가정이 참인 후보를 모두 찾은 근거" },
        ],
        k
          ? `$x$를 $${P.join(", ")}$로 차례로 잡으면 $y$는 각각 $${ys.join(", ")}$이다.`
          : `후보를 모은 집합은 $${set(P)}$이다.`,
        [
          k
            ? `차 $x-y$는 차례로 $${delta.join(", ")}$이다. 이 중 $${b}$ 이상인 경우는 $${draw}$뿐이다.`
            : `이 중 $${d}$의 양의 약수는 $${G[0]}$뿐이다. 나머지 $${set(W)}$의 원소에서는 결론이 거짓이다.`,
          "결론이 거짓이어야 함은 밝혔으나 후보 일부를 잘못 가렸다.",
          "각 후보를 직접 대입하여 참거짓을 확인해도 된다.",
          k
            ? `등호를 빠뜨려 차가 $${b}$인 경우를 빼고 $${W.length - 1}$쌍만 남겼다.`
            : `결론도 참인 값만 더하여 $${sum(G)}$을 얻었다.`,
          undefined,
          { points: 2, evidence: "결론의 판정과 반례 목록" },
        ],
        [
          `이로써 가정을 만족하는 후보를 빠짐없이 조사하였다. 구하는 합은 $${W.join("+")}=${value}$이다.`,
          "",
          "주어진 값과 반례 목록을 표로 구별해 합을 구해도 된다.",
          k
            ? `둘째 성분의 합 $${sum(W.map((x) => a / x))}$을 썼다.`
            : `마지막 수를 빼고 $${value - W.at(-1)!}$만 썼다.`,
          undefined,
          { points: 1, evidence: "반례 목록에서 합을 구한 식" },
        ],
      ],
    };
  },
  check(slots, form) {
    const [s, t, d] = slots.map(int);
    const found: number[] = [];
    let total = 0;
    for (const i of range(1, form ? s : 60)) {
      if (form) {
        for (const j of range(1, s))
          if (i * j === s) {
            total++;
            if (i >= j + t) found.push(i);
          }
      } else if (i * i + t <= s * i) {
        total++;
        if (!Number.isInteger(d / i)) found.push(i);
      }
    }
    const value = sum(found);
    return res(value, [total], [form ? t : d], [value]);
  },
});
