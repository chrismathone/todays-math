import { gcd } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt } from "../upper/shared";

type Intervals = [bell: number, drum: number];
const rhythms: Intervals[] = [
  [0.2, 0.35],
  [0.24, 0.66],
  [0.4, 0.72],
  [0.3, 0.55],
  [0.35, 0.6],
  [0.4, 0.65],
  [0.6, 0.84],
  [0.25, 0.6],
  [0.49, 0.7],
  [0.35, 0.8],
  [0.64, 0.88],
  [0.56, 0.72],
];

function duet([bell, drum]: Intervals): ReasoningCase {
  const b = Math.round(100 * bell),
    d = Math.round(100 * drum);
  const common = gcd(b, d);
  const short = b / common,
    long = d / common;
  // Cumulative count strictly before each drum beat. The joint beat
  // at the right endpoint has to be removed before taking differences.
  const elapsed = range(1, short).map((i) => long * i);
  const before = elapsed.map((t) => Math.floor((t - 1) / short));
  const runs = before.map((n, i) => n - (before[i - 1] ?? 0));
  const joined = runs.slice(1).map((n, i) => runs[i] + n);
  const single = Math.max(...runs),
    best = Math.max(...joined);
  const winners = range(1, joined.length).filter((i) => joined[i - 1] === best);
  const losing = joined.findIndex((n) => n !== best);
  if (losing < 0 || single >= best)
    throw Error("지울 위치에 따라 최대 횟수가 달라져야 합니다.");
  const sample = winners[0];
  const answer = `종소리 최대 $${best}$번, 지운 북소리는 ${winners.map((i) => `$${i}$번째`).join(", ")}`;
  const counts = elapsed
    .slice(0, -1)
    .map(
      (t, i) =>
        `$${long}\\times${i + 1}=${t}=${short}\\times${before[i]}+${t % short}$이므로 $${before[i]}$번`,
    );
  const gaps = runs.map(
    (n, i) => `$${before[i]}-${before[i - 1] ?? 0}=${n}$번`,
  );
  const add = joined.map(
    (n, i) => `$${i + 1}$번째는 $${runs[i]}+${runs[i + 1]}=${n}$번`,
  );
  return printed({
    parameters: { bell, drum },
    branch:
      best === single * 2
        ? "가장 긴 두 묶음이 이어지는 경우"
        : "가장 긴 묶음끼리 붙일 수 없는 경우",
    content: `종과 북을 각각 일정한 시간 간격으로 친다. 종을 치는 간격과 북을 치는 간격의 비는 $${bell}:${drum}$이다. 두 악기를 함께 친 직후부터 다음에 함께 치기 직전까지의 소리만 녹음했다.\n\n녹음에서 북소리 한 번만 지우면 종소리는 최대 몇 번 연달아 들리는지 구하시오. 이때 지운 북소리가 녹음에서 몇 번째 북소리인지 모두 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `두 악기를 치는 간격을 같은 배로 바꾸어도 소리가 나는 순서는 변하지 않는다. 비를 가장 간단한 자연수의 비로 고치면 두 소리가 다시 겹칠 때까지의 순서를 작은 수로 따질 수 있다.`,
      `두 항에 $100$을 함께 곱하면 $${bell}\\times100=${b}$, $${drum}\\times100=${d}$이다. 두 수의 최대공약수 $${common}$으로 나누면 $${b}\\div${common}=${short}$, $${d}\\div${common}=${long}$이다. $${short}$와 $${long}$의 공약수는 $1$뿐이므로 간단한 비는 $${short}:${long}$이다.`,
      `처음 함께 친 때를 $0$으로 두고 같은 길이의 시간 한 칸을 정하여 종은 $${short}$칸마다, 북은 $${long}$칸마다 친다고 볼 수 있다. 다시 함께 칠 때는 두 수의 공배수만큼 지나야 한다. 두 수의 공약수가 $1$뿐이므로 최소공배수는 $${short}\\times${long}=${short * long}$이다.`,
      `마지막에 함께 친 소리는 빠진다. 따라서 종은 $${short * long}\\div${short}=${long}$번 중 $${long}-1=${long - 1}$번, 북은 $${short * long}\\div${long}=${short}$번 중 $${short}-1=${short - 1}$번이 녹음된다.`,
      `북을 칠 때까지 지난 칸 수를 $${short}$로 나누면 그때까지 녹음된 종소리의 수를 알 수 있다. 녹음 중에는 두 소리가 겹치지 않으므로 나머지는 항상 $0$보다 크고 $${short}$보다 작다.`,
      ...range(0, Math.ceil(counts.length / 3) - 1).map(
        (i) =>
          `녹음된 $${i * 3 + 1}$번째 북소리부터 차례로 계산하면 ${counts.slice(i * 3, i * 3 + 3).join(", ")}이다.`,
      ),
      `북소리를 경계로 종소리를 나누면 처음과 끝을 포함해 $${short - 1}+1=${short}$묶음이다. 각 시점까지 센 종소리 수에서 바로 전 시점까지 센 수를 빼면 각 묶음에서 종소리가 이어지는 횟수는 차례로 ${gaps.join(", ")}이다.`,
      `북소리를 한 번 지우면 그 소리 바로 앞뒤의 두 묶음만 이어지고 나머지 묶음은 그대로이다. 지울 북소리의 순서에 따라 이어지는 횟수는 ${add.join(", ")}이다.`,
      `그대로인 묶음은 길어도 $${single}$번이고 $${single}<${best}$이다. ${best === 2 * single ? `$${sample}$번째를 지우면 가장 긴 두 묶음이 만나 $${single}+${single}=${best}$번이 된다. 두 묶음을 붙여 이보다 길게 만들 수는 없다.` : `$${single}$번씩인 두 묶음이 이웃한 곳이 없으므로 $${single}+${single}=${2 * single}$번을 만들 수 없다. $${sample}$번째를 지우면 $${runs[sample - 1]}+${runs[sample]}=${best}$번이 되고, 더 큰 합은 없다.`}`,
      `실제로 각 묶음의 횟수를 합하면 $${runs.join("+")}=${long - 1}$번으로 녹음된 종소리 수와 같다. 어느 한 북소리만 지워도 종소리 수는 그대로이고 북소리만 $${short - 1}-1=${short - 2}$번으로 줄어든다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      {
        full: `같은 수를 곱하고 나누어 $${short}:${long}$으로 고치고 처음 다시 겹치는 때가 $${short * long}$칸 뒤임을 밝힌다.`,
        partial: `두 항을 $${b}:${d}$로 고치지만 처음 함께 칠 때를 찾지 못한다.`,
        alternative: `간격을 $${b}$칸, $${d}$칸으로 잡고 각각의 배수를 나열하여 처음 일치하는 $${b * long}$칸까지의 순서를 구한다.`,
        error: `$${short}:${long}$을 시간 간격의 비 대신 소리가 나는 횟수의 비로 읽는다.`,
      },
      {
        full: `양 끝의 소리를 제외하여 종 $${long - 1}$번, 북 $${short - 1}$번을 세고 종소리 묶음별 횟수 ${numbers(runs)}를 찾는다.`,
        partial: `녹음된 종소리 수 $${long - 1}$번은 구했지만 북소리 사이마다 몇 번인지 찾지 못한다.`,
        alternative: `$${short}$의 배수와 $${long}$의 배수를 $${short * long}$ 직전까지 한 줄에 작은 순서로 쓰고 북소리 전후의 종소리를 직접 센다.`,
        error: `녹음되지 않은 마지막 소리까지 세어 종이 $${long}$번 울린 것으로 본다.`,
      },
      {
        full: `바로 앞뒤의 묶음만 합쳐지는 이유를 밝히고 $${best}$번이 되는 위치 ${numbers(winners)}를 빠짐없이 구한다.`,
        partial: `$${sample}$번째 북소리를 지워 $${best}$번이 되는 예만 찾는다.`,
        alternative: `전체 녹음 순서에서 북소리의 위치를 하나씩 지우고 끊기지 않는 종소리가 $${best}$번을 넘는 경우가 없음을 보인다.`,
        error: `$${losing + 1}$번째를 지워서 붙는 $${joined[losing]}$번만 확인하고 $${sample}$번째를 지우는 경우를 놓친다.`,
      },
    ],
  });
}

export const duetFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-duet",
  grade: "초6",
  section: "2-4-2 간단한 자연수의 비로 나타내기",
  difficulty: "심화상",
  title: "녹음에서 빠진 북소리",
  insight:
    "간격의 비를 공약수가 $1$뿐인 두 자연수의 비로 바꾸어 처음 다시 겹치기까지의 순서를 복원하고 한 소리를 지워 이어 붙일 수 있는 묶음을 구별한다.",
  cases: rhythms.map(duet),
  solve(content, figure) {
    const [x, y] = readPrompt(
      content,
      /^종과 북을 각각 일정한 시간 간격으로 친다\. 종을 치는 간격과 북을 치는 간격의 비는 \$0\.(\d?[1-9]):0\.(\d?[1-9])\$이다\. 두 악기를 함께 친 직후부터 다음에 함께 치기 직전까지의 소리만 녹음했다\.\n\n녹음에서 북소리 한 번만 지우면 종소리는 최대 몇 번 연달아 들리는지 구하시오\. 이때 지운 북소리가 녹음에서 몇 번째 북소리인지 모두 쓰고 이유를 설명하시오\.$/,
      figure,
    );
    const bell = Number(x.padEnd(2, "0")),
      drum = Number(y.padEnd(2, "0"));
    let nextBell = bell,
      nextDrum = drum;
    const sounds: string[] = [];
    while (nextBell !== nextDrum) {
      if (nextBell < nextDrum) {
        sounds.push("종");
        nextBell += bell;
      } else {
        sounds.push("북");
        nextDrum += drum;
      }
    }
    const outcomes: number[] = [];
    for (const [i, sound] of sounds.entries()) {
      if (sound !== "북") continue;
      const after = sounds.filter((_, j) => j !== i).join("");
      outcomes.push(Math.max(...after.split("북").map((s) => s.length)));
    }
    if (!outcomes.length || !sounds.includes("종"))
      throw Error("두 소리가 모두 녹음되어야 합니다.");
    const max = Math.max(...outcomes);
    const indexes = outcomes.flatMap((n, i) =>
      n === max ? [`$${i + 1}$번째`] : [],
    );
    return `종소리 최대 $${max}$번, 지운 북소리는 ${indexes.join(", ")}`;
  },
};
