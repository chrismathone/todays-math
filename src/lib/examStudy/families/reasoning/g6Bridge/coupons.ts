import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";

type Receipt = [
  lowest: number,
  step: number,
  dearer: boolean,
  blueIsPrice: boolean,
  red: number,
  blue: number,
  record: "할인" | "결제" | "전체",
  value: number,
];
const receipts: Receipt[] = [
  [1000, 500, false, false, 10, 20, "할인", 1000],
  [1500, 500, true, false, 15, 10, "할인", 1050],
  [2000, 500, false, true, 20, 90, "할인", 1150],
  [2500, 1000, true, true, 30, 90, "할인", 3050],
  [3000, 500, false, false, 40, 60, "결제", 18900],
  [4000, 3000, true, false, 30, 60, "결제", 49500],
  [3500, 1000, false, true, 50, 75, "결제", 30750],
  [4500, 1500, true, true, 30, 40, "결제", 36000],
  [5000, 2000, false, false, 20, 40, "전체", 15],
  [7500, 1500, true, false, 15, 45, "전체", 19],
  [2500, 1000, false, true, 20, 60, "전체", 15],
  [2500, 500, true, true, 30, 85, "전체", 11],
];
const won = (v: number | string) => `$${v}$원`;
const threePrices = (red: number, first: number, second: number) =>
  `빨강 ${won(red)}, 파랑 ${won(first)}과 ${won(second)}`;
const ascending = (a: number, b: number) => a - b;

function sale([
  lowest,
  step,
  dearer,
  blueIsPrice,
  red,
  blue,
  record,
  value,
]: Receipt): ReasoningCase {
  const prices = range(0, 5).map((k) => lowest + k * step);
  const sum = prices.reduce((a, b) => a + b);
  const discount =
    record === "할인"
      ? value
      : record === "결제"
        ? sum - value
        : (sum * value) / 100;
  const redHigher = red > (blueIsPrice ? 100 - blue : blue);
  const ordinary = blueIsPrice ? 100 - blue : blue;
  const label = dearer ? "비싼" : "싼",
    opposite = dearer ? "싼" : "비싼";
  const sorted = dearer ? prices.slice().reverse() : prices;
  const base = sorted.map((price) => (price * ordinary) / 100);
  const change = sorted.map(
    (price) => (price * Math.abs(red - ordinary)) / 100,
  );
  const rule = blueIsPrice
    ? `파랑 할인권을 쓰면 정가의 $${blue}\\%$만 낸다`
    : `파랑 할인권은 정가의 $${blue}\\%$를 깎아 준다`;
  const observation =
    record === "할인"
      ? `깎은 금액의 합은 ${won(value)}이다`
      : record === "결제"
        ? `실제로 낸 돈은 모두 ${won(value)}이다`
        : `여섯 개의 정가 합에 대한 전체 할인율은 $${value}\\%$이다`;
  const units = [0, 1, 2, 3, 4, 5];
  const work: string[] = [];
  const valid: { coupon: number; one: number; two: number; check: string }[] =
    [];
  let impossible = "";
  // The first always gets a discount, the last never does. Compare
  // the amount if all three were blue with the cost of switching one.
  for (let i = 1; i <= 3; i++)
    for (let j = i + 1; j <= 4; j++) {
      const order = [0, i, j],
        allBlue = base[0] + base[i] + base[j];
      const diff = Math.abs(discount - allBlue);
      const direction = redHigher ? discount > allBlue : discount < allBlue;
      const at = order.find((v) => change[v] === diff);
      const items = order.map((n) => won(sorted[n])).join(", ");
      const blueSum = `${order.map((n) => base[n]).join("+")}=${allBlue}`;
      const calculation = `${Math.max(discount, allBlue)}-${Math.min(discount, allBlue)}=${diff}`;
      const start = `할인 대상이 ${items}이면 모두 파랑으로 계산한 할인액은 ${won(blueSum)}이다.`;
      if (!direction) {
        work.push(
          `${start} 이미 ${won(allBlue)}이 ${won(discount)}${allBlue === discount ? "과 같은데" : redHigher ? "보다 큰데" : "보다 작은데"} 빨강으로 바꾸면 더 ${redHigher ? "커지" : "작아지"}므로 맞지 않는다.`,
        );
        continue;
      }
      if (at === undefined) {
        work.push(
          `${start} ${won(calculation)}만큼 달라져야 하나 세 물건의 차액 ${order.map((n) => won(change[n])).join(", ")} 중에는 없다.`,
        );
        continue;
      }
      const switchText = `${start} ${won(calculation)}만큼 달라져야 하므로 ${won(sorted[at])} 물건에 빨강을 써야 한다.`;
      if (i === 3) {
        impossible = items;
        work.push(
          `${switchText} 그러나 ${won(sorted[3])}과 ${won(sorted[4])} 두 물건과 짝지을 수 있는 더 ${opposite} 물건이 할인 대상 밖에는 ${won(sorted[5])}짜리 하나뿐이다. 두 묶음을 만들 수 없으므로 제외한다.`,
        );
        continue;
      }
      const others = units.filter((n) => !order.includes(n));
      const paired = order
        .map((v, index) => `$(${sorted[v]}, ${sorted[others[index]]})$`)
        .join(", ");
      const coupon = sorted[at];
      const [one, two] = order
        .filter((n) => n !== at)
        .map((n) => sorted[n])
        .sort(ascending);
      work.push(switchText);
      valid.push({
        coupon,
        one,
        two,
        check: `빨강을 ${won(coupon)} 물건에 쓰는 경우, 파랑을 ${won(one)}, ${won(two)} 물건에 쓴다. 할인받는 물건의 정가를 먼저 써서 원 단위로 나타내면 세 묶음은 ${paired}이다. 모든 쌍에서 앞 물건이 더 ${dearer ? "비싸다" : "싸다"}. 할인액은 ${won(`${coupon}\\times${red}\\%+${one}\\times${ordinary}\\%+${two}\\times${ordinary}\\%=${(coupon * red) / 100}+${(one * ordinary) / 100}+${(two * ordinary) / 100}=${discount}`)}이다.`,
      });
    }
  valid.sort((a, b) => a.coupon - b.coupon || a.one - b.one || a.two - b.two);
  const answer = valid
    .map((v) => threePrices(v.coupon, v.one, v.two))
    .join(" 또는 ");
  const example = requireResults(valid)[0];
  return printed({
    parameters: { lowest, step, dearer, blueIsPrice, red, blue, record, value },
    branch: `${label} 물건의 할인액 ${redHigher ? "증가" : "감소"}`,
    content: `기념품 여섯 개를 정가가 싼 것부터 놓았다. 첫 물건은 ${won(lowest)}이고 다음 물건은 바로 앞 물건보다 늘 ${won(step)} 비싸다. 두 개씩 세 묶음을 만들고 빨강 할인권 한 장과 파랑 할인권 두 장을 묶음마다 한 장씩 썼다. 각 묶음에서 더 ${label} 물건에만 할인권이 적용된다.\n\n빨강 할인권은 정가의 $${red}\\%$를 깎아 주고, ${rule}. ${observation}. 할인권을 적용한 물건의 정가를 할인권 색깔별로 모아 가능한 경우를 모두 구하시오. 실제로 묶을 수 있는 까닭과 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `먼저 묶음을 정하면 같은 물건들이 할인받는 경우를 거듭 셀 수 있다. 각 묶음의 ${label} 물건 한 개씩, 곧 할인받는 세 물건을 먼저 고른 뒤 실제 짝을 찾는다.`,
      `${won(lowest)}부터 ${won(step)}씩 더하면 정가는 ${prices.map(won).join(", ")}이다. ${record === "할인" ? `할인권 세 장으로 깎은 금액을 더해 ${won(value)}이 되어야 한다.` : `정가의 합은 ${won(`${prices.join("+")}=${sum}`)}이다. ${record === "결제" ? `낸 돈을 빼면 전체 할인액은 ${won(`${sum}-${value}=${discount}`)}이다.` : `정가의 합이 기준량이므로 전체 할인액은 ${won(`${sum}\\times\\frac{${value}}{100}=${discount}`)}이다.`}`}`,
      `가장 ${label} 물건 ${won(sorted[0])}짜리는 어느 것과 짝지어도 할인받고, 가장 ${opposite} 물건 ${won(sorted[5])}짜리는 어느 묶음에서도 할인받지 못한다. 가운데 네 개 중 두 개를 더 고르는 방법은 첫 선택에 따라 $3+2+1=6$가지이다.`,
      `${blueIsPrice ? `파랑은 정가의 $${blue}\\%$만 내므로 할인율은 $100\\%-${blue}\\%=${ordinary}\\%$이다. ` : ""}세 물건에 모두 파랑을 쓴 것으로 먼저 계산한다. 한 장을 빨강으로 바꾸면 그 물건 정가의 $${Math.max(red, ordinary)}\\%-${Math.min(red, ordinary)}\\%=${Math.abs(red - ordinary)}\\%$만큼 할인액이 ${redHigher ? "늘어난다" : "줄어든다"}.`,
      `할인율 $${ordinary}\\%$는 정가를 $100$으로 볼 때 $${ordinary}$만큼 깎는다는 뜻이다. 정가에 $\\frac{${ordinary}}{100}$을 곱해 ${label} 순서로 다섯 물건의 파랑 할인액을 구하면 ${sorted
        .slice(0, 5)
        .map((v, i) => won(`${v}\\times${ordinary}\\%=${base[i]}`))
        .join(", ")}이다.`,
      `빨강으로 바꿀 때 달라지는 금액은 같은 순서로 ${sorted
        .slice(0, 5)
        .map((v, i) =>
          won(`${v}\\times${Math.abs(red - ordinary)}\\%=${change[i]}`),
        )
        .join(
          ", ",
        )}이다. 모두 다르므로 필요한 차액으로 빨강을 쓸 물건을 결정할 수 있다.`,
      ...work,
      ...valid.map((v) => v.check),
      `${record === "전체" ? `전체 할인율도 $${discount}\\div${sum}=${value}\\%$이다.` : record === "결제" ? `결제한 금액도 ${won(`${sum}-${discount}=${value}`)}이다.` : `어느 경우나 할인액은 기록된 ${won(discount)}과 같다.`} 여섯 가지를 모두 살폈으므로 가능한 경우는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `할인 대상에 반드시 드는 ${won(sorted[0])} 물건과 들 수 없는 ${won(sorted[5])} 물건을 구별해 후보를 여섯 가지로 좁힌다.`,
        partial: `가장 ${label} 물건 ${won(sorted[0])}짜리가 반드시 할인받는 이유를 보인다.`,
        alternative: `${won(sorted[0])} 물건의 짝을 다섯 가지로 잡고 남은 네 개를 두 쌍으로 나누는 세 가지를 조사해 실제 할인 대상만 찾는다.`,
        error: `두 물건 모두 할인받는다고 보아 ${won(sorted[5])} 물건까지 할인 대상에 넣는다.`,
      },
      {
        full: `전체 할인액 ${won(discount)}과 두 할인율 $${red}\\%$, $${ordinary}\\%$를 구하고 빨강으로 바꿀 때의 차액을 각 물건의 정가로 계산한다.`,
        partial: `파랑 할인율 $${ordinary}\\%$로 ${won(sorted[0])} 물건에서 깎는 ${won(base[0])}을 구한다.`,
        alternative: `세 물건 중 빨강으로 할인받는 하나를 먼저 정하고 ${won(discount)}에서 그 할인액을 빼 파랑 두 장으로 깎을 금액을 구한다.`,
        error: `파랑으로 깎는 비율을 $${100 - ordinary}\\%$로 잘못 읽어 내는 금액과 깎는 금액을 바꾼다.`,
      },
      {
        full: `할인액의 합은 맞지만 ${impossible}을 동시에 할인받을 수 없는 이유를 밝히고 ${answer}에 대한 실제 짝과 금액을 모두 확인한다.`,
        partial: `빨강 ${won(example.coupon)}, 파랑 ${won(example.one)}, ${won(example.two)}의 할인액을 확인하지만 실제 짝을 확인하지 않는다.`,
        alternative: `실제로 두 개씩 묶는 모든 방법에 대해 세 묶음 중 하나씩 빨강을 적용하여 ${won(discount)}에 맞는 할인 대상만 남기고 중복을 지운다.`,
        error: `할인액만 맞으면 된다고 여겨 짝이 부족한 ${impossible}까지 답으로 쓴다.`,
      },
    ],
  });
}

export const coupons: ReasoningFamily = {
  id: "reasoning-g6-bridge-coupons",
  grade: "초6",
  difficulty: "심화상",
  section: "1-4-6 백분율이 사용되는 경우",
  title: "두 개씩 묶은 기념품과 색이 다른 할인권",
  insight:
    "할인율별 차액으로 깎은 금액을 거꾸로 맞춘 뒤 각 물건에 실제로 더 싸거나 비싼 짝이 따로 있는지 확인해야 한다.",
  cases: receipts.map(sale),
  solve(content, figure) {
    const [first, increment, which, p, q, paid, record, value, unit, money] =
      readPrompt(
        content,
        /^기념품 여섯 개를 정가가 싼 것부터 놓았다\. 첫 물건은 \$([1-9]\d{0,4})\$원이고 다음 물건은 바로 앞 물건보다 늘 \$([1-9]\d{0,4})\$원 비싸다\. 두 개씩 세 묶음을 만들고 빨강 할인권 한 장과 파랑 할인권 두 장을 묶음마다 한 장씩 썼다\. 각 묶음에서 더 (싼|비싼) 물건에만 할인권이 적용된다\.\n\n빨강 할인권은 정가의 \$([1-9]\d?)\\%\$를 깎아 주고, 파랑 할인권(?:은 정가의 \$([1-9]\d?)\\%\$를 깎아 준다|을 쓰면 정가의 \$([1-9]\d?)\\%\$만 낸다)\. (깎은 금액의 합은|실제로 낸 돈은 모두|여섯 개의 정가 합에 대한 전체 할인율은) \$([1-9]\d{0,6})(\\%)?\$(원)?이다\. 할인권을 적용한 물건의 정가를 할인권 색깔별로 모아 가능한 경우를 모두 구하시오\. 실제로 묶을 수 있는 까닭과 다른 경우가 없는 이유를 설명하시오\.$/,
        figure,
      );
    const rate = record.startsWith("여섯");
    if (rate ? !unit || !!money || +value >= 100 : !!unit || !money)
      throw Error("금액 또는 할인율의 단위를 확인하세요.");
    const cards = [+p, q ? +q : 100 - +paid];
    const goods = Array.from({ length: 6 }, (_, i) => +first + i * +increment);
    const total = goods.reduce((x, y) => x + y);
    // Pair the goods first; try a red coupon in every actual pair.
    const solutions = new Map<string, number[]>();
    function arrange(rest: number[], discounted: number[]) {
      if (rest.length) {
        for (let i = 1; i < rest.length; i++) {
          const item = which === "싼" ? rest[0] : rest[i];
          arrange(
            rest.filter((_, j) => j !== 0 && j !== i),
            [...discounted, item],
          );
        }
        return;
      }
      for (let i = 0; i < 3; i++) {
        const special = discounted[i];
        const blues = discounted
          .filter((_, j) => j !== i)
          .sort((a, b) => a - b);
        const saving = special * cards[0] + (blues[0] + blues[1]) * cards[1];
        const expected = rate
          ? total * +value
          : record.startsWith("깎은")
            ? +value * 100
            : (total - +value) * 100;
        if (saving === expected) {
          const row = [special, ...blues];
          solutions.set(row.join(","), row);
        }
      }
    }
    arrange(goods, []);
    return requireResults([...solutions.values()])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
      .map(([red, x, y]) => threePrices(red, x, y))
      .join(" 또는 ");
  },
};
