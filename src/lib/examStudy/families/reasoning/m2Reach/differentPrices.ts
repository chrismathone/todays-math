import type { ReasoningCase } from "../types";
import { advanced, averages, mark, read } from "./common";

const sales = [
  [5, 1800, 2300, 800, "전체", 1900, "이익을 낸"],
  [7, 1800, 2200, 1200, "전체", 1700, "손해를 본"],
  [7, 1300, 1700, 900, "전체", 1200, "이익을 내지 못한"],
  [5, 2100, 2400, 1200, "전체", 2000, "손해를 보지 않은"],
  [6, 1100, 1800, 1000, "최고 제외", 1200, "이익을 낸"],
  [6, 1700, 2100, 1200, "최고 제외", 1600, "손해를 본"],
  [7, 1100, 1600, 900, "최고 제외", 1100, "이익을 내지 못한"],
  [7, 2000, 2500, 900, "최고 제외", 2000, "손해를 보지 않은"],
  [6, 1600, 2000, 1200, "최저 제외", 1600, "이익을 낸"],
  [7, 1500, 1900, 1100, "최저 제외", 1400, "손해를 본"],
  [6, 2200, 2700, 900, "최저 제외", 2300, "이익을 내지 못한"],
  [7, 2400, 2800, 1200, "최저 제외", 2400, "손해를 보지 않은"],
] as const;
const coverage = {
  전체: "전체",
  "최고 제외": "가장 비싸게 판 한 개를 제외한 나머지",
  "최저 제외": "가장 싸게 판 한 개를 제외한 나머지",
};
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function make([
  n,
  cost,
  price,
  cap,
  mode,
  mean,
  side,
]: (typeof sales)[number]): ReasoningCase {
  const first = Number(mode === "최고 제외"),
    end = n - Number(mode === "최저 제외");
  const size = end - first;
  const selected = (xs: number[]) => xs.slice(first, end);
  const margin = (price - cost) / 100,
    d = cap / 100,
    goal = ((price - mean) * size) / 100;
  const profitable = side === "이익을 낸" || side === "손해를 보지 않은";
  const breakEven = side === "손해를 보지 않은" || side === "이익을 내지 못한";
  // k counts members of the lower discount group, not always the items
  // asked about. Decide where the zero-profit item belongs.
  const split = margin - Number(profitable !== breakEven);
  const from = Math.max(0, n - (d - split)),
    to = Math.min(n, split + 1);
  const exclusion =
    mode === "전체"
      ? "모든 할인액을 더한다"
      : `판매 가격이 ${first ? "가장 높은" : "가장 낮은"} 물건은 할인액이 가장 ${first ? "작은" : "큰"} 물건이므로 ${first ? "맨 앞" : "맨 끝"}의 수를 빼고 더한다`;
  const steps = [
    `판매 가격이 서로 다르므로 평균만으로는 ${side} 물건의 개수를 바로 정할 수 없다. 정가가 모두 같으므로 할인액을 작은 순서대로 놓고, 각 개수에서 평균에 들어갈 할인액의 합을 비교한다.`,
    `할인액을 $100$원 단위로 나타낸 수를 $t$라 하면 $t$는 $0$부터 $${cap}\\div100=${d}$까지의 정수이다. 판매 가격은 $${price}-100t$원이다. 이익은 판매 가격에서 원가를 뺀 $${price}-100t-${cost}=${price - cost}-100t$원이다. $t=${price - cost}\\div100=${margin}$이면 이익은 $0$원이고, 그보다 작으면 이익을 내고 크면 손해를 본다.`,
    `원가에 판 경우는 구하는 개수에 ${breakEven ? "포함한다" : "넣지 않는다"}. 따라서 $t$가 $0$부터 $${split}$까지인 물건을 $k$개로 놓으면 나머지 $${n}-k$개는 $${split + 1}$부터 $${d}$까지의 값을 쓴다. 구하는 개수는 $${profitable ? "k" : `${n}-k`}$개이다.`,
    `같은 할인액을 두 번 쓸 수 없다. 작은 쪽은 $${split}+1=${split + 1}$가지, 큰 쪽은 $${d}-${split}=${d - split}$가지뿐이다. 따라서 $0\\le k\\le ${split + 1}$이고 $0\\le ${n}-k\\le ${d - split}$이므로 $${from}\\le k\\le ${to}$이다.`,
    `평균을 낼 때는 ${coverage[mode]} $${size}$개의 판매 가격을 쓴다. 판매 가격을 모두 더한 값은 정가를 $${size}$번 더한 값에서 할인액의 합을 뺀 값이다. 양변을 $${size}$로 나누면 평균 판매 가격은 정가에서 평균 할인액을 뺀 값이다. 따라서 평균 할인액은 $${price}-${mean}=${price - mean}$원이고 이때 쓰는 $t$의 합은 $${size}\\times${price - mean}\\div100=${goal}$이다. 작은 순으로 쓴 목록에서 ${exclusion}.`,
    `$k$를 정하면 두 무리에서 작은 수부터 차례로 골랐을 때 각 자리의 수가 가장 작다. 한 자리라도 더 줄이면 그 앞의 서로 다른 수들을 넣을 자리가 모자란다. 반대로 큰 수부터 차례로 고르면 각 자리가 가장 크다. 평균에 쓰는 자리가 정해져 있으므로 이 두 목록으로 합의 양 끝을 알 수 있다.`,
  ];
  const possible: number[] = [];
  for (let k = from; k <= to; k++) {
    const small = Array.from({ length: n }, (_, i) =>
      i < k ? i : split + 1 + i - k,
    );
    const large = Array.from({ length: n }, (_, i) =>
      i < k ? split - k + 1 + i : d - n + 1 + i,
    );
    const low = sum(selected(small)),
      high = sum(selected(large));
    if (low > goal || high < goal) {
      const over = low > goal,
        sample = over ? small : large;
      steps.push(
        `$k=${k}$이면 각 자리가 가장 ${over ? "작은" : "큰"} 목록은 $(${sample.join(",")})$이다. 이때도 합이 $${selected(sample).join("+")}=${over ? low : high}${over ? ">" : "<"}${goal}$이므로 ${over ? "너무 크다" : "너무 작다"}. 따라서 불가능하다.`,
      );
      continue;
    }
    const actual = [...small];
    if (end < n) actual[end] = large[end];
    let gap = goal - low;
    const rises: string[] = [];
    for (let i = end - 1; i >= first && gap; i--) {
      const rise = Math.min(gap, large[i] - actual[i]);
      if (rise) rises.push(`$${actual[i]}$을 $${actual[i] + rise}$로`);
      actual[i] += rise;
      gap -= rise;
    }
    if (gap || actual.some((v, i) => i > 0 && actual[i - 1] >= v))
      throw Error("서로 다른 할인액을 만들 수 없습니다.");
    const number = profitable ? k : n - k;
    const prices = selected(actual).map((v) => price - v * 100);
    steps.push(
      `$k=${k}$이면 각 자리의 수가 가장 작은 목록은 $(${small.join(",")})$이고 평균에 쓰는 합은 $${selected(small).join("+")}=${low}$이다. ${end < n ? `평균에서 빠지는 맨 끝 수는 $${large[end]}$로 둔다. ` : ""}${goal === low ? "이 합을 그대로 쓴다." : `합을 $${goal}-${low}=${goal - low}$만큼 늘리려면 각 무리의 범위 안에서 오른쪽부터 ${rises.join(", ")} 바꾸면 된다.`} 이렇게 얻은 $(${actual.join(",")})$에서는 $${selected(actual).join("+")}=${goal}$이다.`,
      `실제로 판매 가격은 차례로 $${actual.map((v) => price - 100 * v).join(",")}$원이다. 평균은 $(${prices.join("+")})\\div${size}=${sum(prices)}\\div${size}=${mean}$원이다. 원가 $${cost}$원과 각각 비교하면 ${side} 물건은 $${profitable ? k : `${n}-${k}=${number}`}$개이다.`,
    );
    possible.push(number);
  }
  const answer = possible
    .sort((a, b) => a - b)
    .map((v) => `$${v}$개`)
    .join(" 또는 ");
  return {
    parameters: { n, cost, price, cap, mode, mean, side },
    branch:
      mode === "전체"
        ? "전체의 평균"
        : mode === "최고 제외"
          ? "최고가 제외"
          : "최저가 제외",
    content: `원가가 $${cost}$원이고 정가가 $${price}$원인 같은 물건 $${n}$개를 팔았다. 할인액은 $0$원부터 $${cap}$원까지 $100$원 단위로 모두 다르게 정했다. ${coverage[mode]}의 평균 판매 가격은 $${mean}$원이다. 판매한 물건 전체에서 ${side} 물건의 개수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...steps,
      `허용되는 모든 $k$를 조사했고 남은 경우마다 실제 가격도 확인했다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `원가 판매의 할인액 $${price - cost}$원을 기준으로 $t\\le ${split}$인 쪽과 $t\\ge ${split + 1}$인 쪽을 구분하고 평균에 쓰는 합 $${goal}$을 구했다.`,
        `정가에서 평균 판매 가격을 빼 평균 할인액이 $${price - mean}$원임을 구했다.`,
        `할인액 대신 판매 가격 자체를 $${price - cap}$원부터 $${price}$원까지 나열하고 원가 $${cost}$원을 어느 쪽에 넣을지 구별했다.`,
        `원가와 같은 $${cost}$원에 판 물건을 ${side} 물건에 ${breakEven ? "넣지 않았다" : "포함했다"}.`,
      ),
      mark(
        `서로 다른 수의 개수로 $${from}\\le k\\le ${to}$를 얻고 해당 자리에 들어갈 합의 양 끝으로 $${goal}$을 만들지 못하는 경우를 배제했다.`,
        `작은 할인액에 해당하는 $${split + 1}$가지 값을 확인해 $k$의 상한을 정했다.`,
        `$0$부터 $${d}$까지 중 쓰지 않은 수를 골라 전체 합 $${(d * (d + 1)) / 2}$에서 뺀 다음 평균에서 제외할 항이 있는지도 반영해 경우를 분류했다.`,
        `할인액이 달라야 하는데도 큰 쪽에 모두 $${cap}$원씩 적용할 수 있다고 보았다.`,
      ),
      mark(
        `가능한 ${answer}에 대해 실제 판매 가격을 구성하고 $${size}$개의 평균이 $${mean}$원임을 각각 보였다.`,
        `${side} 물건이 $${possible[0]}$개인 가격 목록 하나를 실제로 제시했다.`,
        `합이 $${goal}$이 되도록 가장 큰 목록의 왼쪽부터 값을 줄이고 선택한 할인액들을 원가 판매 기준 $${margin}$과 비교했다.`,
        `합 $${goal}$이 양 끝 사이에 있다는 것만으로 서로 다른 $${n}$개의 가격이 실제로 존재한다고 단정했다.`,
      ),
    ],
  };
}

export const differentPrices = advanced({
  id: "reasoning-m2-reach-different-prices",
  section: averages,
  title: "서로 다른 가격에 팔린 물건",
  insight:
    "판매 개수를 구하려면 손익이 없는 가격의 소속과 평균에 들어가는 자리를 구별해야 한다. 서로 다른 가격의 합으로 불가능한 개수를 가려낸 뒤 남은 개수마다 실제 가격을 구성해야 한다.",
  cases: sales.map(make),
  solve(content, figure) {
    const [[cost, tag, count], [limit], [set, average], [wanted]] = read(
      content,
      figure,
      /원가가 \$([1-9]\d00)\$원이고 정가가 \$([1-9]\d00)\$원인 같은 물건 \$([3-9])\$개를 팔았다/,
      /할인액은 \$0\$원부터 \$([1-9]\d?00)\$원까지 \$100\$원 단위로 모두 다르게 정했다/,
      /(전체|가장 비싸게 판 한 개를 제외한 나머지|가장 싸게 판 한 개를 제외한 나머지)의 평균 판매 가격은 \$([1-9]\d00)\$원이다/,
      /판매한 물건 전체에서 (이익을 낸|손해를 본|이익을 내지 못한|손해를 보지 않은) 물건의 개수로 가능한 값을 모두 구하고 그 이유를 설명하시오/,
    );
    const top = Number(tag),
      floor = top - Number(limit),
      n = Number(count);
    if (floor <= 0 || Number(limit) > 1600 || Number(cost) >= top)
      throw Error("판매 가격의 범위를 확인하세요.");
    // Enumerate actual distinct selling prices in ascending order. There
    // is no split point, discount-sum test or extremal construction here.
    const hits = new Set<number>();
    function select(start: number, prices: number[]) {
      const needed = n - prices.length;
      if (needed) {
        for (let v = start; v <= top - 100 * (needed - 1); v += 100)
          select(v + 100, [...prices, v]);
        return;
      }
      const kept =
        set === "전체"
          ? prices
          : set.startsWith("가장 싸게")
            ? prices.slice(1)
            : prices.slice(0, -1);
      if (
        kept.reduce((total, v) => total + v, 0) !==
        Number(average) * kept.length
      )
        return;
      hits.add(
        prices.filter((v) =>
          wanted === "이익을 낸"
            ? v > Number(cost)
            : wanted === "손해를 본"
              ? v < Number(cost)
              : wanted === "이익을 내지 못한"
                ? v <= Number(cost)
                : v >= Number(cost),
        ).length,
      );
    }
    select(floor, []);
    if (!hits.size) throw Error("평균에 맞는 가격 목록이 없습니다.");
    return [...hits]
      .sort((a, b) => a - b)
      .map((n) => `$${n}$개`)
      .join(" 또는 ");
  },
});
