import type { ReasoningCase } from "../types";
import {
  algebra,
  coefficient,
  list,
  mark,
  operand,
  pairs,
  read,
  signed,
} from "./shared";

const settings = [
  [2, 1, 2, 3, 2],
  [-2, 2, 4, 7, 4],
  [3, 3, 6, 7, -7],
  [-3, 3, 6, 1, 8],
  [4, 3, 6, 2, -5],
  [-4, 1, 2, -2, 2],
  [2, 4, 8, 3, 1],
  [-2, 4, 8, 1, -1],
  [2, 2, 5, 3, -1],
  [3, 2, 5, 4, 5],
  [-2, 2, 5, 5, -2],
  [2, 3, 7, 3, 4],
  [-2, 3, 7, 4, 3],
  [-3, 3, 7, 1, -7],
  [2, 4, 9, 5, -1],
  [-2, 4, 9, 6, 3],
] as const;

function make([
  a,
  h,
  k,
  origin,
  height,
]: (typeof settings)[number]): ReasoningCase {
  const xs = [0, h, k];
  const readings = xs
    .map((x) => a * (x - origin) ** 2 + height)
    .sort((x, y) => x - y);
  const values =
    a > 0
      ? [readings[1], readings[2], readings[0]]
      : [readings[2], readings[0], readings[1]];
  const total = values.reduce((s, t) => s + t);
  const rhs = a * h * k * (k - h);
  const rem = rhs - h * total;
  const even = k === 2 * h;
  const rows = values
    .flatMap((v) =>
      values
        .filter((u) => u !== v && (k - 2 * h) * u === (h + k) * v + rem)
        .map((u) => {
          const p = (a * h * h + u - v) / (2 * a * h);
          return { u, v, p, q: u - a * p * p };
        }),
    )
    .sort((x, y) => x.p - y.p);
  const answer = pairs(rows.map((o) => [o.p, o.q]));
  const [first] = rows;
  const deltas = (x: number) => `${a * x * x}${signed(-2 * a * x)}p`;
  return {
    parameters: { a, h, k, values },
    branch: even ? "같은 간격에서 양 끝이 바뀜" : "다른 간격에서 순서가 결정됨",
    content: `$y=${a}x^2$의 그래프를 평행이동한 그래프가 $y=f(x)$이다. $x$가 $0,${h},${k}$일 때의 세 함숫값을 순서 없이 적으면 ${list(values)}이다. 가능한 꼭짓점의 좌표를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `평행이동해도 이차항의 계수는 $${a}$이다. 꼭짓점이 $(p,q)$이면 $f(x)=${a}(x-p)^2+q$이다. 기록 순서가 입력 순서와 같다는 보장이 없으므로 세 값의 순서를 정할 관계를 찾는다.`,
      `각 입력에서의 값을 $u,v,w$로 나타내면 $u=f(0)=${a}p^2+q$, $v=f(${h})$, $w=f(${k})$이다. 나머지 두 식에서 이 식을 빼면 $v-u=${deltas(h)}$, $w-u=${deltas(k)}$이다.`,
      `$p$가 없어지도록 $w-u$의 $${h}$배에서 $v-u$의 $${k}$배를 뺀다. 오른쪽은 $${h}\\times ${operand(a * k * k)}-${k}\\times ${operand(a * h * h)}=${rhs}$이다. 따라서 $${coefficient(k - h)}u-${k}v+${coefficient(h)}w=${rhs}$이다.`,
      `순서를 몰라도 합은 $u+v+w=${values[0]}${signed(values[1])}${signed(values[2])}=${total}$이다. 이 등식의 $${h}$배를 앞 식에서 빼면 $${even ? "" : "u"}-${h + k}v=${rhs}-${operand(h * total)}=${rem}$이다.`,
      even
        ? `따라서 $v=${operand(rem)}\\div(-${h + k})=${first.v}$이다. 남은 두 수 ${list(values.filter((x) => x !== first.v))} 중 어느 것이든 $u$의 후보이므로 두 순서를 모두 확인한다.`
        : `따라서 $u=${h + k}v${signed(rem)}$이다. $v$에 ${list(values)}을 차례로 넣으면 $u$는 ${list(values.map((x) => (h + k) * x + rem))}이다. 주어진 세 수에 속하는 것은 $${first.u}$뿐이므로 $v=${first.v}$이다.`,
      `$v-u$에서 $${2 * a * h}p=${a * h * h}+u-v$이므로 $p$는 하나로 정해지고 $q=u-${operand(a)}p^2$이다.`,
      ...rows.flatMap(({ u, v, p, q }) => [
        `$u=${u}$이면 $${2 * a * h}p=${a * h * h}${signed(u)}-${operand(v)}=${2 * a * h * p}$이므로 $p=${p}$이다. $q=${u}-${operand(a)}\\times ${operand(p)}^2=${q}$이다.`,
        `$x$에 ${list(xs)}를 차례로 넣으면 $x-p$는 ${list(xs.map((x) => x - p))}이다. 세 함숫값은 ${xs.map((x) => `$${a}\\times ${operand(x - p)}^2${signed(q)}=${a * (x - p) ** 2 + q}$`).join(", ")}로 원래 기록과 맞는다.`,
      ]),
      `모든 순서를 확인했으므로 가능한 꼭짓점은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$f(x)=${a}(x-p)^2+q$에서 $v-u$와 $w-u$를 모두 구했다.`,
        `평행이동해도 이차항의 계수는 $${a}$임을 적었다.`,
        `세 값에서 각각 $${a}x^2$의 값을 빼면 일차식 또는 상수의 값이 됨을 이용했다.`,
        `값의 순서가 알려지지 않았는데 $f(0)$을 $${values[0]}$으로 고정했다.`,
      ),
      mark(
        `두 차와 합 $${total}$을 함께 써서 $v=${first.v}$임을 보였다.`,
        `세 함숫값의 합 $${total}$을 구했다.`,
        `세 함숫값의 가능한 여섯 순서에서 $x^2$의 계수를 구해 비교했다.`,
        even
          ? `$v=${first.v}$를 찾고 나머지 두 수의 순서를 하나만 확인했다.`
          : `입력 간격이 다른데도 $u$와 $w$를 맞바꿔도 된다고 보았다.`,
      ),
      mark(
        `꼭짓점 ${answer}에서 주어진 세 함숫값을 확인하고 나머지 순서를 배제했다.`,
        `$u=${first.u}$일 때 $p=${first.p}$를 구했다.`,
        `일반형의 일차항과 상수항을 복원한 뒤 제곱으로 묶어 꼭짓점을 확인했다.`,
        `$u=${first.u}$가 곧 꼭짓점의 함숫값이라고 보았다.`,
      ),
    ],
  };
}

export const scrambledValues = algebra({
  id: "reasoning-m3-reach-scrambled-values",
  section: "이차함수와 그래프",
  title: "순서가 섞인 세 함숫값",
  difficulty: "심화중",
  insight:
    "평행이동에서 유지되는 모양을 이용해 세 값 사이의 관계를 찾고, 입력 간격에 따라 양 끝의 순서가 둘 다 가능한지 가려야 한다.",
  cases: settings.map(make),
  solve(content, figure) {
    const [a, h, k, ...values] = read(
      content,
      figure,
      /^\$y=(-?[2-9])x\^2\$의 그래프를 평행이동한 그래프가 \$y=f\(x\)\$이다\. \$x\$가 \$0,([1-9]),([1-9])\$일 때의 세 함숫값을 순서 없이 적으면 \$(-?[1-9]\d{0,2})\$, \$(-?[1-9]\d{0,2})\$, \$(-?[1-9]\d{0,2})\$이다\. 가능한 꼭짓점의 좌표를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (h >= k || new Set(values).size !== 3)
      throw Error("입력의 순서나 함숫값의 중복 오류");
    // Restore the unknown linear part of ax²+bx+c for all six orders.
    // Check the last sample by cross multiplication before recovering p,q.
    const hits: number[][] = [];
    for (const c of values)
      for (const y of values) {
        if (y === c) continue;
        const bh = y - c - a * h * h;
        const w = values.find((t) => t !== c && t !== y)!;
        if (h * (w - c - a * k * k) !== bh * k) continue;
        const p = -bh / (2 * a * h);
        if (!Number.isInteger(p))
          throw Error("꼭짓점의 위치를 확인해야 합니다.");
        hits.push([p, c + (bh / h) * p + a * p * p]);
      }
    if (!hits.length) throw Error("주어진 함숫값을 얻을 수 없습니다.");
    return pairs(hits.sort(([p], [q]) => p - q));
  },
});
