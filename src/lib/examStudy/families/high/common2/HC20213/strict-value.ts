import { int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";

import { spec } from "../../spec";

function find(b: number, u: number, k: number) {
  const valid = range(1, u).filter((m) =>
    k ? m >= (b - 1) ** 2 : m % b === 0,
  );
  const values = valid.filter((m) => (k ? m >= b * b : m > b));
  return { values, eq: valid.filter((m) => !values.includes(m)) };
}
type Row = [b: number, u: number, k: number];
const rows: Row[] = [
  [5, 19, 0],
  [4, 18, 1],
  [6, 29, 0],
  [5, 28, 1],
];

export const strictValue = spec<Row>({
  key: "strict-value",
  title: "한 방향에서만 성립하게 하는 자연수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-09-c3", "h2-02-10-c3"],
  plan: "두 진리집합의 포함관계를 확인하고 같은 경우를 제외한다.",
  why: "충분조건과 필요조건을 모두 점검해야 경계를 정할 수 있다.",
  prompt: [
    "자연수 $x$에 대한 두 조건이 있다.\n$p:$ $x$는 $@$의 양의 약수이다.\n$q:$ $x$는 $m$의 양의 약수이다.\n$p$가 $q$이기 위한 충분조건이지만 필요조건은 아니도록 하는 $@$ 이하의 자연수 $m$의 값을 모두 구하시오.",
    "자연수 $x$에 대한 두 조건이 있다.\n$p:x^2\\le m$\n$q:x<@$\n$p$가 $q$이기 위한 필요조건이지만 충분조건은 아니도록 하는 $@$ 이하의 자연수 $m$의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "약수 또는 제곱의 경계, 자연수 스물아홉 이하",
    when: "같아지는 상수와 한 방향만 되는 상수가 모두 있다.",
    branch: "약수 관계 / 제곱의 경계",
    load: "네 후보 이하",
    count: 4,
    each: () => rows,
    test(b, u, k) {
      const { values, eq } = find(b, u, k);
      if (!eq.length || !values.length || [b, u].includes(sum(values)))
        return "동치 또는 상한";
      const mistakes = [
        values.concat(eq),
        eq,
        k ? range(1, b * b - 1) : range(1, b).filter((m) => b % m === 0),
      ];
      return mistakes.some((xs) => sum(xs) === sum(values))
        ? "방향 또는 동치"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["strict-value:" + v.join(":")],
  },
  make(b, u, k) {
    const { values } = find(b, u, k);
    return {
      form: k,
      slots: [b, u],
      answer: k ? `$${sum(values)}$` : `$${values.join(", ")}$`,
      branch: k ? "제곱의 경계" : "약수 관계",
      steps: k
        ? [
            `$q$의 진리집합은 $${set(range(1, b - 1))}$이다. 그 원소가 모두 $p$를 만족하려면 $m\\ge ${b - 1}^2=${(b - 1) ** 2}$이어야 한다.`,
            `$${(b - 1) ** 2}\\le m<${b * b}$이면 두 진리집합이 같으므로 이때에는 충분조건도 된다.`,
            `$m\\ge ${b}^2=${b * b}$이면 $x=${b}$에서 $p$만 참이다. 따라서 $${b * b}\\le m\\le ${u}$이다.`,
            `따라서 구하는 합은 $${values.join("+")}=${sum(values)}$이다.`,
          ]
        : [
            `$p$가 $q$이기 위한 충분조건이면 $x=${b}$에서 $q$가 참이므로 $m$은 $${b}$의 배수이다.`,
            `거꾸로 $m$이 $${b}$의 배수이면 $${b}$의 양의 약수는 모두 $m$의 약수이다. $${u}$ 이하에서 후보는 $${[b, ...values].join(", ")}$이다.`,
            `$m=${b}$이면 두 조건이 같다. 나머지 후보에서는 $x=m$일 때 $q$만 참이므로 필요조건이 될 수 없다.`,
            `따라서 $m$의 값은 $${values.join(", ")}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [b, u] = slots.map(int);
    const hits = range(1, u).filter((m) => {
      let pOnly = false,
        qOnly = false;
      for (const x of range(1, Math.max(u, b))) {
        const p = form ? x * x <= m : Number.isInteger(b / x),
          q = form ? x < b : Number.isInteger(m / x);
        pOnly ||= p && !q;
        qOnly ||= q && !p;
      }
      return form ? pOnly && !qOnly : qOnly && !pOnly;
    });
    return form ? res(sum(hits)) : res(`$${hits.join(", ")}$`);
  },
});
