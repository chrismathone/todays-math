import { int, range, res } from "../../check";
import { sum, set, differs } from "./numbers";
import { spec } from "../../spec";

function read(n: number, d: number, k: number) {
  const U = range(1, n),
    A = U.filter((x) =>
      k
        ? Number.isInteger(Math.sqrt(x))
        : x > 1 && range(2, x - 1).every((y) => x % y !== 0),
    ),
    B = U.filter((x) => (k ? x % d === 0 : d % x === 0)),
    w = B.filter((x) => !A.includes(x));
  return { U, A, B, w, v: sum(w) };
}
type Row = [n: number, d: number, k: number];
const rows: Row[] = [
  [11, 36, 0],
  [14, 3, 1],
  [14, 60, 0],
  [23, 4, 1],
];

export const sharedProof = spec<Row>({
  key: "shared-proof",
  title: "한 수로 거짓과 참을 함께 밝히기",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-09-c3"],
  plan: "두 한정어가 요구하는 것이 각각 반례와 맞는 예임을 확인하고 한 수로 두 일을 할 수 있는 값을 모은다.",
  why: "먼저 각 명제의 참거짓을 보이는 데 필요한 값을 정하고 두 조건을 동시에 확인한다.",
  prompt: ["$x$는 소수이다.", "$x$는 자연수의 제곱이다."].map(
    (w, i) =>
      "전체집합 $U=\\{1,2,3,\\ldots,@\\}$에서 다음 두 명제를 정한다.\n(가) $U$의 모든 원소 $x$에 대하여 " +
      w +
      "\n(나) $U$의 어떤 원소 $x$에 대하여 $x$는 $@$의 " +
      (i ? "배수" : "양의 약수") +
      "이다.\n두 명제 중 거짓인 명제의 반례이면서 참인 명제의 예가 되는 수의 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "전체집합은 1부터 23 이하까지이며 약수 또는 배수와 비교",
    when: "한정어 하나만 바꾸면 둘 다 참이거나 둘 다 거짓이라 짝이 없고 정반대로 읽어도 다른 합이 나온다.",
    branch: "소수와 약수 / 완전제곱수와 배수",
    load: "원소 스물셋까지",
    count: 4,
    each: () => rows,
    test(n, d, k) {
      const { A, B, w, v, U } = read(n, d, k);
      return differs(
        v,
        [n, d],
        [
          sum(A),
          sum(B),
          sum(U) - sum(A),
          sum(U) - sum(B),
          sum(B.filter((x) => A.includes(x))),
          sum(U.filter((x) => A.includes(x) && !B.includes(x))),
          sum(U.filter((x) => !A.includes(x) && !B.includes(x))),
          sum(w.filter((x) => x > 1)) * (k ? 0 : 1),
        ],
      );
    },
    twin: (n, d) => [n, d].join(":"),
    same: (n, d, k) => ["both:" + [n, d, k].join(":")],
  },
  make(n, d, k) {
    const { A, B, w, v, U } = read(n, d, k);
    return {
      form: k,
      branch: k ? "제곱수와 배수" : "소수와 약수",
      slots: [n, d],
      answer: `$${v}$`,
      steps: [
        `(가)는 $x=${U.find((x) => !A.includes(x))}$일 때 성립하지 않으므로 거짓이고, (나)는 $x=${B[0]}$일 때 성립하므로 참이다.`,
        `(가)의 반례는 $${n}$ 이하의 자연수에서 ${k ? "완전제곱수" : "소수"}의 집합 $${set(A)}$에 속하지 않는 수이다.`,
        `(나)의 예는 $${n}$ 이하인 $${d}$의 ${k ? "배수" : "양의 약수"}이므로 그 집합은 $${set(B)}$이다.`,
        `뒤의 집합에서 앞의 집합에 속하는 수를 빼면 남는 수의 집합은 $${set(w)}$이다. 따라서 합은 $${w.join("+")}=${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, d] = slots.map(int);
    const xs = range(1, n).filter((x) => {
      const factors = range(1, x).filter((y) => Number.isInteger(x / y));
      return (
        (form ? factors.length % 2 === 0 : factors.length !== 2) &&
        (form ? Number.isInteger(x / d) : Number.isInteger(d / x))
      );
    });
    return res(xs.reduce((a, b) => a + b, 0));
  },
});
