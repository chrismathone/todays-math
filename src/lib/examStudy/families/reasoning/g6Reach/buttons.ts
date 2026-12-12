import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";

type Play = [firstGap: number, lastGap: number, add: number, times: number];
const games: Play[] = [
  [19, 38, 3, 3],
  [23, 46, 5, 2],
  [21, 42, 3, 4],
  [20, 40, 4, 3],
  [14, 56, 3, 3],
  [10, 40, 3, 3],
  [7, 28, 2, 3],
  [20, 80, 8, 3],
  [15, 120, 2, 2],
  [20, 160, 8, 5],
  [7, 56, 3, 3],
  [14, 112, 5, 5],
];

function orders(stars: number, leaves: number): string[] {
  if (!stars) return ["잎".repeat(leaves)];
  if (!leaves) return ["별".repeat(stars)];
  return [
    ...orders(stars - 1, leaves).map((s) => "별" + s),
    ...orders(stars, leaves - 1).map((s) => "잎" + s),
  ];
}

const result = (path: string, small: number, large: number) =>
  `${[...path].join("·")} $(${small}, ${large})$`;

function buttonsCase([first, last, add, times]: Play): ReasoningCase {
  const scale = last / first;
  const gaps = [first];
  while (gaps.at(-1)! < last) gaps.push(gaps.at(-1)! * 2);
  const stars = gaps.length - 1,
    leaves = 4 - stars;
  const end = last / (times - 1),
    big = end + last;
  const paths = orders(stars, leaves);
  const examples: string[] = [];
  const checks: string[] = [];
  const errors: string[] = [];
  const trials = paths.map((path) => {
    const buttons = [...path].join("·");
    const gains = [...path].flatMap((key, i) => {
      if (key === "별") return [];
      const n = path.slice(i + 1).split("별").length - 1;
      return [{ text: `${add}${"\\times2".repeat(n)}`, amount: add * 2 ** n }];
    });
    const gain = gains.reduce((s, g) => s + g.amount, 0);
    const effect = gains.map((g) => g.text).join("+");
    const prefix = `${buttons} 순서에서는 잎으로 더한 부분이 마지막에 $${effect}${effect === String(gain) ? "" : "=" + gain}$이다.`;
    if (gain >= end) {
      errors.push(
        `${buttons}에서 더한 부분만으로 $${gain}$이 되는데 처음 수로 $0$이나 그보다 작은 수를 허용한다.`,
      );
      return `${prefix} 처음 작은 수가 가장 작은 자연수 $1$이어도 마지막 작은 수는 $1\\times${scale}+${gain}=${scale + gain}>${end}$이므로 불가능하다.`;
    }
    const rest = end - gain;
    const start = Math.floor(rest / scale),
      rem = rest % scale;
    const left = `처음 수를 $${scale}$배 한 부분은 $${end}-${gain}=${rest}$이다.`;
    if (rem) {
      errors.push(
        `${buttons}에서 $${rest}$를 $${scale}$로 나눌 때 남는 $${rem}$을 무시한다.`,
      );
      return `${prefix} ${left} $${rest}=${scale}\\times${start}+${rem}$이므로 처음 수가 자연수가 될 수 없다.`;
    }
    examples.push(result(path, start, start + first));
    const pair = [start, start + first];
    const trace = [`$(${pair.join(", ")})$`];
    for (const key of path) {
      for (const i of [0, 1])
        pair[i] = key === "별" ? pair[i] * 2 : pair[i] + add;
      trace.push(`$(${pair.join(", ")})$`);
    }
    checks.push(
      `${buttons} 순서로 직접 누르면 두 수는 ${trace.join(", ")} 순으로 바뀐다. 처음 차는 $${start + first}-${start}=${first}$이고 마지막에는 앞에서 구한 두 수가 된다.`,
    );
    return `${prefix} ${left} 처음 작은 수는 $${rest}\\div${scale}=${start}$이고 큰 수는 $${start}+${first}=${start + first}$이다.`;
  });
  const answer = examples.join(", ");
  const buttonsList = paths.map((s) => [...s].join("·")).join(", ");
  return printed({
    parameters: { firstGap: first, lastGap: last, add, times },
    branch: ["", "한 번만 두 배", "두 번씩 누르기", "한 번만 더하기"][stars],
    content: `화면에 차가 $${first}$인 두 자연수가 있다. 별 단추를 누르면 두 수가 각각 두 배가 되고 잎 단추를 누르면 두 수에 각각 $${add}$씩 더해진다. 한 번에 단추 하나씩 모두 네 번 눌렀더니 두 수의 차는 $${last}$이고 큰 수는 작은 수의 $${times}$배가 되었다.\n\n누른 순서와 처음 두 수를 짝지어 가능한 경우를 모두 쓰시오. 두 수는 작은 수부터 쓰고 빠진 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `두 수에 같은 수를 더해도 차는 그대로이고, 두 수가 함께 두 배가 되면 차도 두 배가 된다. 두 수를 함께 두 배로 만들 때에는 큰 수가 작은 수의 몇 배인지도 그대로이다. 두 단추 모두 작은 수와 큰 수의 순서를 바꾸지 않는다. 따라서 차의 변화로 별을 누른 횟수를 먼저 정할 수 있다.`,
      `처음 차 $${first}$를 두 배씩 늘린 결과는 ${gaps
        .slice(1)
        .map((g, i) => `$${gaps[i]}\\times2=${g}$`)
        .join(
          ", ",
        )}이다. 한 번 더 두 배가 되면 $${last}\\times2=${2 * last}$로 너무 크고 잎으로 줄일 수도 없다. 별은 $${stars}$번, 잎은 $4-${stars}=${leaves}$번이다.`,
      `마지막 작은 수를 한 몫으로 보면 큰 수는 $${times}$몫, 차는 $${times}-1=${times - 1}$몫이다. 따라서 작은 수는 $${last}\\div${times - 1}=${end}$, 큰 수는 $${end}\\times${times}=${big}$이다. 실제로 $${big}-${end}=${last}$이고 $${big}\\div${end}=${times}$이다.`,
      `${stars === 2 ? "별을 처음에 누르면 나머지 세 자리 중 한 곳에, 처음에 잎을 누르면 나머지 세 자리 중 두 곳에 별이 온다. 두 곳을 고르는 것은 잎이 올 한 곳을 고르는 것과 같다." : `한 번만 누르는 ${stars === 1 ? "별" : "잎"}의 자리는 네 곳 중 하나이고 나머지 자리는 모두 ${stars === 1 ? "잎" : "별"}이다.`} 가능한 순서는 ${buttonsList}뿐이다.`,
      `잎으로 더한 부분을 따로 떼어 생각하면 처음 작은 수에서 온 부분은 별을 누를 때마다 두 배가 되어 마지막에는 처음의 $${Array(stars).fill("2").join("\\times")}${stars > 1 ? "=" + scale : ""}$배가 된다. 잎으로 더한 $${add}$는 그 뒤에 누른 별의 수만큼만 두 배가 된다. 따라서 $${end}$에서 잎으로 더한 부분을 모두 빼면 처음 작은 수의 $${scale}$배가 남아야 한다.`,
      ...trials,
      ...checks,
      `모든 순서에서 처음 작은 수는 하나로 정해지거나 자연수가 될 수 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `같은 수를 더하면 차가 유지되는 까닭과 $${first}$에서 $${last}$까지 두 배가 되는 횟수로 별 $${stars}$번, 잎 $${leaves}$번을 정한다.`,
        partial: `잎을 누를 때 차가 달라지지 않음을 보인다.`,
        alternative: `마지막 차 $${last}$를 거꾸로 반씩 줄여 $${first}$에 이르는 횟수가 $${stars}$번임을 확인한다.`,
        error: `잎을 누를 때마다 차도 $${add}$씩 늘어난다고 판단한다.`,
      },
      {
        full: `마지막 차가 작은 수의 $${times - 1}$배이므로 작은 수가 $${end}$, 큰 수가 $${big}$임을 밝힌다.`,
        partial: `작은 수를 뺀 차가 $${times - 1}$몫임을 설명한다.`,
        alternative: `작은 수를 하나씩 키우면 차가 $${times - 1}$씩 늘어나는 것을 이용해 처음으로 $${last}$에 이르는 두 수를 찾는다.`,
        error: `차 $${last}$를 큰 수로 보아 $${times}$로 나눈다.`,
      },
      {
        full: `단추를 놓는 자리를 빠짐없이 나누고 ${paths.length === 4 ? "네" : "여섯"} 순서에서 더한 부분이 나중에 몇 배가 되었는지 계산한다.`,
        partial: `${examples[0]}에 해당하는 순서에서 잎으로 더한 부분을 바르게 구한다.`,
        alternative: `$${end}$에서 거꾸로 잎이면 $${add}$를 빼고 별이면 반으로 나누어 모든 순서를 살핀다.`,
        error: `잎을 언제 눌러도 마지막에 더해진 부분은 $${leaves}\\times${add}=${leaves * add}$뿐이라고 계산한다.`,
      },
      {
        full: `나누어떨어지고 처음 수가 자연수인 경우만 남기고 각 경우에 처음 차와 마지막 두 수를 확인하여 가능한 경우가 ${answer}임을 보인다.`,
        partial: `${examples[0]}인 경우에 마지막 두 수를 검산한다.`,
        alternative: `가능한 처음 작은 수를 $1$부터 $${end}$까지 대입해 처음 차 $${first}$와 마지막 두 조건을 모두 만족하는 것만 고른다.`,
        error: errors[0],
      },
    ],
  });
}

export const buttons: ReasoningFamily = {
  id: "reasoning-g6-reach-buttons",
  grade: "초6",
  difficulty: "심화상",
  section: "1-4-1 두 수 비교하기",
  title: "두 수가 바뀌는 화면",
  insight:
    "한꺼번에 바뀌는 두 수의 차로 단추별 횟수를 정하고, 더한 값이 들어온 시점에 따라 마지막 수에 남는 양과 처음 수의 가능성을 따져야 한다.",
  cases: games.map(buttonsCase),
  solve(content, figure) {
    const [first, add, last, times] = readPrompt(
      content,
      /^화면에 차가 \$([1-9]\d{0,2})\$인 두 자연수가 있다\. 별 단추를 누르면 두 수가 각각 두 배가 되고 잎 단추를 누르면 두 수에 각각 \$([1-9]\d?)\$씩 더해진다\. 한 번에 단추 하나씩 모두 네 번 눌렀더니 두 수의 차는 \$([1-9]\d{0,2})\$이고 큰 수는 작은 수의 \$([2-9])\$배가 되었다\.\n\n누른 순서와 처음 두 수를 짝지어 가능한 경우를 모두 쓰시오\. 두 수는 작은 수부터 쓰고 빠진 경우가 없는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    const hits: string[] = [];
    // A final multiplier of at least two bounds the first small number by the final gap.
    for (let mask = 0; mask < 16; mask++) {
      const path = mask
        .toString(2)
        .padStart(4, "0")
        .replaceAll("0", "별")
        .replaceAll("1", "잎");
      for (let start = 1; start <= last; start++) {
        let a = start,
          b = start + first;
        for (const key of path) {
          if (key === "별") {
            a *= 2;
            b *= 2;
          } else {
            a += add;
            b += add;
          }
        }
        if (b - a === last && a * times === b)
          hits.push(result(path, start, start + first));
      }
    }
    return requireResults(hits).join(", ");
  },
};
