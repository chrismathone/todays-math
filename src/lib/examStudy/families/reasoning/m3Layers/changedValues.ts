import type { ReasoningCase } from "../types";
import { layer, mark, operand, pairs, prompt, samples } from "./shared";

const question = prompt(
  "평균이 $#$이고 표준편차가 $#$인 자료의 각 변량 $x$를 $a(x-p)+p$로 바꾸었다. 바꾼 자료의 평균은 $#$이고 표준편차는 $#$이다. 바꾸기 전과 후의 같은 자리끼리 더한 값들로 만든 자료의 표준편차를 $s$라 한다. 가능한 $(a,p,s)$를 모두 구하고 그 이유를 설명하시오.",
);
const records = [
  [10, 2, 14, 2],
  [8, 3, 20, 3],
  [11, 4, 17, 4],
  [9, 1, 25, 1],
  [16, 5, 18, 5],
  [7, 6, 15, 6],
  [10, 3, 16, 6],
  [9, 2, 17, 6],
  [14, 4, 26, 12],
  [12, 2, 27, 8],
  [17, 3, 29, 15],
  [13, 6, 22, 12],
] as const;
function make([m, r, n, t]: (typeof records)[number]): ReasoningCase {
  const scale = t / r;
  const rows: number[][] = [],
    work: string[] = [];
  for (const a of [-scale, scale]) {
    if (a === 1) {
      work.push(
        `$a=1$이면 $1(x-p)+p=x$이다. 어떤 $p$를 써도 평균이 $${m}$인데 $${m}\\ne ${n}$이므로 이 경우는 불가능하다.`,
      );
      continue;
    }
    const coeff = 1 - a,
      residue = n - a * m,
      p = residue / coeff,
      s = Math.abs(1 + a) * r;
    if (!Number.isInteger(p)) throw Error("기준값 재확인");
    rows.push([a, p, s]);
    work.push(
      `$a=${a}$이면 $1-a=1-${operand(a)}=${coeff}$이다. 따라서 $${coeff === -1 ? "-" : coeff}p=${n}-${operand(a * m)}=${residue}$에서 $p=${residue}\\div ${operand(coeff)}=${p}$이다.`,
      `바꾼 평균은 $${a}(${m}-${operand(p)})+${operand(p)}=${n}$이고 표준편차는 $${scale}\\times ${r}=${t}$이다. ${a === -1 ? `각 자리의 합은 $x-(x-${p})+${p}=${2 * p}$로 일정하므로 $s=0$이다.` : `$1+a=1+${operand(a)}=${1 + a}$이므로 $s=${Math.abs(1 + a)}\\times ${r}=${s}$이다.`}`,
    );
  }
  const answer = pairs(rows);
  return {
    parameters: { mean: m, sd: r, newMean: n, newSd: t },
    content: question.print(m, r, n, t),
    answer,
    branch: scale === 1 ? "평균이 달라 한 경우 제외" : "두 부호가 모두 가능",
    steps: [
      `표준편차의 변화는 각 편차가 어떻게 달라지는지로 알 수 있다. 각 변량에서 $p$를 뺀 뒤 $a$배 하고 $p$를 더하므로 바뀐 평균은 $a(${m}-p)+p=${n}$이다.`,
      `바뀐 값에서 그 평균을 빼면 $a(x-p)+p-\\{a(${m}-p)+p\\}$이다. 같은 항을 지우면 $ax-${m}a=a(x-${m})$이므로 원래 편차의 $a$배이다.`,
      `따라서 분산은 $a^2$배이고 표준편차는 음수가 아니므로 $|a|$배이다. $${r === 1 ? "" : r}|a|=${t}$에서 $|a|=${t}\\div ${r}=${scale}$이다. 가능한 부호를 모두 고려하면 $a=-${scale}$ 또는 $a=${scale}$이다.`,
      `같은 자리의 합은 $x+a(x-p)+p$이다. 정리하면 $(1+a)x+(1-a)p$이다. 일정한 수 $(1-a)p$를 더해도 편차는 변하지 않으므로 $s=${r === 1 ? "" : r}|1+a|$이다.`,
      `평균의 식을 전개하면 $${m}a-ap+p=${n}$이다. $p$가 든 항을 묶으면 $(1-a)p=${n}-${m}a$이다. $1-a$가 $0$일 수 있으므로 부호별로 확인한다.`,
      ...work,
      `실제로 처음 자료가 $${m}-${r}=${m - r}$과 $${m}+${r}=${m + r}$이면 두 편차가 $-${r}$과 $${r}$이어서 처음 조건에 맞는다. 남은 각 경우에 바뀐 편차는 순서 없이 $-${t}$와 $${t}$가 된다. 따라서 가능한 $(a,p,s)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `평균의 식과 편차의 변화에서 $|a|=${scale}$를 얻었다.`,
        `바꾼 뒤의 평균을 $a(${m}-p)+p$로 나타냈다.`,
        "먼저 분산의 비를 구하고 두 제곱근을 모두 조사했다.",
        "음수 배를 하면 표준편차도 음수라고 생각했다.",
      ),
      mark(
        `$(1-a)p=${n}-${m}a$에서 두 부호의 가능성을 따지고 기준값을 정했다.`,
        `$a=-${scale}$일 때 $p$를 구했다.`,
        "바뀐 식을 일차식으로 전개해 상수항을 구한 뒤 원래 값과 같은 자리를 찾았다.",
        scale === 1
          ? "분모가 영인지 확인하지 않고 나누었다."
          : "표준편차가 커지므로 양의 계수만 인정했다.",
      ),
      mark(
        `같은 자리의 합의 편차가 $1+a$배임을 이용해 표준편차를 구했다.`,
        "같은 자리의 합을 하나의 일차식 또는 상수로 정리했다.",
        `두 편차 $x-${m}$과 $a(x-${m})$를 직접 더해 분산을 계산했다.`,
        `항상 두 표준편차의 합 $${r + t}$이 된다고 했다.`,
      ),
    ],
  };
}
export const changedValues = layer({
  id: "reasoning-m3-layers-changed-values",
  section: samples,
  difficulty: "심화중",
  title: "변량을 바꾸기 전과 후의 자료",
  insight:
    "표준편차로 정해지는 배수의 크기와 평균으로 정해지는 기준값을 구별하고 같은 자리의 편차가 지워지는 경우까지 확인해야 한다.",
  cases: records.map(make),
  solve(text, figure) {
    const [m, r, n, t] = question.read(text, figure);
    // An affine rule induces the same mean and variance change on the
    // representative pair m±r as on the whole sample. Match both orders.
    const out: number[][] = [];
    for (const y of [n + t, n - t]) {
      const z = 2 * n - y;
      const a = (z - y) / (2 * r);
      if (a === 1) {
        if (y === m - r) throw Error("기준값이 정해지지 않습니다.");
        continue;
      }
      const p = (y - a * (m - r)) / (1 - a);
      const s = Math.abs(m + r + z - (m - r + y)) / 2;
      if (!Number.isInteger(p)) throw Error("기준값의 정확한 값 재확인");
      out.push([a, p, s]);
    }
    return pairs(out);
  },
});
