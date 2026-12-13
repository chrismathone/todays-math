import type { ReasoningCase } from "../types";
import {
  applications,
  coefficient,
  layer,
  mark,
  prompt,
  sequence,
  signed,
} from "./shared";

const question = prompt(
  "가로 $#\\,\\mathrm{cm}$, 세로 $#\\,\\mathrm{cm}$인 똑같은 직사각형 종이 두 장이 있다. 두 종이의 가로끼리 나란하도록 놓고 한 장의 오른쪽 위 꼭짓점을 다른 장의 왼쪽 아래 꼭짓점에 맞췄다. 오른쪽 위 꼭짓점을 맞춘 종이만 돌리지 않고 일정한 속력으로 밀어 매초 오른쪽과 위쪽으로 각각 $1\\,\\mathrm{cm}$씩 움직인다. 움직이기 시작한 뒤 겹친 넓이가 같은 양수인 두 시각의 차는 $#$초이다. 두 시각과 그때의 넓이를 구하고 그 이유를 설명하시오.",
);

// Horizontal and vertical spans, time separation. When the second
// observation passes the upper edge the first quadratic is inapplicable.
const settings = [
  [5, 9, 4],
  [13, 20, 6],
  [17, 30, 10],
  [25, 34, 8],
  [5, 9, 6],
  [13, 25, 20],
  [17, 32, 24],
  [25, 49, 42],
  [29, 44, 28],
  [53, 71, 70],
  [58, 73, 56],
  [73, 93, 66],
] as const;

function result(t: number, last: number, area: number) {
  return `$${t}$초와 $${last}$초, $${area}\\,\\mathrm{cm}^2$`;
}
function make([w, h, d]: (typeof settings)[number]): ReasoningCase {
  const a = 2 * w - d,
    b = 2 * h - d,
    delta = d - w,
    product = (d * a) / 2;
  const root = (Math.sqrt(delta ** 2 + 4 * product) - delta) / 2;
  const neg = root + delta;
  const beyond = root + d > h;
  const x = beyond ? (a * b) / (a + b) : root,
    y = x + d;
  if (
    !Number.isInteger(neg) ||
    !Number.isInteger(x) ||
    x >= w ||
    y <= w ||
    y >= 2 * w ||
    h >= 2 * w ||
    w >= h
  )
    throw Error("두 시각 재확인");
  const answer = result(x, y, x * x);
  const check = beyond
    ? [
        `이 후보는 뒤 시각이 $${root}+${d}=${root + d}>${h}$이므로 가정에 어긋난다. 뒤 시각에 세로도 줄어드는 경우를 따로 살펴야 한다.`,
        `$t+${d}>${h}$이면 뒤 시각의 세로는 $${2 * h}-(t+${d})=${b}-t$이다. $t^2=(${a}-t)(${b}-t)$의 오른쪽을 전개하면 $${a * b}-${a + b}t+t^2$이다. 양변의 $t^2$을 지우면 $t=${a * b}\\div ${a + b}=${x}$이다.`,
      ]
    : [
        `뒤 시각은 $${root}+${d}=${root + d}${root + d === h ? "=" : "<"}${h}$이므로 가정에 맞는다. ${root + d === h ? "세로가 가장 길어지는 순간이며 두 구간에서 같은 길이를 준다." : "아직 세로가 늘어나는 중이다."}`,
      ];
  return {
    parameters: { width: w, height: h, gap: d },
    content: question.print(w, h, d),
    answer,
    branch: beyond
      ? "세로도 줄어드는 때"
      : y === h
        ? "세로가 일치하는 순간"
        : "세로가 늘어나는 때",
    steps: [
      `겹친 부분은 직사각형이므로 가로와 세로가 각각 언제부터 줄어드는지 살핀다. 길이의 단위는 $\\mathrm{cm}$이다. $t$초 동안 가로로 $t$만큼 들어오다가 $${w}$초에 가로가 일치한다. 그 뒤에는 들어온 만큼 반대쪽으로 빠져나간다.`,
      `겹친 가로는 처음에 $t$, 가로가 일치한 뒤에는 $${w}-(t-${w})=${2 * w}-t$이다. $${2 * w}$초부터는 겹치지 않는다. 겹치는 동안 세로는 같은 이유로 $${h}$초까지 $t$이고 이후에는 $${2 * h}-t$이다.`,
      `$0<t\\le ${w}$에서 넓이는 $t^2$이므로 계속 커진다. $${w}<t\\le ${h}$에서는 $(${2 * w}-t)t=${w * w}-(t-${w})^2$이다. $t-${w}$가 커지므로 넓이는 줄어든다. $${h}<t<${2 * w}$에서는 가로와 세로가 모두 줄어 넓이도 계속 줄어든다.`,
      `따라서 같은 양의 넓이가 되려면 앞 시각 $t$와 뒤 시각 $t+${d}$가 $0<t<${w}<t+${d}<${2 * w}$를 만족해야 한다. 앞 넓이는 커지고 뒤 넓이는 줄어드므로 서로 같아지는 경우는 많아야 하나이다.`,
      `뒤 시각의 가로는 $${2 * w}-(t+${d})=${a}-t$이다. $t+${d}\\le ${h}$이면 세로는 $t+${d}$이므로 $t^2=(${a}-t)(t+${d})$이다.`,
      `오른쪽은 $-t^2${signed(a - d)}t+${a * d}$이다. 이항하여 $2$로 나누면 $t^2${delta >= 0 ? "+" : ""}${coefficient(delta)}t-${product}=0$이다. $${neg}-${root}=${delta}$, $${neg}\\times ${root}=${product}$이므로 $(t+${neg})(t-${root})=0$이다. $t=-${neg}$는 시작 전이므로 $t=${root}$만 남는다.`,
      ...check,
      `실제로 $${x}+${d}=${y}$이고 $0<${x}<${w}<${y}<${2 * w}$이다. 앞 넓이는 $${x}^2=${x * x}$이다. 뒤에는 가로가 $${2 * w}-${y}=${2 * w - y}$, 세로가 $${beyond ? `${2 * h}-${y}=` : ""}${Math.min(y, 2 * h - y)}$이므로 넓이는 $${2 * w - y}\\times ${Math.min(y, 2 * h - y)}=${x * x}$이다.`,
      `두 시각과 그때의 넓이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가로와 세로가 각각 $${w}$초, $${h}$초부터 줄어드는 이유를 밝혔다.`,
        "겹친 넓이를 두 길이의 곱으로 나타냈다.",
        "각 방향에서 서로 마주 보는 변이 지나간 길이를 빼서 남은 폭을 구했다.",
        "한 방향이 줄기 시작하면 다른 방향도 바로 줄어든다고 보았다.",
      ),
      mark(
        `넓이의 변화를 따져 $0<t<${w}<t+${d}<${2 * w}$와 답이 하나뿐임을 밝혔다.`,
        `$${w}$초 전후로 같은 넓이를 찾아야 함을 밝혔다.`,
        `$${w}$초에서 지난 시간을 써서 그 제곱만큼 넓이가 줄어드는 구간을 설명했다.`,
        "겹치지 않는 두 시각의 넓이도 허용했다.",
      ),
      mark(
        `뒤 시각에서 세로의 식을 가려 $${x}$초와 $${y}$초의 넓이를 검산했다.`,
        `$t+${d}\\le ${h}$일 때의 방정식을 풀었다.`,
        "뒤 시각을 미지수로 두고 앞뒤 넓이가 같은 식을 푼 뒤 해당 구간을 확인했다.",
        beyond
          ? `세로가 이미 줄어드는 $${root + d}$초에도 세로를 $${root + d}$로 두었다.`
          : "앞 시각이 음수인 해까지 인정했다.",
      ),
    ],
  };
}
export const movingSheets = layer({
  id: "reasoning-m3-layers-moving-sheets",
  section: applications,
  difficulty: "심화상",
  title: "두 장의 종이가 겹친 시간",
  insight:
    "가로와 세로의 변화 시점이 달라 같은 간격이어도 뒤 시각의 넓이 식이 달라진다. 넓이의 증감을 밝혀 두 시각의 위치와 유일성을 확인해야 한다.",
  cases: settings.map(make),
  solve(text, figure) {
    const [w, h, d] = question.read(text, figure);
    // Intersect the two physical spans directly. Each area rises to a
    // single peak and then falls, so a witnessed integral pair is unique
    // among real times as well.
    const span = (length: number, time: number) =>
      Math.max(0, Math.min(length, time) - Math.max(0, time - length));
    const area = (time: number) => span(w, time) * span(h, time);
    const valid = sequence(1, 2 * Math.min(w, h) - 1).filter(
      (t) => area(t) > 0 && area(t) === area(t + d),
    );
    if (valid.length !== 1) throw Error("겹친 시간을 확인해야 합니다.");
    return result(valid[0], valid[0] + d, area(valid[0]));
  },
});
