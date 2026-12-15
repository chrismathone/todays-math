import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const price = "일차방정식의 활용(증가와 감소, 원가와 정가)";
const motion = "일차방정식의 활용(거리, 속력, 시간)";

export const DECEMBER_15_PRICE_AND_MOTION_CONSTRUCTIONS = [
  construction({
    key: "infer-profit-when-the-cost-markup-and-sale-discount-have-different-bases",
    title: "원가 인상 뒤 정가 기준과 할인 기준을 구분해 이익 계산",
    grade: "중1",
    section: price,
    difficulty: "심화상",
    basis:
      "이익을 붙이는 기준이 되는 두 원가를 구별하고, 새 정가에 적용한 할인과 새 원가를 모두 반영한다.",
    stem: tex`어떤 물건의 처음 정가는 당시 원가에 원가의 $30\%$를 이익으로 붙인 금액이었다. 원가가 처음보다 $25\%$ 오르자 새 원가에 새 원가의 $20\%$를 이익으로 붙여 정가를 다시 정했다. 새 정가는 처음 정가보다 $4000$원 높았다. 새 정가에서 $10\%$ 할인하여 팔았을 때 실제 이익은 몇 원인가?`,
    answer: 2000,
    distractors: [1000, 2500, 3000, 5000],
    solution: tex`처음 원가를 $x$원이라 하면 처음 정가는 $1.3x$원이다. 새 원가는 $1.25x$원이고 새 정가는 $1.25x\cdot1.2=1.5x$원이다. 정가가 $4000$원 올랐으므로 $1.5x-1.3x=4000$에서 $x=20000$이다. 새 정가는 $30000$원이라 할인하여 받은 금액은 $27000$원이다. 새 원가 $25000$원을 빼면 이익은 $2000$원이다.`,
    solve(stem) {
      const [firstMargin, increase, nextMargin, gap, discount] = readNumbers(
        stem,
        /\$(\d+)\\%\$를 이익.*\$(\d+)\\%\$ 오르자.*\$(\d+)\\%\$를 이익.*\$(\d+)\$원 높았다.*\$(\d+)\\%\$ 할인/,
      );
      const originalMultiplier = (100 + firstMargin) * 100;
      const revisedMultiplier = (100 + increase) * (100 + nextMargin);
      if (revisedMultiplier <= originalMultiplier) return NaN;
      const originalCost =
        (gap * 10000) / (revisedMultiplier - originalMultiplier);
      const newCost = (originalCost * (100 + increase)) / 100;
      return (
        (newCost * ((100 + nextMargin) * (100 - discount) - 10000)) / 10000
      );
    },
  }),
  construction({
    key: "reconstruct-returned-sales-from-two-refunds-and-unrefunded-shipping",
    title: "손님과 공급업체의 환불 금액을 모두 반영해 반품 수 구하기",
    grade: "중1",
    section: price,
    difficulty: "심화상",
    basis:
      "반품한 상품은 손님에게 판 값을 돌려주고 공급업체에서는 원가 일부를 돌려받으므로 정상 판매와 손익이 다르다.",
    stem: "원가가 개당 $8500$원인 상품 $16$개를 개당 정가 $14000$원에 모두 판매했다. 처음에 보낸 상품마다 배송비 $500$원이 들었고 이 비용은 돌려받지 못한다. 나중에 반품한 손님에게는 정가 전액을 돌려주었다. 반품 상품을 공급업체에 돌려주자 공급업체는 한 개마다 원가에서 $1500$원을 뺀 금액을 돌려주었다. 최종 이익이 $52000$원이라면 반품 상품은 몇 개인가?",
    answer: 4,
    distractors: [3, 5, 8, 12],
    solution:
      "반품하지 않은 상품 한 개의 이익은 $14000-8500-500=5000$원이다. 반품한 상품은 받은 판매액을 모두 돌려주고 원가 중 $1500$원과 배송비 $500$원을 돌려받지 못하므로 한 개당 $2000$원 손해이다. 반품이 $x$개라 하면 $5000(16-x)-2000x=52000$이다. $80000-7000x=52000$에서 $x=4$이다.",
    solve(stem) {
      const [cost, count, price, shipping, withheld, profit] = readNumbers(
        stem,
        /개당 \$(\d+)\$원인 상품 \$(\d+)\$개를 개당 정가 \$(\d+)\$원.*배송비 \$(\d+)\$원.*원가에서 \$(\d+)\$원을 뺀.*이익이 \$(\d+)\$원/,
      );
      const quantities = [];
      for (let returned = 0; returned <= count; returned++) {
        const revenue =
          count * price - returned * price + returned * (cost - withheld);
        const expenses = count * (cost + shipping);
        if (revenue - expenses === profit) quantities.push(returned);
      }
      return quantities.length === 1 ? quantities[0] : NaN;
    },
  }),
  construction({
    key: "infer-bridge-length-when-a-train-slows-at-the-midpoint",
    title: "열차 앞이 중간에 도달할 때 감속하고 열차 뒤가 지나가는 다리",
    grade: "중1",
    section: motion,
    difficulty: "심화상",
    basis:
      "속력이 바뀌는 시점에는 열차 앞을 기준으로 하고, 다리를 모두 벗어날 때에는 열차 자체의 길이를 거리에 더한다.",
    stem: tex`길이가 $120\,\mathrm{m}$인 열차의 앞부분이 다리 입구에 닿을 때부터 시간을 쟀다. 열차 앞부분이 다리의 중간 지점에 닿을 때까지 초속 $12\,\mathrm{m}$로 달리고, 그 뒤에는 초속 $8\,\mathrm{m}$로 달렸다. 다리의 반대편 끝을 열차 뒷부분까지 완전히 통과하는 데 처음부터 $45$초가 걸렸다. 다리의 길이는 몇 $\mathrm{m}$인가?`,
    answer: 288,
    distractors: [240, 300, 360, 432],
    solution: tex`다리 길이를 $x\,\mathrm{m}$라 하자. 속력을 바꾸기 전 열차 앞부분은 $x/2$만큼 움직인다. 속력을 바꾼 뒤에는 나머지 반쪽 $x/2$와 열차 길이 $120$만큼을 더 움직여야 열차 뒷부분이 다리를 벗어난다. 따라서 $x/24+(x/2+120)/8=45$이다. $5x/48+15=45$에서 $x=288$이다.`,
    solve(stem) {
      const [train, high, low, seconds] = readNumbers(
        stem,
        /길이가 \$(\d+)\\,\\mathrm\{m\}\$.*초속 \$(\d+)\\,\\mathrm\{m\}\$.*초속 \$(\d+)\\,\\mathrm\{m\}\$.*처음부터 \$(\d+)\$초/,
      );
      const fastTime = (seconds * low - train) / (high + low);
      return fastTime > 0 ? 2 * high * fastTime : NaN;
    },
  }),
  construction({
    key: "separate-walking-and-being-carried-on-a-moving-walkway",
    title: "무빙워크에서 걷지 않는 시간에도 이동하는 거리 구하기",
    grade: "중1",
    section: motion,
    difficulty: "심화상",
    basis:
      "같은 도착 시간 안에서 걷는 동안의 지면 기준 속력과 서 있는 동안의 속력을 구별한다.",
    stem: tex`출발과 도착 지점 사이가 각각 $180\,\mathrm{m}$인 무빙워크와 옆 통로가 있다. 두 사람은 동시에 출발해 동시에 도착했다. 나는 옆 통로에서 내내 초속 $1.5\,\mathrm{m}$로 걸었다. 가가 탄 무빙워크는 도착 쪽으로 초속 $0.8\,\mathrm{m}$로 움직인다. 가는 걷는 동안에는 무빙워크에 대해 도착 쪽으로 초속 $1.2\,\mathrm{m}$로 걸었고, 나머지 시간에는 무빙워크 위에 가만히 서 있었다. 가가 서 있는 동안 이동한 거리는 몇 $\mathrm{m}$인가?`,
    answer: 40,
    distractors: [30, 48, 50, 60],
    solution: tex`나의 이동 시간은 $180/1.5=120$초이다. 가가 걸을 때의 바닥에 대한 속력은 초속 $0.8+1.2=2\,\mathrm{m}$이고, 서 있을 때에도 초속 $0.8\,\mathrm{m}$로 이동한다. 서 있던 시간을 $t$초라 하면 $2(120-t)+0.8t=180$이다. $1.2t=60$에서 $t=50$이고, 서 있는 동안 이동한 거리는 $0.8\cdot50=40\,\mathrm{m}$이다.`,
    solve(stem) {
      const raw =
        /각각 \$(\d+)\\,\\mathrm\{m\}\$.*초속 \$(\d+\.\d+)\\,\\mathrm\{m\}\$.*초속 \$(\d+\.\d+)\\,\\mathrm\{m\}\$.*초속 \$(\d+\.\d+)\\,\\mathrm\{m\}\$/.exec(
          stem,
        );
      if (!raw) return NaN;
      const [distance, floorSpeed, beltSpeed, walkingSpeed] = raw
        .slice(1)
        .map(Number);
      const time = distance / floorSpeed;
      const walked = distance - time * beltSpeed;
      const walkingTime = walked / walkingSpeed;
      return Math.round(beltSpeed * (time - walkingTime) * 1e9) / 1e9;
    },
  }),
];
