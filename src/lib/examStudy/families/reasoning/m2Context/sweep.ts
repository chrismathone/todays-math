import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  mark,
  ratio,
  read,
} from "../m2Bridge/common";
import { point, segment, sentence, triangle } from "../m2Medium/geometry";
import { numbers } from "../m2Medium/common";

// Perpendicular sides, seconds per side, two observed sweeps, window, request.
const paths = [
  [8, 15, 4, ["양쪽", 1, 13], ["앞변", 2, 24], 5, "최댓값"],
  [10, 13, 5, ["양쪽", 2, 20], ["앞변", 1, 38], 7, "최솟값"],
  [12, 18, 6, ["양쪽", 2, 28], ["뒷변", 4, 56], 10, "최댓값"],
  [8, 14, 4, ["양쪽", 2, 12], ["뒷변", 3, 41], 7, "최솟값"],
  [10, 18, 6, ["양쪽", 2, 24], ["일부", 1, 2, 15], 8, "최댓값"],
  [10, 15, 5, ["양쪽", 4, 40], ["일부", 3, 1, 11], 6, "최솟값"],
  [10, 19, 5, ["앞변", 4, 44], ["양쪽", 3, 45], 8, "최댓값"],
  [12, 16, 6, ["앞변", 3, 48], ["양쪽", 3, 27], 9, "최솟값"],
  [8, 23, 4, ["뒷변", 2, 38], ["양쪽", 3, 42], 6, "최댓값"],
  [12, 15, 5, ["뒷변", 1, 43], ["양쪽", 2, 20], 9, "최솟값"],
  [15, 16, 6, ["일부", 1, 3, 28], ["양쪽", 4, 64], 11, "최댓값"],
  [9, 16, 6, ["일부", 2, 5, 18], ["양쪽", 3, 24], 7, "최솟값"],
] as const;
type Reading = (typeof paths)[number][3 | 4];
const [A, B, C, O, P, D] = [..."ABCOPD"].map(point);
const [AB, BC, CA, OP, BD, DC, AO, AD] = [
  "AB",
  "BC",
  "CA",
  "OP",
  "BD",
  "DC",
  "AO",
  "AD",
].map(segment);
const size = (a: number | string, h: number | string) =>
  `$${triangle("ABC")}$에서 $${AB}\\perp ${CA}$, $${AB}=${a}$, $${CA}=${h}$이다`;
const route = `점 $${O}$는 삼각형 내부에 고정되어 있고 점 $${P}$는 점 $${A}$에서 출발해 점 $${B}$, 점 $${C}$를 차례로 거쳐 점 $${A}$로 돌아온다`;
const pace = (d: number | string) =>
  `각 변을 지나는 데 $${d}$초가 걸리며 한 변에서 속력은 일정하다`;
const question = (w: number | string, goal: string) =>
  `출발 후 $t$초부터 연속하여 $${w}$초 동안 선분 $${OP}$가 쓸고 간 넓이의 ${goal}과 그때의 모든 $t$를 구하고 그 이유를 설명하시오`;
function wording(
  index: number,
  kind: string,
  x: number | string,
  y: number | string,
  area: number | string,
) {
  const [before, at, after] = index === 0 ? [A, B, C] : [B, C, A];
  const span =
    kind === "양쪽"
      ? `점 $${at}$를 지나는 순간을 기준으로 앞뒤 $${x}$초씩`
      : kind === "앞변"
        ? `점 $${before}$를 떠날 때부터 점 $${at}$를 지난 지 $${x}$초가 될 때까지`
        : kind === "뒷변"
          ? `점 $${at}$를 지나기 $${x}$초 전부터 점 $${after}$에 닿을 때까지`
          : `점 $${at}$를 지나기 $${x}$초 전부터 지난 지 $${y}$초가 될 때까지`;
  return `${span} 선분 $${OP}$가 쓸고 간 넓이${kind === "양쪽" ? "의 합은" : "는"} $${area}$이다`;
}
function make([
  base,
  h,
  d,
  first,
  last,
  window,
  goal,
]: (typeof paths)[number]): ReasoningCase {
  const area = (base * h) / 2,
    total = area / d;
  function readout(obs: Reading, i: number) {
    const [mode, x, y, z] = obs;
    const p = mode === "앞변" ? d : x,
      q = mode === "뒷변" ? d : mode === "일부" ? y : x;
    const value = z ?? y;
    const equation =
      i === 0
        ? `${coefficient(p)}u+${coefficient(q)}v=${value}`
        : `${coefficient(p)}v+${coefficient(q)}w=${value}`;
    return { p, q, value, equation, text: wording(i, mode, x, y, value) };
  }
  const left = readout(first, 0),
    right = readout(last, 1);
  const byB = first[0] === "양쪽",
    even = byB ? left : right,
    other = byB ? right : left;
  const pair = even.value / even.p;
  const outer = total - pair,
    weight = byB ? other.q : other.p,
    center = byB ? other.p : other.q;
  const v = (other.value - weight * outer) / center;
  const u = byB ? pair - v : outer,
    w = byB ? outer : pair - v;
  if (
    ![u, v, w].every((k) => k > 0 && Number.isInteger(k)) ||
    !(d < window && window < 2 * d)
  )
    throw Error("넓이 기록과 관찰 시간을 확인하세요.");
  const sides = [AB, BC, CA],
    rates = [u, v, w];
  const e = window - d,
    lastStart = 3 * d - window;
  const nodes = [0, d - e, d, lastStart];
  const durations = [
    [d, e, 0],
    [e, d, 0],
    [0, d, e],
    [0, e, d],
  ];
  const values = durations.map((parts) =>
    parts.reduce((sum, x, i) => sum + x * rates[i], 0),
  );
  const maximum = goal === "최댓값",
    best = maximum ? Math.max(...values) : Math.min(...values);
  const times = nodes.filter((_, i) => values[i] === best);
  const constant = values.findIndex(
    (n, i) => n === best && values[i + 1] === best,
  );
  const range =
    constant < 0
      ? times.map((t) => `$t=${t}$`).join(" 또는 ")
      : `$${nodes[constant]}\\le t\\le ${nodes[constant + 1]}$`;
  const answer = `${goal} $${best}$, ${range}`;
  const compare = nodes.map((t, i) => {
    const portions = durations[i].flatMap((dt, j) =>
      dt ? [`변 $${sides[j]}$에서 $${dt}$초`] : [],
    );
    const sum = durations[i]
      .flatMap((dt, j) => (dt ? [`${rates[j]}\\times ${dt}`] : []))
      .join("+");
    return `$t=${t}$이면 $${t}+${window}=${t + window}$초 후까지 ${portions.join(", ")}가 포함된다. 따라서 넓이는 $${sum}=${values[i]}$이다.`;
  });
  const behavior = [v - u, w - u, w - v].map((delta, i) => {
    const from = i === 2 ? v : u,
      to = i === 0 ? v : w;
    return `$${nodes[i]}<t<${nodes[i + 1]}$에서는 매초 $${to}-${from}=${delta}$만큼 변하므로 넓이가 ${delta === 0 ? "일정하다" : delta > 0 ? "늘어난다" : "줄어든다"}`;
  });
  const leftPair = byB ? "u+v" : "v+w";
  const isolated = byB ? "w" : "u",
    remaining = byB ? "u" : "w";
  return {
    parameters: { base, h, d, first, last, window, goal },
    branch:
      constant >= 0
        ? "연속한 시작 시각"
        : times.length > 1
          ? "떨어진 두 시작 시각"
          : times[0] === 0 || times[0] === lastStart
            ? "처음이나 마지막"
            : "도중의 한 시각",
    content: `${size(base, h)}. ${route}. ${pace(d)}. ${left.text}. ${right.text}. ${question(window, goal)}.`,
    answer,
    steps: [
      `점 $${P}$가 한 변 위를 움직이는 동안 선분 $${OP}$가 쓸고 간 부분은 그동안 이동한 거리를 밑변으로 하고 점 $${O}$에서 그 변까지의 거리를 높이로 하는 삼각형이다. 높이가 일정하므로 넓이는 그 변에서 보낸 시간에 비례한다.`,
      `예를 들어 변 $${AB}$에서 $x$초 동안 움직인 거리는 $${base}\\times\\frac{x}{${d}}$이다. 따라서 이때 쓸고 간 넓이는 $${triangle("OAB")}$의 넓이의 $\\frac{x}{${d}}$이다. 다른 두 변에서도 같은 이유로 매초 쓸고 가는 넓이가 각각 일정하다.`,
      `변 $${AB}$, $${BC}$, $${CA}$에서 매초 쓸고 가는 넓이를 차례로 $u$, $v$, $w$라 한다. 점 $${O}$가 내부에 있으므로 한 바퀴 동안 세 부분은 겹치지 않고 원래 삼각형을 채운다. 전체 넓이는 $${base}\\times ${h}\\div 2=${area}$이므로 $${d}(u+v+w)=${area}$, 즉 $u+v+w=${area}\\div ${d}=${total}$이다.`,
      `점 $${B}$ 앞뒤의 기록에는 첫 변에서 $${left.p}$초, 둘째 변에서 $${left.q}$초가 들어 있으므로 $${left.equation}$이다. 점 $${C}$ 앞뒤에서는 둘째 변에서 $${right.p}$초, 셋째 변에서 $${right.q}$초이므로 $${right.equation}$이다.`,
      `점 $${byB ? B : C}$ 앞뒤에서 같은 시간씩 지난 기록으로부터 $${leftPair}=${even.value}\\div ${even.p}=${pair}$이다. 전체의 식에서 이 값을 빼면 $${isolated}=${total}-${pair}=${outer}$이다.`,
      `$${other.equation}$에 $${isolated}=${outer}$를 넣으면 $${coefficient(center)}v=${other.value}-${weight}\\times ${outer}=${center * v}$이다. 따라서 $v=${center * v}\\div ${center}=${v}$이고 $${remaining}=${pair}-${v}=${pair - v}$이다.`,
      `실제로 $${d}(${u}+${v}+${w})=${area}$이고 두 기록은 $${left.p}\\times ${u}+${left.q}\\times ${v}=${left.value}$, $${right.p}\\times ${v}+${right.q}\\times ${w}=${right.value}$로 맞는다.`,
      `이 세 넓이를 만드는 점도 실제로 존재한다. 변 $${BC}$에 $${BD}:${DC}=${u}:${w}$인 점 $${D}$를 잡으면 높이가 같은 $${triangle("ABD")}$와 $${triangle("ACD")}$의 넓이는 $${area}\\times\\frac{${u}}{${u + w}}$와 $${area}\\times\\frac{${w}}{${u + w}}$이다.`,
      `선분 $${AD}$ 위에 $${AO}:${AD}=${u + w}:${total}$인 점 $${O}$를 잡는다. $0<${u + w}<${total}$이므로 내부의 점이다. 점 $${B}$나 점 $${C}$에서 본 높이는 밑변을 $${AD}$에서 $${AO}$로 줄여도 같다. 따라서 $${triangle("OAB")}$의 넓이는 $${area}\\times\\frac{${u}}{${u + w}}\\times\\frac{${u + w}}{${total}}=${d * u}$이고 $${triangle("OCA")}$의 넓이도 같은 방법으로 $${area}\\times\\frac{${w}}{${u + w}}\\times\\frac{${u + w}}{${total}}=${d * w}$이다. 남은 넓이는 $${area}-${d * u}-${d * w}=${d * v}$이므로 세 변의 기록에 맞는다.`,
      `한 바퀴는 $${d}\\times 3=${3 * d}$초이므로 $0\\le t\\le ${3 * d}-${window}=${lastStart}$이다. 시작을 조금 늦추면 시작 쪽에서 빠진 시간만큼 끝 쪽에서 새로운 시간이 들어온다. 양쪽이 각각 같은 변에 머무르는 동안 넓이의 변화량은 새로 들어오는 넓이에서 빠지는 넓이를 뺀 값이다.`,
      `관찰 시간이 $${d}<${window}<${2 * d}$를 만족하므로 처음에 시작점은 첫 변, 끝점은 둘째 변 위에 있다. 끝점이 점 $${C}$에 닿으면 $t+${window}=${2 * d}$이므로 $t=${2 * d}-${window}=${d - e}$이다. 시작점이 점 $${B}$에 닿는 때는 $t=${d}$이다. 이 두 시각 이외에는 도중에 시작점이나 끝점이 꼭짓점을 지나지 않는다.`,
      `${behavior.join(". ")}. 이 변화는 $1$초보다 짧게 옮겨도 옮긴 시간에 비례하므로 양 끝의 넓이만 비교하고 일정한 구간을 포함하면 된다.`,
      ...compare,
      `네 값 $${values.join(",")}$ 중 ${goal}은 $${best}$이다. ${constant >= 0 ? `$t=${nodes[constant]}$부터 $t=${nodes[constant + 1]}$까지는 빠지는 넓이와 들어오는 넓이가 같아 그 사이에서도 계속 이 값이다. 다른 구간의 안쪽에서는 이 값에 이르지 않는다.` : `어느 구간에서도 양 끝이 모두 $${best}$가 되는 일은 없다. 두 끝값이 다르면 그 사이에서는 작은 값보다 크고 큰 값보다 작으므로 다른 시각은 없다.`} 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `한 변에서 움직인 거리와 넓이가 시간에 비례함을 밝히고 세 변에서의 초당 넓이의 합 $${total}$을 구했다.`,
        `점 $${P}$가 변 $${AB}$에서 간 거리를 $${base}\\times\\frac{x}{${d}}$로 나타냈다.`,
        `각 변을 지나는 $${d}$초를 똑같이 나누면 밑변도 똑같이 나뉨을 이용하여 한 변 안에서는 $1$초마다 잘라 내는 넓이가 같다고 설명했다.`,
        `세 변에서 걸리는 시간이 각각 $${d}$초이므로 한 변에서 쓸고 간 넓이도 전체의 $\\frac{1}{3}$이라고 보았다.`,
      ),
      mark(
        `두 관측 식 $${left.equation}$와 $${right.equation}$를 풀어 세 변에서 매초 쓸고 가는 넓이가 각각 $${u}$, $${v}$, $${w}$임을 확인했다.`,
        `점 $${byB ? B : C}$ 앞뒤에서 넓이의 합으로 $${leftPair}=${pair}$를 구했다.`,
        `세 삼각형의 넓이를 먼저 구했다. 같은 시간씩 쓸고 간 두 부분의 합 $${even.value}$에 $\\frac{${d}}{${even.p}}$를 곱하여 두 삼각형의 넓이의 합 $${pair * d}$를 얻고 나머지 조건을 적용했다.`,
        `점 $${byB ? C : B}$의 앞뒤에서 보낸 $${other.p}$초와 $${other.q}$초를 서로 바꾸어 계산했다.`,
      ),
      mark(
        `시간을 옮길 때 빠지는 부분과 더해지는 부분을 비교하여 $t=${d - e}$와 $t=${d}$에서 넓이 변화가 달라질 수 있음을 보였다.`,
        `마지막으로 가능한 시작 시각이 $${lastStart}$초임을 확인했다.`,
        `출발부터 각 시각까지 쓸고 간 넓이를 세 구간의 식으로 세우고 $t+${window}$초까지의 넓이에서 $t$초까지의 넓이를 뺐다.`,
        `점 $${P}$가 점 $${B}$를 지나는 시각만 나누고 관찰의 끝이 점 $${C}$에 닿는 $t=${d - e}$를 빠뜨렸다.`,
      ),
      mark(
        `네 넓이를 비교하고 그 사이의 변화까지 설명해 ${answer}임을 보였다.`,
        `$t=0$과 $t=${lastStart}$에서 넓이가 $${values[0]}$, $${values[3]}$임을 확인했다.`,
        `$${window}$초 동안 쓸고 가지 않은 두 부분의 넓이의 합을 비교하여 그것이 가장 ${maximum ? "작은" : "큰"} 때를 모두 찾았다.`,
        constant >= 0
          ? `$${nodes[constant]}<t<${nodes[constant + 1]}$에서 넓이가 일정해지는 것을 놓쳤다.`
          : `정수 시각의 넓이만 비교하고 $0<t<${d - e}$인 동안의 변화는 확인하지 않았다.`,
      ),
    ],
  };
}

export const sweep = advanced({
  id: "reasoning-m2-context-sweep",
  section: applicationSection,
  title: "삼각형 안에서 선분이 쓸고 간 넓이",
  geometryPoints: "ABCOPD",
  insight:
    "같은 변에서는 점이 이동한 길이로 넓이의 변화를 알 수 있다. 관찰하는 시간이 같아도 시작과 끝이 각각 어느 변 위에 있는지에 따라 넓이가 변하는 방향이 달라진다.",
  cases: paths.map(make),
  solve(content, figure) {
    const observation = (index: number) =>
      sentence(
        ...["양쪽", "앞변", "뒷변", "일부"].map((k) =>
          wording(index, k, "#", "#", "##"),
        ),
      );
    const [[sides], , [clock], [one], [two], [goal]] = read(
      content,
      figure,
      sentence(size("#", "#")),
      route,
      sentence(pace("#")),
      observation(0),
      observation(1),
      sentence(question("#", "최댓값"), question("#", "최솟값")),
    );
    const [a, h] = numbers(sides),
      d = numbers(clock)[0],
      w = numbers(goal)[0];
    if (w > 3 * d) throw Error("관찰할 시간이 부족합니다.");
    function coverage(record: string) {
      const ns = numbers(record);
      const before = record.includes("떠날 때부터") ? d : ns[0];
      const after = record.includes("닿을 때까지")
        ? d
        : record.includes("앞뒤")
          ? before
          : ns.at(-2)!;
      if (before > d || after > d)
        throw Error("꼭짓점 전후의 시간이 한 변을 벗어납니다.");
      return [before, after, ns.at(-1)!];
    }
    // Unknowns: twice the entire first and last triangle areas. Eliminate
    // the middle one using the total area, then walk in one-second sectors.
    const [p, q, alpha] = coverage(one),
      [r, s, beta] = coverage(two);
    const total = a * h;
    const l = 2 * d * alpha - q * total,
      m = 2 * d * beta - r * total;
    const det = (p - q) * (s - r) - q * r;
    const x = (l * (s - r) + m * q) * Math.sign(det);
    const y = (m * (p - q) + l * r) * Math.sign(det);
    const z = total * Math.abs(det) - x - y;
    if (Math.min(x, y, z) <= 0)
      throw Error("삼각형 안의 점으로 만들 수 없는 기록입니다.");
    const timeline = Array.from(
      { length: 3 * d },
      (_, i) => [x, z, y][Math.floor(i / d)],
    );
    const list = Array.from({ length: 3 * d - w + 1 }, (_, t) =>
      timeline.slice(t, t + w).reduce((a, b) => a + b, 0),
    );
    const high = goal.includes("최댓값"),
      target = high ? Math.max(...list) : Math.min(...list);
    const periods = [];
    // All changes happen at integral seconds. Equal adjacent optima
    // therefore certify every real start time between them.
    for (let i = 0; i < list.length; i++)
      if (list[i] === target) {
        const begin = i;
        while (list[i + 1] === target) i++;
        periods.push(begin === i ? `$t=${i}$` : `$${begin}\\le t\\le ${i}$`);
      }
    return `${high ? "최댓값" : "최솟값"} $${ratio(target, 2 * Math.abs(det) * d)}$, ${periods.join(" 또는 ")}`;
  },
});
