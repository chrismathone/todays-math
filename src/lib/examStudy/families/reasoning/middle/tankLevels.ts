import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction, readPrompt, tuples } from "./shared";

// Start volume, low and high marks, corresponding crossing gaps, hold,
// observation time and volume. The observation lies below, between or
// above the two marks. Both readings of its time must be viable.
const readings = [
  [6, 18, 24, 28, 20, 4, 24, 30],
  [8, 14, 20, 20, 5, 0, 15, 18],
  [14, 56, 63, 21, 12, 3, 40, 49],
  [9, 18, 36, 25, 15, 0, 20, 54],
  [14, 42, 56, 35, 15, 5, 40, 49],
  [16, 64, 72, 10, 5, 0, 20, 56],
  [21, 28, 49, 62, 32, 2, 24, 63],
  [14, 28, 49, 24, 6, 0, 16, 42],
  [4, 16, 24, 29, 11, 2, 28, 20],
  [4, 8, 20, 50, 20, 0, 15, 24],
  [9, 63, 72, 18, 11, 4, 30, 54],
  [7, 21, 42, 54, 27, 0, 36, 49],
  [6, 12, 18, 36, 12, 4, 25, 16],
  [6, 18, 36, 32, 8, 0, 20, 30],
  [18, 27, 54, 52, 28, 4, 42, 72],
  [12, 42, 48, 16, 8, 0, 28, 36],
] as const;

function make([
  initial,
  low,
  high,
  wide,
  narrow,
  hold,
  time,
  seen,
]: (typeof readings)[number]): ReasoningCase {
  const rise = high - low,
    shrink = wide - narrow;
  const peak = high + ((narrow - hold) * rise) / shrink;
  const gap = wide - ((seen - low) * shrink) / rise;
  const readingsAt = [time - gap, time].map((up) => {
    const down = up + gap;
    const top = (up * (peak - initial)) / (seen - initial);
    const drain = top + hold;
    const empty = down + ((down - drain) * seen) / (peak - seen);
    if (
      !(0 < up && up < top && drain < down && down < empty) ||
      ![up, down, top, empty].every(Number.isInteger)
    )
      throw new Error("수조의 두 경로를 확인하세요.");
    return { up, down, top, drain, empty };
  });
  const answer = tuples(readingsAt.map(({ top, empty }) => [top, empty]));
  const transition = hold
    ? `$${hold}$분 동안 물의 양을 그대로 둔 뒤`
    : "곧바로";
  const endGap = hold
    ? `물이 가장 많을 때의 첫 시각은 물을 다 넣은 때, 마지막 시각은 물을 빼기 시작한 때다. 두 시각의 간격은 $${hold}$분이다.`
    : "물을 넣다가 곧바로 빼므로 물의 양이 가장 많을 때 두 시각이 일치한다.";
  const gapAtPeak = hold ? `(${narrow}-${hold})` : String(narrow);
  const pairs = tuples(readingsAt.map(({ up, down }) => [up, down]));
  return {
    parameters: { initial, low, high, wide, narrow, hold, time, seen },
    branch: hold ? "flat-top" : "immediate-drain",
    content: `처음에 물이 $${initial}$ L 들어 있는 수조에 물을 넣다가 ${transition} 물을 빼서 수조를 비웠다. 물을 넣을 때와 뺄 때의 속도는 각각 일정했다. 물의 양이 $${low}$ L였던 두 시각의 간격은 $${wide}$분, $${high}$ L였던 두 시각의 간격은 $${narrow}$분이었다. 시작한 지 $${time}$분 후에는 물이 $${seen}$ L 들어 있었다. 물을 다 넣은 때와 수조가 빈 때는 시작한 지 각각 몇 분 후인가? 가능한 짝을 모두 구하고 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `처음 양과 최대량 사이에서 물이 $x$ L인 첫 시각과 마지막 시각의 차를 $D(x)$분으로 놓는다. 물을 넣고 빼는 속도가 각각 일정하므로 $x$가 $1$씩 커질 때마다 첫 시각은 일정한 시간씩 늦어지고 마지막 시각은 일정한 시간씩 빨라진다. 따라서 $D(x)$는 일차함수이고, $D(x)=${wide}-\\frac{${wide}-${narrow}}{${high}-${low}}(x-${low})$이다.`,
      `${endGap} 따라서 가장 많을 때의 물의 양은 $${high}+${gapAtPeak}\\times\\frac{${rise}}{${shrink}}=${peak}$ L이다.`,
      `$D(${seen})=${wide}-\\frac{${shrink}}{${rise}}(${seen}-${low})=${gap}$이다. $${time}$분 후가 두 번째라면 첫 번째는 $${time}-${gap}=${time - gap}$분 후이고, 첫 번째라면 두 번째는 $${time}+${gap}=${time + gap}$분 후다.`,
      `물을 넣을 때는 처음 $${initial}$ L에서 늘어난 양에 시간이 비례한다. 물을 뺄 때는 $${peak}$ L에서 $${seen}$ L까지 줄어드는 데 걸린 시간으로 남은 $${seen}$ L를 비우는 시간을 구한다.`,
      ...readingsAt.map(
        ({ up, down, top, drain, empty }) =>
          `$${up}$분 후와 $${down}$분 후에 $${seen}$ L가 되면 물을 다 넣은 때는 $${up}\\times\\frac{${peak}-${initial}}{${seen}-${initial}}=${top}$분 후다. $${hold ? `${top}+${hold}=` : ""}${drain}$분 후부터 물을 빼므로 수조가 빈 때는 $${down}+(${down}-${drain})\\times\\frac{${seen}}{${peak}-${seen}}=${empty}$분 후다.`,
      ),
      `두 경우 모두 $${seen}$ L를 한 번은 물을 넣을 때, 한 번은 뺄 때 지난다. 각 경우의 시간 간격은 $${seen}$ L와 $${peak}$ L에서 $D(x)$와 같다. 서로 다른 두 값에서 일치하는 일차함수는 같으므로 $${low}$ L와 $${high}$ L의 기록도 맞는다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 통과 시각의 변화로 간격도 일차함수임을 보이고 물의 양이 $${rise}$ L 늘 때 간격이 $${shrink}$분 줄어듦을 구했다.`,
        partial: `$${low}$ L에서 $${high}$ L로 바뀌면 간격이 $${shrink}$분 줄어듦을 계산했다.`,
        alternative: `물 $${rise}$ L를 넣는 시간과 빼는 시간의 합이 $${wide}-${narrow}=${shrink}$분임을 이용해 물의 양이 달라질 때의 시간 간격을 구했다.`,
        error: `두 기록의 차 $${shrink}$분을 $${rise}$ L를 넣는 데만 걸린 시간으로 보았다.`,
      },
      {
        full: `최대일 때 간격이 $${hold}$분임을 이용해 물의 최대량 $${peak}$ L와 관측한 $${seen}$ L에서의 간격 $${gap}$분을 모두 구했다.`,
        partial: `최대일 때 두 시각의 간격을 $${hold}$분으로 잡아 물의 최대량을 구할 식을 세웠다.`,
        alternative: `$${high}$ L에서 최대까지 물을 넣고 다시 $${high}$ L까지 빼는 데만 $${narrow - hold}$분이 걸리므로 비례를 이용해 물의 최대량과 두 통과 시각의 차를 구했다.`,
        error: hold
          ? `물의 양이 최대일 때의 간격을 $${hold}$분 대신 $0$분으로 놓았다.`
          : `두 번째 기록 $${high}$ L를 물의 최대량으로 보아 두 시각이 $${narrow}$분 차이 나는 이유를 설명하지 못했다.`,
      },
      {
        full: `$${time}$분 후에 물을 넣는 중일 때와 빼는 중일 때를 나누어 ${pairs} 두 쌍이 전부임을 보였다.`,
        partial: `$${seen}$ L인 시각 중 한 쌍을 간격 $${gap}$분에 맞게 복원했다.`,
        alternative: `관측 시각 $${time}$분이 물을 넣는 선분 위에 있을 때와 빼는 선분 위에 있을 때를 따로 그려 두 경로를 만들었다.`,
        error: `$${time}$분에는 반드시 물을 넣고 있었다고 가정해 $${time - gap}$분에 먼저 $${seen}$ L가 되는 경우를 놓쳤다.`,
      },
      {
        full: `처음 $${initial}$ L와 최대 $${peak}$ L를 기준으로 두 구간의 변화를 각각 계산하고, 두 경우 모두 통과 순서와 기록이 맞음을 확인했다.`,
        partial: `$${seen}$ L인 두 시각을 올바르게 짝지은 한 경우에 대해 물을 다 넣은 때와 수조가 빈 때를 모두 구했다.`,
        alternative: `각 경우에 증가하는 그래프를 $${peak}$ L까지 연장하고 감소하는 그래프를 $0$ L까지 연장해 두 시각과 기록을 검산했다.`,
        error: `물을 넣은 시간을 구할 때 처음 $${initial}$ L가 들어 있던 것을 무시하고 $${peak}$ L 전체를 넣은 것으로 계산했다.`,
      },
    ],
  };
}

export const tankLevels: ReasoningFamily = {
  id: "reasoning-m2-tank-levels",
  grade: "중2",
  section: "일차함수의 활용(속력, 도형, 기타)",
  title: "두 번 지나간 눈금으로 수조의 변화 복원하기",
  difficulty: "심화상",
  insight:
    "두 통과 시각의 간격이 물의 양에 따라 일정하게 변한다는 사실을 찾아야 한다. 한 번의 관측은 증가 중이거나 감소 중일 수 있으므로 두 그래프를 모두 복원하고 실제 가능한지 확인해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const [initial, hold, low, wide, high, narrow, time, seen] = readPrompt(
      content,
      figure,
      /^처음에 물이 \$(\d+)\$ L 들어 있는 수조에 물을 넣다가 (곧바로|\$\d+\$분 동안 물의 양을 그대로 둔 뒤) 물을 빼서 수조를 비웠다\. 물을 넣을 때와 뺄 때의 속도는 각각 일정했다\. 물의 양이 \$(\d+)\$ L였던 두 시각의 간격은 \$(\d+)\$분, \$(\d+)\$ L였던 두 시각의 간격은 \$(\d+)\$분이었다\. 시작한 지 \$(\d+)\$분 후에는 물이 \$(\d+)\$ L 들어 있었다\. 물을 다 넣은 때와 수조가 빈 때는 시작한 지 각각 몇 분 후인가\? 가능한 짝을 모두 구하고 다른 경우가 없는 이유를 설명하시오\.$/,
    ).map((value) => Number(value.match(/\d+/)?.[0] ?? 0)); // 곧바로 = 0분
    if (
      initial > low ||
      low >= high ||
      wide <= narrow ||
      narrow <= hold ||
      seen === initial
    )
      throw new Error("수량이나 시간 간격이 잘못되었습니다.");

    // Fit the two times per litre and the empty time directly.
    // At volume x the two clocks read (x-initial)*up and finish-x*down.
    // Keep times scaled by den until the final division. For a reading
    // on the falling line eliminate finish via finish=time+seen*down.
    const sign = Math.sign(seen - initial);
    const den = (high - low) * Math.abs(seen - initial);
    const answers: string[] = [];
    for (const filling of [false, true]) {
      if (filling && seen < initial) continue;
      const up = filling
        ? time * (high - low)
        : sign *
          ((time - wide) * (high - seen) - (time - narrow) * (low - seen));
      const down = filling
        ? (wide - narrow) * (seen - initial) - up
        : sign *
          ((low - initial) * (time - narrow) -
            (high - initial) * (time - wide));
      if (up <= 0 || down <= 0) continue;
      const finish = filling
        ? (low - initial) * up + wide * den + low * down
        : time * den + seen * down;
      const full = finish - hold * den + initial * up; // volume scaled by up+down
      const measured = seen * (up + down);
      if (full <= high * (up + down) || full < measured) continue;
      // At a sharp peak the two readings coincide. On a plateau the
      // observation cannot pin down a finite set of start times.
      if (full === measured && (filling || hold > 0)) continue;
      const top = up * (full - initial * (up + down));
      answers.push(
        `$(${fraction(top, den * (up + down))},${fraction(finish, den)})$`,
      );
    }
    if (!answers.length)
      throw new Error("기록을 만족하는 수조의 변화가 없습니다.");
    return answers.join(", ");
  },
};
