import type { ReasoningCase } from "../types";
import { division, list, mark, range, read, third } from "./common";

type Facts = readonly [
  written: number,
  left: number,
  increase: number,
  comparison: "작았습니다" | "컸습니다",
  limit: number,
];

// No artificial choice of divisors. Even the largest possible one is a
// single digit. Removing either observation admits other divisions.
const facts: readonly Facts[] = [
  [5, 5, 1, "작았습니다", 2],
  [8, 7, 1, "작았습니다", 3],
  [6, 8, 1, "컸습니다", 1],
  [4, 9, 1, "작았습니다", 2],
  [7, 8, 2, "컸습니다", 1],
  [8, 11, 2, "작았습니다", 2],
  [5, 12, 2, "컸습니다", 1],
  [6, 14, 2, "컸습니다", 1],
  [4, 16, 2, "작았습니다", 3],
  [3, 17, 2, "컸습니다", 3],
  [7, 18, 2, "컸습니다", 1],
  [5, 19, 2, "작았습니다", 4],
  [6, 15, 3, "작았습니다", 2],
  [4, 18, 3, "컸습니다", 2],
  [8, 22, 3, "작았습니다", 3],
  [7, 27, 3, "컸습니다", 2],
];

function make([
  written,
  left,
  increase,
  comparison,
  limit,
]: Facts): ReasoningCase {
  const less = comparison === "작았습니다";
  const relation = less ? "작아야" : "커야";
  const quotient = written + increase;
  const min = Math.floor(left / (increase + 1)) + 1;
  const max = Math.floor(left / increase);
  const candidates = range(min, max);
  const remainder = (d: number) => left - d * increase;
  const valid = candidates.filter((d) =>
    less ? remainder(d) < limit : remainder(d) > limit,
  );
  const bad = candidates.filter((d) => !valid.includes(d));
  const original = (d: number) => d * written + left;
  const answer = valid.map((d) => `$${original(d)}\\div${d}$`).join(", ");
  const sample = valid[0];
  const wrong = bad[0];
  return {
    parameters: { written, left, increase, less, limit },
    branch: less
      ? valid.some((d) => remainder(d) === 0)
        ? "나누어떨어지는 경우도 포함"
        : "기준보다 작은 양이 남는 경우"
      : valid.length === 1
        ? "기준을 넘는 한 가지 나머지"
        : "기준을 넘는 여러 나머지",
    content: `민준이는 나눗셈을 하다가 몫 $${written}$, 나머지 $${left}$에서 멈췄습니다. 나누는 수에 적어 둔 몫을 곱하고 적어 둔 나머지를 더하니 처음 수가 되었습니다. 민준이는 이것만으로 계산이 끝났다고 했습니다. 끝까지 나누니 몫은 적어 둔 몫보다 $${increase}$만큼 커졌고 나머지는 $${limit}$보다 ${comparison}. 가능한 처음 나눗셈식을 모두 구하고, 검산하여 민준이의 판단이 잘못된 이유를 써 보세요.`,
    answer,
    steps: [
      `곱하고 더해 처음 수가 되어도 남은 수가 나누는 수와 같거나 더 크면 더 나눌 수 있다. 몫이 $${increase}$만큼 커졌으므로 남은 $${left}$에서 나누는 수만큼씩 꼭 $${increase}$번 더 덜어 낼 수 있다.`,
      `$${increase}+1=${increase + 1}$번까지 덜어 낼 수 있으면 몫이 너무 커진다. $${left}\\div${increase + 1}$의 몫은 $${min - 1}$이다. 실제로 $${min - 1}\\times${increase + 1}=${(min - 1) * (increase + 1)}$이므로 $${min - 1}$씩은 $${increase + 1}$번도 덜어 낼 수 있다. 이보다 작은 수도 같은 이유로 제외한다.`,
      `반대로 $${increase}$번은 덜어 낼 수 있어야 한다. $${left}\\div${increase}$의 몫은 $${max}$이고 $${max + 1}\\times${increase}=${(max + 1) * increase}$은 $${left}$보다 크다. 따라서 $${max + 1}$부터는 너무 크므로 ${list(candidates)}만 살피면 된다.`,
      `각각 $${increase}$번씩 덜어 낸 뒤 남는 수를 구한다. ${candidates.map((d) => `$${d}$씩이면 $${d}\\times${increase}=${d * increase}$이므로 $${left}-${d * increase}=${remainder(d)}$이 남는다.`).join(" ")} 모두 나누는 수보다 작아 더 나눌 수 없다.`,
      `마지막 나머지가 $${limit}$보다 ${relation} 하므로 나누는 수가 ${list(bad)}인 경우를 빼면 ${list(valid)}만 남는다. 바른 몫은 $${written}+${increase}=${quotient}$이다.`,
      ...valid.map(
        (d) =>
          `$${d}$로 나눈 경우 처음 수는 $${d}\\times${written}+${left}=${d * written}+${left}=${original(d)}$이다. 바른 몫과 나머지로 확인하면 $${d}\\times${quotient}+${remainder(d)}=${d * quotient}+${remainder(d)}=${original(d)}$이고 $${remainder(d)}<${d}$이다.`,
      ),
      `처음에 남긴 $${left}$은 어느 경우에도 나누는 수보다 작지 않으므로 그때 멈춘 판단은 틀렸다. 가능한 처음 나눗셈식은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `처음 수가 맞아도 $${left}$에서 $${increase}$번 더 덜 수 있으므로 끝난 계산이 아님을 설명한다.`,
        `바른 몫이 $${quotient}$임을 구하거나 마지막 나머지는 나누는 수보다 작아야 함을 쓴다.`,
        `$${original(sample)}$에서 $${sample}$씩 덜면서 $${written}$번 뒤와 $${quotient}$번 뒤를 비교해 주장의 빈틈을 보인다.`,
        `$${sample}\\times${written}+${left}=${original(sample)}$이므로 $${left}$을 마지막 나머지로 인정한다.`,
      ),
      mark(
        `꼭 $${increase}$번 더 덜 수 있는 수가 ${list(candidates)}뿐임을 보이고 나머지를 $${limit}$과 비교한다.`,
        `$${wrong}$씩 덜면 $${remainder(wrong)}$이 남아 맞지 않음을 보이거나 한쪽 끝을 찾는다.`,
        `작은 수부터 $${left}$을 직접 나누어 몫이 $${increase}$이고 나머지가 기준에 맞는 수를 모두 찾는다.`,
        `$${wrong}$씩 덜 때 횟수만 맞는 것을 보고 나머지 $${remainder(wrong)}$도 허용한다.`,
      ),
      mark(
        `${list(valid)}로 나눈 처음 수를 각각 구하고 바른 몫 $${quotient}$과 마지막 나머지로 확인한다.`,
        `$${sample}$로 나눈 처음 수 $${original(sample)}$을 구하되 처음 기록과 바른 기록 중 하나만 확인한다.`,
        `바른 몫과 나머지로 처음 수를 먼저 구하고 그 수에서 나누는 수만큼씩 $${written}$번 빼면 $${left}$이 남음을 보인다.`,
        `바른 몫 $${quotient}$에 나누는 수를 곱한 뒤 처음 남긴 $${left}$을 그대로 더한다.`,
      ),
    ],
  };
}

export const unfinishedFamily = third({
  id: "reasoning-g3-unfinished-division",
  title: "처음 수가 맞아도 끝나지 않은 나눗셈",
  section: division,
  insight:
    "처음 수가 맞는 것과 나눗셈이 끝난 것을 구별하고, 몫이 늘어난 만큼 더 묶은 뒤에야 나머지 조건을 적용한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [q, r, extra, bound, word] = read(
      content,
      /^민준이는 나눗셈을 하다가 몫 \$([1-9])\$, 나머지 \$([1-9]\d?)\$에서 멈췄습니다\. 나누는 수에 적어 둔 몫을 곱하고 적어 둔 나머지를 더하니 처음 수가 되었습니다\. 민준이는 이것만으로 계산이 끝났다고 했습니다\. 끝까지 나누니 몫은 적어 둔 몫보다 \$([1-9])\$만큼 커졌고 나머지는 \$([1-9])\$보다 (작았습니다|컸습니다)\. 가능한 처음 나눗셈식을 모두 구하고, 검산하여 민준이의 판단이 잘못된 이유를 써 보세요\.$/,
      figure,
    );
    // Reverse the completed division one group at a time. The intermediate
    // remainder must equal the one actually printed in the wrong work.
    const results: string[] = [];
    for (let d = 1; d <= Number(r); d++) {
      for (let last = 0; last < d; last++) {
        if (
          word === "작았습니다" ? last >= Number(bound) : last <= Number(bound)
        )
          continue;
        let stock = last;
        for (let added = 0; added < Number(extra); added++) stock += d;
        if (stock !== Number(r)) continue;
        for (let added = 0; added < Number(q); added++) stock += d;
        results.push(`$${stock}\\div${d}$`);
      }
    }
    if (!results.length) throw new Error("두 기록에 맞는 나눗셈이 없습니다.");
    return results.join(", ");
  },
});
