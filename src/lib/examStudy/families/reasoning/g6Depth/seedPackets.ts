import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  numbers,
  range,
  readPrompt,
  requireResults,
  tuples,
} from "../upper/shared";
import { printed } from "./print";

type SeedOrder = [
  a: number,
  b: number,
  packet: number,
  whole: boolean,
  second: number,
  short: boolean,
  amount: number,
  goal: "max" | "min" | "near",
  target: number,
];

const orders: SeedOrder[] = [
  [2, 3, 10, false, 7, true, 4, "max", 250],
  [2, 5, 3, false, 7, false, 4, "max", 231],
  [4, 3, 3, false, 5, true, 2, "min", 42],
  [2, 5, 10, false, 6, false, 2, "min", 70],
  [3, 2, 4, false, 7, true, 5, "near", 110],
  [4, 3, 8, false, 7, false, 3, "near", 98],
  [2, 3, 5, true, 7, true, 1, "max", 300],
  [2, 5, 4, true, 5, false, 2, "max", 112],
  [3, 5, 9, true, 5, true, 2, "min", 48],
  [3, 5, 6, true, 7, false, 1, "min", 64],
  [3, 4, 5, true, 6, true, 2, "near", 157],
  [3, 5, 9, true, 7, false, 5, "near", 180],
];

function seedOrder([
  a,
  b,
  packet,
  whole,
  second,
  short,
  amount,
  goal,
  target,
]: SeedOrder): ReasoningCase {
  const scope = whole ? "두 밭의 씨앗 전체" : "나 밭의 씨앗";
  const rule = short
    ? `마지막 봉지를 채우는 데 $${amount}$알이 모자랍니다`
    : `$${amount}$알이 남습니다`;
  const task =
    goal === "max"
      ? "적으면서 가장 많도록"
      : goal === "min"
        ? "많으면서 가장 적도록"
        : "가장 가깝도록";
  const k = range(1, packet).find((n) => (a * n) % packet === 0)!;
  const first = a * k,
    other = b * k,
    size = first + other;
  const batch = whole ? size : other;
  const remainder = short ? second - amount : amount;
  const cycle = range(1, second).find((n) => (n * batch) % second === 0)!;
  const row = range(1, cycle).map((n) => n * batch);
  const remainders = row.map((value) => value % second);
  const begin = remainders.indexOf(remainder) + 1;
  const low = begin * size,
    high = (begin + cycle) * size;
  if (
    !begin ||
    (goal === "max"
      ? target !== high
      : goal === "min"
        ? target !== low
        : target <= low || target >= high)
  )
    throw new Error("목표와 포장 조건의 범위를 확인하세요.");
  const left = target - low,
    right = high - target;
  // Every target in these orders lies at or between the first two
  // feasible totals, including the two strict boundary questions.
  const winners =
    goal === "max" || (goal === "near" && left < right)
      ? [begin]
      : goal === "min" || (goal === "near" && left > right)
        ? [begin + cycle]
        : [begin, begin + cycle];
  const answer = tuples(winners.map((n) => [first * n, other * n]));
  const compare =
    goal === "near"
      ? `$${target}-${low}=${left}$알, $${high}-${target}=${right}$알만큼 차이가 난다. ${left === right ? "두 차이가 같으므로 둘 다 답이 된다." : `차이가 더 작은 $${left < right ? low : high}$알을 고른다.`}`
      : `$${target}$알도 두 봉지 조건을 만족하지만 전체가 이보다 ${goal === "max" ? "적어야" : "많아야"} 한다. 따라서 바로 ${goal === "max" ? "앞의" : "뒤의"} $${goal === "max" ? low : high}$알을 고른다.`;
  return printed({
    parameters: {
      ratio: [a, b],
      packet,
      whole,
      second,
      short,
      amount,
      goal,
      target,
    },
    branch: goal,
    content:
      `씨앗을 가 밭과 나 밭에 $${a}:${b}$의 비로 나누려고 합니다. 가 밭의 씨앗은 $${packet}$알씩 봉지에 담으면 남지 않습니다. ` +
      `${scope}${whole ? "를" : "을"} $${second}$알씩 봉지에 담으면 ${rule}. ` +
      `전체가 $${target}$알${goal === "near" ? "에" : "보다"} ${task} 나눌 때, 각 밭에 줄 씨앗 수를 (가, 나) 순으로 모두 쓰고 더 나은 경우가 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `$${a}:${b}$는 가장 간단한 자연수의 비이므로 가 밭에 $${a}$알, 나 밭에 $${b}$알씩 한 쌍으로 늘린다. 가 밭의 씨앗 수를 ${numbers(range(1, k).map((n) => n * a))} 순으로 늘리면 $${packet}$알씩 처음으로 꼭 맞게 담기는 수는 $${first}$알이다.`,
      `$${first}$알씩 빼도 가 밭의 수는 여전히 $${a}$의 배수이면서 $${packet}$의 배수이다. 이보다 작은 양으로는 두 조건을 만족할 수 없으므로 가 밭의 수는 반드시 $${first}$의 배수이다.`,
      `이때 $${first}\\div${a}=${k}$이므로 나 밭은 $${b}\\times${k}=${other}$알이다. 이 둘을 합친 $${first}+${other}=${size}$알을 한 묶음으로 보면 가 밭의 봉지 조건과 비가 언제나 맞는다.`,
      `두 번째에는 ${scope}${whole ? "를" : "을"} 세므로 묶음이 하나 늘 때마다 $${batch}$알씩 더 세어야 한다. ${short ? `마지막 봉지에 $${amount}$알이 모자라려면 그 봉지에 $${second}-${amount}=${remainder}$알이 들어 있어야 한다.` : `가득 찬 봉지를 빼고 $${remainder}$알이 남아야 한다.`}`,
      `$1$묶음부터 $${cycle}$묶음까지 세는 씨앗 수는 ${numbers(row)}이다. $${second}$알씩 담으면 ${row.map((n, i) => `$${n}=${second}\\times${Math.floor(n / second)}${remainders[i] ? `+${remainders[i]}` : ""}$`).join(", ")}이므로 $${begin}$묶음일 때만 $${remainder}$알이 남는다.`,
      `$${cycle}$묶음을 더할 때마다 $${batch}\\times${cycle}=${batch * cycle}$알이 늘어나 봉지 $${(batch * cycle) / second}$개가 꼭 찬다. 따라서 남는 수가 같은 순서로 되풀이된다. 처음으로 조건을 만족하는 두 수는 $${size}\\times${begin}=${low}$알과 $${size}\\times(${begin}+${cycle})=${high}$알이고 그 사이에는 조건에 맞는 수가 없다.`,
      compare,
      ...winners.map(
        (n) =>
          `전체 $${size * n}$알을 $${a}+${b}=${a + b}$등분하면 한 몫은 $${size * n}\\div${a + b}=${k * n}$알이다. 가 밭은 $${k * n}\\times${a}=${first * n}$알로 $${packet}$알씩 $${(first * n) / packet}$봉지이고 나 밭은 $${k * n}\\times${b}=${other * n}$알이다. ${scope}에 대해 $${batch * n}${short ? `+${amount}` : `-${amount}`}=${second}\\times${(batch * n + (short ? amount : -amount)) / second}$이므로 둘째 조건에도 맞는다.`,
      ),
      `따라서 (가, 나) 순으로 쓴 씨앗 수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `비에 맞추어 가 밭의 수가 $${a}$와 $${packet}$의 공배수임을 밝히고 두 밭을 $${first}$알, $${other}$알씩 늘리는 이유를 설명한다.`,
        partial: `가 밭이 $${first}$알일 때 나 밭이 $${other}$알임을 구했지만 모든 배분이 이 묶음으로 되는 이유를 밝히지 못한다.`,
        alternative: `전체를 $${a + b}$알씩 늘려 가 밭에 $${packet}$알씩 담기는 때를 모두 표시한다.`,
        error: `가 밭에 적용할 $${packet}$알씩의 봉지 조건을 나 밭에 적용한다.`,
      },
      {
        full: `${scope}에 한 묶음당 $${batch}$알을 적용하여 $${second}$알씩 담고 남는 수 ${numbers(remainders)}의 반복과 $${remainder}$알이 남는 위치를 밝힌다.`,
        partial: `${scope}에서 $${remainder}$알이 남는 첫 경우는 찾았으나 다음 경우까지의 간격을 설명하지 못한다.`,
        alternative: `${scope}${whole ? "를" : "을"} $${remainder}$알에서 $${second}$알씩 늘려 $${batch}$의 배수가 되는 때를 차례로 찾는다.`,
        error: short
          ? `$${amount}$알이 모자란다는 뜻을 $${amount}$알이 남는다는 뜻으로 읽는다.`
          : `$${amount}$알이 남는 경우에 $${amount}$알을 더해야 봉지가 꼭 찬다고 본다.`,
      },
      {
        full: `$${low}$알과 $${high}$알 사이에 다른 배분이 없음을 보이고 ${goal === "near" ? `$${target}$알과의 거리를` : `$${target}$알을 제외하는 조건을`} 이용하여 몫과 두 포장 조건을 확인한다.`,
        partial: `$${winners[0] * size}$알을 나누어 확인했으나 ${winners.length === 2 ? "다른 한 경우를 빠뜨린다" : "더 나은 경우를 배제하지 못한다"}.`,
        alternative: `$${target}$알에서 ${goal === "near" ? "양쪽으로 같은 수만큼" : goal === "max" ? "아래로" : "위로"} 한 알씩 살피며 두 봉지 조건과 배분 비가 함께 맞는 첫 지점을 찾고 나눈 수를 검산한다.`,
        error:
          goal !== "near"
            ? `$${target}$알 자체도 허용된다고 보고 정한다.`
            : left === right
              ? `차이가 $${left}$알로 같아도 전체가 적은 경우만 답한다.`
              : `$${Math.max(left, right)}$알 차이가 나는 쪽을 더 가깝다고 정한다.`,
      },
    ],
  });
}

export const seedPackets: ReasoningFamily = {
  id: "reasoning-g6-seed-packets",
  grade: "초6",
  section: "2-4-5 비례배분",
  title: "두 가지 봉지 조건에 맞는 씨앗 수",
  difficulty: "심화상",
  insight:
    "한쪽 몫이 온전히 포장되는 배분을 단위로 삼고, 다른 포장 조건의 나머지가 반복되는 때와 목표의 경계를 함께 판단해야 한다.",
  cases: orders.map(seedOrder),
  solve(content, figure) {
    const [a0, b0, p0, scope, q0, lack, left, w0, goal] = readPrompt(
      content,
      /^씨앗을 가 밭과 나 밭에 \$([1-9]):([1-9])\$의 비로 나누려고 합니다\. 가 밭의 씨앗은 \$([1-9]\d?)\$알씩 봉지에 담으면 남지 않습니다\. (두 밭의 씨앗 전체를|나 밭의 씨앗을) \$([1-9]\d?)\$알씩 봉지에 담으면 (?:마지막 봉지를 채우는 데 \$([1-9]\d?)\$알이 모자랍니다|\$([1-9]\d?)\$알이 남습니다)\. 전체가 \$([1-9]\d{0,2})\$알(보다 적으면서 가장 많도록|보다 많으면서 가장 적도록|에 가장 가깝도록) 나눌 때, 각 밭에 줄 씨앗 수를 \(가, 나\) 순으로 모두 쓰고 더 나은 경우가 없는 까닭을 설명하세요\.$/,
      figure,
    );
    const [a, b, p, q, target] = [a0, b0, p0, q0, w0].map(Number);
    const delta = Number(lack || left);
    if (delta >= q)
      throw new Error("한 봉지에 남거나 모자라는 수가 맞지 않습니다.");
    // Scan actual totals, not packet cycles. Adding p*q copies of the
    // ratio preserves both packaging tests, so one such stretch suffices.
    let distance = Infinity;
    const results: number[][] = [];
    for (let total = 1; total <= target + (a + b) * p * q; total++) {
      if (
        (goal.startsWith("보다 적") && total >= target) ||
        (goal.startsWith("보다 많") && total <= target)
      )
        continue;
      const x = (total * a) / (a + b),
        y = total - x;
      if (x % p !== 0) continue;
      const counted = scope.startsWith("두") ? total : y;
      if ((counted + (lack ? delta : -delta)) % q !== 0) continue;
      const diff = Math.abs(total - target);
      if (diff > distance) continue;
      if (diff < distance) results.length = 0;
      results.push([x, y]);
      distance = diff;
    }
    return tuples(requireResults(results));
  },
};
