import type { ReasoningCase } from "../types";
import { applications, layer, mark, prompt } from "./shared";

const question = prompt(
  "빨간 공과 파란 공을 각각 지면에서 수직으로 쏘아 올렸다. 각 공을 쏘아 올린 지 $t$초 뒤 땅에 닿기 전까지 높이는 차례로 $(vt-5t^2)\\,\\mathrm{m}$, $(#t-5t^2)\\,\\mathrm{m}$이다. 빨간 공이 높이 $#\\,\\mathrm{m}$를 지나는 두 시각의 차는 $#$초이다. 두 공이 모두 이 높이 이상에 있는 시간은 $#$초이다. 빨간 공을 쏘아 올린 순간을 $0$초로 할 때 파란 공을 쏘아 올린 시각을 $d$초라 한다. 먼저 쏘아 올렸으면 $d<0$이다. 가능한 $d$를 모두 구하고 그 이유를 설명하시오.",
);

// Times measured separately on the two clocks, then the overlap on
// the common clock. The two pairs of times have equal products.
const flights = [
  [2, 9, 3, 6, 2],
  [3, 8, 2, 12, 3],
  [4, 9, 3, 12, 4],
  [5, 9, 3, 15, 1],
  [4, 15, 5, 12, 3],
  [6, 16, 8, 12, 2],
  [8, 10, 4, 20, 2],
  [4, 7, 2, 14, 3],
  [5, 8, 4, 10, 3],
  [3, 16, 4, 12, 8],
  [3, 21, 7, 9, 2],
  [4, 21, 6, 14, 8],
] as const;
function result(low: number, high: number, whole: boolean) {
  return whole ? `$${low}\\le d\\le ${high}$` : `$d=${low}$ 또는 $d=${high}$`;
}

function make([a, b, r, s, overlap]: (typeof flights)[number]): ReasoningCase {
  const gap = b - a,
    duration = s - r,
    speed = 5 * (r + s),
    height = 5 * a * b;
  const low = a + overlap - s,
    high = b - overlap - r,
    whole = overlap === Math.min(gap, duration);
  const red = gap < duration;
  if (a * b !== r * s || low >= high || overlap > Math.min(gap, duration))
    throw Error("기준 높이와 시각 불일치");
  const answer = result(low, high, whole);
  const proof = whole
    ? [
        `두 시간 중 짧은 쪽인 ${red ? "빨간" : "파란"} 공의 $${overlap}$초가 모두 겹쳐야 한다. 앞뒤 어느 한쪽이라도 벗어나면 그만큼 짧아진다.`,
        red
          ? `따라서 $d+${r}\\le ${a}$이고 $d+${s}\\ge ${b}$이다. 곧 $d\\le ${a}-${r}=${high}$이고 $d\\ge ${b}-${s}=${low}$이다.`
          : `따라서 $d+${r}\\ge ${a}$이고 $d+${s}\\le ${b}$이다. 곧 $d\\ge ${a}-${r}=${low}$이고 $d\\le ${b}-${s}=${high}$이다.`,
        `$d=${low}$이면 파란 공은 $${low + r}$초부터 $${low + s}$초까지, $d=${high}$이면 $${high + r}$초부터 $${high + s}$초까지 기준 높이 이상이다. 양 끝에서 한 시각씩 일치하고 그 사이에서도 두 부등식이 모두 성립하므로 정확히 $${overlap}$초가 겹친다.`,
      ]
    : [
        `$${overlap}<${Math.min(gap, duration)}$이므로 한 시간대가 다른 시간대에 전부 들어가면 너무 길다. 일부만 겹치려면 먼저 기준 높이에 이른 공이 먼저 그 아래로 내려가야 한다.`,
        `파란 공이 먼저 이르면 겹친 시간은 빨간 공이 올라온 뒤 파란 공이 내려갈 때까지이다. $d+${s}-${a}=${overlap}$에서 $d=${a}+${overlap}-${s}=${low}$이다. 실제로 $${low + r}<${a}<${low + s}<${b}$이므로 $${low + s}-${a}=${overlap}$초가 겹친다.`,
        `빨간 공이 먼저 이르면 $${b}-(d+${r})=${overlap}$이다. $d=${b}-${r}-${overlap}=${high}$이고 $${a}<${high + r}<${b}<${high + s}$이므로 $${b}-${high + r}=${overlap}$초가 겹친다. 두 시간대가 떨어져 있거나 한순간만 만나면 겹치는 시간은 $0$초이다.`,
      ];
  return {
    parameters: { speed, height, gap, overlap },
    branch: whole
      ? red
        ? "빨간 공의 시간대 전체"
        : "파란 공의 시간대 전체"
      : "앞 또는 뒤에서 일부만 겹침",
    content: question.print(speed, height, gap, overlap),
    answer,
    steps: [
      `두 공의 식에서 시간의 출발점이 다르므로 각 공이 기준 높이를 지나는 두 시각부터 구한다. 빨간 공이 올라가며 지나는 시각을 $x$초라 하면 내려오며 지나는 시각은 $x+${gap}$초이다.`,
      `같은 높이이므로 $v(x+${gap})-5(x+${gap})^2=vx-5x^2$이다. $(x+${gap})^2=x^2+${2 * gap}x+${gap * gap}$이므로 양변의 $vx$와 $-5x^2$을 없애면 $${gap}v=5(${2 * gap}x+${gap * gap})$이다. 양변을 $${gap}$로 나누면 $v=5(2x+${gap})$이다.`,
      `처음 시각의 높이는 $5(2x+${gap})x-5x^2=${height}$이다. $5$로 나누면 $2x^2+${gap}x-x^2=${height / 5}$이므로 $x^2+${gap}x-${height / 5}=0$이다. $${b}-${a}=${gap}$, $${a}\\times ${b}=${height / 5}$이므로 $(x-${a})(x+${b})=0$이다.`,
      `쏘아 올리기 전인 $x=-${b}$는 제외한다. $x=${a}$이면 $x+${gap}=${b}$이고 $v=5(${2 * a}+${gap})=${5 * (a + b)}$이다. 빨간 공의 높이에서 기준 높이를 빼면 $5(t-${a})(${b}-t)$이므로 $${a}$초부터 $${b}$초까지 기준 높이 이상이다.`,
      `파란 공은 $${speed}t-5t^2=${height}$에서 $t^2-${r + s}t+${height / 5}=0$이다. $${r}+${s}=${r + s}$, $${r}\\times ${s}=${height / 5}$이므로 $(t-${r})(t-${s})=0$이다.`,
      `두 공 모두 두 시각 사이에서만 기준 높이보다 높다. 파란 공도 높이의 차 $5(t-${r})(${s}-t)$에서 두 인수가 모두 양수인 때가 그 사이이고, 밖에서는 한 인수가 음수이다. 두 공 모두 양 끝에서는 차가 $0$이다.`,
      `파란 공의 출발 시각이 $d$초이므로 파란 공이 날아간 시간에 $d$를 더한다. 따라서 파란 공이 기준 높이 이상인 때는 $d+${r}$초부터 $d+${s}$초까지로 그 길이는 $${s}-${r}=${duration}$초이다.`,
      ...proof,
      `따라서 가능한 시각을 나타내는 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 높이를 두 번 지나는 조건에서 $x(x+${gap})=${height / 5}$을 얻고 $x=${a}$를 골랐다.`,
        `두 시각을 $x$, $x+${gap}$로 나타냈다.`,
        `$5(t-x)(x+${gap}-t)$를 전개하여 높이의 차와 상수항을 비교했다.`,
        `음수인 $-${b}$를 쏘아 올린 뒤 걸린 시간으로 인정했다.`,
      ),
      mark(
        `파란 공의 기준 높이 이상인 시간을 $d+${r}$초부터 $d+${s}$초까지로 옮겼다.`,
        `파란 공을 쏘아 올린 뒤 $${r}$초와 $${s}$초에 기준 높이를 지남을 보였다.`,
        `공통 시각에서 $d$를 뺀 값을 파란 공의 식에 직접 넣었다.`,
        `파란 공도 반드시 $0$초에 쏘아 올렸다고 생각했다.`,
      ),
      mark(
        whole
          ? `짧은 시간대가 전부 겹치는 조건을 세워 양 끝 $${low}$, $${high}$까지 검산했다.`
          : `일부만 겹치는 두 순서에서 $d=${low}$와 $d=${high}$를 모두 검산했다.`,
        `겹치는 시간이 $${overlap}$초인 한 가지 위치를 찾았다.`,
        `두 시간대를 같은 눈금 위에 표시하고 파란 공의 시간대를 움직여 양 끝을 비교했다.`,
        whole
          ? "두 끝에서 한순간씩 일치하는 경우를 제외했다."
          : `$d=${low}$를 빨간 공보다 먼저 쏘아 올렸다는 이유로 제외했다.`,
      ),
    ],
  };
}

export const airTime = layer({
  id: "reasoning-m3-layers-air-time",
  section: applications,
  difficulty: "심화상",
  title: "두 공을 쏘아 올린 시각",
  insight:
    "한 공이 오르내린 시간 차에서 기준 높이를 지나는 두 시각을 복원해 두 공의 시간 기준을 맞추고, 겹치는 길이가 같아지는 모든 위치를 찾아야 한다.",
  cases: flights.map(make),
  solve(text, figure) {
    const [speed, height, gap, overlap] = question.read(text, figure);
    // Compare distances between the midpoints of the intervals. A shorter
    // interval fits exactly while the two midpoints are sufficiently close.
    const redMid = Math.sqrt(height / 5 + gap ** 2 / 4),
      blueMid = speed / 10;
    const halfWidth = Math.sqrt(blueMid ** 2 - height / 5),
      bound = Math.min(gap, 2 * halfWidth);
    if (!(overlap <= bound)) throw Error("두 공의 시간이 맞지 않습니다.");
    const radius = gap / 2 + halfWidth - overlap;
    const centre = redMid - blueMid;
    if (
      !Number.isInteger(centre + radius) ||
      !Number.isInteger(centre - radius)
    )
      throw Error("시각의 정확한 값 재확인");
    return result(centre - radius, centre + radius, bound === overlap);
  },
});
