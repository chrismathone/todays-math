import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { prices } from "../m2Systems/common";
import { readGivens } from "../m2Phase2Written/readGivens";

function printed(
  a: number,
  b: number,
  paid: number,
  returned: number,
  bought: number,
  delta: number,
) {
  return `가 상품과 나 상품의 낱개 가격은 구매할 때와 반품할 때가 같다. 가 상품 $${a}$개와 나 상품 $${b}$개를 함께 사고 $${paid}$원을 냈다. 나중에 가 상품 $${returned}$개를 반품하고 나 상품 $${bought}$개를 더 샀다. 두 금액의 차이만 정산하여 $${Math.abs(delta)}$원을 ${delta > 0 ? "더 냈다" : "돌려받았다"}. 가 상품과 나 상품의 낱개 가격을 각각 구하고, 두 거래를 합쳐 실제로 지출한 금액도 구하시오.`;
}

const result = (x: number, y: number, net: number) =>
  `가 상품 한 개는 $${x}$원, 나 상품 한 개는 $${y}$원이고 두 거래를 합쳐 $${net}$원을 지출했다.`;

function make(
  a: number,
  b: number,
  returned: number,
  bought: number,
  x: number,
  y: number,
) {
  const paid = a * x + b * y;
  const delta = bought * y - returned * x;
  const net = paid + delta;
  const k = returned * b + a * bought;
  const answer = result(x, y, net);
  return {
    parameters: { a, b, paid, returned, bought, delta },
    branch: delta > 0 ? "추가 결제" : "차액 환불",
    content: printed(a, b, paid, returned, bought, delta),
    ...response(
      answer,
      mark(
        `가 상품과 나 상품 한 개의 가격을 각각 $x$원, $y$원이라 하면 처음에 낸 돈은 $${a}x+${b}y=${paid}$이다. 반품으로 $${returned}x$원을 돌려받고 추가 구매에는 $${bought}y$원이 든다. 낸 돈의 변화는 추가 구매 금액에서 반품 금액을 뺀 값이다. ${delta > 0 ? "더 낸 경우이므로 우변은 양수이다." : "돌려받은 경우이므로 우변은 음수이다."} 따라서 $${bought}y-${returned}x=${delta}$이다.`,
        "처음 낸 돈에 대한 식을 세우고 반품과 추가 구매 중 어느 것이 지출을 줄이는지 구별했다.",
        "실제로 가진 상품의 수와 정산까지 낸 금액을 먼저 구해 둘째 식을 세워도 된다.",
        "반품값과 추가 구매값을 더했다.",
      ),
      "두 기록에서 가 상품과 나 상품의 낱개 가격은 같으므로 같은 미지수로 연립할 수 있다.",
      mark(
        `처음에 낸 돈의 식에 $${returned}$을 곱하고 정산 식에 $${a}$를 곱한 뒤 두 식을 더하면 $x$항이 없어져 $${k}y=${returned * paid + a * delta}$이다. 따라서 $y=${y}$이다. 처음 식에 넣으면 $${a}x=${paid}-${b}\\times${y}=${a * x}$이므로 $x=${x}$이다.`,
        "두 식에서 한 미지수의 항이 없어지도록 알맞은 배수를 만들었다.",
        "처음 식의 한 미지수를 정리하여 정산 식에 넣어도 된다.",
        "정산 식을 몇 배 할 때 우변에는 같은 수를 곱하지 않았다.",
      ),
      "정산까지 낸 돈은 최종적으로 가진 상품을 각각 낱개 가격에 산 값과 같다.",
      mark(
        `정산 뒤 가진 상품은 가 상품 $${a - returned}$개, 나 상품 $${b + bought}$개이다. 값은 $${a - returned}\\times${x}+${b + bought}\\times${y}=${net}$원이다. 이 값과 처음 낸 돈의 차는 $${net}-${paid}=${delta}$원이므로 ${delta > 0 ? "더 낸" : "돌려받은"} 금액과 맞는다. ${answer}`,
        "정산 뒤 각 상품의 개수나 실제 지출 금액을 구했다.",
        "처음 낸 돈에 지출 변화량을 더해 최종 지출을 구하고 남은 상품의 값과 대조해도 된다.",
        "반품하고 나서도 처음 산 가 상품의 수를 그대로 사용했다.",
      ),
    ),
  };
}

export const exchangeReceipt = written({
  id: "reasoning-m2-lower-exchange-receipt",
  grade: "중2",
  section: prices,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "반품과 추가 구매의 차액으로 낱개 가격 찾기",
  insight:
    "반품과 추가 구매를 서로 반대 방향의 지출 변화로 나타낸다. 원래 영수증과 함께 사용하고 정산 뒤 가진 상품의 값으로 확인한다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(5, 3, 2, 4, 700, 500),
    make(6, 4, 3, 2, 800, 500),
    make(4, 5, 1, 3, 900, 650),
    make(7, 2, 4, 3, 600, 550),
    make(8, 3, 3, 5, 500, 750),
    make(5, 7, 3, 2, 850, 600),
    make(6, 5, 2, 3, 550, 800),
    make(7, 4, 3, 2, 950, 700),
  ],
  inspect(content) {
    const refund = content.includes("돌려받았다.");
    const [a, b, paid, r, s, cash] = readGivens(
      content,
      (a, b, paid, r, s, cash) =>
        printed(a, b, paid, r, s, refund ? -cash : cash),
    );
    const delta = refund ? -cash : cash;
    requireCondition(a > r && [r, b, s, cash, paid].every((v) => v > 0));
    const net = paid + delta;
    // Reconstruct the two baskets and eliminate their final quantity of B.
    const d = a * (b + s) - b * (a - r);
    const x = ((b + s) * paid - b * net) / d;
    const y = (a * net - (a - r) * paid) / d;
    requireCondition([x, y].every((v) => Number.isInteger(v) && v > 0));
    return proof(
      result(x, y, net),
      [`$${a}x+${b}y=${paid}$`, `$${s}y-${r}x=${delta}$`],
      [`$y=${y}$`, `$${a}x=${paid}-${b}\\times${y}=${a * x}$`],
      [`$${a - r}\\times${x}+${b + s}\\times${y}=${net}$`],
    );
  },
});
