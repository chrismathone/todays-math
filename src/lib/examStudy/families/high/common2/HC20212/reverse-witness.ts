import { int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";
import { spec } from "../../spec";

function read(a: number, b: number, c: number, k: number) {
  const Q = k ? range(1, c).filter((x) => a % x === 0) : [a, c];
  const bad = Q.filter((x) => (k ? x % b !== 0 : Math.abs(x) >= b));
  return { Q, bad, total: sum(bad) };
}
type Row = [a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [-9, 7, 4, 0],
  [24, 3, 4, 1],
  [-11, 8, 2, 0],
  [60, 4, 10, 1],
];

export const reverseWitness = spec<Row>({
  key: "reverse-witness",
  title: "원래 결론은 참이고 가정은 거짓인 역의 반례 찾기",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-10-c3"],
  plan: "원래 결론의 진리집합을 구하고 그 안에서 처음 가정이 거짓인 수만 남긴다.",
  why: "역에서 가정과 결론의 자리를 바꾼 뒤 두 조건을 따로 점검한다.",
  prompt: [
    "실수 $x$에 대한 두 조건은 다음과 같다.\n$p:|x|<@$\n$q:x^2+@x-@=0$\n명제 $p\\to q$의 역의 반례가 되는 $x$의 값을 구하시오.",
    "자연수 $x$에 대한 두 조건은 다음과 같다.\n$p:$ $x$는 $@$의 배수이다.\n$q:$ $x$는 $@$의 양의 약수이고 $x\\le @$이다.\n명제 $p\\to q$의 역의 반례가 되는 수의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "음의 근의 절댓값은 9 또는 11, 약수를 찾는 기준은 24 또는 60",
    when: "원래 명제의 반례나 두 조건을 함께 만족하는 수는 답과 다르다.",
    branch: "결론의 두 근 / 범위 안의 양의 약수",
    load: "약수 열두 개 이내",
    count: 4,
    each: () => rows,
    test(a, b, c, k) {
      const { Q, bad, total } = read(a, b, c, k);
      if (!k)
        return c < b &&
          b < -a &&
          ![
            c,
            b,
            a + c,
            -a * c,
            -a,
            sum(Q.filter((x) => x >= b)),
            sum(Q.filter((x) => Math.abs(x) < b)),
          ].includes(total)
          ? false
          : "두 근";
      if (a % c !== 0 || c % b === 0 || c >= a) return "가정 무시";
      return [
        a,
        b,
        c,
        sum(Q),
        sum(bad.filter((x) => x < c)),
        sum(Q) - total,
        sum(range(1, c).filter((x) => x % b === 0 && a % x !== 0)),
        sum(range(1, a).filter((x) => a % x === 0 && x % b !== 0)),
      ].includes(total)
        ? "방향 또는 범위"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["reverse:" + v.join(":")],
  },
  make(a, b, c, k) {
    const { Q, bad, total } = read(a, b, c, k);
    return {
      form: k,
      slots: k ? [b, a, c] : [b, -a - c, -a * c],
      branch: k ? "약수와 범위" : "두 실근",
      answer: `$${total}$`,
      steps: [
        "역은 $q\\to p$이므로 $q$가 참이면서 $p$가 거짓인 수를 찾는다.",
        k
          ? `$${a}$의 양의 약수 중 $${c + 1}$ 미만인 수의 집합은 $${set(Q)}$이다.`
          : `$x^2+${-a - c}x-${-a * c}=(x+${-a})(x-${c})$이므로 $q$가 참인 수는 $${a}$와 $${c}$이다.`,
        k
          ? `여기서 $${b}$의 배수를 빼면 $${set(bad)}$의 원소가 반례이다. 따라서 합은 $${bad.join("+")}=${total}$이다.`
          : `$|${a}|=${-a}>${b}$이므로 $x=${a}$에서 $p$는 거짓이다. $|${c}|=${c}<${b}$이므로 $x=${c}$에서 $p$는 참이다. 두 근의 절댓값과 $${b}$의 차는 각각 $${-a}-${b}=${-a - b}$, $${c}-${b}=${c - b}$이다.`,
        ...(k ? [] : [`따라서 역의 반례는 $x=${total}$이다.`]),
      ],
    };
  },
  check(slots, form) {
    const [b, t, r] = slots.map(int);
    const bad = range(form ? 1 : -50, form ? r : 50).filter((x) =>
      form
        ? Number.isInteger(t / x) && !Number.isInteger(x / b)
        : x * (x + t) === r && Math.abs(x) >= b,
    );
    return res(sum(bad), form ? [r + 1] : [-bad[0] - b, -t - bad[0] - b]);
  },
});
