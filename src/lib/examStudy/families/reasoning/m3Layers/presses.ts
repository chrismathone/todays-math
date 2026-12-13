import type { ReasoningCase } from "../types";
import {
  applications,
  layer,
  mark,
  questions,
  ratio,
  sequence,
} from "./shared";

const forms = questions(
  ["합", "차"],
  [""],
  [""],
  (relation) =>
    `가형과 나형 인쇄기가 일정한 속력으로 전단을 찍는다. ${relation === "합" ? "각각 $1$분에 찍는 장수는 자연수이고 그 합은 $#$장이다." : "가형이 $1$분에 찍는 장수는 나형보다 $#$장 많다."} 가형으로 $#$장을 찍은 직후 나형으로 $#$장을 찍어 모두 $#$분이 걸렸다. 두 인쇄기가 각자 맡은 분량을 동시에 찍기 시작한다면 어느 쪽이 몇 분 먼저 끝나는지 구하고 그 이유를 설명하시오.`,
);

// Speeds and minutes are construction data only. The second positive rate
// satisfies the time condition too, but is never a whole number of sheets.
const jobs = [
  [10, 6, 5, 8],
  [14, 8, 2, 3],
  [12, 7, 3, 8],
  [4, 10, 8, 3],
  [9, 15, 7, 4],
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
    content: forms.at(0).print(sum, a, b, time),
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

const differences = [
  [6, 4, 7, 3],
  [8, 4, 3, 5],
  [7, 4, 8, 6],
  [9, 4, 4, 8],
  [13, 6, 9, 3],
  [12, 6, 4, 10],
] as const;
function fromDifference([
  x,
  y,
  t,
  u,
]: (typeof differences)[number]): ReasoningCase {
  const d = x - y,
    a = x * t,
    b = y * u,
    time = t + u;
  const linear = a + b - d * time,
    product = b * d,
    other = d * u;
  if (d <= 0 || linear <= 0 || t === u)
    throw Error("분당 장수의 차와 작업 시간 재확인");
  const first = t < u,
    diff = Math.abs(t - u);
  const answer = `${first ? "가형" : "나형"} 인쇄기가 $${diff}$분 먼저 끝난다.`;
  return {
    parameters: { difference: d, a, b, time },
    branch: "음수인 근 제외",
    content: forms.at(1).print(d, a, b, time),
    answer,
    steps: [
      `가형이 분당 더 많이 찍어도 맡은 분량이 다르므로 속력만으로는 먼저 끝날 쪽을 정할 수 없다. 나형이 분당 $z$장을 찍는다면 가형은 분당 $z+${d}$장을 찍고 $z>0$이다.`,
      `각 분량을 분당 장수로 나누면 걸린 시간이 된다. 한 대씩 일할 때 두 시간의 합이 $${time}$분이므로 $\\frac{${a}}{z+${d}}+\\frac{${b}}{z}=${time}$이다.`,
      `두 분모가 모두 양수이므로 양변에 $z(z+${d})$를 곱하면 $${a}z+${b}(z+${d})=${time}z(z+${d})$이다. 왼쪽은 $${a + b}z+${product}$이고 오른쪽은 $${time}z^2+${time * d}z$이다.`,
      `오른쪽에서 왼쪽을 빼면 일차항의 계수는 $${time * d}-${a + b}=-${linear}$이다. 따라서 $${time}z^2-${linear}z-${product}=0$이다.`,
      `$${y}\\times ${other}=${product}$이고 $${time}\\times ${y}-${other}=${linear}$이므로 $(z-${y})(${time}z+${other})=0$이다. $z=${y}$ 또는 $z=-${ratio(other, time)}$이다. 뒤의 근은 분당 장수가 음수가 되므로 제외한다.`,
      `$z=${y}$이면 가형은 분당 $${y}+${d}=${x}$장을 찍는다. 실제로 가형은 $${a}\\div ${x}=${t}$분, 나형은 $${b}\\div ${y}=${u}$분이 걸려 합은 $${t}+${u}=${time}$분이다.`,
      `동시에 시작해도 각자 걸리는 시간은 같다. 짧은 쪽이 $${Math.max(t, u)}-${Math.min(t, u)}=${diff}$분 먼저 끝나므로 ${answer}`,
    ],
    methods: [
      mark(
        `분당 장수의 차를 반영하여 $\\frac{${a}}{z+${d}}+\\frac{${b}}{z}=${time}$을 얻었다.`,
        `나형을 기준으로 가형의 분당 장수를 $z+${d}$로 놓았다.`,
        `가형의 시간을 $w$분으로 두고 $\\frac{${a}}{w}-\\frac{${b}}{${time}-w}=${d}$를 세웠다.`,
        "분당 장수의 차를 두 작업 시간의 차로 보았다.",
      ),
      mark(
        `두 근 중 음수를 버리고 나형의 분당 장수가 $${y}$임을 구했다.`,
        `분모를 없애 $${time}z^2-${linear}z-${product}=0$을 얻었다.`,
        `두 속력이 함께 커질수록 두 시간 모두 줄어듦을 보이고 $z=${y}$가 유일함을 확인했다.`,
        `분당 장수로 $-${ratio(other, time)}$도 가능하다고 보았다.`,
      ),
      mark(
        `작업 시간의 합 $${t}+${u}=${time}$과 동시 작업에서 끝나는 순서를 확인했다.`,
        `가형이 맡은 전단을 찍는 데 $${t}$분이 걸림을 보였다.`,
        `먼저 끝날 때 남은 $${diff * (first ? y : x)}$장을 나머지 인쇄기의 분당 장수로 나눴다.`,
        "맡은 분량을 따지지 않고 속력만으로 순서를 판단했다.",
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
    "분당 장수의 합이나 차와 전체 시간에서 각 속력을 구하고, 가능한 장수만 남겨 동시에 시작한 두 작업의 끝을 비교해야 한다.",
  cases: [...jobs.map(make), ...differences.map(fromDifference)],
  solve(text, figure) {
    const {
      a: relation,
      values: [given, a, b, time],
    } = forms.read(text, figure);
    // With a positive difference, both times strictly decrease as the
    // slower rate increases. A witness is unique even over the reals,
    // and the slower rate is strictly below (a+b)/time.
    const limit = relation === "합" ? given : Math.ceil((a + b) / time);
    const valid = sequence(1, limit - 1)
      .map((y) => [relation === "합" ? given - y : given + y, y])
      .filter(([x, y]) => a * y + b * x === time * x * y);
    if (valid.length !== 1)
      throw Error("분당 장수가 하나로 정해지지 않습니다.");
    const [x, y] = valid[0];
    const balance = a * y - b * x;
    if (!balance) throw Error("동시에 끝나는 작업입니다.");
    return `${balance < 0 ? "가형" : "나형"} 인쇄기가 $${ratio(Math.abs(balance), x * y)}$분 먼저 끝난다.`;
  },
});
