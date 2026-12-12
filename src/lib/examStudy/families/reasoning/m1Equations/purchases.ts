import { euroRo, iGa } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { operand } from "../m1Depth/shared";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// The final flag is the observation printed on the receipt, not the
// number of discounts. All bundles are profitable, even when one item loses.
const givens = [
  [1200, 1500, 50, 3, 1350, false],
  [1850, 2000, 20, 3, 500, false],
  [1350, 1500, 20, 4, 600, false],
  [750, 1000, 50, 4, 1500, false],
  [800, 1000, 50, 4, 2100, false],
  [850, 1000, 30, 5, 2250, false],
  [1400, 1500, 20, 5, 600, false],
  [700, 1000, 75, 3, 1950, true],
  [650, 1000, 70, 3, 2100, true],
  [1050, 1500, 80, 3, 2250, true],
  [1350, 1500, 20, 4, 900, true],
  [850, 1000, 45, 4, 1050, true],
  [750, 1000, 75, 5, 2250, true],
  [800, 1000, 60, 5, 2200, true],
] as const;

function make([
  cost,
  price,
  discount,
  size,
  profit,
  cheaper,
]: (typeof givens)[number]): ReasoningCase {
  const reduced = (price * (100 - discount)) / 100;
  const gain = price - cost;
  const loss = reduced - cost;
  const bundle = (size - 1) * gain + loss;
  const bound = 2 * (size - 1);
  const remainders = Array.from(
    { length: cheaper ? size - 1 : size },
    (_, i) => (cheaper ? size + i : i),
  );
  const work: string[] = [];
  const options: number[][] = [];
  const optimal: number[][] = [];
  let trap = "";
  for (const r of remainders) {
    const left = profit - gain * r;
    const intro = `낱개가 모두 $${r}$개라면 $${bundle}x+${gain}\\times${r}=${profit}$이므로 $${bundle}x=${profit}-${gain * r}=${left}$이다.`;
    if (left < 0) {
      work.push(`${intro} 묶음 수가 음수가 되어 불가능하다.`);
      continue;
    }
    if (left % bundle) {
      work.push(
        `${intro} $${left}=${bundle}\\times${Math.floor(left / bundle)}+${left % bundle}$이므로 묶음 수가 정수가 되지 않는다.`,
      );
      continue;
    }
    const x = left / bundle,
      n = size * x + r;
    work.push(
      `${intro} 따라서 $x=${left}\\div${bundle}=${x}$이고 두 사람이 산 개수의 합은 $${size}\\times${x}+${r}=${size * x}+${r}=${n}$이다.`,
    );
    for (let i = Math.floor(n / 2); i >= 1; i--) {
      const j = n - i;
      const p = i % size,
        q = j % size;
      const split = `$(${i},${j})$${euroRo(j)} 나누면 $${i}=${size}\\times${Math.floor(i / size)}+${p}$, $${j}=${size}\\times${Math.floor(j / size)}+${q}$이므로 낱개는 $${p}+${q}=${p + q}$개이다.`;
      if (p + q !== r) {
        work.push(`${split} $${p + q}\\ne${r}$이므로 이 배분은 제외한다.`);
        if (!trap)
          trap = `$(${i},${j})$에서 낱개가 $${p + q}$개인데도 $${r}$개로 보고 가장 가까운 짝으로 골랐다.`;
        continue;
      }
      options.push([n, j - i]);
      optimal.push([i, j]);
      work.push(
        `${split} 묶음도 $${Math.floor(i / size)}+${Math.floor(j / size)}=${x}$개로 맞는다. 따라서 가능한 가장 작은 차는 $${j}-${i}=${j - i}$이다.`,
        `이때 이익은 $${bundle}\\times${x}+${gain}\\times${r}=${bundle * x}+${gain * r}=${profit}$원이다. 함께 계산하면 $${n}=${size}\\times${Math.floor(n / size)}+${n % size}$이므로 할인이 ${cheaper ? `$${Math.floor(n / size)}-${x}=1$개 늘어 $${price}-${reduced}=${price - reduced}$원만큼 싸진다.` : `$${x}$개로 같아 총액이 그대로이다.`}`,
      );
      break;
    }
  }
  options.sort(([a], [b]) => a - b);
  const [i, j] = optimal[0];
  const answer = tuples(options);
  return {
    parameters: { cost, price, discount, size, profit, cheaper },
    branch: cheaper ? "낱개가 새 묶음을 이룸" : "낱개가 한 묶음에 못 미침",
    content: `한 개의 원가가 $${cost}$원, 정가가 $${price}$원인 수첩을 판다. 한 번에 사는 수첩을 $${size}$개씩 묶어 각 묶음에서 한 개만 정가의 $${discount}\\%$를 깎고 나머지는 모두 정가를 받는다. 두 손님이 각각 수첩을 사서 따로 계산했을 때 가게의 총이익은 $${profit}$원이었다. 두 사람이 함께 계산하면 총액은 ${cheaper ? "줄어든다" : "그대로이다"}. 두 사람이 산 개수의 합과 그때 두 개수의 차의 최솟값을 한 쌍으로 묶어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `정가로 팔 때와 할인할 때 이익이 다르므로 묶음 하나에서 남는 돈과 묶음에 들지 않은 낱개 하나에서 남는 돈을 구분한다. 할인한 가격은 정가의 $100-${discount}=${100 - discount}$퍼센트이므로 $${price}\\times${100 - discount}\\div100=${price * (100 - discount)}\\div100=${reduced}$원이다.`,
      `정가로 한 개를 팔면 $${price}-${cost}=${gain}$원, 할인해서 팔면 $${reduced}-${cost}=${loss}$원의 이익이 난다. 음수인 이익은 그만큼의 손해를 뜻한다. 한 묶음의 이익은 $(${size}-1)\\times${gain}+${operand(loss)}=${size - 1}\\times${gain}+${operand(loss)}=${(size - 1) * gain}+${operand(loss)}=${bundle}$원이다.`,
      `각자 계산하면 낱개는 한 사람당 $0$개부터 $${size}-1=${size - 1}$개까지 남는다. 둘을 합쳐도 많아야 $2\\times${size - 1}=${bound}$개라서 함께 계산할 때 새 묶음은 많아야 하나 생긴다.`,
      `묶음이 하나 더 생겨야 총액이 줄어든다. ${cheaper ? `함께 계산할 때 더 싸므로 낱개를 합치면 $${size}$개 이상이다.` : `함께 계산해도 총액이 같으므로 낱개의 합은 $${size}$개 미만이다.`} 따라서 따로 계산한 두 사람의 낱개 수의 합은 ${list(remainders)} 중 하나이다.`,
      `따로 계산한 묶음 수의 합을 $x$로 놓는다. 개수의 합이 정해지면 둘로 최대한 고르게 나눈 뒤, 적은 쪽에서 많은 쪽으로 한 개씩 넘길 때마다 차는 $1+1=2$씩 커진다. 이 순서로 처음 조건에 맞는 짝을 찾으면 그 차가 가장 작다.`,
      ...work,
      `가능한 낱개 수를 모두 따졌고 각 합에서 최소인 차를 실제로 만들었다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `할인한 가격 $${reduced}$원과 원가를 비교하고 낱개당 이익 $${gain}$원과 묶음당 이익 $${bundle}$원을 구했다.`,
        `정가가 $${price}$원인 수첩을 할인하면 $${reduced}$원이 됨을 계산했다.`,
        `한 묶음을 전부 정가로 팔 때의 이익 $${size * gain}$원에서 한 개의 할인액 $${price - reduced}$원을 뺐다.`,
        `정가에서 할인할 금액을 원가 $${cost}$원의 $${discount}\\%$로 계산했다.`,
      ),
      mark(
        `함께 계산할 때 새 묶음이 ${cheaper ? "하나 생김" : "생기지 않음"}을 설명하고 낱개 수의 합을 ${list(remainders)}로 좁혀 이익 $${profit}$원에 맞는 묶음 수를 구했다.`,
        `두 손님이 따로 계산했을 때 한 묶음에 들지 않은 수첩이 많아야 $${bound}$개임을 밝혔다.`,
        `함께 계산한 이익 $${cheaper ? profit - (price - reduced) : profit}$원에서 시작하여 전체 묶음 수와 낱개 수를 구한 뒤 따로 계산할 때 묶음이 몇 개 풀려야 하는지 따졌다.`,
        `따로 계산한 낱개를 합쳐 $${cheaper ? size - 1 : size}$개인 경우도 총액 비교에 맞는다고 했다.`,
      ),
      mark(
        `합마다 차가 작은 순으로 배분의 가능성을 검사하고 ${answer}에서 최솟값이 실제로 가능함을 확인했다.`,
        `합이 $${i + j}$일 때 $(${i},${j})$${iGa(j)} 가능한 한 가지 배분임을 보였다.`,
        `각자 살 수 있는 개수에 따라 이익을 구한 뒤 이익의 합이 $${profit}$원이고 묶음 수의 변화가 맞는 짝을 개수의 합별로 모아 차를 비교했다.`,
        trap,
      ),
    ],
  };
}

export const purchases = advanced({
  id: "reasoning-m1-equations-purchases",
  section: "일차방정식의 활용(증가와 감소, 원가와 정가)",
  title: "두 손님의 수첩 영수증",
  insight:
    "두 영수증을 합쳤을 때의 가격 변화에서 따로 계산한 낱개의 합을 제한한다. 이익을 맞춘 뒤에도 가장 고른 배분이 할인 개수를 바꿀 수 있으므로 합마다 가능한 최소 차를 따로 확인한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [c, p, k, r, t, comparison] = read(
      content,
      figure,
      /^한 개의 원가가 \$([1-9]\d{2,3})\$원, 정가가 \$([1-9]\d{2,3})\$원인 수첩을 판다\. 한 번에 사는 수첩을 \$([3-5])\$개씩 묶어 각 묶음에서 한 개만 정가의 \$([1-9]\d?)\\%\$를 깎고 나머지는 모두 정가를 받는다\. 두 손님이 각각 수첩을 사서 따로 계산했을 때 가게의 총이익은 \$([1-9]\d{1,3})\$원이었다\. 두 사람이 함께 계산하면 총액은 (줄어든다|그대로이다)\. 두 사람이 산 개수의 합과 그때 두 개수의 차의 최솟값을 한 쌍으로 묶어 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const price = Number(p),
      size = Number(k),
      cost = Number(c),
      target = Number(t);
    const saving = (price * Number(r)) / 100;
    if (price <= cost || !Number.isInteger(saving))
      throw Error("수첩 가격을 확인해야 합니다.");
    // Build a receipt item by item, then match pairs by actual profit.
    // At the end of each group the profit is the minimum until the next
    // such endpoint. Positive growth there certifies a finite search.
    const receipts = new Map<number, number[]>();
    const amounts = [0];
    const best = new Map<number, number>();
    for (let count = 1; ; count++) {
      const amount =
        amounts[count - 1] + price - (count % size === 0 ? saving : 0);
      amounts.push(amount);
      const net = amount - cost * count;
      if (count === size && net <= 0)
        throw Error("한 묶음의 이익이 양수가 아닙니다.");
      if (count % size === 0 && net > target) break;
      if (net > target) continue;
      const bin = receipts.get(net) ?? [];
      bin.push(count);
      receipts.set(net, bin);
      for (const other of receipts.get(target - net) ?? []) {
        const combined = count + other;
        const together =
          combined * price - Math.floor(combined / size) * saving;
        if (together < amount + amounts[other] !== (comparison === "줄어든다"))
          continue;
        best.set(
          combined,
          Math.min(best.get(combined) ?? Infinity, count - other),
        );
      }
    }
    if (!best.size) throw Error("두 영수증의 이익과 총액이 맞지 않습니다.");
    return tuples([...best].sort(([a], [b]) => a - b));
  },
});
