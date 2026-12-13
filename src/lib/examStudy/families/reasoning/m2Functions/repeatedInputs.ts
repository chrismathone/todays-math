import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  integerAnswers,
  list,
  mark,
  medium,
  ratio,
  read,
  signed,
  sorted,
  valuesSection,
} from "./common";

type RecordPair = readonly [number, number];
// f(k+p)=u, f(dk+q)=v, and the number of distinct inputs across all records.
type Data = readonly [
  readonly RecordPair[],
  number,
  number,
  number,
  number,
  number,
  number,
];
const records: readonly Data[] = [
  [
    [
      [-2, 3],
      [0, 4],
      [3, 3],
    ],
    1,
    3,
    -1,
    -5,
    4,
    4,
  ],
  [
    [
      [-3, 1],
      [1, 2],
      [4, 1],
    ],
    -1,
    1,
    -1,
    -1,
    1,
    4,
  ],
  [
    [
      [-3, 5],
      [0, 4],
      [4, 5],
      [6, 4],
    ],
    -2,
    5,
    2,
    2,
    4,
    4,
  ],
  [
    [
      [-4, 2],
      [0, 3],
      [2, 2],
      [6, 4],
    ],
    2,
    2,
    2,
    -4,
    2,
    5,
  ],
  [
    [
      [-4, -2],
      [-1, 3],
      [3, 3],
      [6, -2],
    ],
    1,
    -2,
    -1,
    -2,
    3,
    5,
  ],
  [
    [
      [-5, 1],
      [-2, -4],
      [1, 1],
      [3, -4],
    ],
    -2,
    1,
    2,
    4,
    -4,
    4,
  ],
  [
    [
      [-4, 2],
      [-1, 1],
      [2, 2],
    ],
    0,
    2,
    2,
    4,
    2,
    3,
  ],
  [
    [
      [-3, -3],
      [0, 1],
      [4, -3],
      [8, -3],
    ],
    -1,
    -3,
    2,
    -2,
    1,
    5,
  ],
  [
    [
      [-4, 3],
      [-1, 3],
      [1, 4],
      [3, 3],
    ],
    2,
    3,
    -1,
    0,
    3,
    4,
  ],
  [
    [
      [-4, 1],
      [-1, 2],
      [0, 2],
      [3, 1],
      [6, 2],
    ],
    -1,
    1,
    -1,
    3,
    2,
    5,
  ],
  [
    [
      [-5, 2],
      [-2, 3],
      [0, 3],
      [4, 2],
    ],
    1,
    3,
    -1,
    -3,
    3,
    4,
  ],
  [
    [
      [-4, -2],
      [1, -2],
      [5, -2],
      [6, 1],
    ],
    0,
    -2,
    -1,
    6,
    -2,
    5,
  ],
];

const intro = "정수 $k$에 대하여 함수 $f$의 함숫값을 다음과 같이 기록했다";
const ask = "가능한 정수 $k$를 모두 구하고 그 이유를 설명하시오";

function make([fixed, p, u, d, q, v, count]: Data): ReasoningCase {
  const one = `k${signed(p)}`,
    two = `${coefficient(d)}k${signed(q)}`;
  const pairs = [...fixed, [one, u], [two, v]];
  const known = new Map(fixed);
  const matches = (output: number) =>
    fixed.filter(([, y]) => y === output).map(([x]) => x);
  const first = matches(u),
    second = matches(v);
  const candidates = first.map((x) => x - p);
  const steps = [
    `함수에서는 하나의 입력값에 함숫값이 하나만 정해진다. 다만 서로 다른 입력값의 함숫값은 같아도 된다.`,
    `기록은 $${pairs.length}$개인데 서로 다른 입력값은 $${count}$개이므로 적어도 두 기록의 입력값이 같다. 처음 $${fixed.length}$개의 입력값은 모두 다르므로 마지막 두 식 중 적어도 하나의 입력값이 다른 기록과 겹친다.`,
    `입력값 $${one}$이 처음 기록의 입력값과 겹치려면 함숫값이 $${u}$인 기록을 찾아야 한다. 여기에 해당하는 입력값은 ${list(first)}이다.` +
      (p === 0
        ? " 이 값들이 그대로 $k$의 후보이다."
        : ` 각 값에서 $${p}$를 빼면 ${first.map((x) => `$k=${x}-${factor(p)}=${x - p}$`).join(", ")}이다.`),
  ];
  const fractions = second.map((x) => ratio(x - q, d));
  const extra = second.map((x) => (x - q) / d);
  steps.push(
    `마지막 식의 함숫값은 $${v}$이므로 입력값 $${two}$가 처음 기록과 겹친다면 ${list(second)} 중 하나이다. ${q === 0 ? "각 값을" : `각 값에서 $${q}$를 빼고`} $${d}$로 나누면 ${second.map((x, i) => `$k=${q === 0 ? String(x) : `(${x}-${factor(q)})`}\\div${factor(d)}=${fractions[i]}$`).join(", ")}이다.`,
  );
  if (u === v) {
    steps.push(
      `두 함숫값이 모두 $${u}$이므로 마지막 두 입력값끼리 같을 수도 있다. $${one}=${two}$에서 $${coefficient(1 - d)}k=${q - p}$이므로 $k=${q - p}\\div${factor(1 - d)}=${ratio(q - p, 1 - d)}$이다.`,
    );
    extra.push((q - p) / (1 - d));
  } else {
    steps.push(
      `$${u}\\ne${v}$이므로 $${one}=${two}$인 경우에는 한 입력값에 두 함숫값이 대응한다. 따라서 두 식끼리만 겹치는 경우는 없다.`,
    );
  }
  const integers = sorted([...candidates, ...extra].filter(Number.isInteger));
  steps.push(
    `${extra.some((x) => !Number.isInteger(x)) ? "정수가 아닌 값을 버리고 " : ""}중복을 빼면 후보는 ${list(integers)}이다. 각 후보에서 마지막 두 입력값을 차례로 확인한다.`,
  );
  const valid: number[] = [],
    rejected: number[] = [];
  for (const k of integers) {
    const a = k + p,
      b = d * k + q;
    const prefix = `$k=${k}$이면 두 입력값은 $(${a},${b})$이다.`;
    const size = new Set([...known.keys(), a, b]).size;
    const conflict = [
      [a, u],
      [b, v],
    ].find(([x, y]) => known.has(x) && known.get(x) !== y);
    if (conflict || (a === b && u !== v)) {
      const [x, y] = conflict ?? [a, v];
      steps.push(
        `${prefix} 입력값 $${x}$에 서로 다른 두 함숫값 $${known.get(x) ?? u}$와 $${y}$가 대응하므로 제외한다.`,
      );
      rejected.push(k);
    } else if (size !== count) {
      steps.push(
        `${prefix} 서로 다른 입력값이 $${size}$개로, 요구한 $${count}$개와 다르므로 제외한다.`,
      );
      rejected.push(k);
    } else {
      steps.push(
        `${prefix} 같은 입력값의 함숫값이 모두 일치하고 서로 다른 입력값도 $${count}$개이므로 가능하다.`,
      );
      valid.push(k);
    }
  }
  const answer = integerAnswers(valid);
  const wrong = rejected.length
    ? `$k=${rejected[0]}$일 때 모든 기록을 대조하지 않고 후보를 그대로 답에 넣었다.`
    : `마지막 식에서 나온 정수가 아닌 후보 $${fractions.find((_, i) => !Number.isInteger(extra[i]))}$까지 포함했다.`;
  return {
    parameters: { fixed, p, u, d, q, v, count },
    branch: count === fixed.length ? "새 입력 없음" : "새 입력 하나",
    content: `${intro}. ${pairs.map(([x, y]) => `$f(${x})=${y}$`).join(", ")}. 이 기록에 쓰인 서로 다른 입력값은 모두 $${count}$개이다. ${ask}.`,
    steps: [
      ...steps,
      `남은 각 경우에는 기록에 없는 입력값에도 함숫값을 하나씩 정해 함수를 만들 수 있다. 따라서 가능한 정수 $k$는 ${answer}이다.`,
    ],
    answer,
    methods: [
      mark(
        `$${pairs.length}$개의 기록과 입력값 $${count}$개를 비교하고 함숫값이 같은 두 기록에서만 입력값이 겹칠 수 있음을 보였다.`,
        `같은 입력값이면 함숫값도 같아야 한다고 썼다.`,
        `함숫값별로 기록을 묶고 묶음 안에서만 입력값을 합칠 수 있음을 설명했다.`,
        `함숫값이 같다는 이유만으로 $${one}=${first[0]}$이라고 단정했다.`,
      ),
      mark(
        `처음 기록과의 겹침 및 마지막 두 식끼리의 겹침을 따져 정수 후보 ${list(integers)}를 모두 얻었다.`,
        `$${one}=${first[0]}$에서 후보 $k=${first[0] - p}$를 구했다.`,
        `마지막 두 입력값의 관계를 $${two}=${coefficient(d)}(${one})${signed(q - d * p)}$로 나타내어 겹치는 경우를 거꾸로 찾았다.`,
        u === v
          ? `$${one}=${two}$인 경우를 검토하지 않았다.`
          : `$${two}=${second[0]}$에서 $${d}$로 나누는 과정을 빠뜨렸다.`,
      ),
      mark(
        `각 후보의 두 입력값을 대입하여 함숫값의 일치와 서로 다른 입력값 $${count}$개를 모두 확인했다.`,
        `$k=${valid[0]}$에서 두 입력값 $(${valid[0] + p},${d * valid[0] + q})$를 구해 모순이 없음을 확인했다.`,
        `모든 후보에 대해 각 입력값에서 함숫값으로 화살표를 그려 출발점의 수와 화살표의 도착점을 대조했다.`,
        wrong,
      ),
    ],
  };
}

export const repeatedInputs = medium({
  id: "reasoning-m2-functions-repeated-inputs",
  section: valuesSection,
  title: "함숫값 기록에 숨어 있는 같은 입력",
  insight:
    "같은 함숫값을 가진 기록에서만 입력값이 겹칠 수 있다. 이 조건으로 후보를 얻은 뒤 다른 기록과의 충돌과 실제 입력값의 개수를 다시 따져야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [, [stable, shift, out, coeff, offset, other], [n]] = read(
      content,
      figure,
      intro,
      /((?:\$f\((?:0|-?[1-9]\d?)\)=(?:0|-?[1-9]\d?)\$, ){3,5})\$f\(k([+-][1-9]\d?)?\)=(0|-?[1-9]\d?)\$, \$f\((-|2)k([+-][1-9]\d?)?\)=(0|-?[1-9]\d?)\$/,
      /이 기록에 쓰인 서로 다른 입력값은 모두 \$([3-6])\$개이다/,
      ask,
    );
    const given = Array.from(stable.matchAll(/f\((-?\d+)\)=(-?\d+)/g), (m) => [
      Number(m[1]),
      Number(m[2]),
    ]);
    const nInputs = Number(n);
    if (
      new Set(given.map(([x]) => x)).size !== given.length ||
      nInputs < given.length ||
      nInputs > given.length + 1
    )
      throw Error("고정 입력과 서로 다른 입력값의 개수를 확인하세요.");
    const p = Number(shift ?? 0),
      q = Number(offset ?? 0),
      d = coeff === "-" ? -1 : 2;
    // Beyond this bound both new inputs miss the fixed ones and each other:
    // |k| > |p|+|q| also implies |(1-d)k| > |q-p|.
    const limit =
      Math.max(...given.map(([x]) => Math.abs(x))) + Math.abs(p) + Math.abs(q);
    const valid: number[] = [];
    for (let k = -limit; k <= limit; k++) {
      const rows = [...given, [k + p, Number(out)], [d * k + q, Number(other)]];
      if (new Set(rows.map(([x]) => x)).size !== nInputs) continue;
      if (rows.every(([x, y]) => rows.every(([a, b]) => a !== x || b === y)))
        valid.push(k);
    }
    return integerAnswers(valid);
  },
});
