import { eulReul } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { read, signSection } from "./shared";

// The observation is one count, never the original sign distribution.
// In particular the two observations of 36 products on thirteen cards have different answers.
const givens = [
  [5, "음수", 6],
  [7, "양수", 9],
  [7, "양수", 12],
  [8, "양수", 16],
  [9, "음수", 28],
  [9, "양수", 14],
  [9, "음수", 8],
  [11, "양수", 30],
  [11, "음수", 10],
  [11, "양수", 18],
  [13, "양수", 36],
  [13, "음수", 36],
  [13, "양수", 22],
  [13, "양수", 56],
  [15, "음수", 14],
] as const;

function make([cards, sign, count]: (typeof givens)[number]): ReasoningCase {
  const all = (cards * (cards - 1)) / 2;
  const positive = sign === "양수" ? count : all - count;
  const negative = all - positive;
  const half = Array.from({ length: Math.floor(cards / 2) + 1 }, (_, k) => k);
  const pairs = half.map((k) => [k, cards - k] as const);
  function inspect(odd: boolean) {
    const different = odd ? positive : negative;
    const possibilities = pairs
      .filter(([a, b]) => a * b === different)
      .flatMap(([a, b]) => (a === b ? [a] : [a, b]));
    const allowed = possibilities.filter((k) => Boolean(k % 2) === odd);
    const parity = odd ? "홀수" : "짝수";
    const description = `음수가 ${parity} 개이면 원래 곱이 ${odd ? "음수" : "양수"}이므로 서로 다른 부호를 가린 횟수는 ${odd ? "양수" : "음수"}가 기록된 $${different}$번이다.`;
    const reason =
      possibilities.length === 0
        ? `계산한 곱에서 $${different}$${eulReul(different)} 찾을 수 없어 이 경우는 불가능하다.`
        : `이 곱을 만드는 음수의 장수는 $${possibilities.join(",")}$이고, 이 중 ${parity}인 값${allowed.length ? `은 $${allowed.join(",")}$이다.` : "은 없다."}`;
    return { allowed, detail: `${description} ${reason}` };
  }
  const even = inspect(false),
    odd = inspect(true);
  const counts = [...even.allowed, ...odd.allowed].sort((a, b) => a - b);
  const answer = counts.map((k) => `$${k}$장`).join(", ");
  const check = counts.map((k) => {
    const mixed = k * (cards - k);
    const sameSign = (k % 2 === 0) === (sign === "양수");
    return `음수를 $${k}$장 두면 서로 다른 부호를 가리는 경우가 $${k}\\times${cards - k}=${mixed}$번이므로 ${sign}는 $${sameSign ? `${all}-${mixed}=` : ""}${count}$번 나온다.`;
  });
  const first = counts[0];
  const trap = pairs
    .flatMap(([a, b]) => [a, b])
    .find(
      (k) =>
        (k * (cards - k) === negative || k * (cards - k) === positive) &&
        !counts.includes(k),
    )!;
  return {
    parameters: { cards, sign, count },
    branch:
      even.allowed.length && odd.allowed.length
        ? "both-signs"
        : even.allowed.length
          ? "positive-total"
          : "negative-total",
    content: `서로 구별되는 카드 $${cards}$장에 $0$이 아닌 유리수를 하나씩 썼다. 두 장을 가리는 모든 방법에 대하여 남은 수를 전부 곱해 한 번씩 기록했다. 가리는 순서는 구별하지 않고, 곱이 같아도 따로 기록했다. 기록 중 ${sign}가 $${count}$개일 때 처음에 음수가 적힌 카드의 수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `전체 곱의 부호를 알아야 남은 곱의 부호를 해석할 수 있다. 같은 부호 두 장을 가리면 음수의 개수가 그대로이거나 두 개 줄어 곱의 부호가 유지된다. 다른 부호 두 장을 가리면 음수가 하나 줄어 곱의 부호가 바뀐다.`,
      `먼저 가릴 카드는 $${cards}$장이고 나중에 가릴 카드는 $${cards - 1}$장이다. 한 쌍이 두 번씩 세어지므로 기록은 $${cards}\\times${cards - 1}\\div2=${all}$개이다. ${sign}가 $${count}$개이므로 ${sign === "양수" ? "음수" : "양수"}는 $${all}-${count}=${all - count}$개이다.`,
      `서로 다른 부호를 가리려면 음수 한 장마다 양수 중 한 장을 고른다. 따라서 음수와 양수의 장수를 곱하면 된다. 두 장수를 맞바꾸어도 곱은 같으므로 적은 쪽을 $0$장부터 $${half.length - 1}$장까지 늘려 보면 모든 경우를 다룰 수 있다.`,
      `음수 카드 수와 양수 카드 수의 합이 $${cards}$이므로 차례대로 ${pairs.map(([a, b]) => `$${a}\\times${b}=${a * b}$`).join(", ")}이다.`,
      even.detail,
      odd.detail,
      `실제로 음수 카드에 $-1$, 양수 카드에 $1$을 쓰면 된다. ${check.join(" ")} 따라서 가능한 장수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `음수 개수의 홀짝으로 가린 두 장의 부호가 다를 때에만 전체 곱의 부호가 바뀌는 이유를 밝혔다.`,
        partial: `처음 음수가 $${first}$장일 때 전체 곱의 부호를 바르게 구했다.`,
        alternative: `전체 곱을 가린 두 수의 곱으로 나누어, 같은 부호와 다른 부호일 때 몫의 부호가 어떻게 다른지 설명했다.`,
        error: `음수가 두 장 가려져도 한 장을 가릴 때처럼 곱의 부호가 바뀐다고 보았다.`,
      },
      {
        full: `기록 $${all}$개를 두 부호로 나누고 서로 다른 두 부호를 가린 횟수를 두 장수의 곱으로 구했다.`,
        partial: `가리는 순서가 다른 경우를 한 번만 세어 기록 $${all}$개를 구했다.`,
        alternative: `음수끼리와 양수끼리 가리는 쌍을 따로 세고 합을 $${all}$에서 빼서 다른 부호인 쌍의 수를 구했다.`,
        error: `$${cards}\\times${cards - 1}=${2 * all}$에서 같은 두 장을 두 번씩 세었다.`,
      },
      {
        full: `양수 기록 $${positive}$개, 음수 기록 $${negative}$개에 대해 처음 곱의 두 부호를 모두 검사하고 가능한 장수를 검산했다.`,
        partial: `음수 $${first}$장으로 ${sign}가 $${count}$개 나옴을 보였으나 다른 가능성은 따지지 않았다.`,
        alternative: `처음 음수가 $0$장부터 $${cards}$장일 때까지 남은 곱이 ${sign}인 쌍의 수를 각각 세어 $${count}$개인 경우를 모두 골랐다.`,
        error: `$${trap}\\times${cards - trap}=${trap * (cards - trap)}$만 보고 $${trap}$장도 가능하다고 했지만, 처음 음수의 장수가 ${trap % 2 ? "홀수" : "짝수"}임을 반영하지 않았다.`,
      },
    ],
  };
}

export const omittedProducts: ReasoningFamily = {
  id: "reasoning-m1-omitted-products",
  grade: "중1",
  section: signSection,
  title: "두 장을 가린 곱의 기록에서 찾는 음수의 개수",
  difficulty: "심화상",
  insight:
    "가린 두 장의 부호가 다를 때만 전체 곱의 부호가 뒤집힌다. 전체 곱의 두 부호를 가정한 뒤 음수 개수의 홀짝과 기록이 맞는지 다시 따져야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [amount, sign, observed] = read(
      content,
      figure,
      /^서로 구별되는 카드 \$([1-9]\d*)\$장에 \$0\$이 아닌 유리수를 하나씩 썼다\. 두 장을 가리는 모든 방법에 대하여 남은 수를 전부 곱해 한 번씩 기록했다\. 가리는 순서는 구별하지 않고, 곱이 같아도 따로 기록했다\. 기록 중 (양수|음수)가 \$([1-9]\d*)\$개일 때 처음에 음수가 적힌 카드의 수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const size = Number(amount);
    if (size < 5 || size > 20)
      throw new Error("카드 장수가 범위를 벗어납니다.");
    // Place the negatives first. Reordering the cards merely permutes the
    // deleted pairs. Multiply every uncovered entry, without counting by parity.
    const result: string[] = [];
    for (let n = 0; n <= size; n++) {
      let matches = 0;
      for (let a = 0; a < size; a++)
        for (let b = a + 1; b < size; b++) {
          let prod = 1;
          for (let i = 0; i < size; i++)
            if (i !== a && i !== b) prod *= i < n ? -1 : 1;
          if (prod > 0 === (sign === "양수")) matches++;
        }
      if (matches === Number(observed)) result.push(`$${n}$장`);
    }
    if (!result.length)
      throw new Error("기록과 일치하는 카드 구성이 없습니다.");
    return result.join(", ");
  },
};
