import { int, need, range, res } from "../../check";
import { sum } from "../HC20210/witness";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function edge(n: number) {
  return n % 2 === 0 ? String(n / 2) : "\\frac{" + n + "}{2}";
}
const total = (k: number, a: number, b: number, v: number) =>
  k ? `$x\\ge ${b}$, $${v}$` : `$${edge(a)}\\le x\\le ${edge(b)}$, $${v}$`;
function cases(a: number, b: number, u: number, k: number) {
  const h = b - a;
  const xs = k ? range(b, u) : range(Math.ceil(a / 2), Math.floor(b / 2));
  return { xs, h, ans: sum(xs) };
}
type Row = [a: number, b: number, u: number, k: number];
const rows: Row[] = [
  [4, 10, 0, 0],
  [3, 8, 12, 1],
  [6, 14, 0, 0],
  [2, 6, 11, 1],
];

export const absoluteEqual = spec<Row>({
  key: "absolute-equal",
  title: "절댓값 부등식의 증명과 등호 범위",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-14-c4"],
  plan: "양변의 부호를 확인한 뒤 제곱하여 비교하고 등호가 성립하는 범위를 빠짐없이 구한다.",
  why: "차에서는 둘째 절댓값 안의 식이 음이 아니어야 하고 합에서는 두 식이 모두 음이 아니어야 등호가 성립한다.",
  prompt: [
    "모든 실수 $x$에 대하여 다음 부등식이 성립함을 증명하고 등호가 성립하는 $x$의 범위를 구하시오. 또 그 범위에 속하는 정수의 합을 구하시오.\n$|2x-@|+|@-2x|\\ge @$",
    "모든 실수 $x$에 대하여 다음 부등식이 성립함을 증명하고 등호가 성립하는 $x$의 범위를 구하시오. 또 등호가 성립하는 정수 중 $@$ 이하인 수의 합을 구하시오.\n$|x-@|-|x-@|\\le @$",
  ],
  args: [],
  more: {
    domain: "같은 계수의 두 일차식에서 절댓값의 합 또는 차",
    when: "경계와 내부를 함께 세고 양변의 부호를 확인한다.",
    branch: "합의 하한 / 차의 상한",
    load: "정수 여섯 이하",
    count: 4,
    each: () => rows,
    test(a, b, u, k) {
      const { h, xs, ans } = cases(a, b, u, k);
      if (h <= 0 || xs.length < 3) return "경계";
      return differs(ans, k ? [a, b, u, h] : [a, b, h], [
        k ? a + b : (a + b) / 2,
        0,
        xs.length,
        ans - xs.at(-1)!,
        ans - xs[0],
        sum(range(a, b)),
      ]);
    },
    audit(a, b, u, k) {
      const { xs, ans } = cases(a, b, u, k);
      return [xs.length, ans - xs.at(-1)!, 0].includes(ans)
        ? "등호 배제"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["absolute-equal:" + v.join(":")],
  },
  make(a, b, u, k) {
    const { h, xs, ans } = cases(a, b, u, k);
    const expr = k ? `$|x-${a}|\\le |x-${b}|+${h}$` : `$|A|+|B|\\ge |A+B|$`;
    return {
      form: k,
      slots: k ? [u, a, b, h] : [a, b, h],
      answer: total(k, a, b, ans),
      branch: k ? "차의 상한" : "합의 하한",
      answerError:
        "정수의 개수를 합으로 썼다. 끝점 포함 여부와 수치 오류는 각각 한 번만 감점한다. 예만 들거나 범위만 적으면 과정은 $0$점이다. 답만 적으면 정답일 때 한 점이다.",
      steps: [
        k
          ? `둘째 절댓값을 우변으로 이항하면 ${expr}이다.`
          : `$A=2x-${a}$, $B=${b}-2x$이면 $A+B=${b}-${a}=${h}$이므로 보일 식은 ${expr}이다.`,
        [
          k
            ? `양변이 모두 $0$ 이상이므로 제곱하여 비교할 수 있다. $t=x-${b}$이면 우변의 제곱에서 좌변의 제곱을 뺀 값은 $(|t|+${h})^2-(t+${h})^2$이다.`
            : `양변이 모두 $0$ 이상이므로 제곱하여 비교할 수 있다. 좌변의 제곱에서 우변의 제곱을 빼면 $2(|A||B|-AB)$이다.`,
          "비교할 식을 옳게 변형했지만 부호의 근거를 누락했다.",
          k
            ? "모든 구간을 조사하거나 절댓값의 성질로 비교해도 만점이다."
            : "구간을 나누거나 $|A|\\ge A$, $|B|\\ge B$를 더해 증명해도 만점이다.",
          k
            ? "음수가 될 수 있는 차를 그대로 제곱해 동치로 보았다."
            : "$|A||B|$를 $AB$로 바꾸어 언제나 등호가 성립한다고 보았다.",
          [],
          {
            points: 2,
            evidence:
              "제곱의 차가 $0$ 이상임을 보이고 원래 식을 결론짓거나 모든 구간에서 원식을 확인",
          },
        ],
        k
          ? `이 차는 $${2 * h}(|t|-t)\\ge 0$이므로 주어진 부등식이 성립한다.`
          : `$|A||B|=|AB|\\ge AB$이므로 차는 $0$ 이상이다. 따라서 원래 부등식도 성립한다.`,
        [
          k
            ? `등호는 $|t|=t$, 즉 $x\\ge ${b}$일 때만 성립한다.`
            : `등호가 성립할 조건은 $AB\\ge 0$이다. 두 식의 합이 $${h}>0$이므로 둘 다 $0$ 이상이어야 한다. 따라서 $${edge(a)}\\le x\\le ${edge(b)}$이다.`,
          k
            ? "유일한 끝점을 뺀 범위를 구했다."
            : "한 끝점만 빠뜨렸으나 나머지 범위를 맞혔다.",
          "부호별로 등호 여부를 조사한 답도 만점이다.",
          "두 절댓값이 모두 $0$이 되어야 등호가 성립한다고 보았다.",
          undefined,
          { points: 2, evidence: "등호가 성립할 필요충분조건과 끝점" },
        ],
        [
          `${k ? "그중 $" + u + "$ 이하인 정수는" : "이 범위의 정수는"} $${xs.join(", ")}$이다.`,
          "",
          "첫 수와 끝 수로 합을 세워도 된다.",
          "맨 끝 정수를 제외했다.",
          undefined,
          {
            points: 1,
            evidence: "반복되는 계산 없이 합에 들어갈 수를 모두 나열",
          },
        ],
        `따라서 구하는 합은 $${xs.join("+")}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, d] = slots.map(int);
    need(form ? c - b === d : b - a === c);
    const equal = range(-100, form ? a : 100).filter((x) =>
      form
        ? Math.abs(x - b) - Math.abs(x - c) === d
        : Math.abs(2 * x - a) + Math.abs(b - 2 * x) === c,
    );
    return res(
      total(form, form ? b : a, form ? c : b, sum(equal)),
      [0],
      [c],
      [equal[0]],
    );
  },
});
