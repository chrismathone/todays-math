import type { ReasoningCase } from "../types";
import { minus, plus, times } from "./shared";

type Game = readonly [
  owned: number,
  fee: number,
  back: number,
  pick: 1 | 2,
  envelopes: readonly number[],
];
const games: readonly Game[] = [
  [17, 9, 5, 1, [1, 9, 4, 7]],
  [13, 7, 5, 2, [2, 3, 1, 8]],
  [22, 6, 3, 1, [5, 1, 8, 2]],
  [17, 8, 6, 2, [4, 2, 3, 1]],
  [38, 8, 4, 1, [2, 6, 7, 1]],
  [23, 9, 7, 2, [3, 5, 1, 2]],
  [38, 7, 4, 1, [2, 4, 1, 8]],
  [27, 9, 7, 2, [4, 5, 2, 1]],
  [43, 8, 5, 1, [2, 3, 4, 7]],
  [46, 8, 5, 2, [3, 2, 1, 7]],
  [33, 6, 4, 1, [1, 3, 2, 9]],
  [52, 9, 6, 2, [6, 1, 3, 2]],
  [55, 9, 6, 1, [5, 1, 4, 8]],
  [39, 9, 7, 2, [4, 6, 1, 2]],
  [43, 7, 5, 1, [4, 8, 2, 3]],
  [45, 8, 6, 2, [9, 4, 2, 1]],
] as const;

function make([
  owned,
  fee,
  back,
  pick,
  envelopes,
]: (typeof games)[number]): ReasoningCase {
  const loss = fee - back,
    turns = Math.floor(owned / loss);
  const spent = loss * turns,
    spare = owned - spent,
    before = (turns - 1) * loss;
  const inHand = owned - before,
    need = fee - inHand;
  const labels = ["가", "나", "다", "라"];
  const options = envelopes.flatMap((a, i) =>
    pick === 1
      ? [{ name: labels[i]!, loan: a, proof: `${a}` }]
      : envelopes.slice(i + 1).map((b, j) => ({
          name: labels[i] + "·" + labels[i + 1 + j],
          loan: a + b,
          proof: plus(a, b),
        })),
  );
  const valid = options.filter((o) => o.loan >= need);
  const short = options.find((o) => o.loan < need)!;
  const exact = options.find((o) => o.loan === need)!;
  const choices = valid.map((t) => t.name).join(", ");
  const answer = `최대 ${turns}번, ${choices}`;
  // Equal loans have the same payment history even when their labels
  // differ. Keep every label, but show the arithmetic only once per sum.
  const checkLoans = [...new Set(options.map((o) => o.loan))]
    .sort((a, b) => a - b)
    .map((loan) => {
      const names = options
        .filter((o) => o.loan === loan)
        .map((o) => o.name)
        .join(", ");
      const available = inHand + loan;
      const start = `${names}에서 ${loan}장을 빌리면`;
      if (available < fee)
        return `${start} 앞의 ${turns - 1}번을 해냈다고 해도 ${plus(inHand, loan)}장밖에 남지 않는다. 마지막 놀이를 시작하려면 교환권 ${minus(fee, available)}장이 더 필요하다.`;
      const paid = available - fee;
      return `${start} 마지막 놀이 직전에 ${plus(inHand, loan)}장이 있다. 먼저 내면 ${minus(available, fee)}장이고, 돌려받으면 ${plus(paid, back)}장이다. 빌린 만큼 갚아도 ${minus(paid + back, loan)}장이 남는다.`;
    });
  const pouch = pick === 1 ? "하나" : "두 개";
  return {
    parameters: { owned, fee, back, pick, envelopes },
    branch: pick === 1 ? "single" : "pair",
    content: `놀이를 한 번 할 때마다 교환권 ${fee}장을 먼저 내고, 놀이가 끝나면 ${back}장을 돌려받습니다. 내 교환권은 ${owned}장입니다. 가, 나, 다, 라 봉투에는 차례로 교환권 ${envelopes.join("장, ")}장이 있습니다. 시작 전에 봉투 ${pouch}를 골라 그 안의 교환권을 모두 빌리고, 놀이를 모두 마친 뒤 빌린 장수만큼 갚습니다. 놀이를 가장 많이 하면 몇 번인지 구하고, 이때 고를 수 있는 ${pick === 1 ? "봉투를" : "두 봉투의 짝을"} 모두 찾아 이유를 설명하세요.`,
    answer,
    steps: [
      `빌린 교환권은 마지막에 갚아야 한다. 따라서 놀이에 쓰고 돌려받지 못하는 교환권은 내 것 ${owned}장에서만 줄어든다고 생각할 수 있다. 한 번에 줄어드는 수는 ${minus(fee, back)}장이다.`,
      `내 교환권 ${owned}장을 ${loss}장씩 묶어 본다. ${times(loss, turns)}, ${minus(owned, spent)}이다. 나머지 ${spare}장은 한 번에 줄어드는 ${loss}장보다 적다. ${turns + 1}번이면 ${times(loss, turns + 1)}장이 줄어 빌린 만큼 갚지 못하므로 아무리 많아도 ${turns}번이다.`,
      `다만 돌려받기 전에 먼저 ${fee}장을 내야 한다. 한 번 할 때마다 ${loss}장씩 줄어드니 ${turns}번 중 손에 든 장수가 가장 적은 마지막 놀이 직전을 살피면 된다.`,
      `앞의 ${minus(turns, 1)}번 동안 ${times(loss, turns - 1)}장이 줄어든다. 빌린 것을 빼고 세면 ${minus(owned, before)}장이므로 미리 적어도 ${minus(fee, inHand)}장을 빌려야 한다.`,
      `${pick === 1 ? "봉투를 하나씩 살피면" : "각 봉투를 그 뒤에 적힌 봉투와 하나씩 짝지으면 같은 짝을 두 번 세지 않는다. 짝마다 장수를 더해 보면"} ${options.map((o) => `${o.name} 봉투는 ${o.proof}장`).join(", ")}이다. 이 중 ${need}장 이상인 선택은 ${choices}이다.`,
      ...checkLoans,
      `${need}장보다 적게 빌리면 마지막 놀이를 시작하지 못한다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `매번 ${loss}장씩 줄고 빌린 만큼 갚아야 하므로 ${turns + 1}번에 필요한 ${spent + loss}장은 마련할 수 없음을 설명한다.`,
        partial: `놀이 한 번에 실제로 줄어드는 교환권이 ${loss}장임을 구한다.`,
        alternative: `각 봉투 선택에서 한 번씩 내고 돌려받은 장수를 적고, 빌린 만큼 갚을 수 있는 마지막 횟수를 비교한다.`,
        error: `빌린 교환권까지 자기 것으로 계산해 놀이가 끝난 뒤 갚을 장수를 빼지 않는다.`,
      },
      {
        full: `마지막 놀이 직전에 내 몫이 ${inHand}장이므로 미리 ${need}장 이상을 빌려야 하고, 앞선 놀이는 모두 가능함을 보인다.`,
        partial: `마지막에 낼 ${fee}장이 필요하다고 보고 앞의 ${turns - 1}번에 줄어드는 양을 계산한다.`,
        alternative: `마지막 직전에 ${fee}장이 필요하다는 데서 거꾸로 한 번에 ${loss}장씩 더해 시작할 때 적어도 ${owned + need}장이 필요함을 구한다.`,
        error: `먼저 ${fee}장을 낼 수 있는지 살피지 않아 ${short.name} 봉투로도 ${turns}번 가능하다고 본다.`,
      },
      {
        full: `${options.length}가지 선택을 빠짐없이 비교하고 ${choices}에서 모두 ${turns}번 놀고도 갚을 수 있음을 보인다.`,
        partial: `${exact.name} 봉투로 ${turns}번 놀고 처음 빌린 ${need}장을 갚을 수 있음을 확인한다.`,
        alternative: `각 선택에서 ${turns - 1}번 놀고 손에 든 장수와 빌린 만큼 갚고 남은 ${spare}장을 따로 적어 가능한 선택만 골라낸다.`,
        error: `딱 ${need}장만 빌려야 한다고 생각해 더 빌려도 갚을 수 있는 경우를 놓친다.`,
      },
    ],
  };
}

export const exchangeCases = games.map(make);
