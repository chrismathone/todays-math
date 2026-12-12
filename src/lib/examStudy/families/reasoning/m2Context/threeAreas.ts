import {
  applicationSection,
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
} from "../m2Bridge/common";
import { point, segment, sentence, triangle } from "../m2Medium/geometry";
import { numbers } from "../m2Medium/common";
import type { ReasoningCase } from "../types";

// Base and height, BP and QC at departure (or P=Q), signed speeds
// along BC. A point at B or C is a valid starting point.
const runs = [
  [18, 8, 0, 0, 2, -1],
  [36, 6, 0, 12, 4, -2],
  [24, 14, 2, 0, 1, -1],
  [36, 10, 8, 10, 1, -2],
  [15, 12, 0, 10, 1, 1],
  [24, 16, 4, 11, 2, 1],
  [36, 14, 0, "같음", 4, 6],
  [36, 8, 3, "같음", 1, 3],
  [27, 10, 14, 0, -1, -1],
  [36, 12, 15, 9, -3, -3],
  [21, 16, 7, 11, -1, 1],
  [24, 10, 9, "같음", -1, 1],
] as const;
const [B, C, P, Q] = ["B", "C", "P", "Q"].map(point);
const [BC, BP, PQ, QC] = ["BC", "BP", "PQ", "QC"].map(segment);
const sides = [BP, PQ, QC];
const sizes = (base: number | string, h: number | string) =>
  `$${triangle("ABC")}$에서 $${BC}=${base}$이고 변 $${BC}$에 대한 높이는 $${h}$이다`;
const locations = [
  `두 점 $${P}$, $${Q}$는 각각 점 $${B}$, $${C}$에서 출발한다`,
  `처음에 점 $${P}$는 점 $${B}$에 있고 점 $${Q}$는 변 $${BC}$ 위에 있으며 $${QC}=#$이다`,
  `처음에 점 $${P}$는 변 $${BC}$ 위에 있고 점 $${Q}$는 점 $${C}$에 있으며 $${BP}=#$이다`,
  `처음에 두 점 $${P}$, $${Q}$는 변 $${BC}$ 위에 있고 $${BP}=#$, $${QC}=#$이다`,
  `두 점 $${P}$, $${Q}$는 점 $${B}$에서 함께 출발한다`,
  `두 점 $${P}$, $${Q}$는 변 $${BC}$ 위의 같은 점에서 출발하며 처음에 $${BP}=#$이다`,
];
const move = (
  one: string,
  u: number | string,
  two: string,
  v: number | string,
) =>
  `변 $${BC}$를 따라 점 $${P}$는 점 $${one}$ 쪽으로 매초 $${u}$씩, 점 $${Q}$는 점 $${two}$ 쪽으로 매초 $${v}$씩 이동한다`;
const stopRule =
  "출발한 뒤 한 점이라도 변의 끝에 닿거나 두 점이 만나는 첫 순간에 멈춘다";
const condition = `출발 순간을 제외하고, 출발 후 $t$초에 $${triangle("ABP")}$, $${triangle("APQ")}$, $${triangle("AQC")}$의 넓이가 서로 다른 양수이고, 작은 것부터 나열하면 이웃한 두 넓이의 차가 같다`;
const ask =
  "멈출 때까지 이 조건에 맞는 모든 $t$와 그때 가운데 넓이를 구하고 그 이유를 설명하시오";
function linear(initial: number, rate: number) {
  if (!rate) return String(initial);
  return `${initial || ""}${rate > 0 && initial ? "+" : ""}${coefficient(rate)}t`;
}
function make([base, h, p, given, u, v]: (typeof runs)[number]): ReasoningCase {
  const same = given === "같음",
    q = same ? base - p : given;
  const starting = same ? (p ? 5 : 4) : Number(p > 0) * 2 + Number(q > 0);
  const start = locations[starting]
    .replace("#", String(p || q))
    .replace("#", String(q));
  const initial = [p, base - p - q, q],
    rates = [u, v - u, -v];
  const lengths = initial.map((a, i) => linear(a, rates[i]));
  const falling = rates.flatMap((r, i) => (r < 0 ? [i] : []));
  const finish = Math.min(...falling.map((i) => initial[i] / -rates[i]));
  const part = base / 3,
    area = (base * h) / 2,
    middle = area / 3;
  const steady = rates[1] === 0 && initial[1] === part;
  const branches: string[] = [],
    times = new Set<number>();
  for (const [i, side] of sides.entries()) {
    const m = rates[i],
      d = initial[i];
    if (!m) {
      branches.push(
        `$${side}=${d}$로 일정하다. ${steady ? `이미 $${part}$이므로 다른 두 밑변이 서로 다른 시각을 찾아야 한다` : `$${d}\\ne ${part}$이므로 이 밑변을 가진 삼각형은 가운데 넓이를 가질 수 없다`}.`,
      );
      continue;
    }
    const t = (part - d) / m;
    if (!Number.isInteger(t)) throw Error("넓이를 비교할 시각을 확인하세요.");
    const calculation = `$${side}=${part}$이면 $${lengths[i]}=${part}$이다. 따라서 $t=(${part}-${d})\\div ${factor(m)}=${t}$이다.`;
    if (t <= 0 || t >= finish) {
      branches.push(
        `${calculation} ${t === 0 ? "출발 순간은 제외한다" : t === finish ? "멈추는 순간에는 한 밑변이 없어져 넓이가 모두 양수일 수 없다" : `$0<t<${finish}$의 범위 밖이다`}.`,
      );
    } else {
      branches.push(calculation);
      times.add(t);
    }
  }
  const candidates = [...times].sort((a, b) => a - b);
  const verify = candidates.map((t) => {
    const actual = initial.map((d, i) => d + rates[i] * t);
    const sorted = actual.map((x) => (x * h) / 2).sort((a, b) => a - b);
    const work = initial
      .map(
        (d, i) =>
          `$${d}${rates[i] >= 0 ? "+" : ""}${rates[i]}\\times ${t}=${actual[i]}$`,
      )
      .join(", ");
    return `$t=${t}$일 때 세 밑변의 길이는 차례로 ${work}이다. 각각에 $${h / 2}$를 곱한 넓이를 작은 것부터 쓰면 $${sorted.join(",")}$이다. ${steady ? "세 넓이가 모두 같으므로 이 시각은 제외한다." : `모두 양수이고 $${sorted[1]}-${sorted[0]}=${sorted[2]}-${sorted[1]}=${sorted[1] - sorted[0]}>0$이므로 조건에 맞는다.`}`;
  });
  const split = candidates[0];
  const allowed = steady
    ? `$0<t<${split}$ 또는 $${split}<t<${finish}$`
    : candidates.map((t) => `$t=${t}$`).join(", ");
  const answer = `${allowed}, 가운데 넓이 $${middle}$`;
  const endTimes = falling
    .map(
      (i) =>
        `$${sides[i]}=${lengths[i]}=0$에서 $t=${initial[i]}\\div ${-rates[i]}=${initial[i] / -rates[i]}$이다.`,
    )
    .join(" ");
  return {
    parameters: { base, h, p, q: given, u, v },
    branch: steady
      ? "한 순간을 뺀 전 구간"
      : candidates.length === 3
        ? "세 삼각형이 한 번씩 가운데"
        : "두 삼각형만 가운데",
    content: `${sizes(base, h)}. ${start}. ${move(u > 0 ? C : B, Math.abs(u), v > 0 ? C : B, Math.abs(v))}. ${stopRule}. ${condition}. ${ask}.`,
    answer,
    steps: [
      `두 점이 멈추기 전까지 점 $${P}$가 점 $${Q}$를 지나칠 수 없다. 세 밑변 $${BP}$, $${PQ}$, $${QC}$의 합은 $${base}$이고 높이는 모두 $${h}$이므로 각 넓이는 밑변의 길이에 $${h}\\div 2=${h / 2}$를 곱한 값이다.`,
      `가운데 넓이를 $s$, 이웃한 두 넓이의 차를 $d$라 하면 세 넓이는 $s-d$, $s$, $s+d$이다. 합은 $3s$이고 전체 넓이는 $${base}\\times ${h}\\div 2=${area}$이므로 $s=${area}\\div 3=${middle}$이다.`,
      `따라서 어느 한 밑변이 $${middle}\\div ${h / 2}=${part}$이어야 한다. 거꾸로 이 길이가 나오면 나머지 두 밑변의 합은 $${base}-${part}=${2 * part}$이다. 두 길이가 서로 다르면 하나는 $${part}$보다 작고 다른 하나는 같은 만큼 크므로 넓이의 차도 같다.`,
      `점 $${P}$가 움직인 거리는 $${coefficient(Math.abs(u))}t$이고 점 $${Q}$가 움직인 거리는 $${coefficient(Math.abs(v))}t$이다. ${same ? `처음에 두 점이 같은 곳에 있으므로 $${QC}=${base}-${p}=${q}$에서 시작한다. ` : ""}점 $${P}$는 점 $${B}$${u > 0 ? "에서 멀어지" : "에 가까워지"}고 점 $${Q}$는 점 $${C}$${v > 0 ? "에 가까워진다" : "에서 멀어진다"}. 따라서 $${BP}=${lengths[0]}$, $${QC}=${lengths[2]}$이다.`,
      `가운데 밑변은 $${PQ}=${base}-(${lengths[0]})-(${lengths[2]})$이다. 처음 길이는 $${base}-${p}-${q}=${initial[1]}$이고 매초 변화량은 $${-u}+${factor(v)}=${rates[1]}$이므로 $${PQ}=${lengths[1]}$이다.`,
      `한 점이 끝에 닿거나 두 점이 만날 때는 줄어드는 밑변 중 하나가 처음으로 $0$이 된다. ${endTimes} 그러므로 $${finish}$초 후에 멈춘다. 출발 후이고 세 넓이가 모두 양수여야 하므로 $0<t<${finish}$이다.`,
      ...branches,
      ...verify,
      steady
        ? `$${PQ}$가 항상 $${part}$이므로 두 바깥 밑변이 같은 때만 빼면 된다. 두 길이의 합은 $${2 * part}$이므로 두 길이가 같다면 둘 다 $${part}$이다. 앞에서 구한 대로 이때는 $t=${split}$뿐이다. 따라서 답은 ${answer}이다.`
        : `세 밑변 중 어느 것이 $${part}$이 되는지 모두 조사했고 범위 안의 후보마다 넓이의 차를 확인했다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `넓이의 합 $${area}$가 가운데 넓이의 세 배임을 밝히고 밑변 하나의 길이가 $${part}$여야 함을 구했다.`,
        `세 넓이의 합이 전체 넓이 $${area}$로 일정함을 밝혔다.`,
        `높이가 같아 밑변의 차도 같아야 하므로 가운데 길이를 먼저 $${base}\\div 3=${part}$로 구했다.`,
        `가장 큰 넓이와 가장 작은 넓이의 차를 전체 넓이의 $\\frac{1}{3}$인 $${middle}$로 정했다.`,
      ),
      mark(
        `세 밑변을 $${lengths.join(",")}$로 나타내고 처음 멈추는 시각을 이용해 $0<t<${finish}$를 구했다.`,
        `두 점의 방향을 반영하여 $${BP}=${lengths[0]}$, $${QC}=${lengths[2]}$를 구했다.`,
        `세 넓이의 처음 값에서 매초 각각 $${rates.map((x) => (x * h) / 2).join(",")}$만큼 변한다는 사실로 양의 넓이를 유지하는 시간을 구했다.`,
        `점 $${Q}$의 이동만 반영하고 점 $${P}$의 이동 거리 $${coefficient(Math.abs(u))}t$가 $${PQ}$에 미치는 영향을 빠뜨렸다.`,
      ),
      mark(
        `모든 밑변에서 길이 $${part}$를 조사하고 서로 다른 양의 넓이만 허용하여 ${allowed}를 얻었다.`,
        `$t=${split}$에서의 세 넓이를 구하여 이 시각이 ${steady ? "제외됨" : "가능함"}을 보였다.`,
        `넓이 하나를 정하고 나머지 두 넓이의 합이 그 두 배가 되는 식을 세 경우 모두 풀어 $${middle}$을 가운데 두는 때를 확인했다.`,
        steady
          ? `$t=${split}$에서도 넓이가 셋 다 $${middle}$로 같아 차가 같다는 이유로 포함했다.`
          : `$t=${split}$에 가운데가 되는 삼각형만 찾고 $t=${candidates[1]}$에 다른 삼각형이 가운데가 되는 경우를 놓쳤다.`,
      ),
    ],
  };
}

export const threeAreas = medium({
  id: "reasoning-m2-context-three-areas",
  section: applicationSection,
  title: "한 변 위의 두 점과 세 넓이",
  geometryPoints: "ABCPQ",
  insight:
    "세 넓이의 순서는 계속 바뀔 수 있다. 합이 일정하므로 가운데 넓이부터 정하고, 한 밑변이 일정한 경우에도 세 넓이가 모두 같은 순간을 가려내야 한다.",
  cases: runs.map(make),
  solve(content, figure) {
    const [[size], [where], [motion]] = read(
      content,
      figure,
      sentence(sizes("#", "#")),
      sentence(...locations),
      sentence(
        ...[B, C].flatMap((one) =>
          [B, C].map((two) => move(one, "#", two, "#")),
        ),
      ),
      stopRule,
      condition,
      ask,
    );
    const [width, height] = numbers(size),
      position = numbers(where),
      [speed, other] = numbers(motion);
    const together = where.includes("함께") || where.includes("같은 점");
    const a = where.includes(BP) ? position[0] : 0;
    const b = together
      ? a
      : width - (where.includes(QC) ? position.at(-1)! : 0);
    if (a > b || b > width || (!together && a === b))
      throw Error("처음 두 점의 위치를 확인하세요.");
    const [front, back] = motion.split("씩, ");
    const u = front.includes(`$${B}$ 쪽`) ? -speed : speed;
    const w = back.includes(`$${B}$ 쪽`) ? -other : other;
    // Use actual positions along BC in common ticks. Every boundary, equality
    // of two areas and 'twice one = sum of others' has integral ticks.
    const sidesAt = (t: number, unit: number) => {
      const left = a * unit + u * t,
        right = b * unit + w * t;
      return [left, right - left, width * unit - right].map((k) => k * height);
    };
    const start = sidesAt(0, 1);
    const slope = sidesAt(1, 1).map((x, i) => x - start[i]);
    if (start.some((s, i) => s < 0 || (!s && slope[i] <= 0)))
      throw Error("두 점의 이동 방향을 확인하세요.");
    const falling = slope.flatMap((m, i) => (m < 0 ? [i] : []));
    const stop = falling.reduce((i, j) =>
      start[i] * -slope[j] <= start[j] * -slope[i] ? i : j,
    );
    const finish = ratio(start[stop], -slope[stop]);
    const times: { n: number; d: number }[] = [];
    let continuous = false;
    function gap(areas: number[], i: number) {
      return areas[(i + 1) % 3] + areas[(i + 2) % 3] - 2 * areas[i];
    }
    for (let i = 0; i < 3; i++) {
      const k = gap(start, i),
        m = gap(slope, i);
      if (m === 0) {
        if (!k) continuous = true;
        continue;
      }
      const n = -k * Math.sign(m),
        d = Math.abs(m);
      if (n <= 0 || sidesAt(n, d).some((x) => x <= 0)) continue;
      times.push({ n, d });
    }
    let result: string;
    if (continuous) {
      if (times.length) {
        const t = ratio(times[0].n, times[0].d);
        result = `$0<t<${t}$ 또는 $${t}<t<${finish}$`;
      } else result = `$0<t<${finish}$`;
    } else {
      result = times
        .filter(({ n, d }) => new Set(sidesAt(n, d)).size === 3)
        .sort((a, b) => a.n * b.d - b.n * a.d)
        .map(({ n, d }) => `$t=${ratio(n, d)}$`)
        .join(", ");
    }
    if (!result) throw Error("서로 다른 세 넓이가 될 수 없습니다.");
    return `${result}, 가운데 넓이 $${ratio(width * height, 6)}$`;
  },
});
