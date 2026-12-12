import type { ReasoningCase } from "../types";
import { applications, layer, mark, prompt, ratio, sequence } from "./shared";

const question = prompt(
  "가형과 나형 인쇄기가 일정한 속력으로 전단을 찍는다. 각각 $1$분에 찍는 장수는 자연수이고 그 합은 $#$장이다. 가형으로 $#$장을 찍은 직후 나형으로 $#$장을 찍어 모두 $#$분이 걸렸다. 두 인쇄기가 각자 맡은 분량을 동시에 찍기 시작한다면 어느 쪽이 몇 분 먼저 끝나는지 구하고 그 이유를 설명하시오.",
);

// Speeds and minutes are construction data only. The second positive rate
// satisfies the time condition too, but is never a whole number of sheets.
const jobs = [
  [10, 6, 5, 8],
  [14, 8, 2, 3],
  [17, 8, 2, 5],
  [16, 10, 5, 6],
  [12, 7, 3, 8],
  [15, 4, 6, 7],
  [4, 10, 8, 3],
  [6, 15, 7, 3],
  [10, 15, 9, 4],
  [9, 15, 7, 4],
  [15, 17, 5, 2],
  [4, 15, 9, 8],
] as const;

function make([x, y, t, u]: (typeof jobs)[number]): ReasoningCase {
  const sum = x + y,
    a = x * t,
    b = y * u,
    time = t + u;
  const linear = sum * time + a - b,
    product = sum * a,
    other = sum * t;
  const small = Math.floor(other / time),
    first = t < u;
  const diff = Math.abs(t - u);
  if (other % time === 0 || (x - y) * (t - u) >= 0)
    throw Error("두 작업 순서 재확인");
  const answer = `${first ? "가형" : "나형"} 인쇄기가 $${diff}$분 먼저 끝난다.`;
  return {
    parameters: { sum, a, b, time },
    branch: first ? "작은 근이 분수" : "큰 근이 분수",
    content: question.print(sum, a, b, time),
    answer,
    steps: [
      `시작 시각만 바뀌고 각 인쇄기의 분량과 속력은 그대로이므로 작업마다 걸리는 시간은 달라지지 않는다. 가형이 분당 $x$장을 찍으면 나형은 분당 $${sum}-x$장을 찍는다. 둘 다 자연수이므로 $0<x<${sum}$이다.`,
      `장수를 분당 장수로 나누면 걸린 시간이 된다. 가형은 $\\frac{${a}}{x}$분, 나형은 $\\frac{${b}}{${sum}-x}$분이 걸리므로 $\\frac{${a}}{x}+\\frac{${b}}{${sum}-x}=${time}$이다.`,
      `두 분모가 모두 양수이므로 양변에 $x(${sum}-x)$를 곱하면 $${a}(${sum}-x)+${b}x=${time}x(${sum}-x)$이다. 왼쪽은 $${product}-${a}x+${b}x$이고 오른쪽은 $${sum * time}x-${time}x^2$이다.`,
      `오른쪽 항을 왼쪽으로 옮기면 일차항의 계수는 $-${a}+${b}-${sum * time}=-${linear}$이다. 따라서 $${time}x^2-${linear}x+${product}=0$이다.`,
      `$${x}\\times ${other}=${product}$이고 $${time}\\times ${x}+${other}=${linear}$이므로 $(x-${x})(${time}x-${other})=0$이다. 두 근은 $${x}$와 $${ratio(other, time)}$이다.`,
      `$${time}\\times ${small}=${time * small}<${other}$이고 $${other}<${time}\\times ${small + 1}=${time * (small + 1)}$이다. 따라서 $${small}<${ratio(other, time)}<${small + 1}$인 근은 양수여도 자연수가 아니므로 제외한다.`,
      `$x=${x}$이면 나형의 분당 장수는 $${sum}-${x}=${y}$이다. 실제로 가형은 $${a}\\div ${x}=${t}$분, 나형은 $${b}\\div ${y}=${u}$분이 걸려 합이 $${t}+${u}=${time}$분이다.`,
      `동시에 시작하면 걸리는 시간이 짧은 쪽이 먼저 끝난다. $${Math.max(t, u)}-${Math.min(t, u)}=${diff}$이므로 ${answer}`,
    ],
    methods: [
      mark(
        `분당 장수의 합과 전체 시간에서 $\\frac{${a}}x+\\frac{${b}}{${sum}-x}=${time}$을 세웠다.`,
        `가형의 작업 시간을 $\\frac{${a}}x$분으로 나타냈다.`,
        `가형의 시간을 $z$분으로 두고 $\\frac{${a}}z+\\frac{${b}}{${time}-z}=${sum}$을 세웠다.`,
        `서로 다른 분량을 합쳐 분당 $${sum}$장으로 나누었다.`,
      ),
      mark(
        `두 근 중 $${ratio(other, time)}$를 제외하고 분당 장수를 $${x}$장과 $${y}$장으로 정했다.`,
        `분모를 없애 $${time}x^2-${linear}x+${product}=0$을 얻었다.`,
        `가형이 분당 $1$장부터 $${sum - 1}$장까지 찍는 경우의 시간 합을 모두 비교했다.`,
        `분당 장수가 양수라는 이유만으로 $${ratio(other, time)}$도 인정했다.`,
      ),
      mark(
        `$${t}+${u}=${time}$을 확인하고 동시 작업에서 두 종료 시각의 차를 구했다.`,
        `가형의 소요 시간 $${t}$분을 확인했다.`,
        `먼저 끝날 때 남은 전단 $${diff * (first ? y : x)}$장을 남은 인쇄기의 분당 장수로 나누었다.`,
        `나중에 끝나는 쪽의 작업 시간 $${Math.max(t, u)}$분을 그대로 시간 차로 썼다.`,
      ),
    ],
  };
}

export const presses = layer({
  id: "reasoning-m3-layers-presses",
  section: applications,
  difficulty: "심화중",
  title: "전단 두 묶음의 인쇄 시간",
  insight:
    "한 대씩 일한 시간으로 분당 장수를 거꾸로 찾고, 양수인 두 근 중 실제로 가능한 장수를 골라 작업 순서를 바꾼 결과를 비교해야 한다.",
  cases: jobs.map(make),
  solve(text, figure) {
    const [sum, a, b, time] = question.read(text, figure);
    const valid = sequence(1, sum - 1).filter(
      (rate) => a * (sum - rate) + b * rate === time * rate * (sum - rate),
    );
    if (valid.length !== 1)
      throw Error("분당 장수가 하나로 정해지지 않습니다.");
    const x = valid[0],
      y = sum - x;
    const balance = a * y - b * x;
    if (!balance) throw Error("동시에 끝나는 작업입니다.");
    return `${balance < 0 ? "가형" : "나형"} 인쇄기가 $${ratio(Math.abs(balance), x * y)}$분 먼저 끝난다.`;
  },
});
