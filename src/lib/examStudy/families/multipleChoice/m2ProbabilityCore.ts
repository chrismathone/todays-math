import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "확률의 계산";

const branchCases = [1, 2, 3, 4].flatMap((firstTickets) =>
  [2, 3, 4, 5].flatMap((firstRed) =>
    [6, 7, 8, 9].flatMap((secondRed) => {
      const secondTickets = 5 - firstTickets;
      const firstSuccesses = firstTickets * firstRed;
      const secondSuccesses = secondTickets * secondRed;
      const answer = 2 * (firstSuccesses + secondSuccesses);
      const distractors: [number, number, number, number] = [
        5 * (firstRed + secondRed),
        2 * (secondTickets * firstRed + firstTickets * secondRed),
        2 * firstSuccesses,
        2 * secondSuccesses,
      ];
      if (new Set([answer, ...distractors]).size !== 5) return [];
      return [
        {
          firstTickets,
          secondTickets,
          firstRed,
          secondRed,
          answer,
          distractors,
        },
      ];
    }),
  ),
);

export const M2_PROBABILITY_CORE_MCQ = [
  nativeNumericChoice({
    key: "probability-weighted-route-from-tickets",
    title: "뽑은 표의 종류에 따라 달라지는 당첨 확률",
    grade: "중2",
    section,
    difficulty: "기본",
    basis:
      "서로 겹치지 않는 두 경로에서 가능한 표와 공의 짝을 각각 세어 확률을 구한다.",
    choiceUnit: "\\%",
    make(rng) {
      const {
        firstTickets,
        secondTickets,
        firstRed,
        secondRed,
        answer,
        distractors,
      } = pick(rng, branchCases);
      const favorable = firstTickets * firstRed + secondTickets * secondRed;
      return {
        parameters: { firstTickets, secondTickets, firstRed, secondRed },
        stem: `상자에 가 표가 $${firstTickets}$장, 나 표가 $${secondTickets}$장 있다. 표를 무작위로 한 장 뽑아 가 표가 나오면 가 주머니에서, 나 표가 나오면 나 주머니에서 공을 무작위로 한 개 뽑는다. 두 주머니에는 공이 각각 $10$개씩 들어 있다. 빨간 공은 가 주머니에 $${firstRed}$개, 나 주머니에 $${secondRed}$개 있다. 빨간 공을 뽑을 확률은 몇 $\\%$인가?`,
        answer,
        distractors,
        solution: `표 한 장과 해당 주머니의 공 한 개를 짝지으면 모두 $5\\times10=50$가지이고 각 짝의 확률은 같다. 가 표에서 빨간 공을 뽑는 경우는 $${firstTickets}\\times${firstRed}$가지이고 나 표에서는 $${secondTickets}\\times${secondRed}$가지이다. 두 경우는 표의 종류가 달라 겹치지 않으므로 빨간 공을 뽑는 경우는 $${favorable}$가지이다. 확률은 $\\dfrac{${favorable}}{50}=${answer}\\%$이다.`,
      };
    },
    solve(stem) {
      const [firstTickets, secondTickets, bagSize, firstRed, secondRed] =
        readNumbers(
          stem,
          /가 표가 \$(\d+)\$장, 나 표가 \$(\d+)\$장.*각각 \$(\d+)\$개씩.*가 주머니에 \$(\d+)\$개, 나 주머니에 \$(\d+)\$개/,
        );
      const tickets = [
        ...Array(firstTickets).fill(firstRed),
        ...Array(secondTickets).fill(secondRed),
      ];
      let favorable = 0;
      for (const redCount of tickets) {
        for (let ball = 0; ball < bagSize; ball++) {
          if (ball < redCount) favorable++;
        }
      }
      return (100 * favorable) / (tickets.length * bagSize);
    },
  }),
  nativeNumericChoice({
    key: "probability-equal-after-removing-blue-balls",
    title: "두 주머니의 확률을 같게 만드는 제거 개수",
    grade: "중2",
    section,
    difficulty: "기본",
    basis:
      "빨간 공의 수를 유지하면서 목표 확률을 만드는 전체 공의 수를 역으로 구한다.",
    make(rng) {
      const firstTotal = intBetween(rng, 9, 12);
      const firstRed = intBetween(rng, 2, 3);
      const scale = intBetween(rng, 2, 3);
      const extra = intBetween(rng, 1, firstTotal - 1);
      const secondRed = firstRed * scale;
      const equalTotal = firstTotal * scale;
      const secondTotal = equalTotal + firstTotal + extra;
      const answer = secondTotal - equalTotal;
      const distractors = [
        extra,
        secondTotal - firstTotal,
        secondTotal - (firstTotal - firstRed) * scale,
        secondTotal - (firstTotal - firstRed) * scale + 1,
      ] as const;
      return {
        parameters: { firstTotal, firstRed, secondTotal, secondRed },
        stem: `가 주머니에는 빨간 공 $${firstRed}$개를 포함해 공이 모두 $${firstTotal}$개 있다. 나 주머니에는 빨간 공 $${secondRed}$개를 포함해 공이 모두 $${secondTotal}$개 있다. 두 주머니에는 빨간 공과 파란 공만 들어 있다. 나 주머니에서 파란 공만 덜어 낸 뒤, 각각에서 무작위로 공 한 개를 뽑을 때 빨간 공이 나올 확률을 같게 하려고 한다. 나 주머니에서 덜어 낼 파란 공은 몇 개인가?`,
        answer,
        distractors,
        solution: `가 주머니에서 빨간 공을 뽑을 확률은 $\\dfrac{${firstRed}}{${firstTotal}}$이다. 나 주머니의 빨간 공은 $${secondRed}$개로 가의 $${scale}$배이고 파란 공만 덜어 내므로 그대로 남는다. 확률이 같으려면 나 주머니에 남는 전체 공도 가의 $${scale}$배인 $${firstTotal}\\times${scale}=${equalTotal}$개여야 한다. 따라서 $${secondTotal}-${equalTotal}=${answer}$개를 덜어 낸다. 나 주머니에는 파란 공이 $${secondTotal}-${secondRed}=${secondTotal - secondRed}$개이므로 실제로 그만큼 덜어 낼 수 있다.`,
      };
    },
    solve(stem) {
      const [firstRed, firstTotal, secondRed, secondTotal] = readNumbers(
        stem,
        /가 주머니에는 빨간 공 \$(\d+)\$개를 포함해 공이 모두 \$(\d+)\$개.*나 주머니에는 빨간 공 \$(\d+)\$개를 포함해 공이 모두 \$(\d+)\$개/,
      );
      const solutions = [];
      for (let removed = 1; removed <= secondTotal - secondRed; removed++) {
        if (firstRed * (secondTotal - removed) === secondRed * firstTotal) {
          solutions.push(removed);
        }
      }
      return solutions.length === 1 ? solutions[0]! : NaN;
    },
  }),
];
