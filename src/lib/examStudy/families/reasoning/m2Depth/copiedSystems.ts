import type { ReasoningCase, ReasoningFamily } from "../types";
import { gcd } from "../middle/shared";
import { coefficient, factor, ratio, readNumbers } from "./shared";

// Printed coefficients and right sides, then the two reported solutions.
// Neither the true coefficients nor the identity of either error are given.
const reports = [
  [2, 32, 3, 24, 2, 9, 6, 1],
  [2, 13, 6, 22, 1, 4, 3, 2],
  [2, 26, 4, 44, 1, 8, 8, 1],
  [4, 22, 3, 21, 3, 1, 5, 3],
  [3, 17, 5, 29, 1, 2, 4, 3],
  [3, 13, 6, 33, 1, 3, 5, 1],
  [4, 33, 6, 24, 1, 6, 3, 3],
  [4, 44, 6, 32, 2, 5, 5, 1],
  [3, 30, 2, 42, 3, 4, 6, 6],
  [6, 42, 3, 33, 2, 3, 3, 6],
  [6, 42, 7, 36, 3, 5, 4, 1],
  [6, 38, 4, 29, 1, 5, 5, 3],
  [5, 26, 4, 36, 1, 4, 8, 2],
  [4, 18, 3, 15, 1, 2, 3, 3],
  [7, 44, 6, 36, 1, 6, 3, 2],
  [6, 42, 5, 39, 3, 2, 6, 3],
] as const;

function make([
  p,
  m,
  q,
  n,
  u,
  v,
  r,
  s,
]: (typeof reports)[number]): ReasoningCase {
  const copies = [
    ["민지", u, v],
    ["준호", r, s],
  ] as const;
  const notes = copies.map(([name, x, y]) => {
    const a = (m - p * y) / x,
      b = (n - q * x) / y;
    return {
      name,
      a,
      b,
      working: `${name}의 해 $(${x},${y})$에서 두 식이 성립한다. 첫 식에서 $${coefficient(x)}a+${p}\\times${y}=${m}$이므로 $a=(${m}-${p * y})\\div${x}=${a}$이다. 둘째 식에서 $${q}\\times${x}+${coefficient(y)}b=${n}$이므로 $b=(${n}-${q * x})\\div${y}=${b}$이다.`,
      check: `$${a}\\times${x}+${p}\\times${y}=${m}$, $${q}\\times${x}+${b}\\times${y}=${n}$`,
    };
  });
  const [min, jun] = notes;
  const possibilities = notes.map((first, i) => {
    const second = notes[1 - i];
    const a = first.a,
      b = second.b;
    const common = gcd(p, b);
    const f = b / common,
      g = p / common;
    const left = a * f - q * g,
      right = m * f - n * g;
    const set = `$(a,b)=(${a},${b})$`;
    const work = [
      `${first.name}의 첫 식과 ${second.name}의 둘째 식이 맞으면 ${set}이다. 원래 두 식은 $${a}x+${p}y=${m}$, $${q}x+${b}y=${n}$이다.`,
      `${p === b ? `두 식의 $y$의 계수가 이미 $${p}$로 같다.` : `$y$의 계수를 $${p * f}$로 맞추기 위해 첫 식을 $${f}$배, 둘째 식을 $${g}$배 하면 $${a * f}x+${p * f}y=${m * f}$, $${q * g}x+${b * g}y=${n * g}$이다.`} 앞 식에서 뒤 식을 빼면 $(${a * f}-${q * g})x=${m * f}-${n * g}$이다.`,
    ];
    if (left === 0) {
      work.push(
        `왼쪽은 $0$인데 오른쪽은 $${right}$이다. 두 식을 동시에 만족하는 해는 없다. 옮겨 적은 식에 해가 있다는 사실은 원래 식에도 해가 있다는 뜻이 아니다.`,
      );
      return { work, result: `${set}일 때 해 없음`, impossible: true };
    }
    const x = right / left,
      y = (m - a * x) / p;
    work.push(
      `$${coefficient(left)}x=${right}$에서 $x=${right}\\div${factor(left)}=${x}$이다. 첫 식에 넣으면 $${p}y=${m}-${a}\\times${factor(x)}=${p * y}$이므로 $y=${p * y}\\div${p}=${y}$이다.`,
      `실제로 $${a}\\times${factor(x)}+${p}\\times${factor(y)}=${m}$, $${q}\\times${factor(x)}+${b}\\times${factor(y)}=${n}$이므로 원래 두 식을 모두 만족한다.`,
    );
    return {
      work,
      result: `${set}일 때 $(x,y)=(${x},${y})$`,
      impossible: false,
    };
  });
  const answer = possibilities.map((row) => row.result).join(", ");
  const missing = possibilities.find((t) => t.impossible);
  return {
    parameters: { p, m, q, n, u, v, r, s },
    branch: missing ? "inconsistent-original" : "two-solvable-originals",
    content: `원래 연립방정식은 $ax+${p}y=${m}$, $${q}x+by=${n}$이다. 민지와 준호는 이를 옮겨 적으면서 각각 $a$, $b$ 중 하나만 다른 수로 잘못 적었다. 자신이 적은 식의 해로 민지는 $(${u},${v})$, 준호는 $(${r},${s})$라는 결과를 얻었고 계산은 정확했다. 가능한 원래의 $(a,b)$를 빠짐없이 찾고 각각에 대하여 원래 연립방정식의 해를 조사하시오. 해가 없으면 그 이유도 설명하시오.`,
    answer,
    steps: [
      `누가 어느 계수를 잘못 적었는지는 아직 모른다. 각자의 해는 각자가 적은 두 식을 모두 만족하므로 두 학생의 식에 적힌 계수부터 거꾸로 구한다. 여기서는 각 학생이 적은 두 수를 잠시 $a$, $b$로 쓴다.`,
      ...notes.map((t) => t.working),
      `두 학생이 적은 계수의 짝은 각각 $(${min.a},${min.b})$, $(${jun.a},${jun.b})$이다. 두 학생이 모두 첫 식을 잘못 적었다면 둘째 식의 계수가 같고, 모두 둘째 식을 잘못 적었다면 첫 식의 계수가 같아야 한다. 두 자리 모두 서로 다르므로 어느 쪽도 성립하지 않는다.`,
      `따라서 한 사람의 첫 식과 다른 사람의 둘째 식을 고르는 두 방법만 남는다. 어느 쪽으로 골라도 각자의 계수 중 정확히 하나만 바뀐다. 민지의 식은 ${min.check}이고 준호의 식은 ${jun.check}이므로 두 방법 모두 기록과 맞는다.`,
      ...possibilities.flatMap((t) => t.work),
      `따라서 두 기록에서 얻을 수 있는 결과는 ‘${answer}’이다.`,
    ],
    methods: [
      {
        full: `각자의 해를 각자의 두 식에 대입하여 적힌 두 쌍의 계수 $(${min.a},${min.b})$, $(${jun.a},${jun.b})$를 복원했다.`,
        partial: `민지가 적은 첫 식에서 $${coefficient(u)}a=${m}-${p * v}$를 얻는 등 한 학생의 계수를 한 개 이상 알아냈다.`,
        alternative: `원래 계수로 각 해를 넣어 어느 등식이 참이 되는지에 따라 민지는 $a=${min.a}$ 또는 $b=${min.b}$, 준호는 $a=${jun.a}$ 또는 $b=${jun.b}$ 중 하나만 맞는다고 정리했다.`,
        error: `민지의 해 $(${u},${v})$를 원래 두 식에 동시에 대입하여 원래 계수가 $(${min.a},${min.b})$라고 단정했다.`,
      },
      {
        full: `두 학생이 같은 쪽을 잘못 적을 수 없음을 설명하고 서로 다른 쪽에서 고른 두 짝이 실제 기록에도 맞음을 확인했다.`,
        partial: `원래 계수로 $(${min.a},${jun.b})$ 또는 $(${jun.a},${min.b})$ 중 한 쌍을 올바르게 만들었다.`,
        alternative: `민지가 $a$를 맞게 적은 때와 $b$를 맞게 적은 때로 나누고 각 경우 준호의 해가 성립하려면 어떤 계수를 맞게 적어야 하는지 확인했다.`,
        error: `민지가 쓴 첫 식의 계수 $${min.a}$만 반드시 맞는다고 보고 $a=${jun.a}$인 경우를 빼 버렸다.`,
      },
      {
        full: `두 쌍 모두에서 원래 식의 한 미지수를 소거하여 ${missing ? "모순이 생기는 한 쌍과 해가 하나인 나머지 한 쌍을 구별했다." : "각각의 해를 구하고 두 식에 대입해 확인했다."}`,
        partial: `$${min.a}x+${p}y=${m}$, $${q}x+${jun.b}y=${n}$에서 한 미지수를 없애는 등 한 경우를 올바르게 풀었다.`,
        alternative: `첫 식을 $y=\\frac{${m}-ax}{${p}}$로 정리하고 두 쌍을 각각 넣어 둘째 식의 양변이 같아지는 $x$가 있는지 판단했다.`,
        error: missing
          ? `${missing.result}인 경우에도 옮겨 적은 식처럼 해가 하나 있다고 보았다.`
          : `계수의 짝이 달라도 기록된 두 해 $(${u},${v})$, $(${r},${s})$ 중 하나가 원래 해라고 보았다.`,
      },
    ],
  };
}

export const copiedSystems: ReasoningFamily = {
  id: "reasoning-m2-copied-systems",
  grade: "중2",
  section: "연립방정식의 풀이의 응용",
  title: "두 학생이 다르게 베껴 쓴 계수 복원하기",
  difficulty: "심화상",
  insight:
    "잘못 적은 계수의 위치가 주어지지 않으므로 각 기록에서 반드시 맞는 식을 짝지어야 한다. 두 기록에 해가 있어도 원래 식에는 해가 없을 수 있다.",
  cases: reports.map(make),
  solve(content, figure) {
    const [p, m, q, n, u, v, r, s] = readNumbers(
      content,
      figure,
      /^원래 연립방정식은 \$ax\+(\d+)y=(\d+)\$, \$(\d+)x\+by=(\d+)\$이다\. 민지와 준호는 이를 옮겨 적으면서 각각 \$a\$, \$b\$ 중 하나만 다른 수로 잘못 적었다\. 자신이 적은 식의 해로 민지는 \$\((\d+),(\d+)\)\$, 준호는 \$\((\d+),(\d+)\)\$라는 결과를 얻었고 계산은 정확했다\. 가능한 원래의 \$\(a,b\)\$를 빠짐없이 찾고 각각에 대하여 원래 연립방정식의 해를 조사하시오\. 해가 없으면 그 이유도 설명하시오\.$/,
    );
    // If both notes work in one untouched row they leave the other
    // coefficient free. Otherwise eliminate the unknown row coefficients
    // between that row at the recorded pair and at the original solution.
    if (
      (m - p * v) * r === (m - p * s) * u ||
      (n - q * u) * s === (n - q * r) * v
    )
      throw new Error("두 기록만으로는 계수의 후보가 유한하지 않습니다.");
    return [
      [u, v, r, s],
      [r, s, u, v],
    ]
      .map(([i, j, h, k]) => {
        // First row at (i,j), second at (h,k), cross-multiplied.
        const a = m - p * j,
          b = p * i,
          c = q * k,
          d = n - q * h;
        const e = m * i,
          f = n * k;
        const label = `$(a,b)=(${ratio(a, i)},${ratio(d, k)})$일 때`;
        const det = a * d - b * c;
        if (det === 0) return `${label} 해 없음`;
        return `${label} $(x,y)=(${ratio(e * d - b * f, det)},${ratio(a * f - c * e, det)})$`;
      })
      .join(", ");
  },
};
