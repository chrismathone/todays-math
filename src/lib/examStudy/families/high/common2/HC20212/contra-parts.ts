import { int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";
import { spec } from "../../spec";

function direct(u: number, a: number, b: number, d: number, k: number) {
  const U = range(1, u);
  const P = U.filter((x) => (k ? x % d === 0 : d % x === 0)),
    Q = U.filter((x) => (k ? x > Math.sqrt(b) : a * x >= x * x + b));
  const notP = U.filter((x) => !P.includes(x)),
    notQ = U.filter((x) => !Q.includes(x));
  return { U, P, Q, notP, notQ, i: sum(notQ), j: sum(notP) };
}
const pair = (a: number, b: number) => `$${a}$, $${b}$`;
type Row = [u: number, a: number, b: number, d: number, k: number];
const rows: Row[] = [
  [14, 12, 27, 24, 0],
  [15, 0, 64, 4, 1],
  [16, 16, 55, 30, 0],
  [13, 0, 36, 5, 1],
];

export const contraParts = spec<Row>({
  key: "contra-parts",
  title: "대우에서 바뀐 가정과 결론의 진리집합",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-10-c3"],
  plan: "결론의 부정을 새 가정으로, 가정의 부정을 새 결론으로 놓고 두 집합의 원소 합을 순서대로 구한다.",
  why: "가정과 결론을 바꾼 뒤 정수의 경계와 약수 또는 배수의 범위에서 각각 여집합을 찾아야 한다.",
  prompt: ["$q:x^2-@x+@\\le 0$", "$q:x^2>@$"].map(
    (condition, k) =>
      "전체집합 $U=\\{1,2,3,\\ldots,@\\}$에서 다음 두 조건을 정한다.\n$p:$ $x$는 $@$의 " +
      (k ? "배수" : "양의 약수") +
      "이다.\n" +
      condition +
      "\n명제 $p\\to q$의 대우에서 가정의 진리집합과 결론의 진리집합의 원소의 합을 차례로 구하시오.",
  ),
  args: [],
  more: {
    domain: "자연수 13부터 16까지의 상한과 한 자리 또는 두 자리 기준",
    when: "가정과 결론을 바꾸기만 하거나 한쪽만 부정하거나 경계 등호를 뒤집으면 순서가 있는 두 값이 다르다.",
    branch: "두 근 사이 / 제곱의 비교",
    load: "원소 열여섯 이하",
    count: 4,
    each: () => rows,
    test(u, a, b, d, k) {
      const { U, P, Q, i, j } = direct(u, a, b, d, k);
      const wrong = sum(
        U.filter((x) => (k ? x * x < b : x * x - a * x + b >= 0)),
      );
      return i === j ||
        sum(P) === j ||
        sum(Q) === i ||
        i === wrong ||
        i === sum(P) ||
        j === sum(Q)
        ? "교환 또는 부정"
        : false;
    },
    twin: (u, a, b, d) => [u, a, b, d].join(":"),
    same: (u, a, b, d, k) => {
      const { P, Q } = direct(u, a, b, d, k);
      return ["contra:" + [P.join(","), Q.join(",")].sort().join("/")];
    },
  },
  make(u, a, b, d, k) {
    const { P, Q, i, j, notP, notQ } = direct(u, a, b, d, k),
      total = (u * (u + 1)) / 2;
    const lo = (a - Math.sqrt(a * a - 4 * b)) / 2,
      hi = a - lo;
    return {
      form: k,
      slots: k ? [u, d, b] : [u, d, a, b],
      branch: k ? "제곱 비교" : "두 근 사이",
      answer: pair(i, j),
      steps: [
        "대우의 가정은 $q$의 부정이고 결론은 $p$의 부정이다.",
        k
          ? `$x^2>${b}$의 부정은 $x^2\\le ${b}$이다. $x$가 자연수이고 $${Math.sqrt(b)}^2=${b}$이므로 새 가정의 진리집합은 $${set(notQ)}$이다.`
          : `$(x-${lo})(x-${hi})\\le 0$의 부정은 $x<${lo}$ 또는 $x>${hi}$이다. 따라서 새 가정의 진리집합은 $${set(notQ)}$이다.`,
        `$${u}$ 이하인 자연수에서 $${d}$의 ${k ? "배수" : "양의 약수"}의 집합 $${set(P)}$ 안의 수를 제외하면 새 결론의 진리집합은 $${set(notP)}$이다.`,
        `$U$의 원소의 합은 $${total}$이다. 여기서 처음 결론과 처음 가정의 진리집합에 있는 수의 합을 각각 빼면 $${total}-${sum(Q)}=${i}$, $${total}-${sum(P)}=${j}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, d, v, w] = slots.map(int);
    let i = 0,
      j = 0;
    for (const x of range(1, u)) {
      if (form ? x * x <= v : x * (v - x) < w) i += x;
      if (!Number.isInteger(form ? x / d : d / x)) j += x;
    }
    return res(pair(i, j), form ? [v, (u * (u + 1)) / 2] : [(u * (u + 1)) / 2]);
  },
});
