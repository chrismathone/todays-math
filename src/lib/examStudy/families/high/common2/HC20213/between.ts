import { int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function middle(a: number, b: number, c: number, k: number) {
  const div = (n: number) => range(1, n).filter((x) => n % x === 0);
  const P = k ? div(a) : [a, b],
    Q = k ? range(1, b) : div(c),
    D = Q.filter((x) => !P.includes(x));
  const n = 2 ** D.length,
    ans = k ? P.length * n + D.length * (n / 2) - Q.length : n - 2;
  return { P, Q, D, n, ans };
}
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [2, 9, 18, 0],
  [6, 8, 0, 1],
  [3, 8, 24, 0],
  [4, 7, 0, 1],
];

export const between = spec<Row>({
  key: "between",
  title: "두 조건 사이의 진리집합 고르기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-03-c6"],
  plan: "작은 집합의 원소는 모두 넣고 큰 집합에서만 나머지를 고른다.",
  why: "두 포함관계에서 각각 등호를 허용하는지 따져야 한다.",
  prompt: [
    "자연수 $x$에 대한 두 조건이 있다.\n$p:x^2-@x+@=0$\n$q:$ $x$는 $@$의 양의 약수이다.\n다음 두 조건을 모두 만족하는 조건 $r$의 서로 다른 진리집합은 몇 개인지 구하시오.\n(가) $r$는 $p$이기 위한 필요조건이지만 충분조건은 아니다.\n(나) $r$는 $q$이기 위한 충분조건이지만 필요조건은 아니다.",
    "자연수 $x$에 대한 두 조건이 있다.\n$p:$ $x$는 $@$의 양의 약수이다.\n$q:x\\le @$\n조건 $r$는 $p$이기 위한 필요조건이고 $q$이기 위한 충분조건이지만 $q$이기 위한 필요조건은 아니다. 조건 $r$의 서로 다른 진리집합에 대하여 각각 원소의 개수를 구한 뒤 그 개수를 모두 더한 값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "두 근, 양의 약수 또는 자연수의 범위",
    when: "두 끝에서 등호를 허용한 결과가 답과 다르다.",
    branch: "두 끝 제외 / 작은 쪽만 허용",
    load: "자유롭게 고르는 원소 여섯 이하",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { P, Q, D, n, ans } = middle(a, b, c, k);
      if (!P.every((x) => Q.includes(x)) || D.length < 3) return "포함";
      return differs(
        ans,
        k ? [a, b] : [a + b, a * b, c],
        k
          ? [
              n,
              n - 1,
              ans + Q.length,
              ans - P.length,
              ans + Q.length - P.length,
              (D.length * n) / 2,
              0,
            ]
          : [n, n - 1, n / 2, 0, D.length],
      );
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["between:" + v.join(":")],
  },
  make(a, b, c, k) {
    const { P, Q, D, n, ans } = middle(a, b, c, k),
      d = D.length;
    return {
      form: k,
      slots: k ? [a, b] : [a + b, a * b, c],
      answer: `$${ans}$`,
      branch: k ? "작은 쪽만 허용" : "두 끝 제외",
      steps: [
        k
          ? `두 진리집합을 각각 $P$, $Q$라 하면 $P=${set(P)}$이고 $Q=${set(Q)}$이다.`
          : `두 진리집합을 각각 $P$, $Q$라 하면 $x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 $P=${set(P)}$이다. 약수를 모으면 $Q=${set(Q)}$이다.`,
        k
          ? `$p$가 참일 때 $r$가 참이고 $r$가 참일 때 $q$가 참이다. 따라서 $P$의 원소를 모두 포함하고 $Q$의 원소로만 이루어진 $r$의 진리집합 $R$을 찾는다. $R=P$는 허용하되 $R=Q$는 제외한다.`
          : `$r$의 진리집합을 $R$이라 하면 (가)에서 $r$는 $p$의 필요조건이므로 $P\\subseteq R$이고 충분조건은 아니므로 $R\\ne P$이다. (나)에서 $r$는 $q$의 충분조건이므로 $R\\subseteq Q$이고 필요조건은 아니므로 $R\\ne Q$이다.`,
        `$Q-P=${set(D)}$의 각 원소를 넣을지 정하면 $P$와 $Q$를 포함해 $2^${d}=${n}$가지이다.`,
        ...(k
          ? [
              `$P$의 원소는 항상 들어간다. $Q-P$의 각 원소는 나머지 $${d - 1}$개의 선택에 따라 $${n / 2}$번씩 들어간다.`,
              `$Q$만 제외하므로 구하는 합은 $${P.length}\\times ${n}+${d}\\times ${n / 2}-${Q.length}=${ans}$이다.`,
            ]
          : [`$P$와 $Q$를 제외하면 $${n}-2=${ans}$개이다.`]),
      ],
    };
  },
  check(slots, form) {
    const [s, t, m] = slots.map(int);
    const U = range(1, form ? t : m);
    const pool = U.filter((x) => (form ? x <= t : m % x === 0));
    let ans = 0;
    for (const bits of range(0, 2 ** pool.length - 1)) {
      const R = pool.filter((x, i) => bits & (1 << i));
      const p = (x: number) => (form ? s % x === 0 : x * x + t === s * x);
      if (U.some((x) => p(x) && !R.includes(x)) || R.length === pool.length)
        continue;
      if (!form && R.every(p)) continue;
      ans += form ? R.length : 1;
    }
    return res(ans);
  },
});
