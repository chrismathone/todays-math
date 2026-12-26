import { need, range, int, res } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

const lower = (s: number, u: number, v: number) =>
  `$${s}$, $x=${u}$ 또는 $x=${v}$`;
const upper = (n: number, d: number) => `$-\\frac{${n}}{${d}}$, $x=-${d}$`;
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [11, 17, 0],
  [13, 7, 1],
  [7, 15, 0],
  [11, 8, 1],
];

export const meanDomain = spec<Row>({
  key: "mean-domain",
  title: "평균의 등호가 허용되는 범위와 실제 경계",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [2],
  pre: ["h2-02-15-c4"],
  plan: "서로 곱해 일정한 값이 나오는 두 항의 부호부터 확인하고 등호를 원래 식에서 다시 푼다.",
  why: "평균으로 얻는 경계에 이르지 못하면 가능한 끝점과의 차를 계산해야 한다.",
  prompt: [
    "양수 $x$에 대하여 다음 식의 최솟값을 구하고 풀이 과정을 쓰시오. 또 최솟값을 주는 $x$를 모두 구하시오.\n$x+\\frac{@}{x}+\\frac{@}{x+\\frac{@}{x}}$",
    "$x\\le -@$인 실수 $x$에 대하여 다음 식의 최댓값을 구하고 풀이 과정을 쓰시오. 또 최댓값을 주는 $x$를 모두 구하시오.\n$x+\\frac{@}{x}$",
  ],
  args: [],
  more: {
    domain: "양수 전체 또는 음의 반직선",
    when: "등호 후보가 둘이거나 원래 범위 밖에 있다.",
    branch: "두 해 / 등호가 불가능한 경계",
    load: "인수분해와 대입",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      if (k)
        return a <= b || a % b === 0 || (a * a + b * b) / a === 2 * b
          ? "달성 여부"
          : false;
      return differs(
        2 * (a + b),
        [a * b, (a + b) ** 2],
        [
          2 * Math.sqrt(a * b),
          a + b,
          4 * Math.sqrt(a * b),
          2 * Math.sqrt(a * b) + (a + b) ** 2 / (2 * Math.sqrt(a * b)),
          a,
          b,
        ],
      );
    },
    audit(a, b, k) {
      const at = 2 * Math.sqrt(a * b);
      return k
        ? 2 * b === a + (b * b) / a
          ? "범위 밖 등호"
          : false
        : at + (a + b) ** 2 / at === 2 * (a + b)
          ? "안쪽 합만 최소"
          : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["mean-domain:" + v.join(":")],
  },
  make(a, b, k) {
    const s = a + b,
      m = a * b,
      w = a * a + b * b;
    return {
      form: k,
      slots: k ? [a, b * b] : [m, s * s, m],
      answer: k ? upper(w, a) : lower(2 * s, a, b),
      branch: k ? "등호가 불가능한 경계" : "두 해",
      answerError:
        "경계나 등호가 되는 수를 잘못 썼다. 앞에서 감점한 계산 오류는 다시 깎지 않는다. 답만 적으면 값과 등호 조건이 모두 맞을 때 한 점이다.",
      steps: k
        ? [
            `$F(x)=x+\\frac{${b * b}}{x}$로 놓으면 두 항은 모두 음수이다.`,
            [
              `$-x$와 $-\\frac{${b * b}}{x}$는 모두 양수이므로 산술평균과 기하평균의 관계로 $-F(x)\\ge 2\\sqrt{${b * b}}=${2 * b}$이다. 등호는 $x=-${b}$일 때뿐이지만 $-${b}>-${a}$이므로 허용되지 않는다.`,
              "부호를 바꿔 비교했지만 등호가 불가능함을 밝히지 않았다.",
              "허용되는 경계와 바로 비교해도 만점이다.",
              "두 음수에 그대로 평균의 부등식을 적용했다.",
              [],
              {
                points: 2,
                evidence:
                  "두 양수의 평균과 등호 후보의 배제 또는 범위가 보장하는 부호",
              },
            ],
            `허용되는 끝점에서 $F(-${a})=-${a}-\\frac{${b * b}}{${a}}=-\\frac{${w}}{${a}}$이다.`,
            [
              `$F(x)-F(-${a})=(x+${a})\\left(1+\\frac{${b * b}}{${a}x}\\right)$이다. $${a}x\\le -${a * a}$이므로 괄호 안은 $1-\\frac{${b * b}}{${a * a}}$ 이상이다. $${b * b}<${a * a}$이므로 양수이다.`,
              "차를 인수분해했으나 두 번째 인수의 부호를 누락했다.",
              "양변에 음수를 곱할 때 부등호를 바꾸어도 된다.",
              "분모가 음수인 점을 빠뜨렸다.",
              undefined,
              { points: 2, evidence: "끝점과의 차의 인수분해와 부호 확인" },
            ],
            [
              `$x+${a}\\le 0$이므로 $F(x)\\le F(-${a})$이고 등호는 $x=-${a}$일 때만 성립한다.`,
              "",
              "다른 동치식으로 끝점의 유일성을 보여도 된다.",
              "범위 밖의 후보도 등호에 포함했다.",
              undefined,
              { points: 1, evidence: "허용되는 등호와 전체 식의 비교" },
            ],
            `따라서 최댓값은 $-\\frac{${w}}{${a}}$이고 이때 $x=-${a}$이다.`,
          ]
        : [
            `$t=x+\\frac{${m}}{x}$로 놓으면 $x>0$이므로 $t>0$이다.`,
            [
              `두 양수에 산술평균과 기하평균의 관계를 적용하면 $t+\\frac{${s * s}}{t}\\ge 2\\sqrt{${s * s}}=${2 * s}$이다.`,
              "두 양수는 찾았으나 하한을 구하지 못했다.",
              "완전제곱을 이용해도 된다.",
              "식의 첫 두 항에만 평균을 적용했다.",
              [],
              { points: 2, evidence: "두 항의 양수 조건과 하한" },
            ],
            `등호는 $t=\\frac{${s * s}}{t}$일 때만 성립한다. $t>0$이므로 $t=${s}$이다.`,
            [
              `$x+\\frac{${m}}{x}=${s}$에서 $x^2-${s}x+${m}=(x-${a})(x-${b})=0$이므로 $x=${a}$ 또는 $x=${b}$이다.`,
              "등호의 방정식에서 한 해만 구했다.",
              "두 수의 합과 곱을 비교해도 된다.",
              "두 근 중 작은 수를 버렸다.",
              undefined,
              { points: 2, evidence: "등호를 이루는 원래 수 두 개" },
            ],
            [
              `두 값은 모두 양수이고 $t$는 각각 $${a}+${b}=${s}$, $${b}+${a}=${s}$이다. 원래 식의 값도 $${s}+${s}=${2 * s}$이다.`,
              "",
              "원래 식에 두 수를 대입해도 된다.",
              "등호를 이루는 두 수를 서로 더해 최솟값으로 썼다.",
              undefined,
              { points: 1, evidence: "등호인 두 해의 대입 확인" },
            ],
            `따라서 최솟값은 $${2 * s}$이고 이때 $x=${a}$ 또는 $x=${b}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [a, b, c] = slots.map(int);
    if (form) {
      need(a * a > b && Number.isInteger(Math.sqrt(b)));
      const n = a * a + b;
      return res(upper(n, a), [2 * Math.sqrt(b)], [b], [-a]);
    }
    need(a === c);
    const roots = range(1, a).filter((x) => (x * x + a) ** 2 === b * x * x);
    need(roots.length === 2);
    const [r, s] = roots;
    const t = r + a / r,
      ans = t + b / t;
    return res(lower(ans, r, s), [ans], [s], [ans]);
  },
});
