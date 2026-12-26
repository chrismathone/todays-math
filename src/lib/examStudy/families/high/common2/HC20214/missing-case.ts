import { need, int, range, res } from "../../check";
import { spec } from "../../spec";

function lost(a: number, b: number, k: number) {
  const v = [0, a, a - b, (a + b) / 3][k],
    u = [a, b + 2, a + b, b - a][k];
  return { v, u };
}
const statement = (u: number, v: number) =>
  `$x=${Math.min(u, v)}$ 또는 $x=${Math.max(u, v)}$이다.`;
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [7, 0, 0],
  [6, 4, 2],
  [3, 6, 1],
  [4, 11, 3],
];

export const missingCase = spec<Row>({
  key: "missing-case",
  title: "증명에서 빠진 경우와 반례로 결론 고치기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-11-c4"],
  plan: "식의 양변에서 지워진 경우에 가정과 결론을 각각 확인한다.",
  why: "나눌 수 없는 경우와 제곱이 같을 때 부호가 다른 경우를 빠뜨리면 거짓인 명제도 참으로 보인다.",
  prompt: [
    ["$x^2=@x$이면 $x=@$이다.", "주어진 등식의 양변을 $x$로 나누면 $x=@$이다."],
    [
      "$(x-@)(x-@)=@(x-@)$이면 $x=@$이다.",
      "양변을 $x-@$로 나누면 $x-@=@$이므로 $x=@$이다.",
    ],
    [
      "$(x-@)^2=@$이면 $x=@$이다.",
      "양변의 양의 제곱근을 취하면 $x-@=@$이므로 $x=@$이다.",
    ],
    [
      "$(x-@)^2=(@x-@)^2$이면 $x=@$이다.",
      "두 식의 제곱이 같으므로 $x-@=@x-@$이다. 이를 풀면 $x=@$이다.",
    ],
  ].map(
    ([claim, line]) =>
      "실수 $x$에 대한 다음 명제와 그 증명을 살펴보시오.\n명제: " +
      claim +
      "\n증명: " +
      line +
      "\n증명의 잘못을 설명하고 명제의 반례를 하나 드시오. 가정은 그대로 두고 결론을 고쳐 참인 명제가 되게 한 뒤 이를 증명하시오. 고친 결론에는 가정을 만족하는 $x$의 값만 빠짐없이 쓰시오.",
  ),
  args: [],
  more: {
    domain: "실수 범위의 일차식 또는 이차식",
    when: "빠진 수에서는 가정이 참이지만 결론은 거짓이다.",
    branch: "영인 인수 / 양의 제곱근 / 반대 부호",
    load: "일차식 둘의 해",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const { v, u } = lost(a, b, k);
      return !Number.isInteger(v) || u === v || (k === 3 && u <= 0)
        ? "반례 불성립"
        : false;
    },
    audit(a, b, k) {
      const { v, u } = lost(a, b, k);
      const satisfies = [
        v * v === a * v,
        (v - a) * (v - b) === 2 * (v - a),
        (v - a) ** 2 === b * b,
        (v - a) ** 2 === (2 * v - b) ** 2,
      ];
      return !satisfies[k] || v === u
        ? "반례가 가정을 만족하지 않거나 결론도 참"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["missing-case:" + v.join(":")],
  },
  make(a, b, k) {
    const { v, u } = lost(a, b, k),
      branch = ["문자로 나눔", "공통인수 소거", "양의 제곱근", "반대 부호"][k];
    const slots = [
      [a, a, a],
      [a, b, 2, a, u, a, b, 2, u],
      [a, b * b, u, a, b, u],
      [a, 2, b, u, a, 2, b, u],
    ][k];
    const compare = [
      `$x=0$이면 양변이 $0$이지만 $0\\ne ${a}$이다.`,
      `$x=${a}$이면 양변이 $0$이지만 $${a}\\ne ${u}$이다.`,
      `$x=${v}$이면 $x-${a}=-${b}$이어서 제곱은 $${b * b}$이나 $${v}\\ne ${u}$이다.`,
      `$x=${v}$이면 $x-${a}=${v - a}$이고 $2x-${b}=${2 * v - b}$이어서 제곱은 같지만 $${v}\\ne ${u}$이다.`,
    ][k];
    const flaw = [
      `$x=0$일 때에는 $x$로 나눌 수 없다.`,
      `$x=${a}$일 때 $x-${a}$로 나눌 수 없다.`,
      `$x-${a}$의 부호를 모르므로 양의 제곱근을 택하면 $|x-${a}|=${b}$이다.`,
      `$x$의 계수가 각각 $1$, $2$인 두 식의 제곱이 같아도 부호는 다를 수 있다. $x-${a}=-(2x-${b})$인 경우가 빠졌다.`,
    ][k];
    const fix = [
      `$x(x-${a})=0$에서 $x=0$ 또는 $x=${a}$이다.`,
      `우변을 이항하면 $(x-${a})(x-${b}-2)=0$이므로 $x=${a}$ 또는 $x=${u}$이다.`,
      `$x-${a}=${b}$ 또는 $x-${a}=-${b}$이므로 $x=${u}$ 또는 $x=${v}$이다.`,
      `$x-${a}=2x-${b}$에서 $x=${u}$이다. 부호가 반대이면 $3x=${a + b}$에서 $x=${v}$이다.`,
    ][k];
    return {
      form: k,
      branch,
      slots,
      answer: statement(u, v),
      answerError:
        "반례만 타당하면 $2$점이고 일반 증명은 $0$점이다. 정답만 쓰면 $0$점이다. 순환 논증이나 고친 결론만으로는 증명 점수를 주지 않는다. 같은 계산 오류는 다시 감점하지 않는다.",
      steps: [
        [
          flaw,
          "잘못된 줄을 찾았지만 이유가 빠졌다.",
          "해집합이 바뀌었다는 설명도 허용한다.",
          "양변에 같은 계산을 하면 항상 동치라고 보았다.",
          [],
          { points: 2, evidence: "빠진 경우와 변형할 수 없는 이유" },
        ],
        [
          compare,
          "가정만 대입해 확인했다.",
          "앞서 구한 해를 이용해 원래 결론이 거짓임을 밝혀도 $2$점이다.",
          "가정과 결론이 모두 거짓인 수를 반례로 들었다.",
          undefined,
          { points: 2, evidence: "가정이 참이고 결론이 거짓인 반례" },
        ],
        `그러므로 $x=${v}$는 반례이다.`,
        [
          fix,
          "",
          "대우·귀류법·경우 나누기로 다른 해가 없음을 보여도 $1$점이다.",
          "반례 한 개만으로 다른 해가 없다고 결론지었다.",
          undefined,
          { points: 1, evidence: "모든 해를 구하고 다른 해가 없음을 증명" },
        ],
        `고친 결론은 ‘${statement(u, v)}’이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, d, u] = slots.map(int);
    const solutions = range(-60, 60).filter(
      (x) =>
        [
          x * x === a * x,
          (x - a) * (x - b) === c * (x - d),
          (x - a) ** 2 === b,
          (x - a) ** 2 === (b * x - c) ** 2,
        ][form],
    );
    const shown = [b, u, c, d][form];
    const missing = solutions.filter((x) => x !== shown);
    need(
      solutions.length === 2 &&
        missing.length === 1 &&
        solutions.includes(shown),
    );
    const [lo, hi] = solutions;
    const parts = slots.map(int);
    if (form === 0) need(a === c);
    if (form === 1)
      need(
        a === d &&
          b + c === u &&
          parts[5] === a &&
          parts[6] === b &&
          parts[7] === c &&
          parts[8] === u,
      );
    if (form === 2) need(d === a && u * u === b && parts[5] === c);
    if (form === 3)
      need(u === a && parts[5] === b && parts[6] === c && parts[7] === d);
    return res(
      statement(lo, hi),
      [[0, a, Math.sqrt(b), b][form]],
      [missing[0]],
      [shown],
    );
  },
});
