import { int, need, range, res } from "../../check";
import { sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function cases(a: number, b: number, u: number, k: number) {
  const d = k ? 12 : 6,
    r = k ? a % 3 : 1,
    ns = range(1, u - 1).filter((x) => x % (k ? 3 : 2) === r),
    hits = ns.filter((x) => ((x - a) * (x - b)) % d === 0);
  return { d, r, ns, hits, ans: sum(hits) };
}
type Row = [a: number, b: number, u: number, k: number];
const rows: Row[] = [
  [3, 5, 11, 0],
  [2, 5, 17, 1],
  [3, 7, 13, 0],
  [4, 7, 19, 1],
];

export const contraDivisor = spec<Row>({
  key: "contra-divisor",
  title: "대우로 배수의 조건 증명하기",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [1],
  pre: ["h2-02-12-c3"],
  plan: "결론의 부정에서 시작해 가정의 부정을 이끌고 가능한 수만 대입한다.",
  why: "대우를 증명해도 한 방향만 보장되므로 마지막에 원래 조건을 다시 확인한다.",
  prompt: ["$n$은 홀수이다.", "$n$을 $3$으로 나눈 나머지는 $@$이다."].map(
    (end) =>
      "다음 명제가 참임을 대우를 이용하여 증명하시오.\n“자연수 $n$에 대하여 $n^2-@n+@$이 $@$의 배수이면 " +
      end +
      "”\n또 원래 명제의 가정을 만족하는 $@$ 미만의 자연수 $n$을 모두 찾아 그 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "자연수의 이차식과 배수",
    when: "결론만 만족하는 수와 등호 누락을 구별한다.",
    branch: "짝홀 / 세 가지 나머지",
    load: "후보 여섯 이하",
    count: 4,
    each: () => rows,
    test(a, b, u, k) {
      const { d, r, ns, hits, ans } = cases(a, b, u, k);
      if (
        ((u - a) * (u - b)) % d !== 0 ||
        !hits.every((x) => ns.includes(x)) ||
        a % (k ? 3 : 2) !== b % (k ? 3 : 2)
      )
        return "경계";
      return differs(
        ans,
        [a + b, a * b, d, u, r],
        [
          sum(ns),
          ans + u,
          a + b,
          hits.length,
          ans - hits[0],
          sum(range(1, u - 1)) - sum(ns),
        ],
      );
    },
    audit(a, b, u, k) {
      const { ns, ans } = cases(a, b, u, k);
      return [sum(ns), ans + u, a + b].includes(ans) ? "가정 무시" : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["contra-divisor:" + v.join(":")],
  },
  make(a, b, u, k) {
    const { d, r, ns, hits, ans } = cases(a, b, u, k);
    const expr = `n^2-${a + b}n+${a * b}`,
      other = 3 - r;
    return {
      form: k,
      slots: k ? [a + b, a * b, d, r, u] : [a + b, a * b, d, u],
      answer: `$${ans}$`,
      branch: k ? "세 가지 나머지" : "짝홀",
      answerError:
        "후보를 모두 더하고 가정을 다시 확인하지 않았다. 앞에서 감점한 수치 오류는 다시 감점하지 않는다. 답만 적으면 정답일 때 한 점이다.",
      steps: [
        `$${expr}=(n-${a})(n-${b})$이다.`,
        [
          k
            ? `대우는 ‘$n$을 $3$으로 나눈 나머지가 $0$ 또는 $${other}$이면 $${expr}$은 $${d}$의 배수가 아니다.’이다.`
            : `대우는 ‘$n$이 짝수이면 $${expr}$은 $${d}$의 배수가 아니다.’이다.`,
          "대우의 가정만 정확하다.",
          "부정 기호를 사용해도 된다.",
          "역을 대우로 썼다.",
          [],
          { points: 2, evidence: "대우에서 가정과 결론의 부정" },
        ],
        k
          ? `$${a}$와 $${b}$를 $3$으로 나눈 나머지는 모두 $${r}$이다. 따라서 대우의 가정 아래에서 두 인수를 $3$으로 나눈 나머지는 모두 $1$이거나 모두 $2$이다.`
          : `$n$이 짝수이면 $n-${a}$와 $n-${b}$는 모두 홀수이다.`,
        [
          k
            ? `$1^2=1$이고 $2^2=4$이므로 곱을 $3$으로 나눈 나머지는 $1$이다. 따라서 곱은 $${d}$의 배수가 될 수 없다. 대우가 참이므로 원래 명제도 참이다.`
            : `두 홀수의 곱은 홀수이므로 $${d}$의 배수가 아니다. 따라서 대우가 참이므로 원래 명제도 참이다.`,
          "두 인수의 나머지를 정확히 구했으나 곱에 적용하지 않았다.",
          "식을 전개하여 나머지를 구해도 된다.",
          "예를 하나만 들어 모든 자연수에 대해 참이라 했다.",
          undefined,
          { points: 2, evidence: "모든 경우에서 가정이 거짓인 근거" },
        ],
        [
          `결론을 만족하는 후보는 $${ns.join(", ")}$이다. 두 인수의 곱을 확인하면 각각 $${ns.map((x) => (x - a) * (x - b)).join(", ")}$이다.`,
          "",
          "나머지를 직접 대입한 표도 허용한다.",
          "결론이 참인 수를 모두 남겼다.",
          undefined,
          { points: 1, evidence: "원래 가정을 확인한 계산" },
        ],
        `따라서 $n$의 값은 $${hits.join(", ")}$이고 합은 $${hits.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [s, t, d, z, u] = slots.map(int);
    const hits = range(1, (form ? u : z) - 1).filter(
      (n) => (n * n - s * n + t) % d === 0,
    );
    need(
      range(0, d - 1).every(
        (n) =>
          (n * n - s * n + t) % d !== 0 ||
          n % (form ? 3 : 2) === (form ? z : 1),
      ),
    );
    return res(sum(hits), [d], [d], [hits[0]]);
  },
});
