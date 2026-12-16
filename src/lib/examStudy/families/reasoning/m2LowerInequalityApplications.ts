import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "일차부등식의 응용";
const tex = String.raw;

const printAnswer = (count: number) => `최대 $${count}$장이다.`;

function readPrint(content: string) {
  const [seconds, cutoff, pauseStart, pause, limit] = read(
    content,
    /^한 기계로 이름표를 한 장씩 연속해서 인쇄한다\. 한 장을 인쇄하는 데 \$(\d+)\$초가 걸린다\. \$(\d+)\$장 이하를 인쇄할 때에는 점검하지 않는다\. 그보다 많이 인쇄할 때에는 처음 \$(\d+)\$장을 인쇄한 직후, 다음 장을 인쇄하기 전에 기계를 \$(\d+)\$초 동안 멈추고 한 번 점검해야 한다\. 인쇄를 시작한 순간부터 \$(\d+)\$초 안에 인쇄를 마쳐야 한다\. 점검 시간도 이 제한 시간에 포함되며, 완성된 이름표만 장수에 넣는다\. 최대 몇 장을 인쇄할 수 있는지 구하고, 한 장 더 인쇄할 수 없는 이유를 설명하시오\.$/,
  ).map(Number);
  requireCondition(
    seconds > 0 &&
      cutoff > 0 &&
      pauseStart === cutoff &&
      pause > 0 &&
      cutoff * seconds <= limit,
  );
  let elapsed = 0;
  let count = 0;
  while (elapsed <= limit) {
    if (count === cutoff) elapsed += pause;
    elapsed += seconds;
    if (elapsed <= limit) count++;
  }
  return { count, seconds, cutoff, pause, limit };
}

const printPause: ReasoningFamily = {
  id: "reasoning-m2-lower-print-pause-capacity",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "점검 시간이 붙는 경계에서 최대 인쇄량 구하기",
  insight:
    "점검을 하지 않는 범위와 한 번 하는 범위의 시간을 각각 나타낸다. 두 번째 부등식의 해가 점검의 적용 범위에 들어가는지 확인해 최대 장수를 정한다.",
  cases: range(6, 13).flatMap((cutoff) =>
    [3, 4].flatMap((seconds) =>
      [false, true].map((crossCutoff) => {
        const pause = (4 + (cutoff % 2)) * seconds;
        const limit =
          (cutoff + 2) * seconds +
          (crossCutoff ? pause + (cutoff % seconds) : 1);
        const withoutPause = cutoff * seconds;
        const afterPause = limit - pause;
        const upper = Math.floor(afterPause / seconds);
        const count = crossCutoff ? upper : cutoff;
        const next = count + 1;
        const nextElapsed = next * seconds + pause;
        return {
          parameters: { seconds, cutoff, pause, limit },
          branch: crossCutoff
            ? "점검 뒤에도 인쇄 가능"
            : "점검 직전까지만 가능",
          content: tex`한 기계로 이름표를 한 장씩 연속해서 인쇄한다. 한 장을 인쇄하는 데 $${seconds}$초가 걸린다. $${cutoff}$장 이하를 인쇄할 때에는 점검하지 않는다. 그보다 많이 인쇄할 때에는 처음 $${cutoff}$장을 인쇄한 직후, 다음 장을 인쇄하기 전에 기계를 $${pause}$초 동안 멈추고 한 번 점검해야 한다. 인쇄를 시작한 순간부터 $${limit}$초 안에 인쇄를 마쳐야 한다. 점검 시간도 이 제한 시간에 포함되며, 완성된 이름표만 장수에 넣는다. 최대 몇 장을 인쇄할 수 있는지 구하고, 한 장 더 인쇄할 수 없는 이유를 설명하시오.`,
          ...response(
            printAnswer(count),
            tex`완성한 이름표의 장수를 양의 정수 $x$로 나타낸다. 장당 $${seconds}$초가 걸리므로 실제 인쇄에 드는 시간은 $${seconds}x$초이다.`,
            mark(
              tex`$x\le ${cutoff}$이면 점검이 없으므로 $${seconds}x\le${limit}$이어야 한다. $x>${cutoff}$이면 인쇄 시간에 점검 시간이 한 번 더해지므로 $${seconds}x+${pause}\le${limit}$이어야 한다.`,
              "점검을 한 번 받는 경우 또는 받지 않는 경우 중 한 가지의 제한 시간 부등식을 바르게 세웠다.",
              "제한 시간에서 점검 시간을 먼저 빼고 두 경우에 쓸 수 있는 인쇄 시간을 비교해도 된다.",
              "점검 시간을 매 장에 더했거나, 점검을 하는 범위와 하지 않는 범위에 같은 부등식을 적용했다.",
            ),
            tex`점검을 하지 않는 범위에서 마지막인 $${cutoff}$장은 $${seconds}\times${cutoff}=${withoutPause}$초가 걸린다. $${withoutPause}\le${limit}$이므로 이 장수는 가능하다.`,
            mark(
              crossCutoff
                ? tex`점검을 하는 경우 $${seconds}x\le${limit}-${pause}=${afterPause}$이다. $${seconds}\times${count}=${seconds * count}\le${afterPause}$이고 $${seconds}\times${next}=${seconds * next}>${afterPause}$이므로 이 부등식을 만족하는 가장 큰 정수는 $${count}$이다. $${count}>${cutoff}$이므로 점검을 하는 범위에도 들어간다.`
                : tex`점검을 하는 경우 $${seconds}x\le${limit}-${pause}=${afterPause}$이다. $${seconds}\times${upper}=${seconds * upper}\le${afterPause}$이고 $${seconds}\times${upper + 1}=${seconds * (upper + 1)}>${afterPause}$이므로 정수 $x$는 $${upper}$ 이하여야 한다. 그런데 점검을 하는 범위에서는 $x>${cutoff}$이므로 이 두 조건을 함께 만족하는 장수는 없다.`,
              "점검 뒤에 쓸 수 있는 인쇄 시간을 구했거나, 두 범위 중 하나에서 가장 큰 장수를 바르게 확인했다.",
              "점검이 필요한 첫 장수와 제한 시간의 차를 직접 계산해도 된다.",
              "점검 시간 부등식만 풀고 구한 장수가 점검 적용 범위에 드는지 확인하지 않았다.",
            ),
            tex`따라서 최대 $${count}$장을 인쇄할 수 있다. 한 장을 더 인쇄하려면 $${seconds}\times${next}+${pause}=${nextElapsed}$초가 필요하다. $${nextElapsed}>${limit}$이고 인쇄 장수가 늘면 걸리는 시간도 늘므로 그보다 많은 장수는 가능하지 않다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    return printAnswer(readPrint(content).count);
  },
  methodEvidence(content) {
    const { count, seconds, cutoff, pause, limit } = readPrint(content);
    return [
      [tex`x\le ${cutoff}`, tex`${seconds}x+${pause}\le${limit}`],
      [
        tex`${limit}-${pause}=${limit - pause}`,
        `$${count > cutoff ? count : Math.floor((limit - pause) / seconds)}$`,
      ],
    ];
  },
};

const alarmAnswer = (early: number, late: number, duration: number) =>
  `시작 시각부터 $${early}$분 후까지와, $${late}$분 후부터 $${duration}$분 후까지의 측정 시각에서 경보가 켜진다. 앞 범위에서는 가 물통에, 뒤 범위에서는 나 물통에 물이 더 많다.`;

function readAlarm(content: string) {
  const parts = read(
    content,
    /^처음에 가 물통에는 \$(\d+)\$리터, 나 물통에는 \$(\d+)\$리터의 물이 있다\. 두 물통에 동시에 물을 넣기 시작하여 가 물통에는 매분 \$(\d+)\$리터, 나 물통에는 매분 \$(\d+)\$리터씩 일정하게 넣는다\. 물은 넘치지 않는다\. 시작 시각과 그로부터 \$(\d+)\$분 후까지, 매 \$1\$분마다 두 물통에 든 물의 양을 잰다\. 각 측정 시각에 많은 양에서 적은 양을 뺀 값이 \$(\d+)\$리터( 이상이면|보다 크면) 경보가 켜지고, 두 양이 같을 때의 차는 \$0\$리터로 한다\. 경보가 켜지는 측정 시각을 모두 구하고, 어느 물통에 물이 더 많은지 각 범위에 대해 설명하시오\.$/,
  );
  const [startA, startB, rateA, rateB, duration, threshold] = parts.map(Number);
  const includingEquality = parts[6].trim() === "이상이면";
  requireCondition(
    startA > startB && rateB > rateA && threshold > 0 && duration > 0,
  );
  const earlyTimes: number[] = [];
  const lateTimes: number[] = [];
  let a = startA;
  let b = startB;
  for (let time = 0; time <= duration; time++) {
    const diff = Math.abs(a - b);
    if (diff > threshold || (includingEquality && diff === threshold)) {
      (a > b ? earlyTimes : lateTimes).push(time);
    }
    a += rateA;
    b += rateB;
  }
  requireCondition(earlyTimes[0] === 0 && lateTimes.at(-1) === duration);
  return {
    early: earlyTimes.at(-1)!,
    late: lateTimes[0],
    startA,
    startB,
    rateA,
    rateB,
    duration,
    threshold,
  };
}

const waterAlarm: ReasoningFamily = {
  id: "reasoning-m2-lower-water-level-alarm",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 물통에서 양이 더 많은 쪽이 바뀌는 경보 시각",
  insight:
    "큰 양에서 작은 양을 빼려면 어느 물통에 물이 더 많은지 구분해야 한다. 반대 방향의 두 일차부등식을 세워 경보가 켜지는 두 범위를 찾는다.",
  cases: range(0, 7).flatMap((index) =>
    [4, 5].flatMap((speedDifference) =>
      [true, false].map((includingEquality) => {
        const meeting = 5 + index;
        const rateA = 2 + (index % 3);
        const rateB = rateA + speedDifference;
        const initialDifference = meeting * speedDifference;
        const startB = 10 + index;
        const startA = startB + initialDifference;
        const duration = meeting + 5;
        const threshold = 2 * speedDifference - (index % 2);
        const earlyDifference = initialDifference - threshold;
        const lateDifference = initialDifference + threshold;
        const early = includingEquality
          ? Math.floor(earlyDifference / speedDifference)
          : Math.ceil(earlyDifference / speedDifference) - 1;
        const late = includingEquality
          ? Math.ceil(lateDifference / speedDifference)
          : Math.floor(lateDifference / speedDifference) + 1;
        const reaches = includingEquality ? tex`\ge` : ">";
        const earlySymbol = includingEquality ? tex`\le` : "<";
        const answer = alarmAnswer(early, late, duration);
        return {
          parameters: {
            startA,
            startB,
            rateA,
            rateB,
            duration,
            threshold,
            includingEquality,
          },
          branch: includingEquality
            ? "차이가 기준과 같아도 경보"
            : "차이가 기준보다 커야 경보",
          content: tex`처음에 가 물통에는 $${startA}$리터, 나 물통에는 $${startB}$리터의 물이 있다. 두 물통에 동시에 물을 넣기 시작하여 가 물통에는 매분 $${rateA}$리터, 나 물통에는 매분 $${rateB}$리터씩 일정하게 넣는다. 물은 넘치지 않는다. 시작 시각과 그로부터 $${duration}$분 후까지, 매 $1$분마다 두 물통에 든 물의 양을 잰다. 각 측정 시각에 많은 양에서 적은 양을 뺀 값이 $${threshold}$리터${includingEquality ? " 이상이면" : "보다 크면"} 경보가 켜지고, 두 양이 같을 때의 차는 $0$리터로 한다. 경보가 켜지는 측정 시각을 모두 구하고, 어느 물통에 물이 더 많은지 각 범위에 대해 설명하시오.`,
          ...response(
            answer,
            tex`시작한 뒤 지난 시간을 $t$분이라 하면 측정 시각의 $t$는 $0$부터 $${duration}$까지의 정수이다. 이때 가 물통과 나 물통의 물의 양은 각각 $(${startA}+${rateA}t)$리터와 $(${startB}+${rateB}t)$리터이다.`,
            mark(
              tex`가 물통이 더 많은 경우 가에서 나를 빼면 $${initialDifference}-${speedDifference}t$이다. 나 물통이 더 많은 경우 나에서 가를 빼면 $${speedDifference}t-${initialDifference}$이다. 따라서 경보가 켜지려면 $${initialDifference}-${speedDifference}t${reaches}${threshold}$ 또는 $${speedDifference}t-${initialDifference}${reaches}${threshold}$이어야 한다.`,
              "두 물통의 양을 식으로 나타냈거나, 어느 한쪽이 더 많은 경우의 경보 부등식을 세웠다.",
              "두 양의 차가 기준을 넘는 두 경우를 각각 나누어 써도 된다.",
              "두 물통 중 항상 같은 쪽이 더 많다고 가정하여 한 쪽 부등식만 적용했다.",
            ),
            tex`두 양이 같아지는 때에는 차가 $0$이므로 경보가 켜지지 않는다. 각 부등식은 차가 양수인 경우를 나타내며, ${includingEquality ? "차가 기준과 같아도 경보가 켜진다" : "차가 기준과 같으면 경보가 켜지지 않는다"}.`,
            mark(
              tex`앞쪽 부등식을 정리하면 $${speedDifference}t${earlySymbol}${initialDifference}-${threshold}=${earlyDifference}$이고, $${speedDifference}$로 나누면 $t${earlySymbol}\dfrac{${earlyDifference}}{${speedDifference}}$이다. 뒤쪽 부등식은 $${speedDifference}t${reaches}${initialDifference}+${threshold}=${lateDifference}$이므로 $t${reaches}\dfrac{${lateDifference}}{${speedDifference}}$이다. 이를 $0$ 이상 $${duration}$ 이하의 정수에 적용하면 앞 범위는 $0\le t\le${early}$, 뒤 범위는 $${late}\le t\le${duration}$이다.`,
              "두 부등식 중 하나를 바르게 풀어 그 범위의 첫 시각 또는 마지막 시각을 확인했다.",
              "두 양의 차가 매분 줄거나 커지는 양을 이용해 각 경계에 이웃한 측정값을 비교해도 된다.",
              "등호가 있는지 확인하지 않고 분수 경계를 가까운 정수로 반올림했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { early, late, duration } = readAlarm(content);
    return alarmAnswer(early, late, duration);
  },
  methodEvidence(content) {
    const { early, late, duration, startA, startB, rateA, rateB } =
      readAlarm(content);
    return [
      [
        `${startA - startB}-${rateB - rateA}t`,
        `${rateB - rateA}t-${startA - startB}`,
      ],
      [tex`0\le t\le${early}`, tex`${late}\le t\le${duration}`],
    ];
  },
};

export const m2LowerInequalityApplications = [printPause, waterAlarm];
