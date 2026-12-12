import type { ReasoningCase } from "../types";
import { fraction as reduce, tex } from "../../../reinforcementMath";
import { fraction } from "../g5Bridge/common";
import { fifth, list, mark, read, requireList, tuple } from "../g5Depth/common";

// The same two fractions were converted independently. Only the four loose notes survived.
const records = [
  [2, 3, 6, 9, 24, 36],
  [9, 10, 18, 24, 27, 36],
  [7, 8, 14, 28, 49, 98],
  [2, 3, 12, 18, 36, 54],
  [3, 4, 6, 9, 12, 18],
  [3, 5, 6, 12, 24, 48],
  [5, 6, 20, 25, 40, 50],
  [3, 4, 6, 12, 36, 72],
  [5, 12, 10, 20, 25, 50],
  [1, 2, 12, 16, 24, 32],
  [1, 4, 2, 4, 10, 20],
  [1, 2, 10, 14, 20, 28],
];

function simplified(n: number, d: number) {
  const value = reduce(n, d),
    by = d / value.d;
  return by === 1
    ? `$${fraction(n, d)}$`
    : `$${fraction(n, d)}=\\frac{${n}\\div${by}}{${d}\\div${by}}=${tex(value)}$`;
}

const result = (other: string, lo: number, hi: number) =>
  `$(${other}, ${lo}, ${hi})$`;

function assign(
  p: number,
  q: number,
  u: number,
  v: number,
  w: number,
  z: number,
) {
  // In each common denominator the known numerator is listed first.
  const start = `$${fraction(p, q)}$에 해당하는 분자를 작은 공통분모부터 $${u}$, $${w}$로 놓으면 나머지 분자는 $${v}$, $${z}$이다.`;
  const failed = [u, w].find((n) => n % p);
  if (failed !== undefined) {
    const k = Math.floor(failed / p);
    return {
      kind: "multiple",
      line: `${start} $${p}\\times${k}=${p * k}<${failed}<${p * (k + 1)}=${p}\\times${k + 1}$이므로 $${failed}$는 $${p}$의 배수가 아니다. 이 배치는 불가능하다.`,
    };
  }
  const lo = (u / p) * q,
    hi = (w / p) * q;
  const calculation = (n: number) =>
    p === 1
      ? `$${n}\\times${q}=${n * q}$`
      : `$${n}\\div${p}\\times${q}=${n / p}\\times${q}=${(n / p) * q}$`;
  const den = `작은 공통분모는 ${calculation(u)}이다.`;
  if (v >= lo)
    return {
      kind: "improper",
      line: `${start} ${den} 다른 분수는 $${fraction(v, lo)}$이다. ${v === lo ? "분자와 분모가 같아" : `$${v}>${lo}$이므로`} 진분수가 아니다.`,
    };
  const known = `큰 공통분모도 같은 방법으로 구하면 ${calculation(w)}이다.`;
  const value = reduce(v, lo);
  if (v * hi !== z * lo)
    throw Error("두 기록에서 같은 분수가 복원되어야 합니다.");
  return {
    kind: "valid",
    lo,
    hi,
    answer: result(tex(value), lo, hi),
    line: `${start} ${den} ${known} 나머지 분수를 각각 확인하면 ${simplified(v, lo)}, ${simplified(z, hi)}이다. 같은 진분수 $${tex(value)}$가 되므로 가능하다.`,
  };
}

function make([p, q, a, b, c, d]: number[]): ReasoningCase {
  const original = `$${fraction(p, q)}$`;
  const nums = [a, b, c, d];
  const trials = [
    assign(p, q, a, b, c, d),
    assign(p, q, b, a, d, c),
    assign(p, q, a, c, b, d),
    assign(p, q, c, a, d, b),
  ];
  const valid = trials.filter((row) => row.kind === "valid");
  const answer = valid.map((row) => row.answer).join(", ");
  const why = trials.some((row) => row.kind === "multiple");
  return {
    parameters: { numerator: p, denominator: q, notes: nums },
    branch: why
      ? "nonmultiples"
      : valid.length === 2
        ? "known-larger"
        : "either-order",
    content: `칠판에 적힌 두 분수 중 하나는 ${original}이고 나머지 하나는 진분수이다. 두 학생은 칠판의 두 분수를 각자 통분하고, 통분한 두 분수의 분자를 쪽지에 하나씩 적었다. 네 장을 섞었더니 적힌 수는 ${list(nums)}이다.\n\n칠판의 나머지 분수를 기약분수로 나타내고 그 뒤에 두 학생의 공통분모를 작은 것부터 쓰시오. 이렇게 세 수씩 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `네 수가 모두 다르다. 칠판의 두 분수의 크기가 같으면 한 학생이 적은 두 수가 같고, 두 학생의 공통분모가 같으면 같은 분수에서 나온 두 수가 같다. 따라서 두 분수는 크기가 다르고 두 공통분모도 다르다.`,
      `같은 공통분모에서는 작은 분수의 분자가 더 작다. 또 같은 분수를 나타낼 때는 분모가 커지면 한 조각이 작아지므로 같은 양을 나타내려면 분자가 커져야 한다.`,
      `따라서 가장 작은 $${a}$는 작은 공통분모에서 작은 분수의 분자이고, 가장 큰 $${d}$는 큰 공통분모에서 큰 분수의 분자이다. $${a}$와 $${d}$는 같은 학생이 적을 수 없다.`,
      `작은 공통분모를 쓴 학생부터 두 수씩 적으면 ${tuple([a, b])}, ${tuple([c, d])} 또는 ${tuple([a, c])}, ${tuple([b, d])}이다. $${a}$와 짝지을 수가 $${b}$와 $${c}$뿐이기 때문이다. 어느 쪽이든 ${original}가 작은 분수일 때와 큰 분수일 때를 모두 살펴야 한다.`,
      p === 1
        ? `${original}의 분자가 $1$이므로 통분한 뒤의 분자는 분모와 분자에 곱한 수와 같다. 따라서 이 분자에 처음 분모인 $${q}$를 곱하면 공통분모가 된다.`
        : `${original}는 기약분수이므로 통분한 분자는 $${p}$의 배수이다. 이 분자를 $${p}$로 나누면 몇 배 했는지 알 수 있고, 그 수에 $${q}$를 곱하면 공통분모가 된다.`,
      ...trials.map((row) => row.line),
      `남은 배치에서는 두 학생이 각각 ${original}의 분모와 분자에 같은 수를 곱했고 다른 분수도 두 번 모두 같은 크기이다. 사용한 분자는 ${list(nums)}로 빠지거나 겹치는 쪽지가 없다. 따라서 가능한 경우는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분수와 공통분모가 각각 다름을 밝히고, $${a}$와 $${d}$가 서로 다른 학생에게서 나와야 하는 까닭을 보인다.`,
        `같은 분수에서는 공통분모가 큰 쪽의 분자도 더 크다는 점을 찾았다.`,
        `한 학생이 $${a}$와 $${d}$를 적었다면 다른 학생에게서 작은 분수의 분자는 커지고 큰 분수의 분자는 작아져 모순임을 밝힌다.`,
        `수의 크기만 보고 $${a}$와 $${b}$가 반드시 같은 학생이 적은 수라고 정한다.`,
      ),
      mark(
        `두 가지 묶음에서 ${original}의 위치를 바꾸어 확인하고 분자가 $${p}$의 몇 배인지로 공통분모를 복원한다.`,
        `한 묶음에서 ${original}의 분자를 정하고 공통분모 $${valid[0].lo}$를 구했다.`,
        `${original}의 분모와 분자에 같은 수를 곱한 표를 분자가 $${d}$를 넘을 때까지 만들고 쪽지와 맞는 두 줄을 찾는다.`,
        why
          ? `$${p}$의 배수가 아닌 수를 ${original}의 분자로 쓰고 공통분모를 자연수로 만들지 못한다.`
          : `${original}가 두 학생의 쪽지에서 한 번은 작은 쪽, 한 번은 큰 쪽이라고 놓는다.`,
      ),
      mark(
        `두 기록의 나머지 분수가 같은 진분수인지 확인하고, 조건에 맞는 $${valid.length}$가지에서 쪽지 네 장이 모두 쓰임을 보인다.`,
        `공통분모 $${valid[0].lo}$와 $${valid[0].hi}$에서 나머지 분수가 같음을 확인했다.`,
        `한 학생의 나머지 분수를 기약분수로 만든 뒤 다른 학생의 공통분모로 다시 통분하여 남은 쪽지의 수와 비교한다.`,
        `두 분수의 크기만 같은지 확인하여 분자가 분모보다 작아야 한다는 조건을 놓친다.`,
      ),
    ],
  };
}

export const notes = fifth({
  id: "reasoning-g5-reach-notes",
  section: "1-4-3 통분",
  title: "섞인 쪽지 네 장",
  insight:
    "분수의 크기와 공통분모의 크기가 분자에 미치는 영향을 함께 따져 쪽지의 주인을 가리고, 각 배치에서 두 기록이 같은 진분수를 나타내는지 확인한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [p, q, ...ns] = read(
      content,
      /^칠판에 적힌 두 분수 중 하나는 \$\\frac\{([1-9])\}\{([1-9]\d?)\}\$이고 나머지 하나는 진분수이다\. 두 학생은 칠판의 두 분수를 각자 통분하고, 통분한 두 분수의 분자를 쪽지에 하나씩 적었다\. 네 장을 섞었더니 적힌 수는 \$([1-9]\d?)\$, \$([1-9]\d?)\$, \$([1-9]\d?)\$, \$([1-9]\d?)\$이다\.\n\n칠판의 나머지 분수를 기약분수로 나타내고 그 뒤에 두 학생의 공통분모를 작은 것부터 쓰시오\. 이렇게 세 수씩 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (p >= q || reduce(p, q).n !== p || new Set(ns).size !== 4)
      throw Error("칠판의 분수와 쪽지 네 장을 확인합니다.");
    const found: { answer: string; order: number }[] = [];
    // Try every assignment to the two students, including first and last notes paired.
    for (const x of ns)
      for (const y of ns) {
        if (x >= y || (x * q) % p || (y * q) % p) continue;
        const lo = (x * q) / p,
          hi = (y * q) / p;
        const rest = ns.filter((n) => n !== x && n !== y);
        for (const [i, u] of rest.entries()) {
          const v = rest[1 - i];
          if (u >= lo || v >= hi || u * hi !== v * lo) continue;
          const line = result(tex(reduce(u, lo)), lo, hi);
          found.push({ answer: line, order: Math.max(x, u) * 100 + x });
        }
      }
    return requireList(found)
      .sort((a, b) => a.order - b.order)
      .map((row) => row.answer)
      .join(", ");
  },
});
