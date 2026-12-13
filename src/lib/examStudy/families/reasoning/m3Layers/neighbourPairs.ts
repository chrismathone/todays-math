import type { ReasoningCase } from "../types";
import { applications, layer, mark, pairs, prompt, sequence } from "./shared";

const question = prompt(
  "연속하는 두 홀수와 연속하는 두 짝수의 합이 $#$이다. 두 홀수의 곱에 두 짝수의 곱의 $#$배를 더하면 $#$이다. 홀수 중 작은 수를 $a$, 짝수 중 작은 수를 $b$라 할 때 가능한 $(a,b)$를 모두 구하고 그 이유를 설명하시오.",
);

// Midpoints and multiplier. One algebraic solution swaps the parities
// of the two pairs in half of the cases. Else both solutions work.
const groups = [
  [12, 3, 2],
  [16, 5, 2],
  [18, 3, 2],
  [20, 7, 2],
  [24, 9, 2],
  [22, 3, 4],
  [12, 3, 5],
  [16, 5, 5],
  [18, 3, 5],
  [20, 7, 5],
  [24, 3, 5],
  [22, 3, 9],
] as const;

function make([p, r, w]: (typeof groups)[number]): ReasoningCase {
  const n = p + r,
    total = 2 * n,
    score = p * p - 1 + w * (r * r - 1);
  const other = total / (1 + w) - r;
  const small = Math.min(r, other),
    large = Math.max(r, other);
  const combined = score + w + 1,
    constant = n * n - combined;
  const work: string[] = [],
    accepted: number[][] = [];
  for (const y of [small, large]) {
    const x = n - y;
    if (y % 2 === 0) {
      work.push(
        `$y=${y}$이면 $x=${n}-${y}=${x}$이다. 짝수여야 할 두 수 $${y}-1=${y - 1}$, $${y}+1=${y + 1}$이 모두 홀수이므로 제외한다.`,
      );
      continue;
    }
    accepted.push([x - 1, y - 1]);
    work.push(
      `$y=${y}$이면 $x=${n}-${y}=${x}$이다. 홀수는 $${x}-1=${x - 1}$과 $${x}+1=${x + 1}$이고 짝수는 $${y}-1=${y - 1}$과 $${y}+1=${y + 1}$이다.`,
      `각 쌍의 차는 $2$이고 네 수의 합은 $${2 * x}+${2 * y}=${total}$이다. 두 곱은 $${x - 1}\\times ${x + 1}=${x * x - 1}$, $${y - 1}\\times ${y + 1}=${y * y - 1}$이므로 $${x * x - 1}+${w}\\times ${y * y - 1}=${score}$도 맞는다.`,
    );
  }
  if (!Number.isInteger(other) || small === large || constant <= 0)
    throw Error("두 쌍의 간격 재확인");
  const answer = pairs(accepted);
  return {
    parameters: { total, w, score },
    content: question.print(total, w, score),
    answer,
    branch: accepted.length === 1 ? "홀짝이 바뀌는 근 제외" : "두 근 모두 가능",
    steps: [
      "연속하는 홀수끼리도 짝수끼리도 차가 $2$이므로 각 두 수의 가운데 수를 쓰면 곱을 제곱의 차로 나타낼 수 있다. 두 홀수를 $x-1,x+1$, 두 짝수를 $y-1,y+1$로 놓는다. $x$는 짝수이고 $y$는 홀수이다.",
      `합에서 $2x+2y=${total}$이므로 $x+y=${total}\\div 2=${n}$이다. 두 곱은 $(x-1)(x+1)=x^2-1$, $(y-1)(y+1)=y^2-1$이다.`,
      `따라서 $x^2-1+${w}(y^2-1)=${score}$이다. $${score}+1+${w}=${combined}$이므로 $x^2+${w}y^2=${combined}$이다. $x=${n}-y$를 넣으면 $(${n}-y)^2+${w}y^2=${combined}$이다.`,
      `제곱을 풀면 $${n * n}-${total}y+y^2+${w}y^2=${combined}$이다. $${n * n}-${combined}=${constant}$이므로 $${1 + w}y^2-${total}y+${constant}=0$이다. 양변을 $${1 + w}$로 나누면 $y^2-${small + large}y+${small * large}=0$이다.`,
      `$${small}+${large}=${small + large}$이고 $${small}\\times ${large}=${small * large}$이므로 $(y-${small})(y-${large})=0$이다. 따라서 $y=${small}$ 또는 $y=${large}$이다.`,
      ...work,
      `각 경우에 $x$는 하나로 정해진다. $a=x-1$, $b=y-1$이므로 가능한 $(a,b)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가운데 수의 홀짝을 구별하고 $x+y=${n}$을 구했다.`,
        "두 쌍에서 각각의 차가 $2$임을 반영했다.",
        `작은 수를 그대로 써서 $2a+2b+4=${total}$을 얻었다.`,
        "연속한다는 말만 보고 한 쌍의 두 수를 이웃한 정수로 놓았다.",
      ),
      mark(
        `두 곱을 제곱으로 고쳐 $y=${small}$과 $y=${large}$를 모두 얻었다.`,
        `$x^2+${w}y^2=${combined}$을 얻었다.`,
        `$a(a+2)+${w}b(b+2)=${score}$에 합의 조건을 대입했다.`,
        `짝수의 곱을 제곱으로 바꾸면서 $-${w}$를 빠뜨렸다.`,
      ),
      mark(
        `두 근에서 네 수의 홀짝과 합 $${total}$, 두 곱의 관계를 확인했다.`,
        `$(a,b)=(${p - 1},${r - 1})$를 복원했다.`,
        "홀수와 짝수의 가운데 수가 될 수 있는 정수를 각각 제곱합으로 제한한 뒤 대입했다.",
        accepted.length === 1
          ? "짝수의 가운데 수까지 짝수로 생각했다."
          : "두 근이 단지 두 묶음의 순서만 바꾼다고 보았다.",
      ),
    ],
  };
}

export const neighbourPairs = layer({
  id: "reasoning-m3-layers-neighbour-pairs",
  section: applications,
  difficulty: "심화중",
  title: "홀수 두 개와 짝수 두 개",
  insight:
    "두 종류의 연속하는 수를 각각 나타내고 두 곱에 서로 다른 무게가 붙은 식을 푼 뒤 가운데 수와 원래 수의 홀짝을 구별해야 한다.",
  cases: groups.map(make),
  solve(text, figure) {
    const [total, w, score] = question.read(text, figure);
    // Even if negatives are allowed, b(b+2) ≥ 0 for even b.
    // Thus |a+1|² ≤ score+1 gives a finite exhaustive search.
    const bound = Math.floor(Math.sqrt(score + 1)),
      out: number[][] = [];
    for (const a of sequence(-bound - 1, bound - 1).reverse()) {
      const b = (total - 4) / 2 - a;
      if (a % 2 !== 0 && b % 2 === 0 && a * (a + 2) + w * b * (b + 2) === score)
        out.push([a, b]);
    }
    if (!out.length) throw Error("해당하는 두 쌍이 없습니다.");
    return pairs(out);
  },
});
