import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "일차부등식의 활용(수, 평균, 정가)";
const tex = String.raw;
const kg = tex`\,\mathrm{kg}`;

export const M2_MEAN_PRICE_INEQUALITY_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "added-boxes-mean-window",
    title: "상자 수에 따라 달라지는 평균 무게의 범위",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "추가하는 개수를 미지수로 놓아 무게 합과 자료의 수가 함께 바뀌는 평균을 쓰고, 등록 기준의 두 경계를 구별한다.",
    make(rng) {
      const ownCount = intBetween(rng, 12, 19);
      const ownMean = intBetween(rng, 5, 9);
      const low = ownMean + 3;
      const high = ownMean + 5;
      const newWeight = high + intBetween(rng, 4, 6);
      const stock = 30;
      const firstNumerator = ownCount * (low - ownMean);
      const firstDenominator = newWeight - low;
      const lastNumerator = ownCount * (high - ownMean);
      const lastDenominator = newWeight - high;
      const first = Math.ceil(firstNumerator / firstDenominator);
      const last = Math.ceil(lastNumerator / lastDenominator) - 1;
      const answer = last - first + 1;
      return {
        parameters: { ownCount, ownMean, newWeight, stock, low, high },
        stem: tex`창고에서 상자 $${ownCount}$개를 골랐더니 상자 한 개당 평균 무게가 $${ownMean}${kg}$이었다. 남은 상자 $${stock}$개는 각각 $${newWeight}${kg}$으로 무게가 모두 같다. 남은 상자 중 한 개 이상을 처음 고른 묶음에 더 넣으려 한다. 상자 한 개당 평균 무게가 $${low}${kg}$ 이상 $${high}${kg}$ 미만인 묶음만 등록할 수 있다. 등록할 수 있도록 더 넣는 상자 수는 몇 가지인가?`,
        answer,
        distractors: [answer - 1, answer + 1, last, last + 1],
        solution: tex`더 넣는 상자 수를 $x$라 하면 $x$는 $1$ 이상 $${stock}$ 이하인 정수이다. 처음 고른 상자의 무게 합은 $${ownCount}\times${ownMean}=${ownCount * ownMean}\,\mathrm{kg}$이다. 더 넣은 뒤에는 무게 합이 $(${ownCount * ownMean}+${newWeight}x)\,\mathrm{kg}$이고, 상자 수는 $${ownCount}+x$이므로 평균은 $\dfrac{${ownCount * ownMean}+${newWeight}x}{${ownCount}+x}\,\mathrm{kg}$이다.

상자 수 $${ownCount}+x$는 양수이다. 평균이 $${low}${kg}$ 이상이 되려면 $${ownCount * ownMean}+${newWeight}x\geq ${low}(${ownCount}+x)$이어야 한다. 정리하면 $${firstDenominator}x\geq ${firstNumerator}$이다. 평균이 $${high}${kg}$ 미만이 되려면 $${ownCount * ownMean}+${newWeight}x<${high}(${ownCount}+x)$이어야 하므로 $${lastDenominator}x<${lastNumerator}$이다.

두 부등식에서 $x\geq\dfrac{${firstNumerator}}{${firstDenominator}}$이고 $x<\dfrac{${lastNumerator}}{${lastDenominator}}$이다. 첫 경계에서는 등호를 허용하고 둘째 경계에서는 허용하지 않으므로, 최소 정수는 $${first}$이고 최대 정수는 $${last}$이다. 두 조건과 상자 수의 제한을 모두 만족하는 정수는 $${first}$부터 $${last}$까지이므로 $${last}-${first}+1=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [count, mean, stock, weight, low, high] = readNumbers(
        stem,
        /상자 \$(\d+)\$개를.*평균 무게가 \$(\d+)\\,\\mathrm\{kg\}\$이었다.*남은 상자 \$(\d+)\$개는 각각 \$(\d+)\\,\\mathrm\{kg\}\$.*평균 무게가 \$(\d+)\\,\\mathrm\{kg\}\$ 이상 \$(\d+)\\,\\mathrm\{kg\}\$ 미만/,
      );
      let totalMass = count * mean;
      let boxes = count;
      let accepted = 0;
      for (let added = 1; added <= stock; added++) {
        totalMass += weight;
        boxes++;
        const average = totalMass / boxes;
        if (average >= low && average < high) accepted++;
      }
      return accepted;
    },
  }),
  nativeNumericChoice({
    key: "commission-profit-list-price-range",
    title: "수수료와 결제 가격을 함께 고려한 정가 범위",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "정가 판매와 할인 판매를 합산하고 결제액 기준의 수수료와 미판매분 원가를 반영해 이익 하한과 할인가 상한을 세운다.",
    make(rng) {
      const regular = intBetween(rng, 8, 11);
      const discounted = intBetween(rng, 6, 10);
      const sold = regular + discounted;
      const unsold = intBetween(rng, 2, 4);
      const purchased = sold + unsold;
      const unitCost = intBetween(rng, 5, 7);
      const markdown = intBetween(rng, 2, 4);
      const booth = intBetween(rng, 8, 14);
      const cost = purchased * unitCost + booth;
      const discountTotal = discounted * markdown;
      const breakEven = Math.ceil((10 * cost + 9 * discountTotal) / (9 * sold));
      const first = breakEven + intBetween(rng, 3, 5);
      const goal = Math.ceil(
        (9 * (sold * (first - 1) - discountTotal) - 10 * cost) / 10,
      );
      const last = first + intBetween(rng, 3, 7);
      const buyerLimit = last - markdown;
      const answer = last - first + 1;
      const coefficient = 9 * sold;
      const threshold = 10 * (cost + goal) + 9 * discountTotal;
      return {
        parameters: {
          regular,
          discounted,
          purchased,
          unitCost,
          markdown,
          booth,
          goal,
          buyerLimit,
        },
        stem: tex`장터에 내놓을 수제 공책을 한 권에 $${unitCost * 1000}$원씩 $${purchased}$권 사 왔다. 그중 $${regular}$권은 정가에, $${discounted}$권은 정가에서 $${markdown * 1000}$원을 뺀 가격에 팔고, 남은 공책은 기부해 판매 수입이 없다. 장터에 판매 수입의 $10\%$를 수수료로 내고, 자리 사용료 $${booth * 1000}$원도 낸다. 공책 구입비와 두 비용을 모두 빼고 남는 이익은 $${goal * 1000}$원보다 커야 하고, 할인 판매 가격은 한 권에 $${buyerLimit * 1000}$원 이하여야 한다. $1000$원 단위로 정할 수 있는 정가는 몇 가지인가?`,
        answer,
        distractors: [
          answer - 1,
          answer + 1,
          Math.max(0, answer - markdown),
          last,
        ],
        solution: tex`정가를 $x$천 원이라 하자. 정가에 판 공책의 판매 수입은 $${regular}x$천 원이고, 할인해 판 공책의 판매 수입은 $${discounted}(x-${markdown})$천 원이다. 모두 더하면 $(${sold}x-${discountTotal})$천 원이다. 이 수입의 $10\%$를 수수료로 내면 $\dfrac{9}{10}(${sold}x-${discountTotal})$천 원이 남는다.

기부한 공책도 구입했으므로 구입비와 자리 사용료의 합은 $${purchased}\times${unitCost}+${booth}=${cost}$천 원이다. 이익 조건에서 $\dfrac{9}{10}(${sold}x-${discountTotal})-${cost}>${goal}$이므로 $${coefficient}x>${threshold}$이다. $${coefficient}\times${first - 1}=${coefficient * (first - 1)}\leq ${threshold}$이고 $${coefficient}\times${first}=${coefficient * first}>${threshold}$이므로 가능한 가장 작은 정수 $x$는 $${first}$이다.

할인 판매 가격의 조건에서 $x-${markdown}\leq ${buyerLimit}$이므로 $x\leq ${last}$이다. 정가는 $1000$원 단위이므로 가능한 $x$는 $${first}$부터 $${last}$까지의 정수이며, 정가의 수는 $${last}-${first}+1=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [cost, purchased, regular, discounted, markdown, booth, goal, cap] =
        readNumbers(
          stem,
          /한 권에 \$(\d+)\$원씩 \$(\d+)\$권.*그중 \$(\d+)\$권은 정가에, \$(\d+)\$권은 정가에서 \$(\d+)\$원을.*사용료 \$(\d+)\$원.*이익은 \$(\d+)\$원보다.*한 권에 \$(\d+)\$원 이하/,
        );
      let accepted = 0;
      for (
        let price = markdown + 1000;
        price - markdown <= cap;
        price += 1000
      ) {
        let receipts = 0;
        for (let i = 0; i < regular; i++) receipts += price;
        for (let i = 0; i < discounted; i++) receipts += price - markdown;
        const profit = receipts - receipts / 10 - purchased * cost - booth;
        if (profit > goal) accepted++;
      }
      return accepted;
    },
  }),
];
