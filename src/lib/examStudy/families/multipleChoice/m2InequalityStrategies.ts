import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "일차부등식의 활용(개수, 예금액, 유리한 방법)";

export const M2_INEQUALITY_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "inequality-monthly-ledger-before-and-after",
    title: "두 달의 잔액 조건으로 첫 입금액의 범위 정하기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "앞 달의 입금액으로 다음 입금액을 표현한 뒤 출금 이후 시점별 잔액을 각각 누적하여 정수 범위의 양 끝을 정한다.",
    make(rng) {
      const initial = intBetween(rng, 12, 28);
      const withdrawal = intBetween(rng, 10, 24);
      const reduction = intBetween(rng, 2, 5);
      const first = intBetween(rng, 9, 15);
      const last = first + intBetween(rng, 3, 7);
      const reserve =
        initial + 3 * (first - 1) - withdrawal + intBetween(rng, 1, 2);
      const cap =
        initial + 5 * last - withdrawal - reduction + intBetween(rng, 1, 4);
      const lowerNumerator = reserve - initial + withdrawal;
      const upperNumerator = cap - initial + withdrawal + reduction;
      const answer = last - first + 1;
      return {
        parameters: { initial, withdrawal, reduction, reserve, cap },
        stem: `통장에 처음 $${initial}$만 원이 있다. 첫째 달에는 입금액을 만 원 단위의 자연수로 정한다. 둘째 달에는 첫째 달 입금액의 두 배를 입금하고, 곧바로 $${withdrawal}$만 원을 출금하여 잔액을 $${reserve}$만 원 이상 남겨야 한다. 셋째 달에는 둘째 달 입금액보다 $${reduction}$만 원 적은 양의 금액을 입금하고, 그 직후 잔액은 $${cap}$만 원 이하여야 한다. 이자와 다른 거래가 없을 때, 조건을 모두 만족하는 첫째 달 입금액은 몇 가지인가?`,
        answer,
        distractors: [answer - 1, answer + 1, answer + 2, last],
        solution: `첫째 달 입금액을 $x$만 원이라 하면 둘째 달 입금액은 $2x$만 원이고 셋째 달 입금액은 $(2x-${reduction})$만 원이다. 둘째 달 출금 직후의 잔액은 $${initial}+x+2x-${withdrawal}$만 원이다. 이 금액이 $${reserve}$만 원 이상이어야 하므로 $3x\\geq${reserve}-${initial}+${withdrawal}=${lowerNumerator}$이다. $3\\times${first - 1}<${lowerNumerator}<3\\times${first}$이고 $x$는 자연수이므로 $x\\geq${first}$이다. 이 범위에서 셋째 달 입금액은 적어도 $${2 * first - reduction}$만 원으로 양수이다.\n\n셋째 달 입금 직후 잔액은 둘째 달 출금 직후 잔액에 셋째 달 입금액을 더한 $${initial}+x+2x-${withdrawal}+(2x-${reduction})$만 원이다. 이 금액이 $${cap}$만 원 이하여야 하므로 $5x\\leq${cap}-${initial}+${withdrawal}+${reduction}=${upperNumerator}$이다. $5\\times${last}<${upperNumerator}<5\\times${last + 1}$이므로 $x\\leq${last}$이다. 따라서 가능한 첫째 달 입금액은 $${first}$만 원부터 $${last}$만 원까지 $${last}-${first}+1=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [initial, withdrawal, reserve, reduction, cap] = readNumbers(
        stem,
        /처음 \$(\d+)\$만 원.*\$(\d+)\$만 원을 출금하여 잔액을 \$(\d+)\$만 원.*입금액보다 \$(\d+)\$만 원 적은.*잔액은 \$(\d+)\$만 원/,
      );
      let count = 0;
      for (let deposit = 1; deposit <= cap + withdrawal; deposit++) {
        let balance = initial + deposit;
        const secondDeposit = 2 * deposit;
        balance += secondDeposit - withdrawal;
        if (balance < reserve) continue;
        const thirdDeposit = secondDeposit - reduction;
        balance += thirdDeposit;
        if (thirdDeposit > 0 && balance <= cap) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "inequality-two-ties-and-separated-order-ranges",
    title: "두 번 동률이 되는 주문에서 한 가게가 더 싼 개수 세기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "수량 할인 전후의 개당 가격 차이가 반대로 바뀌어 생기는 동률 두 곳을 제외하고, 떨어진 두 정수 구간의 크기를 합한다.",
    make(rng) {
      const rateB = 100 * intBetween(rng, 14, 20);
      const earlyGap = intBetween(rng, 2, 4);
      const lateGap = intBetween(rng, 1, 3);
      const lowerTie = intBetween(rng, 3, 7);
      const scale = intBetween(rng, 2, 5);
      const threshold = lowerTie + scale * lateGap;
      const upperTie = threshold + scale * earlyGap;
      const limit = upperTie + lowerTie + intBetween(rng, 1, 3);
      const earlyRate = rateB + 100 * earlyGap;
      const lateRate = rateB - 100 * lateGap;
      const fee = 100 * earlyGap * lowerTie;
      const gapAtThreshold = 100 * earlyGap * (threshold - lowerTie);
      const earlyCount = lowerTie - 1;
      const lateCount = limit - upperTie;
      const answer = earlyCount + lateCount;
      return {
        parameters: { threshold, limit, earlyRate, lateRate, rateB, fee },
        stem: `같은 물건을 가게 가에서는 처음 $${threshold}$개까지 한 개에 $${earlyRate}$원, 이를 넘는 물건에만 한 개에 $${lateRate}$원을 받는다. 가게 나에서는 수량에 관계없이 한 개에 $${rateB}$원을 받고 주문 한 번에 수수료 $${fee}$원을 더 받는다. 그 밖의 비용은 없다. 물건을 $${limit}$개 이하로 한 개 이상 사고, 한 가게에서 한 번에 주문한다. 두 가게의 총액이 같으면 나에서 주문하고, 다르면 더 싼 가게에서 주문한다. 가에서 주문하게 되는 수량은 몇 가지인가?`,
        answer,
        distractors: [earlyCount, lateCount, answer + 1, answer + 2],
        solution: `주문 수량을 $x$개라 하고 가의 총액에서 나의 총액을 뺀 값을 비교한다. $x\\leq${threshold}$이면 차는 $${earlyRate}x-(${rateB}x+${fee})=${100 * earlyGap}x-${fee}$원이다. 가가 싸려면 이 차가 음수여야 하므로 $${100 * earlyGap}x<${fee}$, 즉 $x<${lowerTie}$이다. 따라서 이 구간에서는 $1$개부터 $${earlyCount}$개까지 가에서 주문한다.\n\n$x=${threshold}$일 때 차는 $${100 * earlyGap}\\times${threshold}-${fee}=${gapAtThreshold}$원이다. 이보다 한 개 더 살 때마다 가는 $${lateRate}$원, 나는 $${rateB}$원이 늘어나므로 차는 $${100 * lateGap}$원씩 줄어든다. $x>${threshold}$일 때 가가 싸려면 $${gapAtThreshold}-${100 * lateGap}(x-${threshold})<0$이어야 한다. 따라서 $x-${threshold}>${gapAtThreshold}\\div${100 * lateGap}=${upperTie - threshold}$, 즉 $x>${upperTie}$이다. 이 구간에서는 $${upperTie + 1}$개부터 $${limit}$개까지 가에서 주문한다. $${lowerTie}$개와 $${upperTie}$개에서는 두 총액이 같아 나에서 주문하므로 가에서 주문하는 수량은 모두 $${earlyCount}+(${limit}-${upperTie})=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [threshold, earlyRate, lateRate, rateB, fee, limit] = readNumbers(
        stem,
        /처음 \$(\d+)\$개까지 한 개에 \$(\d+)\$원.*넘는 물건에만 한 개에 \$(\d+)\$원.*관계없이 한 개에 \$(\d+)\$원.*수수료 \$(\d+)\$원.*물건을 \$(\d+)\$개 이하/,
      );
      let costA = 0;
      let costB = fee;
      let count = 0;
      for (let quantity = 1; quantity <= limit; quantity++) {
        costA += quantity <= threshold ? earlyRate : lateRate;
        costB += rateB;
        if (costA < costB) count++;
      }
      return count;
    },
  }),
];
