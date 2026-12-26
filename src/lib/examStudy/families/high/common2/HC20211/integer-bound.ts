import { int, range, res } from "../../check";
import { differs } from "./numbers";
import { spec } from "../../spec";

function ends(a: number, b: number, k: number) {
  const lo = k ? b : Math.floor(b / a),
    hi = lo + 1,
    left = k ? a - lo * lo : b - a * lo,
    right = k ? hi * hi - a : hi * a - b,
    v = Math.min(left, right);
  return { lo, hi, left, right, v, answer: v + k, w: left < right ? lo : hi };
}
function slips(a: number, b: number, k: number) {
  const { left, right, v, answer } = ends(a, b, k);
  if (left === right || v < 2) return "경계";
  return differs(answer, k ? [a] : [a, b], [
    0,
    1,
    k ? v : v - 1,
    Math.max(left, right) + k,
    left + right,
  ]);
}
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [7, 19, 0],
  [29, 5, 1],
  [11, 29, 0],
  [43, 6, 1],
];

export const integerBound = spec<Row>({
  key: "integer-bound",
  title: "정수에서 달라지는 절댓값의 경계",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-09-c4"],
  plan: "부호가 달라지는 두 이웃한 정수에서 차를 비교하고 그 밖의 정수에서는 차가 더 작아질 수 없는 이유를 밝힌다.",
  why: "정수 전체의 범위를 나누어 경계값을 증명하고 등호가 되거나 반례가 되는 구체적인 수를 확인해야 한다.",
  prompt: [
    "다음 명제가 참이 되도록 하는 자연수 $m$의 최댓값을 구하시오. 정수 전체에서 그 값이 가능하고 더 큰 값은 불가능한 까닭을 쓰시오.\n“모든 정수 $x$에 대하여 $|@x-@|\\ge m$이다.”",
    "다음 명제가 참이 되도록 하는 자연수 $m$의 최솟값을 구하시오. 그 값에서 명제가 참인 예를 들고 더 작은 값이 불가능한 까닭을 쓰시오.\n“어떤 정수 $x$에 대하여 $|x^2-@|<m$이다.”",
  ],
  args: [],
  more: {
    domain: "일차식의 계수는 7 또는 11, 제곱과 비교하는 수는 29 또는 43",
    when: "두 이웃의 값이 다르고 실수 전체를 대입하거나 등호를 바꾸어도 답이 다르다.",
    branch: "모든 정수에서 하한 / 어떤 정수로 엄격한 경계 달성",
    load: "서로 이웃한 두 정수와 제곱",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      return slips(a, b, k);
    },
    audit: slips,
    twin: (a, b, k) => [a, b, k].join("/"),
    same: (a, b, k) => {
      const { left, right } = ends(a, b, k);
      return [
        "integer:" +
          k +
          ":" +
          [Math.min(left, right), Math.max(left, right)].join(":"),
      ];
    },
  },
  make(a, b, k) {
    const { lo, hi, left, right, v, answer, w } = ends(a, b, k);
    return {
      form: k,
      slots: k ? [a] : [a, b],
      branch: k ? "참인 예와 그보다 작은 수" : "보편과 한계",
      answer: `$${answer}$`,
      answerError: k
        ? `앞에서 정한 최솟값이 아닌 $${v}$를 그대로 썼다. 앞 수치 오류는 다시 감점하지 않는다.`
        : `양 끝의 차를 더한 $${left + right}$를 썼다. 앞 수치 오류는 다시 감점하지 않는다.`,
      steps: [
        k
          ? `$x$가 정수이면 $|x|$도 정수이고 $x^2=|x|^2$이다.`
          : `$${a}\\times ${lo}<${b}<${a}\\times ${hi}$에서 이웃한 정수 $${lo}$와 $${hi}$를 기준으로 나눈다.`,
        [
          k
            ? `$|x|\\le ${lo}$이면 $${a}-x^2\\ge ${a}-${lo * lo}=${left}$이고 $|x|\\ge ${hi}$이면 $x^2-${a}\\ge ${hi * hi}-${a}=${right}$이다.`
            : `$x\\le ${lo}$이면 $${b}-${a}x\\ge ${b}-${a * lo}=${left}$이고 $x\\ge ${hi}$이면 $${a}x-${b}\\ge ${a * hi}-${b}=${right}$이다.`,
          "한쪽 범위만 보였거나 예만 넣어 전체를 다루지 못했다.",
          "정수의 간격이나 제곱의 차로 두 범위를 빠짐없이 비교해도 된다.",
          k
            ? `제곱근을 그대로 대입할 수 있다고 보아 차가 $0$도 된다고 보았다.`
            : `$${a}x=${b}$인 정수가 있다고 보아 차를 $0$으로 두었다.`,
          [],
          { points: 2, evidence: "정수 범위 전체를 둘로 나눈 근거" },
        ],
        [
          `두 범위에서 얻은 수 중 작은 수는 $${v}$이고 $x=${w}$에서 이 값이 나온다. 따라서 절댓값의 최솟값은 $${v}$이다.`,
          "올바른 하한을 보였지만 그 값을 이루는 예가 빠졌다.",
          k
            ? "부호가 반대인 정수로 보여도 된다."
            : "절댓값이 가장 작은 정수의 위치를 수직선에 표시해도 된다.",
          `더 큰 차 $${Math.max(left, right)}$를 최솟값으로 보았다.`,
          undefined,
          { points: 2, evidence: "두 수의 비교와 실제 예" },
        ],
        [
          k
            ? `$m=${answer}$이면 $x=${w}$에서 $${v}<${answer}$이다. $m\\le ${v}$이면 위의 하한 때문에 해당하는 정수가 없다.`
            : `$m=${v}$이면 정수 전체에서 성립한다. $m>${v}$이면 $x=${w}$에서 거짓이다.`,
          "",
          "진리집합을 이용해 같은 경계와 명제의 참거짓을 보이면 된다.",
          k
            ? `등호도 허용하여 $m=${v}$로 보았다.`
            : `등호를 빼서 $m=${v - 1}$까지만 허용했다.`,
          undefined,
          { points: 1, evidence: "한정어와 경계의 판정" },
        ],
        `따라서 구하는 값은 $${answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b] = slots.map(int);
    const dist = range(-90, 90).map((x) =>
      Math.abs(form ? x * x - a : x * a - b),
    );
    const best = Math.min(...dist);
    const ok = range(1, 100).filter((m) =>
      form ? dist.some((v) => v < m) : dist.every((v) => v >= m),
    );
    const value = form ? Math.min(...ok) : Math.max(...ok);
    return res(
      value,
      [form ? a - Math.floor(Math.sqrt(a)) ** 2 : b - a * Math.floor(b / a)],
      [best],
      [value],
    );
  },
});
