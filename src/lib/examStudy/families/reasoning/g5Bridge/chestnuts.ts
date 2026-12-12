import type { ReasoningCase } from "../types";
import {
  divisors,
  fifth,
  list,
  mark,
  read,
  requireList,
} from "../g5Depth/common";

type Batch = [total: number, taken: number, more: boolean];
const batches: Batch[] = [
  [60, 8, true],
  [70, 4, true],
  [84, 9, true],
  [90, 5, true],
  [90, 6, true],
  [90, 8, true],
  [24, 2, false],
  [30, 5, false],
  [36, 3, false],
  [48, 4, false],
  [48, 8, false],
  [60, 2, false],
];

const amounts = (values: number[]) => values.map((n) => `$${n}$개`).join(", ");

function make([total, taken, more]: Batch): ReasoningCase {
  const factors = divisors(total);
  const products = factors
    .filter((n) => n * n <= total)
    .map((n) => `$${n}\\times${total / n}$`);
  const starts = factors.filter((n) => n > taken);
  const wrong = starts.filter((n) => !factors.includes(n - taken));
  const possible = starts.filter((n) => factors.includes(n - taken));
  const good = possible.filter((n) =>
    more ? n - taken < taken : n - taken > taken,
  );
  const fail = possible.filter((n) => !good.includes(n));
  const comparison = more ? "많았다" : "적었다";
  const relation = more ? "커야" : "작아야";
  const answer = amounts(good);
  return {
    parameters: { total, taken, more },
    branch: more ? "more-new-bags" : "fewer-new-bags",
    content: `밤 $${total}$개를 봉지마다 같은 수씩 남김없이 담았다. 각 봉지에서 밤을 $${taken}$개씩 꺼낸 뒤에도 봉지마다 밤이 남았다. 꺼낸 밤도 새 봉지에 남김없이 나누어 담아 모든 봉지에 든 밤의 수를 같게 했다.\n\n새로 쓴 봉지 수가 처음 봉지 수보다 ${comparison}. 처음에 한 봉지에 담은 밤의 수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `처음에도 나중에도 모든 봉지에 같은 수씩 담고 밤을 남기지 않았다. 따라서 $${total}$은 처음 한 봉지에 든 수의 배수이면서 나중 한 봉지에 든 수의 배수이다. 두 수 모두 $${total}$의 약수여야 한다.`,
      `$${total}$을 두 자연수의 곱으로 나타내면 ${products.join(", ")}이다. 곱하는 두 수의 자리를 바꾸어도 같은 약수가 나오므로 약수를 작은 것부터 쓰면 ${list(factors)}이다.`,
      `$${taken}$개씩 꺼내고도 밤이 남았으므로 처음 수는 $${taken}$보다 큰 ${list(starts)} 중 하나이다. 각각 $${taken}$을 빼면 ${starts.map((n) => `$${n}-${taken}=${n - taken}$`).join(", ")}이다.`,
      `처음 수가 ${list(wrong)}이면 남은 수 ${list(wrong.map((n) => n - taken))}가 약수 목록에 없으므로 제외한다. 처음 수와 남은 수가 모두 약수인 경우에 처음 수는 ${list(possible)}이다.`,
      `새 봉지와 처음 봉지에 지금은 같은 수씩 들어 있다. 그러므로 새 봉지 수가 더 ${more ? "많으려면" : "적으려면"} 꺼낸 밤의 전체 수가 처음 봉지에 남은 밤의 전체 수보다 ${relation} 한다. 처음 봉지마다 똑같이 꺼냈으므로 한 봉지에서 꺼낸 수와 남긴 수만 비교해도 된다.`,
      `${fail.map((n) => `처음에 $${n}$개이면 남긴 수가 $${n - taken}$개로 꺼낸 $${taken}$개${n - taken === taken ? "와 같다" : n - taken > taken ? "보다 많다" : "보다 적다"}`).join(". ")}. 따라서 ${amounts(fail)}는 봉지 수의 조건에 맞지 않는다.`,
      ...good.map((n) => {
        const bags = total / n;
        const extra = (bags * taken) / (n - taken);
        return `처음에 $${n}$개씩 담으면 $${total}\\div${n}=${bags}$(봉지)이다. 꺼낸 밤은 $${taken}\\times${bags}=${taken * bags}$(개)이고 새 봉지에는 $${n}-${taken}=${n - taken}$(개)씩 넣으므로 $${taken * bags}\\div${n - taken}=${extra}$(봉지)가 된다. $${extra}${more ? ">" : "<"}${bags}$이고 $(${bags}+${extra})\\times${n - taken}=${bags + extra}\\times${n - taken}=${total}$이므로 모두 맞는다.`;
      }),
      `처음 수로 가능한 약수를 모두 확인하였으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `처음과 나중의 한 봉지당 밤의 수가 모두 $${total}$의 약수이며 그 차가 $${taken}$임을 설명한다.`,
        `$${total}$의 약수 중 $${taken}$보다 큰 처음 수만 찾는다.`,
        `처음 봉지 수를 $${total}$의 약수로 정한 뒤 꺼낸 밤의 수가 남은 한 봉지의 밤 수의 배수인지 검사한다.`,
        `처음 수 $${wrong[0]}$을 고르고 나중 수 $${wrong[0] - taken}$로 $${total}$을 나누어떨어지게 할 수 없는 점을 놓친다.`,
      ),
      mark(
        `남긴 수와 꺼낸 수를 비교해 ${amounts(fail)}를 제외하고 ${answer}로 실제 봉지 수와 전체 수를 확인한다.`,
        `처음 수 ${amounts(possible)}를 찾지만 새 봉지 수를 비교하지 않는다.`,
        `$${total}$을 남긴 수로 나누어 마지막 봉지 수를 구한 뒤 처음 봉지 수를 빼서 새로 쓴 봉지 수만 비교한다.`,
        `꺼낸 수가 $${taken}$개라는 사실을 새로 쓴 봉지가 $${taken}$개라는 뜻으로 잘못 해석한다.`,
      ),
    ],
  };
}

export const chestnuts = fifth({
  id: "reasoning-g5-bridge-chestnuts",
  section: "1-2-1 약수와 배수",
  title: "다시 나누어 담은 밤",
  difficulty: "심화중",
  insight:
    "같은 전체 수에서 한 봉지에 담은 수가 두 번 모두 약수여야 한다. 새 봉지의 수를 비교하려면 꺼낸 수와 남긴 수를 같은 기준으로 살펴야 한다.",
  cases: batches.map(make),
  solve(content, figure) {
    const [n, k, word] = read(
      content,
      /^밤 \$([1-9]\d?)\$개를 봉지마다 같은 수씩 남김없이 담았다\. 각 봉지에서 밤을 \$([1-9]\d?)\$개씩 꺼낸 뒤에도 봉지마다 밤이 남았다\. 꺼낸 밤도 새 봉지에 남김없이 나누어 담아 모든 봉지에 든 밤의 수를 같게 했다\.\n\n새로 쓴 봉지 수가 처음 봉지 수보다 (많았다|적었다)\. 처음에 한 봉지에 담은 밤의 수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
      figure,
    );
    const result: number[] = [];
    for (let bags = Number(n); bags >= 1; bags--) {
      const first = Number(n) / bags;
      if (!Number.isInteger(first) || first <= Number(k)) continue;
      let spare = bags * Number(k),
        extra = 0;
      while (spare >= first - Number(k)) {
        spare -= first - Number(k);
        extra++;
      }
      if (!spare && (word === "많았다" ? extra > bags : extra < bags))
        result.push(first);
    }
    return amounts(requireList(result));
  },
});
