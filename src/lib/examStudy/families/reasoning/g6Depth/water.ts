import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults } from "../upper/shared";
import { cm, cubic, reduced, square } from "./measures";
import { printed } from "./print";

type Reading = [
  short: number,
  middle: number,
  long: number,
  horizontal: 0 | 1 | 2, // the edge not used as either height
  base: number | [number, number],
  reading: "gap" | "sum",
  depth: number,
];

const readings: Reading[] = [
  [6, 8, 12, 1, 192, "gap", 1],
  [4, 6, 14, 2, 112, "gap", 1],
  [5, 6, 9, 0, 60, "gap", 2],
  [4, 6, 10, 1, [8, 12], "gap", 1],
  [5, 6, 14, 2, [15, 7], "gap", 2],
  [8, 10, 13, 0, [10, 20], "gap", 2],
  [6, 10, 14, 1, 220, "sum", 6],
  [8, 10, 11, 2, 132, "sum", 9],
  [9, 10, 15, 0, 180, "sum", 9],
  [3, 8, 11, 1, [10, 12], "sum", 13],
  [8, 13, 14, 2, [16, 14], "sum", 17],
  [3, 4, 8, 0, [4, 9], "sum", 3],
];

function waterCase([
  short,
  middle,
  long,
  horizontal,
  base,
  reading,
  depth,
]: Reading): ReasoningCase {
  const sides = [short, middle, long];
  const names = ["가장 짧은", "중간 길이의", "가장 긴"].filter(
    (_, i) => i !== horizontal,
  );
  const [s, l] = sides.filter((_, i) => i !== horizontal);
  const m = sides[horizontal];
  const area = typeof base === "number" ? base : base[0] * base[1];
  const floor =
    typeof base === "number"
      ? `넓이가 ${square(base)}`
      : `가로와 세로가 각각 ${cm(base[0])}, ${cm(base[1])}`;
  const areaWork =
    typeof base === "number" ? area : `${base[0]}\\times${base[1]}=${area}`;
  const gap = reading === "gap";
  const broad = l * m,
    narrow = s * m,
    solid = broad * s;
  const a = area - broad,
    b = area - narrow;
  const atRim = a * s,
    rimDepth = atRim / b;
  const steps = [
    `쇠토막의 윗면에 물이 닿기 전에는 수조 바닥에서 쇠토막의 밑면을 뺀 부분에만 물이 찬다. 윗면을 넘으면 그 위로는 수조의 가로와 세로 전체에 물이 찬다. 따라서 잠기는 정도를 나누어 생각한다.`,
    `수조의 바닥 넓이는 ${square(areaWork)}이고 쇠토막의 높이는 가에서 ${cm(s)}, 나에서 ${cm(l)}이다. 쇠토막의 밑면은 각각 ${square(`${l}\\times${m}=${broad}`)}, ${square(`${s}\\times${m}=${narrow}`)}이고 쇠토막의 부피는 ${cubic(`${broad}\\times${s}=${solid}`)}이다.`,
    `쇠토막의 윗면까지 물이 차는 부분의 밑넓이는 가에서 ${square(`${area}-${broad}=${a}`)}, 나에서 ${square(`${area}-${narrow}=${b}`)}이다. 같은 깊이까지 잠긴 쇠토막의 부피는 밑면이 넓은 가에서 더 크다가 두 번 다 완전히 잠기면 같아진다. 따라서 같은 양의 물을 넣으면 가의 물이 더 깊거나 깊이가 같다.`,
  ];
  const candidates: [number, number][] = [];
  if (gap) {
    const low = (a * depth) / (b - a);
    const high = (solid - area * depth) / narrow;
    steps.push(
      `두 번 다 완전히 잠기면 같은 수조에서 물과 쇠토막을 합친 부피가 같아 깊이의 차가 없다. 차가 ${cm(depth)}이므로 나에서는 윗면이 물 위에 있고 가의 물이 ${cm(depth)} 더 깊다.`,
      `가의 물이 ${cm(s)} 이하일 때를 본다. 나의 물과 같은 깊이까지만 보면 가에 담기는 물이 깊이 ${cm(1)}마다 ${cubic(`${b}-${a}=${b - a}`)}씩 적다. 가에서 더 높은 ${cm(depth)} 부분의 물 ${cubic(`${a}\\times${depth}=${a * depth}`)}가 이 차이를 채운다.`,
      `따라서 나의 깊이는 ${cm(`${a * depth}\\div${b - a}=${low}`)}, 가의 깊이는 ${cm(`${low}+${depth}=${low + depth}`)}이다. 가의 물이 ${cm(s)}를 넘지 않으므로 가능하다.`,
      `가의 물이 ${cm(s)} 이상일 때는 가에서 쇠토막이 전부 잠긴다. 두 수면 아래의 전체 부피 차이 ${cubic(`${area}\\times${depth}=${area * depth}`)}는 물의 양이 같으므로 나에서 물 밖으로 나온 쇠토막의 부피와 같다.`,
      `나에서 잠긴 부피가 ${cubic(`${solid}-${area * depth}=${solid - area * depth}`)}이므로 나의 깊이는 ${cm(`${solid - area * depth}\\div${narrow}=${high}`)}, 가의 깊이는 ${cm(`${high}+${depth}=${high + depth}`)}이다. ${low === high ? `가의 깊이가 바로 ${cm(s)}여서 앞에서 구한 경우와 같다. 한 번만 센다.` : `가에서는 ${cm(s)}보다 깊고 나에서는 ${cm(l)}보다 얕으므로 이 경우도 가능하다.`}`,
    );
    candidates.push([low + depth, low]);
    if (low !== high) candidates.push([high + depth, high]);
  } else {
    const above = depth > s + rimDepth;
    const used = above ? area : a;
    const combined = used * depth - (above ? solid : 0);
    const lower = combined / (used + b);
    steps.push(
      `두 번 다 완전히 잠기려면 깊이의 합이 적어도 ${cm(`${l}\\times2=${2 * l}`)}여야 한다. 합이 ${cm(depth)}이므로 나의 쇠토막은 다 잠기지 않는다.`,
      `가에서 쇠토막 윗면에 물이 꼭 닿을 때 물은 ${cubic(`${a}\\times${s}=${atRim}`)}이고 나의 깊이는 ${cm(`${atRim}\\div${b}=${rimDepth}`)}이다. 이때 깊이의 합은 ${cm(`${s}+${rimDepth}=${s + rimDepth}`)}이다. 물을 늘리면 두 깊이가 모두 커지므로 실제 합 ${cm(depth)}에서는 가의 윗면이 ${above ? "물속에 잠긴다" : "물 위에 있다"}.`,
      `가와 나의 물 깊이를 따로 알지 못하므로 두 깊이의 합을 높이로 사용한다. 밑넓이가 ${square(used)}, 높이가 두 깊이의 합 ${cm(depth)}인 직육면체를 가의 물 깊이에서 둘로 나눈다.`,
      `아래쪽은 ${above ? `가의 물과 쇠토막 전체를 합친 부피이므로 쇠토막의 부피 ${cubic(solid)}를 빼면` : "쇠토막을 뺀 밑넓이로 잡았으므로"} 가의 물과 부피가 같다. 위쪽은 밑넓이가 ${square(used)}이고 높이는 나의 깊이와 같다.`,
      `가의 물은 나의 물과 양이 같으므로 아래쪽의 물을 밑넓이 ${square(b)}, 높이가 나의 깊이인 직육면체로 바꾸어 놓을 수 있다. 그러면 위쪽과 높이가 같아져 합친 밑넓이는 ${square(`${used}+${b}=${used + b}`)}이다.`,
      `두 부분의 부피를 합하면 ${cubic(`${used}\\times${depth}${above ? `-${solid}=${used * depth}-${solid}` : ""}=${combined}`)}이다. 따라서 나의 깊이는 ${cm(`${combined}\\div${used + b}=${lower}`)}, 가의 깊이는 ${cm(`${depth}-${lower}=${depth - lower}`)}이다.`,
    );
    candidates.push([depth - lower, lower]);
  }
  const volumes = candidates.map(([, y]) => b * y);
  const answer = volumes.map(cubic).join(", ");
  candidates.forEach(([x, y], i) => {
    const vol = volumes[i];
    const first = x <= s ? `${a}\\times${x}` : `${area}\\times${x}-${solid}`;
    steps.push(
      `가에서는 물이 ${cubic(`${first}=${vol}`)}이고 나에서는 ${cubic(`${b}\\times${y}=${vol}`)}으로 서로 같다. 두 깊이의 ${gap ? "차" : "합"}도 ${cm(`${x}${gap ? "-" : "+"}${y}=${depth}`)}로 기록과 같다.`,
    );
  });
  steps.push(`따라서 수조에 들어 있는 물의 부피는 ${answer}이다.`);
  const [x, y] = candidates[0];
  return printed({
    parameters: { sides, heights: names, base, reading, depth },
    branch: gap
      ? candidates.length === 2
        ? "two-depths"
        : "level-top"
      : x > s
        ? "one-covered"
        : "both-exposed",
    content:
      `안쪽 바닥의 ${floor}인 직육면체 수조에 물이 있습니다. 한 꼭짓점에서 만나는 세 모서리가 ${sides.map(cm).join(", ")}인 직육면체 쇠토막 한 개를 수조 바닥에 놓습니다. ` +
      `가에서는 ${names[0]} 모서리, 나에서는 ${names[1]} 모서리가 수직이 되게 놓습니다. 두 번 모두 쇠토막의 한 면이 바닥에 붙고 모서리는 수조의 모서리와 나란합니다. 물은 넘치지 않고 양이 그대로입니다. ` +
      `가와 나에서 잰 물의 깊이의 ${gap ? "차는" : "합은"} ${cm(depth)}입니다. 물의 부피로 가능한 값을 모두 구하고 다른 경우가 없는 까닭을 설명하세요.`,
    answer,
    steps,
    methods: [
      {
        full: `가와 나의 높이 ${cm(s)}, ${cm(l)}를 구별하고 쇠토막 윗면 아래에서 물이 차는 밑넓이 ${square(a)}, ${square(b)}를 구해 깊이의 순서를 설명한다.`,
        partial: `가에서 쇠토막의 밑면 ${square(broad)}를 구하나 물이 차는 넓이나 나의 경우를 구하지 못한다.`,
        alternative: `깊이 ${cm(1)}짜리 층마다 쇠토막이 차지하는 부피를 ${cubic(broad)}, ${cubic(narrow)}로 비교하여 물이 차는 부피를 구한다.`,
        error: `높이 ${cm(s)}인 가에서 밑면을 구할 때 세로로 세운 길이 ${cm(s)}를 곱한다.`,
      },
      {
        full: gap
          ? `가에서 깊이가 ${cm(s)} 이하일 때에는 물이 차는 밑넓이의 차 ${square(b - a)}를, 이상일 때에는 나에서 물 밖에 나온 부피 ${cubic(area * depth)}를 써서 모두 조사한다.`
          : `가의 윗면에 물이 꼭 닿을 때 깊이의 합 ${cm(s + rimDepth)}와 실제 ${cm(depth)}를 비교하여 잠긴 정도를 판정하고 같은 높이의 두 부분으로 바꾼 이유를 설명한다.`,
        partial: gap
          ? `가에서 깊이가 ${cm(s)} 이하일 때 나의 깊이 ${cm(y)}를 구했으나 더 깊은 경우를 살피지 않는다.`
          : `가에서 쇠토막이 막 잠길 때 물의 양 ${cubic(atRim)}을 찾지만 실제 ${cm(depth)}와 연결하지 못한다.`,
        alternative: gap
          ? `가의 물 깊이가 ${cm(s)}에 이를 때까지 두 깊이의 차가 커지고 그 뒤 작아지는 이유를 물이 차는 밑넓이로 밝히고 양쪽에서 ${cm(depth)}가 되는 때를 찾는다.`
          : `두 깊이를 합이 ${cm(depth)}인 짝으로 나누고 가의 깊이가 커지면 가에 필요한 물은 늘고 나에 필요한 물은 줄어 일치하는 짝이 하나임을 보인다.`,
        error: gap
          ? `깊이가 다른데도 쇠토막 전체 ${cubic(solid)}가 두 번 모두 물에 잠겼다고 놓는다.`
          : `두 번의 물의 양이 같으므로 깊이도 모두 ${cm(reduced(depth, 2))}로 같다고 본다.`,
      },
      {
        full: `각 경우의 물 부피 ${answer}를 두 방향으로 검산하고 ${gap ? (candidates.length === 2 ? "두 부피가 각각 가능한 까닭" : "윗면에 물이 닿는 경우가 중복되는 까닭") : "물의 양이 정해지는 까닭"}을 밝힌다.`,
        partial: `가와 나의 깊이 ${cm(x)}, ${cm(y)}에서 한쪽의 물 부피만 확인한다.`,
        alternative: `수면까지의 전체 부피에서 쇠토막 중 실제 잠긴 부분만 각각 빼고 처음의 ${gap ? "차" : "합"} ${cm(depth)}를 확인한다.`,
        error: `나에서 수면까지의 전체 부피 ${cubic(area * y)}를 물의 부피로 적어 쇠토막의 ${cubic(narrow * y)}까지 센다.`,
      },
    ],
  });
}

export const water: ReasoningFamily = {
  id: "reasoning-g6-submerged-block",
  grade: "초6",
  section: "1-6-2 직육면체의 부피 비교와 직육면체의 부피 구하는 방법",
  title: "쇠토막을 세운 방향과 물에 잠긴 부분",
  difficulty: "심화상",
  insight:
    "같은 물을 두 방향에서 관찰할 때 각각 어느 높이에서 물이 차는 밑넓이가 달라지는지 알아내고, 쇠토막이 잠기는 경계에서 경우를 빠짐없이 나누어야 한다.",
  cases: readings.map(waterCase),
  solve(content, figure) {
    const [given, w, h, p, q, r, one, two, kind, n] = readPrompt(
      content,
      /^안쪽 바닥의 (?:넓이가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^2\$|가로와 세로가 각각 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$)인 직육면체 수조에 물이 있습니다\. 한 꼭짓점에서 만나는 세 모서리가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 직육면체 쇠토막 한 개를 수조 바닥에 놓습니다\. 가에서는 (가장 짧은|중간 길이의|가장 긴) 모서리, 나에서는 (가장 짧은|중간 길이의|가장 긴) 모서리가 수직이 되게 놓습니다\. 두 번 모두 쇠토막의 한 면이 바닥에 붙고 모서리는 수조의 모서리와 나란합니다\. 물은 넘치지 않고 양이 그대로입니다\. 가와 나에서 잰 물의 깊이의 (차는|합은) \$([1-9]\d?)\\,\\mathrm\{cm\}\$입니다\. 물의 부피로 가능한 값을 모두 구하고 다른 경우가 없는 까닭을 설명하세요\.$/,
      figure,
    );
    const area = given ? +given : +w * +h;
    const sides = [+p, +q, +r].sort((a, b) => a - b);
    const index = (label: string) =>
      label === "가장 짧은" ? 0 : label === "가장 긴" ? 2 : 1;
    if (sides[0] === sides[1] || sides[1] === sides[2] || one === two)
      throw new Error("두 방향을 구별할 수 없습니다.");
    const [low, high] = [sides[index(one)], sides[index(two)]].sort(
      (a, b) => a - b,
    );
    const volume = +p * +q * +r;
    const fixed = volume / (low * high);
    if (
      area * low <= volume ||
      (!given &&
        (Math.min(+w, +h) < Math.min(high, fixed) ||
          Math.max(+w, +h) < Math.max(high, fixed)))
    )
      throw new Error("쇠토막이 수조에 맞지 않습니다.");
    // On each interval between complete immersions, the reading changes
    // linearly with water volume. Interpolate at the knots with an exact
    // common denominator. This permits fractional and boundary solutions.
    const scale = area - volume / high;
    const first = area * low - volume,
      last = area * high - volume;
    const diff = kind === "차는";
    const measure = low * scale + (diff ? -first : first);
    const target = +n * scale;
    const end = diff ? 0 : 2 * high * scale;
    const solutions = new Set<string>();
    if (target <= measure)
      solutions.add(cubic(reduced(first * target, measure)));
    if (target >= Math.min(measure, end) && target <= Math.max(measure, end)) {
      const denominator = Math.abs(end - measure);
      solutions.add(
        cubic(
          reduced(
            first * denominator + (last - first) * Math.abs(target - measure),
            denominator,
          ),
        ),
      );
    }
    if (!diff && target > end)
      solutions.add(cubic(reduced(+n * area - 2 * volume, 2)));
    return requireResults([...solutions]).join(", ");
  },
};
