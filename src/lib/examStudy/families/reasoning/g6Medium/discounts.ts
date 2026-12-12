import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Sale = [price: number, first: number, second: number, single: number];

function sale(
  reverse: boolean,
  [price, first, second, single]: Sale,
): ReasoningCase {
  const saved = (price * first) / 100;
  const reduced = price - saved;
  const extra = (reduced * second) / 100;
  const sun = reduced - extra;
  const once = (price * single) / 100;
  const moon = price - once;
  const over = (price * second) / 100;
  const difference = Math.abs(sun - moon);
  const verdict =
    sun < moon ? "근거는 틀렸지만 결론은 맞다." : "근거와 결론이 모두 틀렸다.";
  const answer = `해님 문구점은 $${sun}$원, 달님 문구점은 $${moon}$원이다. ${verdict}`;
  const cheaper = sun < moon ? "해님" : "달님";
  const basis = reverse ? "첫 할인 뒤 가격" : "정가";
  const amount = reverse ? reduced : price;
  const outcome =
    sun < moon
      ? "결론만 맞음"
      : sun === moon
        ? "두 가격이 같음"
        : "한 번 할인한 쪽의 가격이 더 낮음";
  return {
    parameters: { amount, basis, first, second, single },
    branch: `${reverse ? "정가를 복원하면" : "정가부터 계산하면"} ${outcome}`,
    content: `두 문구점에서 정가가 같은 필통을 판다. 해님 문구점은 정가에서 $${first}\\%$를 할인한 뒤 그 가격에서 다시 $${second}\\%$를 할인한다. ${reverse ? "첫 할인 뒤 가격은" : "정가는"} $${amount}$원이다. 달님 문구점은 정가에서 $${single}\\%$를 한 번 할인한다.\n\n민서는 “해님 문구점의 할인율은 두 할인율을 더한 값이므로 해님 문구점이 더 싸다.”라고 했다. 두 곳에서 각각 내는 돈을 구하고, 민서가 든 근거와 내린 결론이 각각 옳은지 이유를 설명하시오.`,
    answer,
    steps: [
      `할인율은 깎아 주는 금액이 할인하기 전 가격에서 차지하는 비율이다. 해님 문구점에서 두 번째로 할인할 때는 이미 한 번 값이 내려갔으므로 두 할인율의 기준이 다르다.`,
      ...(reverse
        ? [
            `첫 할인을 거치면 정가의 $100\\%-${first}\\%=${100 - first}\\%$가 남는다. 이 금액이 $${amount}$원이므로 정가의 $1\\%$는 $${amount}\\div${100 - first}=${price / 100}$원이다. 따라서 정가는 $${price / 100}\\times100=${price}$원이다.`,
          ]
        : []),
      `$${first}\\%$는 $${first}\\div100=${first / 100}$이다. 처음에 $${price}\\times${first / 100}=${saved}$원을 깎으면 가격은 $${price}-${saved}=${reduced}$원이 된다.`,
      `두 번째 할인율은 $${second}\\div100=${second / 100}$이므로 이번에는 $${reduced}\\times${second / 100}=${extra}$원을 깎는다. 해님 문구점에서 내는 돈은 $${reduced}-${extra}=${sun}$원이다.`,
      `두 할인율을 더한 $${first}\\%+${second}\\%=${first + second}\\%$는 $${single}\\%$보다 크다. 그러나 이렇게 더하면 두 번째에도 정가를 기준으로 하여 $${price}\\times${second / 100}=${over}$원을 깎은 셈이다. 실제보다 $${over}-${extra}=${over - extra}$원을 더 깎아 계산했으므로 이 근거는 옳지 않다.`,
      `달님 문구점은 정가의 $${single}\\%$를 깎는다. $${single}\\div100=${single / 100}$이므로 깎는 금액은 $${price}\\times${single / 100}=${once}$원이고, 내는 돈은 $${price}-${once}=${moon}$원이다.`,
      `해님 문구점에서 깎은 금액의 합은 $${saved}+${extra}=${saved + extra}$원이다. 낸 돈을 다시 더하면 해님 문구점은 $${saved + extra}+${sun}=${price}$원, 달님 문구점은 $${once}+${moon}=${price}$원으로 두 곳 모두 정가와 같다.`,
      difference
        ? `두 가격의 차는 $${Math.max(sun, moon)}-${Math.min(sun, moon)}=${difference}$원이고 ${cheaper} 문구점이 더 싸다.`
        : `두 곳에서 내는 돈이 $${sun}$원으로 같으므로 해님 문구점이 더 싸다는 말은 틀렸다.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `${reverse ? `정가 $${price}$원을 거꾸로 구하고 ` : ""}첫 할인 뒤 가격 $${reduced}$원을 기준으로 두 번째 할인액 $${extra}$원을 구한다.`,
        reverse
          ? `주어진 $${amount}$원이 정가의 $${100 - first}\\%$에 해당함을 밝힌다.`
          : `첫 할인액 $${saved}$원을 옳게 구한다.`,
        reverse
          ? `$${amount}$원을 $${100 - first}$등분한 것 중 $${first}$몫이 첫 할인액임을 이용해 정가를 구하고, $${amount}$원의 $${100 - second}\\%$를 구한다.`
          : `정가의 $${100 - first}\\%$가 남고 그중 $${100 - second}\\%$를 낸다고 보아 두 비율을 정가에 차례로 곱한다.`,
        `두 번째에도 $${price}$원을 기준으로 $${over}$원을 깎는다.`,
      ),
      mark(
        `두 할인율을 더하면 두 번째 할인액이 $${over - extra}$원만큼 커지는 까닭을 서로 다른 두 기준량으로 설명한다.`,
        `두 번째 할인의 기준량이 정가와 다름을 지적한다.`,
        `실제로 깎은 $${saved + extra}$원이 정가의 몇 퍼센트인지 구해 두 할인율의 합 $${first + second}\\%$와 다름을 보인다.`,
        `두 할인율을 더한 $${first + second}\\%$가 $${single}\\%$보다 크다는 사실만으로 판단한다.`,
      ),
      mark(
        `달님 문구점의 할인액 $${once}$원을 구하고 ${difference ? `${cheaper} 문구점이 $${difference}$원 더 싼지` : "두 곳의 가격이 같은지"} 확인해 근거와 결론을 따로 판단한다.`,
        `달님 문구점에서 내는 $${moon}$원을 구하지만 실제 가격으로 결론을 확인하지 않는다.`,
        `정가가 같으므로 해님 문구점에서 깎는 $${saved + extra}$원과 달님 문구점에서 깎는 $${once}$원을 직접 비교한다.`,
        sun < moon
          ? "할인율을 더하면 안 된다는 이유만으로 실제 가격에 대한 결론도 틀렸다고 한다."
          : sun === moon
            ? "할인 횟수가 많다는 이유로 같은 가격인데도 해님 문구점이 더 싸다고 한다."
            : "두 할인율의 합만 믿고 실제로 더 싼 달님 문구점을 놓친다.",
      ),
    ],
  };
}

// Alternate the information given as well as the outcome of the comparison.
const offers: [basis: "정가" | "첫 할인 뒤 가격", ...Sale][] = [
  ["정가", 10000, 20, 10, 27],
  ["첫 할인 뒤 가격", 26000, 15, 40, 49],
  ["정가", 20000, 10, 30, 38],
  ["첫 할인 뒤 가격", 24000, 30, 15, 39],
  ["정가", 21000, 40, 5, 43],
  ["첫 할인 뒤 가격", 27000, 50, 10, 56],
  ["정가", 12000, 25, 20, 39],
  ["첫 할인 뒤 가격", 28000, 20, 35, 48],
  ["정가", 32000, 15, 25, 38],
  ["첫 할인 뒤 가격", 16000, 10, 35, 40],
  ["정가", 30000, 30, 20, 44],
  ["첫 할인 뒤 가격", 14000, 30, 25, 51],
  ["정가", 18000, 15, 20, 31],
  ["첫 할인 뒤 가격", 25000, 30, 40, 58],
  ["정가", 36000, 20, 24, 41],
  ["첫 할인 뒤 가격", 15000, 18, 25, 37],
  ["정가", 22000, 25, 12, 34],
  ["첫 할인 뒤 가격", 40000, 35, 15, 46],
];

export const discountsFamily = sixth({
  id: "reasoning-g6-discounts",
  section: "1-4-6 백분율이 사용되는 경우",
  title: "두 번 깎은 가격과 한 번 깎은 가격",
  insight:
    "연달아 깎을 때 두 번째 할인율의 기준량이 바뀐다는 사실을 이용하여 더하기가 잘못된 이유와 실제로 어느 쪽이 싼지 따로 판단한다.",
  cases: offers.map(([basis, ...row]) =>
    sale(basis === "첫 할인 뒤 가격", row),
  ),
  solve(content, figure) {
    const [first, second, basis, given, single] = readPrompt(
      content,
      /^두 문구점에서 정가가 같은 필통을 판다\. 해님 문구점은 정가에서 \$([1-9]\d?)\\%\$를 할인한 뒤 그 가격에서 다시 \$([1-9]\d?)\\%\$를 할인한다\. (첫 할인 뒤 가격은|정가는) \$([1-9]\d{3,4})\$원이다\. 달님 문구점은 정가에서 \$([1-9]\d?)\\%\$를 한 번 할인한다\.\n\n민서는 “해님 문구점의 할인율은 두 할인율을 더한 값이므로 해님 문구점이 더 싸다\.”라고 했다\. 두 곳에서 각각 내는 돈을 구하고, 민서가 든 근거와 내린 결론이 각각 옳은지 이유를 설명하시오\.$/,
      figure,
    );
    const [a, b, c, amount] = [first, second, single, given].map(Number);
    const price = basis === "정가는" ? amount : (amount * 100) / (100 - a);
    if (!Number.isInteger(price))
      throw Error("정가가 원 단위로 정해지지 않습니다.");
    // Compare how much of a reference 10,000 won survives each offer.
    const sun = (100 - a) * (100 - b);
    const moon = 100 * (100 - c);
    if ((price * sun) % 10000 || (price * moon) % 10000)
      throw Error("원 단위로 계산할 수 없습니다.");
    const prices = `해님 문구점은 $${(price * sun) / 10000}$원, 달님 문구점은 $${(price * moon) / 10000}$원이다.`;
    return (
      prices +
      (sun < moon
        ? " 근거는 틀렸지만 결론은 맞다."
        : " 근거와 결론이 모두 틀렸다.")
    );
  },
});
