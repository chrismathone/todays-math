import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const numbers = "일차방정식의 활용(수)";
const situations = "일차방정식의 활용(나이, 과부족, 예금)";

export const DECEMBER_15_NUMBER_AND_SAVING_CONSTRUCTIONS = [
  construction({
    key: "recover-a-number-from-a-quotient-sum-and-a-remainder-comparison",
    title: "두 몫의 합과 나머지의 관계에서 처음 수 구하기",
    grade: "중1",
    section: numbers,
    difficulty: "심화중",
    basis:
      "몫의 합이 홀수라 두 몫이 하나 차이 남을 알고, 나머지끼리의 관계로 처음 수를 복원한다.",
    stem: "어떤 자연수와 그보다 $6$ 큰 자연수를 각각 $8$로 나누었다. 두 몫의 합은 $15$이다. 작은 수를 나누었을 때의 나머지는 큰 수를 나누었을 때의 나머지의 두 배보다 $1$ 크다. 작은 수는?",
    answer: 59,
    distractors: [57, 58, 62, 65],
    solution: tex`작은 수를 $8q+r$이라 하면 $0\le r<8$이다. 큰 수는 $6$만큼 크므로 두 몫은 같거나 $1$ 차이가 난다. 몫의 합 $15$가 홀수이므로 작은 수의 몫은 $7$, 큰 수의 몫은 $8$이다. 큰 수의 나머지는 $(8\cdot7+r+6)-8\cdot8=r-2$이다. $r=2(r-2)+1$이므로 $r=3$이다. 따라서 작은 수는 $8\cdot7+3=59$이다.`,
    solve(stem) {
      const [gap, divisor, quotients, extra] = readNumbers(
        stem,
        /\$(\d+)\$ 큰 자연수를 각각 \$(\d+)\$로.*몫의 합은 \$(\d+)\$.*나머지의 두 배보다 \$(\d+)\$/,
      );
      const answers = [];
      for (let n = 1; n < (quotients + 1) * divisor; n++) {
        const greater = n + gap;
        if (
          Math.floor(n / divisor) + Math.floor(greater / divisor) ===
            quotients &&
          n % divisor === 2 * (greater % divisor) + extra
        )
          answers.push(n);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "recover-the-end-of-overlapping-consecutive-lists-from-union-and-intersection-sums",
    title: "두 연속 수 목록의 합과 겹치는 부분의 합 비교하기",
    grade: "중1",
    section: numbers,
    difficulty: "심화중",
    basis:
      "두 목록에 공통으로 적힌 수와 두 목록 전체에 적힌 서로 다른 수를 구분해 합을 식으로 나타낸다.",
    stem: "첫째 목록에는 연속하는 자연수 $6$개를 작은 수부터 적었다. 둘째 목록에는 첫째 목록의 첫 수보다 $3$ 큰 수부터 연속하는 자연수 $4$개를 적었다. 두 목록에 나온 서로 다른 수를 모두 더한 값은, 두 목록에 공통으로 나온 수만 더한 값의 두 배보다 $14$ 크다. 둘째 목록에서 가장 큰 수는?",
    answer: 23,
    distractors: [17, 20, 22, 24],
    solution:
      "첫째 목록의 첫 수를 $x$라 하면 두 목록에 나온 서로 다른 수는 $x$부터 $x+6$까지이다. 그 합은 $7x+21$이다. 공통으로 나온 수는 $x+3$, $x+4$, $x+5$이고 그 합은 $3x+12$이다. $7x+21=2(3x+12)+14$이므로 $x=17$이다. 둘째 목록의 가장 큰 수는 $x+6=23$이다.",
    solve(stem) {
      const [firstLength, gap, secondLength, increase] = readNumbers(
        stem,
        /자연수 \$(\d+)\$개를.*첫 수보다 \$(\d+)\$ 큰 수부터.*자연수 \$(\d+)\$개를.*두 배보다 \$(\d+)\$/,
      );
      const lead = Array.from({ length: firstLength }, (_, i) => i);
      const trailing = Array.from({ length: secondLength }, (_, i) => i + gap);
      const all = [...new Set([...lead, ...trailing])];
      const shared = trailing.filter((value) => lead.includes(value));
      const effect = (start: number) =>
        all.reduce((sum, value) => sum + value + start, 0) -
        2 * shared.reduce((sum, value) => sum + value + start, 0);
      const first = (increase - effect(0)) / (effect(1) - effect(0));
      return Number.isSafeInteger(first) && first > 0
        ? first + Math.max(...trailing)
        : NaN;
    },
  }),
  construction({
    key: "recover-initial-stock-from-returned-items-and-leftovers-for-a-new-group",
    title: "남은 스티커와 돌려받은 스티커로 처음 재고 구하기",
    grade: "중1",
    section: situations,
    difficulty: "심화중",
    basis:
      "첫날 남긴 스티커에 첫날 참가자의 절반에게서 돌려받은 양을 더해 둘째 날의 나눠 주기 기록에 연결한다.",
    stem: "첫날 참가자에게 스티커를 한 사람당 $5$장씩 나눠 주었더니 $8$장이 남았다. 둘째 날에 새 참가자 $4$명이 왔다. 첫날 참가자 중 정확히 절반이 스티커를 한 장씩 돌려주었다. 돌려받은 스티커와 첫날 남은 스티커로 새 참가자에게 한 사람당 $5$장씩 주었더니 $3$장이 남았다. 처음 준비한 스티커는 몇 장인가?",
    answer: 158,
    distractors: [83, 150, 153, 183],
    solution: tex`첫날 참가자를 $x$명이라 하면 처음 스티커는 $5x+8$장이다. 둘째 날 돌려받은 $x/2$장과 처음 남은 $8$장에서 새 참가자가 받은 $20$장을 빼면 $3$장이 남았다. 따라서 $x/2+8-20=3$이므로 $x=30$이다. 처음 준비한 스티커는 $5\cdot30+8=158$장이다.`,
    solve(stem) {
      const [firstShare, firstLeft, people, nextShare, finalLeft] = readNumbers(
        stem,
        /한 사람당 \$(\d+)\$장씩.*\$(\d+)\$장이 남았다.*새 참가자 \$(\d+)\$명이.*절반이 스티커를 한 장씩.*한 사람당 \$(\d+)\$장씩.*\$(\d+)\$장이 남았다/,
      );
      const used = people * nextShare;
      const returned = used + finalLeft - firstLeft;
      if (returned <= 0) return NaN;
      const originalPeople = 2 * returned;
      return originalPeople * firstShare + firstLeft;
    },
  }),
  construction({
    key: "determine-the-week-of-a-balance-when-every-third-entry-is-a-withdrawal",
    title: "입금과 출금이 반복되는 통장에서 잔액에 해당하는 주 찾기",
    grade: "중1",
    section: situations,
    difficulty: "심화중",
    basis:
      "세 주를 한 묶음으로 계산한 뒤, 마지막 묶음에 입금이 몇 번 더 있었는지에 따라 식을 나눈다.",
    stem: "처음 통장에 $6000$원이 있다. 첫째 주와 둘째 주에는 $2500$원씩 넣고, 셋째 주에는 돈을 넣지 않고 $1500$원을 뺀다. 이 세 주의 순서를 계속 반복한다. 어느 주의 입금 또는 출금을 마친 뒤 잔액이 $25000$원이다. 첫째 주부터 그 주까지 모두 몇 주인가? 이자는 고려하지 않는다.",
    answer: 14,
    distractors: [12, 13, 15, 16],
    solution: tex`세 주가 지나면 잔액은 $2500+2500-1500=3500$원 늘어난다. 세 주 묶음을 $k$번 마쳤다면 잔액은 $6000+3500k$원이다. 거기서 한 주가 더 지나면 $8500+3500k$원, 두 주가 더 지나면 $11000+3500k$원이다. 이 세 식을 각각 $25000$과 같게 놓으면 $3500k$가 $19000$, $16500$, $14000$이 되어야 한다. 셋 중 $14000$만 $3500$의 배수이므로 네 묶음과 두 주, 즉 $14$주이다.`,
    solve(stem) {
      const [start, deposit, withdrawal, target] = readNumbers(
        stem,
        /통장에 \$(\d+)\$원.*\$(\d+)\$원씩 넣고.*\$(\d+)\$원을 뺀다.*잔액이 \$(\d+)\$원/,
      );
      const gain = 2 * deposit - withdrawal;
      if (gain <= 0 || target < start) return NaN;
      let balance = start;
      const hits = [];
      for (
        let week = 1;
        week <= 3 * (Math.floor((target - start) / gain) + 1);
        week++
      ) {
        balance += week % 3 === 0 ? -withdrawal : deposit;
        if (balance === target) hits.push(week);
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
