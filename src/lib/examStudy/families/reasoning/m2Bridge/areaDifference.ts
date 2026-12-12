import { point, segment, sentence, triangle } from "../m2Medium/geometry";
import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  factor,
  mark,
  ratio,
  read,
} from "./common";

const journeys = [
  [6, 18, 12, 4, 12, "A", "일정", 1, 1, "이하", 12],
  [16, 16, 14, 4, 12, "A", "일정", 1, 1, "이상", 24],
  [14, 6, 18, 10, 14, "A", "M", 2, 1, "이하", 6],
  [12, 4, 18, 12, 4, "A", "M", 2, 1, "이상", 8],
  [12, 18, 10, 4, 12, "A", "N", 1, 2, "이하", 4],
  [6, 6, 24, 10, 14, "A", "N", 1, 3, "이상", 18],
  [6, 8, 10, 12, 4, "B", "일정", 1, 1, "이하", 8],
  [16, 10, 10, 14, 6, "B", "일정", 1, 1, "이상", 30],
  [12, 18, 22, 12, 6, "B", "M", 1, 3, "이하", 18],
  [10, 20, 14, 4, 12, "B", "M", 1, 2, "이상", 16],
  [24, 6, 18, 14, 10, "B", "N", 2, 1, "이하", 18],
  [22, 18, 16, 8, 4, "B", "N", 2, 1, "이상", 6],
] as const;
const [A, B, C, D, M, N, P] = [..."ABCDMNP"].map(point);
const [AM, MN, NB, CM, DN, MP, NP, AB] = [
  "AM",
  "MN",
  "NB",
  "CM",
  "DN",
  "MP",
  "NP",
  "AB",
].map(segment);
const road = `선분 $${AB}$ 위에 $${A}$, $${M}$, $${N}$, $${B}$가 이 순서로 있다`;
const feet = `두 점 $${C}$, $${D}$에서 직선 $\\overleftrightarrow{${point("AB")}}$에 내린 수선의 발은 각각 $${M}$, $${N}$이다`;
const areas = `$${triangle("CMP")}$와 $${triangle("DNP")}$에서 밑변의 길이가 $0$일 때 넓이는 $0$으로 본다`;
const ask =
  "이에 해당하는 $t$의 범위와 그동안의 총 시간을 구하고, 빠진 시각이 없는 이유를 설명하시오";

function speedText(
  turn: string,
  before: number | string,
  after: number | string,
) {
  return turn === "일정"
    ? `매초 $${before}$씩 움직인다`
    : `점 $${point(turn)}$까지는 매초 $${before}$씩, 그 뒤에는 매초 $${after}$씩 움직인다`;
}

function make([
  l,
  d,
  r,
  h,
  j,
  start,
  turn,
  v,
  w,
  rule,
  k,
]: (typeof journeys)[number]): ReasoningCase {
  const a = h / 2,
    b = j / 2;
  const path = start === "A" ? ["A", "M", "N", "B"] : ["B", "N", "M", "A"];
  const position: Record<string, number> = {
    A: 0,
    M: l,
    N: l + d,
    B: l + d + r,
  };
  const steps: string[] = [];
  const intervals: number[][] = [];
  const matches = (f: number) =>
    rule === "이하" ? Math.abs(f) <= k : Math.abs(f) >= k;
  function include(left: number, right: number) {
    const previous = intervals.at(-1);
    if (previous && left === previous[1]) previous[1] = right;
    else intervals.push([left, right]);
  }
  const events = new Set<number>();
  const lengths = path.map((name) => {
    const m = Math.abs(position[name] - l),
      n = Math.abs(position[name] - l - d);
    return { m, n, f: a * m - b * n, name };
  });
  let time = 0,
    speed: number = v;
  for (let i = 0; i < 3; i++) {
    const from = lengths[i],
      to = lengths[i + 1];
    if (from.name === turn) speed = w;
    const length = Math.abs(position[to.name] - position[from.name]);
    const dt = length / speed,
      end = time + dt,
      rate = (to.f - from.f) / dt;
    const roots = [-k, k]
      .filter((z) => (from.f - z) * (to.f - z) <= 0)
      .map((z) => ({
        f: z,
        t: time + (z - from.f) / rate,
      }))
      .sort((one, two) => one.t - two.t);
    const nodes = [
      { t: time, f: from.f },
      ...roots.filter((z) => z.t > time && z.t < end),
      { t: end, f: to.f },
    ];
    if (!nodes.every((z) => Number.isInteger(z.t)) || !rate)
      throw Error("경계를 지나는 시각과 기울기를 확인하세요.");
    const motion = `${coefficient(speed)}u`;
    const base = (first: number, last: number) =>
      first === 0 ? motion : `${first}${first < last ? "+" : "-"}${motion}`;
    const m = base(from.m, to.m),
      n = base(from.n, to.n);
    const linear = `${from.f || ""}${rate > 0 && from.f ? "+" : ""}${coefficient(rate)}u`;
    const crossing = roots.length
      ? roots
          .map((z) => {
            events.add(z.t);
            return `$f=${z.f}$일 때 $t=${time}+(${z.f}-${factor(from.f)})\\div${factor(rate)}=${z.t}$이다.`;
          })
          .join(" ")
      : `$-${k}$와 $${k}$ 중 어느 값도 두 끝값 사이에 없다.`;
    steps.push(
      `$${point(from.name)}$에서 $${point(to.name)}$까지 $${length}\\div${speed}=${dt}$초가 걸려 도착 시각은 $t=${time}+${dt}=${end}$이다. 이 구간에서 지난 시간은 $u=${time ? `t-${time}` : "t"}$초이고 이동한 거리는 $${motion}$이다. 따라서 $${MP}=${m}$, $${NP}=${n}$이므로 $f=${a}(${m})-${b}(${n})=${linear}$이다. 매초 변하는 양은 $(${to.f}-${factor(from.f)})\\div${dt}=${rate}$이므로 위 식에서 구한 값과 같다. ${crossing}`,
    );
    const pieces: string[] = [];
    for (let index = 0; index + 1 < nodes.length; index++) {
      const u = nodes[index],
        z = nodes[index + 1],
        mid = (u.f + z.f) / 2;
      if (matches(u.f)) include(u.t, u.t);
      if (matches(mid)) include(u.t, z.t);
      if (matches(z.f)) include(z.t, z.t);
      pieces.push(
        `구간 $${u.t}<t<${z.t}$의 중간 시각에 $f$는 $(${u.f}+${factor(z.f)})\\div2=${mid}$이므로 ${matches(mid) ? "포함한다" : "제외한다"}.`,
      );
    }
    steps.push(pieces.join(" "));
    time = end;
  }
  const ranges = intervals
    .map(([u, z]) => (u === z ? `$t=${u}$` : `$${u}\\le t\\le ${z}$`))
    .join(", ");
  const duration = intervals.reduce((sum, [u, z]) => sum + z - u, 0);
  const answer = `${ranges}, 총 $${duration}$초`;
  const isolated = intervals.filter(([u, z]) => u === z);
  const eventList = [...events].sort((u, z) => u - z);
  const motion = `점 $${P}$는 점 $${point(start)}$에서 점 $${point(path[3])}$까지 선분 $${AB}$를 따라 ${speedText(turn, v, w)}`;
  return {
    parameters: {
      l,
      d,
      r,
      h,
      j,
      start,
      speed: turn === "일정" ? [v] : [v, turn, w],
      rule,
      k,
    },
    branch: isolated.length
      ? isolated[0][0] === 0 || isolated[0][0] === time
        ? "출발 또는 도착 순간이 따로 남음"
        : "수선의 발에서 한 순간만 남음"
      : rule === "이하"
        ? "두 넓이가 가까운 두 구간"
        : "차가 큰 바깥 구간과 가운데 구간",
    content: `${road}. ${feet}. $${AM}=${l}$, $${MN}=${d}$, $${NB}=${r}$, $${CM}=${h}$, $${DN}=${j}$이다. ${motion}. ${areas}. 출발과 도착 순간을 포함하여 출발 후 $t$초에 두 넓이의 차가 $${k}$ ${rule}인 시각을 찾는다. ${ask}.`,
    answer,
    steps: [
      `어느 쪽 넓이가 더 큰지는 점의 위치에 따라 바뀐다. $${triangle("CMP")}$의 넓이에서 $${triangle("DNP")}$의 넓이를 뺀 값을 $f$라 하면 문제의 차는 $|f|$이다. 따라서 ${rule === "이하" ? `$-${k}\\le f\\le ${k}$` : `$f\\le -${k}$ 또는 $f\\ge ${k}$`}인 때를 찾는다.`,
      `밑변을 각각 $${MP}$, $${NP}$로 잡으면 높이는 $${CM}=${h}$, $${DN}=${j}$로 일정하다. 따라서 $f=\\frac{${h}}{2}${MP}-\\frac{${j}}{2}${NP}=${a}${MP}-${b}${NP}$이다. 점 $${P}$가 $${A}$에 있으면 $${NP}=${l}+${d}=${l + d}$이고 $${B}$에 있으면 $${MP}=${d}+${r}=${d + r}$이다. 출발점부터 네 점에서의 값을 구한다.`,
      lengths
        .map(
          ({ m, n, f, name }) =>
            `$${point(name)}$에서는 $${MP}=${m}$, $${NP}=${n}$이므로 $f=${a}\\times${m}-${b}\\times${n}=${f}$이다.`,
        )
        .join(" "),
      `수선의 발을 지날 때마다 한 밑변의 길이가 줄다가 늘어난다. 그러므로 점 $${M}$과 점 $${N}$을 기준으로 구간을 나눈다. 각 구간에서는 속력이 일정하므로 두 밑변의 길이와 $f$가 모두 일정한 빠르기로 변한다. 구간이 시작된 뒤 $u$초가 지났을 때 각 밑변의 길이는 처음 길이에 그동안 이동한 거리를 더하거나 뺀 값이다. 수선의 발에서 멀어지면 더하고 가까워지면 뺀다.`,
      `조건을 만족하는지 여부는 $f$가 $-${k}$ 또는 $${k}$인 순간에만 바뀔 수 있다. 구간의 시작부터 그 순간까지 걸린 시간은 $f$의 변화량을 매초 변하는 양으로 나누어 구한다. 이 순간들을 경계로 나누면 각 부분의 안에서는 한 시각만 확인해도 된다. 중간 시각에는 전체 변화량의 절반만큼 변하므로 $f$는 양 끝값의 평균이다.`,
      ...steps,
      `경계에서 두 넓이의 차는 정확히 $${k}$이므로 $t=${eventList.join(",")}$인 순간은 모두 포함한다. 처음에는 $|${lengths[0].f}|=${Math.abs(lengths[0].f)}$이므로 ${matches(lengths[0].f) ? "포함하고" : "제외하고"}, 끝에는 $|${lengths[3].f}|=${Math.abs(lengths[3].f)}$이므로 ${matches(lengths[3].f) ? "포함한다" : "제외한다"}. ${lengths
        .slice(1, 3)
        .map(
          ({ name, f }) =>
            `점 $${point(name)}$에서는 차가 $|${f}|=${Math.abs(f)}$이므로 ${matches(f) ? "포함한다" : "제외한다"}.`,
        )
        .join(" ")} 조건에 맞는 구간과 시각을 이어 붙이면 ${ranges}이다.`,
      `${isolated.length ? `따로 남은 $t=${isolated[0][0]}$도 답에 포함하지만 한 순간이므로 지속 시간은 $0$초이다. ` : ""}조건을 만족한 시간의 합은 $${intervals.map(([u, z]) => `(${z}-${u})`).join("+")}=${duration}$초이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `수선의 길이를 높이로 이용해 $f=${a}${MP}-${b}${NP}$를 구하고 $f$가 음수인 경우도 포함해 $|f|$를 $${k}$와 비교했다.`,
        `두 삼각형의 높이가 각각 $${h}$, $${j}$로 일정함을 이용하여 한 넓이를 표현했다.`,
        `넓이 차가 $${k}$일 때 두 삼각형 중 한쪽의 넓이에 $${k}$를 더하면 다른 쪽과 같아진다는 두 식을 세웠다.`,
        `$f$가 음수인 때를 생각하지 않아 $f=-${k}$에서의 경계를 빠뜨렸다.`,
      ),
      mark(
        `세 구간에서 이동 시간과 넓이 차의 변화를 각각 따져 $t=${eventList.join(",")}$에서 경계에 이른다는 것을 보였다.`,
        `첫 이동 구간의 시간과 두 끝에서의 $f$의 값 $${lengths[0].f}$, $${lengths[1].f}$를 구했다.`,
        `출발점 $${point(start)}$에서 간 거리를 먼저 구했다. 두 수선의 발까지의 거리 $${Math.abs(position[start] - l)}$, $${Math.abs(position[start] - l - d)}$와의 차가 두 밑변의 길이이므로 넓이 차가 $${k}$인 위치를 찾고 구간별 시간을 더했다.`,
        `점 $${M}$을 지나도 $${MP}$가 계속 줄어든다고 보아 점 $${point(start === "A" ? "N" : "A")}$에서 밑변 길이를 $-${start === "A" ? d : l}$로 계산했다.`,
      ),
      mark(
        `각 경계 안팎에서 조건을 확인하고 ${ranges}를 빠짐없이 찾아 길이의 합 $${duration}$초를 얻었다.`,
        `$t=${eventList[0]}$에서 $|f|=${k}$가 되므로 이 순간을 포함해야 함을 설명했다.`,
        `반대 조건으로 빠지는 구간의 길이만 합해 전체 $${time}$초에서 뺀 뒤 각 등호의 시각을 따로 표시했다.`,
        isolated.length
          ? `시간의 길이가 $0$이라는 이유로 $t=${isolated[0][0]}$인 순간을 답에서 제외했다.`
          : `등호일 때도 포함해야 하는데 $t=${eventList[0]}$인 순간을 제외했다.`,
      ),
    ],
  };
}

export const areaDifference = advanced({
  id: "reasoning-m2-bridge-area-difference",
  section: applicationSection,
  geometryPoints: "ABMNDCP",
  title: "두 수선의 발을 지나는 점과 두 삼각형의 넓이 차",
  insight:
    "두 밑변이 줄거나 늘어나는 방향은 수선의 발을 지날 때 달라진다. 차에 부호를 붙여 구간마다 두 경계를 모두 조사해야 떨어져 있는 여러 구간과 단 한 순간의 해까지 찾을 수 있다.",
  cases: journeys.map(make),
  solve(content, figure) {
    const [, , [sides], [path], , [amount, rule]] = read(
      content,
      figure,
      road,
      feet,
      sentence(`$${AM}=#$, $${MN}=#$, $${NB}=#$, $${CM}=#$, $${DN}=#$이다`),
      sentence(
        ...[
          ["A", "B"],
          ["B", "A"],
        ].flatMap(([start, end]) =>
          ["일정", "M", "N"].map(
            (turn) =>
              `점 $${P}$는 점 $${point(start)}$에서 점 $${point(end)}$까지 선분 $${AB}$를 따라 ${speedText(turn, "#", "#")}`,
          ),
        ),
      ),
      areas,
      /출발과 도착 순간을 포함하여 출발 후 \$t\$초에 두 넓이의 차가 \$([1-9]\d?)\$ (이하|이상)인 시각을 찾는다/,
      ask,
    );
    const [l, d, r, h, j] = sides.match(/\d+/g)!.map(Number);
    const [v, w = v] = path.match(/\d+/g)!.map(Number);
    const end = l + d + r,
      reverse = path.includes(`$${B}$에서`);
    const change = path.includes(`$${M}$까지는`)
      ? l
      : path.includes(`$${N}$까지는`)
        ? l + d
        : reverse
          ? 0
          : end;
    // Clip the three affine functions of distance from A against the
    // allowed *doubled* areas. Then map those positions to clock ticks.
    const scale = (h + j) * (Math.abs(h - j) || 1),
      ticks = scale * v * w;
    const time = (distance: number) => {
      const travelled = reverse ? end * scale - distance : distance;
      const cut = (reverse ? end - change : change) * scale;
      return Math.min(travelled, cut) * w + Math.max(0, travelled - cut) * v;
    };
    const gap = Number(amount) * 2;
    const allowed =
      rule === "이하"
        ? [[-gap, gap]]
        : [
            [-Infinity, -gap],
            [gap, Infinity],
          ];
    const chunks: number[][] = [];
    const offset = h * l - j * (l + d);
    for (const [left, right, m, b] of [
      [0, l, j - h, offset],
      [l, l + d, h + j, -h * l - j * (l + d)],
      [l + d, end, h - j, -offset],
    ]) {
      for (const [lo, hi] of allowed) {
        let x = left * scale,
          y = right * scale;
        if (!m) {
          if (b < lo || b > hi) continue;
        } else {
          const one = ((lo - b) * scale) / m,
            two = ((hi - b) * scale) / m;
          x = Math.max(x, Math.min(one, two));
          y = Math.min(y, Math.max(one, two));
        }
        if (x <= y)
          chunks.push(reverse ? [time(y), time(x)] : [time(x), time(y)]);
      }
    }
    const merged: number[][] = [];
    for (const [begin, finish] of chunks.sort((a, b) => a[0] - b[0])) {
      const last = merged.at(-1);
      if (last && last[1] >= begin) last[1] = Math.max(last[1], finish);
      else merged.push([begin, finish]);
    }
    if (!merged.length) throw Error("조건에 맞는 시각이 없습니다.");
    const list = merged.map(([a, b]) =>
      a === b
        ? `$t=${ratio(a, ticks)}$`
        : `$${ratio(a, ticks)}\\le t\\le ${ratio(b, ticks)}$`,
    );
    return `${list.join(", ")}, 총 $${ratio(
      merged.reduce((sum, [a, b]) => sum + b - a, 0),
      ticks,
    )}$초`;
  },
});
