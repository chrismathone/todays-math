import { int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function solve(a: number, b: number, c: number, k: number) {
  const P = k ? range(1, a).filter((x) => x % b === 0) : [a, b],
    Q = k ? [c - b, c + b] : range(1, c).filter((x) => c % x === 0);
  const V = (k ? P : Q).filter((x) => !(k ? Q : P).includes(x));
  return { P, Q, V, ans: sum(V) };
}
const final = (k: number, n: number) =>
  (k ? "필요조건만" : "충분조건만") + ", $" + n + "$";
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [3, 8, 24, 0],
  [11, 2, 4, 1],
  [2, 9, 36, 0],
  [23, 4, 12, 1],
];

export const oneSide = spec<Row>({
  key: "one-side",
  title: "충분조건과 필요조건 판정 및 한쪽만 참인 수의 합",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-09-c3", "h2-02-10-c3"],
  plan: "두 진리집합을 구하고 한쪽에만 속한 수가 어느 방향에서 반례가 되는지 살핀다.",
  why: "두 조건의 방향과 한쪽에서 빠지는 값을 구별한다.",
  prompt: [
    "자연수 $x$에 대한 두 조건은 다음과 같다.\n$p:x^2-@x+@=0$\n$q:$ $x$는 $@$의 양의 약수이다.",
    "전체집합 $U=\\{1,2,3,\\ldots,@\\}$에서 두 조건은 다음과 같다.\n$p:$ $x$는 $@$의 배수이다.\n$q:|x-@|=@$",
  ].map(
    (stem) =>
      stem +
      "\n$p$가 $q$이기 위한 충분조건인지, 필요조건인지 각각 판단하고, 둘 중 한 조건만 참이 되는 수의 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "두 정수 근 또는 스물다섯 이하의 원소와 배수",
    when: "두 진리집합은 서로 다르고 공통 원소가 있다.",
    branch: "충분조건만 / 필요조건만",
    load: "원소 아홉 이하의 집합 비교",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { P, Q, V, ans } = solve(a, b, c, k);
      const small = k ? Q : P,
        large = k ? P : Q;
      if (!small.every((x) => large.includes(x)) || !V.length) return "포함";
      return differs(ans, k ? [a, b, c] : [a + b, a * b, c], [
        sum(P),
        sum(Q),
        sum(P) + sum(Q),
        sum(small),
        V.length,
        0,
      ]);
    },
    twin: (a, b, c) => [a, b, c].join(":"),
    same: (a, b, c, k) => ["only:" + solve(a, b, c, k).V.join(",")],
  },
  make(a, b, c, k) {
    const { P, Q, V, ans } = solve(a, b, c, k);
    return {
      form: k,
      branch: k ? "필요만" : "충분만",
      slots: k ? [a, b, c, b] : [a + b, a * b, c],
      answer: final(k, ans),
      steps: [
        "$p$와 $q$의 진리집합을 각각 $P$, $Q$라 한다. 둘 중 한 조건만 참인 수는 두 집합 중 하나에만 속한다.",
        k
          ? `$U$에서 $${b}$의 배수를 모으면 $P=${set(P)}$이다. $|x-${c}|=${b}$에서 $Q=${set(Q)}$이다.`
          : `$x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 $P=${set(P)}$이다. $${c}$의 양의 약수를 모으면 $Q=${set(Q)}$이다.`,
        `$${k ? "Q" : "P"}$의 각 원소가 $${k ? "P" : "Q"}$에 들어 있고 $x=${V[0]}$에서는 $${k ? "p" : "q"}$만 참이다.`,
        `따라서 $p$는 $q$이기 위한 ${k ? "필요조건이지만 충분조건은 아니다" : "충분조건이지만 필요조건은 아니다"}.`,
        `한 조건만 참인 수의 집합은 $${set(V)}$이므로 그 합은 $${V.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, d] = slots.map(int);
    let left = 0,
      right = 0;
    for (const x of range(1, form ? a : Math.max(b, c))) {
      const p = form ? Number.isInteger(x / b) : x * x + b === a * x,
        q = form ? Math.abs(x - c) === d : Number.isInteger(c / x);
      if (p && !q) left += x;
      if (q && !p) right += x;
    }
    return res(final(Number(left > 0), left + right));
  },
});
