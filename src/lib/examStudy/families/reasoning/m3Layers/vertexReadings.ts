import type { ReasoningCase } from "../types";
import {
  coefficient,
  graphs,
  layer,
  mark,
  operand,
  pairs,
  questions,
} from "./shared";

const forms = questions(
  ["서로 반대이다", "같다"],
  [""],
  [""],
  (signs) =>
    `이차함수 $y=ax^2+bx+c$의 그래프의 꼭짓점은 $(#,#)$이다. 이 그래프의 $y$절편과 $x=#$일 때의 함숫값은 부호가 ${signs}. 두 값의 절댓값 중 큰 것이 작은 것의 $#$배이다. 가능한 $(a,b,c)$를 모두 구하고 그 이유를 설명하시오.`,
);

// Distances to the axis, vertex height, ratio, opposite signs.
// For equal signs a ratio may cancel a whole coefficient.
const data = [
  [1, 2, 6, 2, true],
  [1, 3, 21, 3, true],
  [2, 3, 40, 4, true],
  [2, 1, 21, 5, true],
  [3, 1, 8, 7, true],
  [5, 2, 198, 2, true],
  [1, 2, 15, 4, false],
  [3, 1, 20, 9, false],
  [1, 4, 34, 16, false],
  [3, 2, 14, 2, false],
  [2, 3, 30, 6, false],
  [2, 1, 9, 7, false],
] as const;
function make([p, d, q, k, opposite]: (typeof data)[number]): ReasoningCase {
  const x = p + d,
    m = p * p,
    n = d * d,
    multiplier = opposite ? -k : k,
    total = (multiplier - 1) * q;
  const positive = p < d;
  const rows: number[][] = [],
    work: string[] = [];
  for (const first of [true, false]) {
    const lhs = first ? n : m,
      rhs = first ? m : n;
    const factor = lhs - multiplier * rhs;
    const equation = `$${first ? "z" : "c"}=${multiplier}${first ? "c" : "z"}$이면 $${coefficient(lhs)}a+${q}=${multiplier}(${coefficient(rhs)}a+${q})$이다. $a$항을 왼쪽에 모으면 계수는 $${lhs}${opposite ? "+" : "-"}${k}\\times ${rhs}=${factor}$이다.`;
    if (!factor) {
      work.push(`${equation} 따라서 $0\\times a=${total}$이 되어 모순이다.`);
      continue;
    }
    const a = total / factor,
      b = -2 * p * a,
      c = q + a * m,
      z = q + a * n;
    if (!Number.isInteger(a) || !a || !c || !z || c * z < 0 !== opposite)
      throw Error("두 기록의 부호나 계수를 확인해야 합니다.");
    rows.push([a, b, c]);
    work.push(
      `${equation} 따라서 $${coefficient(factor)}a=${total}$에서 $a=${total}\\div ${operand(factor)}=${a}$이다.`,
      `이때 $b=-${2 * p}\\times ${operand(a)}=${b}$, $c=${m}\\times ${operand(a)}+${q}=${c}$이다. $z=${n}\\times ${operand(a)}+${q}=${z}$이므로 부호가 ${opposite ? "반대이고" : "같고"} $${Math.max(Math.abs(c), Math.abs(z))}=${k}\\times ${Math.min(Math.abs(c), Math.abs(z))}$이다.`,
    );
  }
  const answer = pairs(rows.sort((a, b) => a[0] - b[0]));
  return {
    parameters: { vertex: [p, q], x, k, opposite },
    branch: opposite
      ? "두 값의 부호가 반대"
      : rows.length === 1
        ? "한 배치에서 일차항이 사라짐"
        : "같은 부호로 두 배치 가능",
    content: forms.at(opposite ? 0 : 1).print(p, q, x, k),
    answer,
    steps: [
      `꼭짓점이 $(${p},${q})$이므로 $y=a(x-${p})^2+${q}$이다. 계수 $a$가 남아 있으므로 두 함숫값을 모두 $a$로 나타내면 두 값의 관계로 $a$를 정할 수 있다.`,
      `$x=0$에서 $y=c$이고 $(0-${p})^2=${m}$이므로 $c=${coefficient(m)}a+${q}$이다. $x=${x}$일 때의 함숫값을 $z$라 하면 $${x}-${p}=${d}$에서 $z=${coefficient(n)}a+${q}$이다.`,
      opposite
        ? `꼭짓점의 높이가 양수이므로 $a>0$이면 두 값이 모두 양수가 된다. 이차함수이므로 $a=0$도 아니어서 $a<0$이다. $${m}${positive ? "<" : ">"}${n}$이므로 $c${positive ? ">" : "<"}z$이고 따라서 $${positive ? "c>0>z" : "z>0>c"}$이다.`
        : "두 값의 부호가 같으므로 어느 쪽을 다른 쪽으로 나누어도 양수이다. 두 값이 모두 음수여도 절댓값의 비는 그대로이므로 음수인 경우를 미리 제외할 수 없다.",
      `어느 쪽의 절댓값이 더 큰지 모르므로 $z=${multiplier}c$ 또는 $c=${multiplier}z$이다. 어느 쪽이든 상수항을 오른쪽에 모으면 $${multiplier}\\times ${q}-${q}=${total}$이다.`,
      `$(x-${p})^2=x^2-${2 * p}x+${m}$을 전개식에 쓰면 $b=-${2 * p}a$이다.`,
      ...work,
      `${rows.length === 1 ? "남은 경우에" : "두 경우 모두"} $a\\ne 0$이고 $b=-${2 * p}a$, $c=${coefficient(m)}a+${q}$이므로 처음의 꼭짓점을 갖는다. 모순이 없는 식마다 $a$가 하나씩 정해지므로 가능한 $(a,b,c)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `꼭짓점에서 $c=${coefficient(m)}a+${q}$, $z=${coefficient(n)}a+${q}$를 얻었다.`,
        `$y=a(x-${p})^2+${q}$로 나타냈다.`,
        `일반형에서 축과 꼭짓점의 높이로 $b$와 $c$를 먼저 정리했다.`,
        `꼭짓점의 높이 $${q}$를 그대로 절편으로 보았다.`,
      ),
      mark(
        `두 수의 부호를 고려해 $z=${multiplier}c$, $c=${multiplier}z$를 모두 검토했다.`,
        `$z=${multiplier}c$일 때의 식을 세웠다.`,
        `$z/c$의 두 가능한 값 $${multiplier}$와 $${opposite ? "-" : ""}\\frac{1}{${k}}$에서 각각 절편이 정해지는지 조사했다.`,
        opposite
          ? `$${positive ? "c" : "z"}$가 양수이므로 절댓값도 더 크다고 단정했다.`
          : rows.length === 1
            ? "일차항이 없어지면 항상 등식이 성립한다고 보았다."
            : "두 값의 부호가 같다는 이유로 볼록한 방향까지 단정했다.",
      ),
      mark(
        `가능한 $b,c$를 복원하고 부호와 절댓값의 비 $${k}:1$을 확인했다.`,
        `일차항의 계수 $b=-${2 * p}a$를 구했다.`,
        `$x=0$과 $x=${x}$를 구한 일반형에 직접 대입해 확인했다.`,
        `괄호 밖의 $a$를 빠뜨려 $b=-${2 * p}$로 고정했다.`,
      ),
    ],
  };
}
export const vertexReadings = layer({
  id: "reasoning-m3-layers-vertex-readings",
  section: graphs,
  difficulty: "심화중",
  title: "한 이차함수에서 읽은 두 값",
  insight:
    "꼭짓점과 절편을 서로 다른 조건으로 읽고 두 값의 실제 대소와 절댓값의 대소를 따로 가려야 한다.",
  cases: data.map(make),
  solve(text, figure) {
    const {
      a: signs,
      values: [p, q, x, k],
    } = forms.read(text, figure);
    const opposite = signs === "서로 반대이다";
    if (k <= 1 || x === 2 * p) throw Error("두 값의 관계를 확인해야 합니다.");
    // Treat the intercept as the unknown. The value at x varies linearly
    // with it. Work with p² times each reading so interpolation is exact.
    const rows: number[][] = [];
    for (const [u, v] of [
      [1, k],
      [k, 1],
    ]) {
      const residue = (c: number) =>
        u * c * p * p +
        (opposite ? v : -v) * ((q - c) * (2 * p * x - x * x) + c * p * p);
      const delta = residue(1) - residue(0);
      if (!delta) continue;
      const c = -residue(0) / delta;
      const a = (c - q) / (p * p),
        b = (q - a * p * p - c) / p;
      const z = a * x * x + b * x + c;
      if (!a || !c || !z || c * z < 0 !== opposite || residue(c) !== 0)
        throw Error("두 값이 조건에 맞지 않습니다.");
      rows.push([a, b, c]);
    }
    return pairs(rows.sort((a, b) => a[0] - b[0]));
  },
});
