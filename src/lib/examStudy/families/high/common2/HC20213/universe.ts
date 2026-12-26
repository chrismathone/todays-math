import { need, int, range, res } from "../../check";
import { set, sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function evidence(a: number, b: number, k: number) {
  const c = b === 10 ? 7 : 8,
    d = b - c,
    l = c - d;
  const xs = k ? range(l + 1, b - 1) : range(a, b);
  return { c, d, l, xs, ans: sum(xs) };
}
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [2, 6, 0],
  [2, 10, 1],
  [3, 8, 0],
  [1, 12, 1],
];

export const universe = spec<Row>({
  key: "universe",
  title: "전체집합을 바꾸어 필요조건과 충분조건 판정하기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-09-c3", "h2-02-10-c3"],
  plan: "정수에서의 포함관계와 실수에서의 포함관계를 각각 구한다.",
  why: "정수에서는 경계 사이에 수가 없더라도 실수에서는 그 사이를 다시 살핀다.",
  prompt: [
    "$p:@<2x\\le @$\n$q:x^2-@x+@\\le 0$",
    "$p:x^2-@x+@\\ge 0$\n$q:|x-@|\\ge @$",
  ].map(
    (pair, k) =>
      "두 조건은 다음과 같다.\n" +
      pair +
      "\n전체집합이 정수 전체일 때와 실수 전체일 때 각각 $p$가 $q$이기 위한 필요조건인지, 충분조건인지 근거와 함께 밝히시오. 한쪽만 참인 경우가 있으면 그 예를 하나씩 드시오. 또 두 조건이 모두 " +
      (k ? "거짓" : "참") +
      "인 정수의 합을 구하시오.",
  ),
  args: [],
  more: {
    domain: "정수와 실수, 서로 다른 두 정수근",
    when: "경계의 반례를 직접 확인하고 양쪽 끝의 정수도 센다.",
    branch: "정수에서만 일치 / 두 범위에서 한 방향",
    load: "원소 일곱 이하의 합",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const { l, c, d, xs, ans } = evidence(a, b, k);
      if (k && l <= a) return "한쪽만 참인 예";
      return differs(
        ans,
        k ? [a + b, a * b, c, d] : [2 * a - 1, 2 * b, a + b, a * b],
        [
          xs.length,
          ans - xs[0],
          ans - xs.at(-1)!,
          k ? sum(range(a + 1, b - 1)) : ans + a - 1,
          k ? ans + l + b : ans + b + 1,
        ],
      );
    },
    audit(a, b, k) {
      const { l, xs, ans } = evidence(a, b, k);
      return [ans - xs[0], xs.length, k ? ans + l : ans - b].includes(ans)
        ? "경계 누락"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["universe:" + v.join(":")],
  },
  make(a, b, k) {
    const { c, d, l, xs, ans } = evidence(a, b, k);
    const poly = `x^2-${a + b}x+${a * b}`;
    return {
      form: k,
      slots: k ? [a + b, a * b, c, d] : [2 * a - 1, 2 * b, a + b, a * b],
      branch: k ? "두 범위에서 한 방향" : "정수에서만 일치",
      answer: `$${ans}$`,
      answerError:
        "합 대신 정수의 개수를 적었다. 앞에서 감점한 수치 오류는 다시 감점하지 않는다. 답만 적으면 정답일 때 한 점이다.",
      steps: [
        `$${poly}=(x-${a})(x-${b})$이므로 두 근은 $${a}$와 $${b}$이다.`,
        k
          ? `$|x-${c}|\\ge ${d}$에서 $x-${c}\\le -${d}$ 또는 $x-${c}\\ge ${d}$이다.`
          : `$${2 * a - 1}<2x\\le ${2 * b}$에서 각 변을 $2$로 나누어 경계를 비교한다.`,
        [
          k
            ? `$p$는 $x\\le ${a}$ 또는 $x\\ge ${b}$이고 $q$는 $x\\le ${l}$ 또는 $x\\ge ${b}$이다. 정수에서 $p$가 참이면 $q$도 참이지만 $x=${l}$에서는 $q$만 참이다. 따라서 충분조건이지만 필요조건은 아니다.`
            : `$p$는 $\\frac{${2 * a - 1}}{2}<x\\le ${b}$이고 $q$는 $${a}\\le x\\le ${b}$이다. 정수에서는 두 진리집합이 $${set(xs)}$이다. 따라서 $p$는 $q$이기 위한 필요충분조건이다.`,
          "정수에서 두 진리집합만 정확히 구했다.",
          "포함관계를 두 방향으로 확인해도 된다.",
          "경계의 등호를 빠뜨려 정수 한 개를 더 세거나 뺐다.",
          [],
          { points: 2, evidence: "정수 범위의 두 진리집합과 판정 근거" },
        ],
        [
          k
            ? `실수에서도 $p$의 진리집합이 $q$의 진리집합에 포함되고 $x=${l}$은 여전히 $q$만 만족한다. 따라서 $p$는 $q$이기 위한 충분조건이지만 필요조건은 아니다.`
            : `실수에서 $q$가 참이면 $p$는 참이다. 그러나 $x=\\frac{${4 * a - 1}}{4}$이면 $2x=\\frac{${4 * a - 1}}{2}$이므로 $p$는 참이고 $\\frac{${4 * a - 1}}{4}<${a}$이므로 $q$는 거짓이다. 따라서 $p$는 $q$이기 위한 필요조건이지만 충분조건은 아니다.`,
          "실수에서 참인 방향만 근거와 함께 밝혔다.",
          "두 조건 중 하나만 참인 다른 예도 허용한다.",
          "한 수에서 두 조건이 모두 참인 것으로 동치라 판단했다.",
          undefined,
          { points: 2, evidence: "실수의 포함관계와 한쪽만 참인 예" },
        ],
        [
          `두 조건이 모두 ${k ? "거짓" : "참"}인 정수는 $${xs.join(", ")}$이므로 합은 $${xs.join("+")}=${ans}$이다.`,
          "",
          "가운데 수에 개수를 곱해도 된다.",
          "첫 수를 빼고 더했다.",
          undefined,
          { points: 1, evidence: "정수 전체를 더한 식" },
        ],
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, d] = slots.map(int);
    const P = (x: number) =>
      form ? x * x + b >= a * x : a < 2 * x && 2 * x <= b;
    const Q = (x: number) => (form ? Math.abs(x - c) >= d : x * x + d <= c * x);
    const xs = range(-100, 100).filter((x) => P(x) === !form && Q(x) === !form);
    const witness = range(-400, 400).find((j) => P(j / 4) !== Q(j / 4));
    need(witness !== undefined && P(witness / 4) === !form);
    need(
      range(-400, 400).every((j) =>
        form ? !P(j / 4) || Q(j / 4) : !Q(j / 4) || P(j / 4),
      ),
    );
    need(form === 1 || range(-100, 100).every((x) => P(x) === Q(x)));
    const roots = range(-100, 100).filter((x) =>
      form ? x * x + b === a * x : x * x + d === c * x,
    );
    need(roots.length === 2);
    need(!P(roots[1] + 0.25) || form === 1);
    return res(
      sum(xs),
      [form ? c - d : roots[0]],
      [form ? c - d : 4 * roots[0] - 1],
      [sum(xs)],
    );
  },
});
