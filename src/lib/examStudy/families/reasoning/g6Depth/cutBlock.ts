import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults, tuples } from "../upper/shared";
import { cm, cubic, square } from "./measures";
import { printed } from "./print";

type Cut = [
  pieces: number,
  after: boolean,
  edges: number,
  increase: number,
  thickness: "half" | "odd" | "different",
  minimum: boolean,
];

const cuts: Cut[] = [
  [3, true, 264, 192, "half", true],
  [5, true, 400, 384, "half", false],
  [3, true, 252, 192, "odd", true],
  [5, true, 404, 384, "odd", false],
  [3, true, 184, 96, "different", true],
  [4, true, 292, 180, "different", false],
  [4, false, 132, 216, "half", true],
  [3, false, 120, 288, "half", false],
  [5, false, 140, 576, "odd", true],
  [3, false, 168, 240, "odd", false],
  [4, false, 128, 480, "different", true],
  [3, false, 92, 192, "different", false],
];

function cutCase([
  pieces,
  after,
  edges,
  increase,
  thickness,
  minimum,
]: Cut): ReasoningCase {
  const limits = {
    half: "가장 두꺼운 조각의 두께는 나머지 조각의 두께를 모두 더한 값과 같습니다.",
    odd: "각 조각의 두께는 모두 홀수입니다.",
    different: "조각의 두께는 모두 서로 다릅니다.",
  };
  const repeats = after ? pieces : 1;
  const faces = 2 * (pieces - 1);
  const area = increase / faces;
  const sum = edges / 4;
  const consecutive = range(1, pieces);
  const least = consecutive.reduce((a, b) => a + b);
  const rule =
    thickness === "different"
      ? `두께가 서로 다른 자연수이므로 합은 적어도 ${cm(`${consecutive.join("+")}=${least}`)}이다. 이보다 더 필요한 길이는 가장 두꺼운 조각에 모두 더하면 되므로 이만큼 이상이면 충분하다.`
      : thickness === "odd"
        ? `모두 홀수이므로 각 두께에서 ${cm(1)}씩 빼면 모두 짝수이다. 따라서 합은 ${cm(pieces)} 이상인 홀수여야 한다. 반대로 ${cm(1)}씩 주고 남은 짝수만큼을 한 조각에 더하면 된다.`
        : `가장 두꺼운 조각과 나머지 전체의 두께가 같으므로 두께의 합은 짝수여야 한다. 나머지 $${pieces}-1=${pieces - 1}$조각에는 적어도 ${cm(pieces - 1)}가 필요하다. 따라서 합이 ${cm(`${pieces - 1}\\times2=${2 * (pieces - 1)}`)} 이상인 짝수이면 절반을 한 조각에 쓰고 나머지 절반을 나눌 수 있다.`;
  const rows = range(1, Math.floor(Math.sqrt(area)))
    .filter((x) => area % x === 0)
    .map((x) => {
      const y = area / x;
      const used = repeats * (x + y),
        length = sum - used;
      const expression = after ? `(${x}+${y})\\times${pieces}` : `${x}+${y}`;
      const prefix = `자른 면의 두 변이 ${cm(x)}, ${cm(y)}이면 두 변에 해당하는 길이는 ${cm(`${expression}=${used}`)}이다.`;
      if (length <= 0)
        return {
          x,
          y,
          length,
          parts: [],
          work: `${prefix} 이 길이만으로 ${cm(sum)} 이상이어서 두께가 남지 않는다.`,
        };
      const line = `${prefix} 두께의 합은 ${cm(`${sum}-${used}=${length}`)}이다.`;
      const parts =
        thickness === "different"
          ? [...range(1, pieces - 1), length - (least - pieces)]
          : thickness === "odd"
            ? [...Array<number>(pieces - 1).fill(1), length - pieces + 1]
            : [
                ...Array<number>(pieces - 2).fill(1),
                length / 2 - (pieces - 2),
                length / 2,
              ];
      const reject =
        thickness === "different"
          ? length < least
          : thickness === "odd"
            ? length < pieces || length % 2 === 0
            : length < 2 * (pieces - 1) || length % 2 !== 0;
      if (reject) {
        const why =
          thickness === "different"
            ? `${cm(least)}에 못 미쳐 서로 다른 두께를 만들 수 없다.`
            : thickness === "odd"
              ? `두께의 합이 $${pieces}$개의 홀수의 합이 될 수 없다.`
              : `두께의 합을 같은 두 부분으로 나누어 한쪽에 $${pieces - 1}$조각을 만들 수 없다.`;
        return { x, y, length, parts: [], work: `${line} ${why}` };
      }
      return {
        x,
        y,
        length,
        parts,
        work: `${line} 두께를 ${parts.map(cm).join(", ")}로 정하면 $${parts.join("+")}=${length}$이고 두께 조건에 맞는다. 부피는 ${cubic(`${area}\\times${length}=${area * length}`)}이다.`,
      };
    });
  const valid = rows.filter((r) => r.parts.length > 0);
  const first = valid[0],
    decoy = rows.find((r) => r.length >= pieces && !r.parts.length)!;
  const list = tuples(rows.map(({ x, y }) => [x, y]));
  const volumes = valid.map((r) => cubic(r.length * area));
  const answer = minimum ? volumes[0] : volumes.join(", ");
  const last = rows[rows.length - 1];
  const next = Math.floor(Math.sqrt(area)) + 1;
  const divisions = range(1, next - 1).map(
    (x) =>
      `$${area}=${x}\\times${Math.floor(area / x)}${area % x ? `+${area % x}` : ""}$`,
  );
  const goal = minimum ? "가장 작은 값" : "가능한 모든 값";
  return printed({
    parameters: { pieces, after, edges, increase, thickness, minimum },
    branch: `${after ? "pieces" : "original"}-${thickness}`,
    content:
      `직육면체 모양의 떡에서 한 면을 정하고 그 한 면과 나란하게만 잘라 직육면체 $${pieces}$개로 나누었습니다. 자를 때 줄어드는 부피는 없습니다. ` +
      `조각의 모든 모서리 길이는 $\\mathrm{cm}$로 나타내면 자연수이고, 자른 면에 수직인 모서리의 길이를 두께라고 합니다. ${limits[thickness]} ` +
      `${after ? "모든 조각의" : "자르기 전 떡의"} 모서리 길이를 전부 더하면 ${cm(edges)}입니다. 모든 조각의 겉넓이의 합은 자르기 전보다 ${square(increase)} 늘었습니다. ` +
      `자르기 전 떡의 부피로 ${goal}을 구하고, 다른 경우를 빠뜨리지 않았음을 설명하세요.`,
    answer,
    steps: [
      `겉넓이가 늘어난 까닭은 서로 맞닿아 있던 면이 드러났기 때문이다. $${pieces}$조각을 한 줄로 다시 붙일 때 맞닿는 곳은 $${pieces}-1=${pieces - 1}$곳이다. 한 곳마다 같은 직사각형 두 면이 생겼으므로 늘어난 면은 $${pieces - 1}\\times2=${faces}$개이다.`,
      `자른 면은 모두 크기가 같으므로 한 면의 넓이는 ${square(`${increase}\\div${faces}=${area}`)}이다. 가로와 세로를 바꾼 것은 한 번만 세도록 가로가 세로보다 길지 않게 놓는다. 가로가 ${cm(next)} 이상이면 넓이가 ${square(`${next}\\times${next}=${next * next}`)} 이상이 된다. 따라서 가로는 ${cm(1)}부터 ${cm(next - 1)}까지만 살피면 된다.`,
      `한 면의 넓이를 나타내는 수를 가로의 길이를 나타내는 수로 차례로 나누면 ${divisions.join(", ")}이다. 나누어떨어질 때만 세로도 자연수가 되므로 두 변의 길이는 $\\mathrm{cm}$ 단위로 ${list}이다.`,
      `직육면체에는 각 방향의 모서리가 네 개씩 있다. 주어진 길이를 $4$로 나누면 ${cm(`${edges}\\div4=${sum}`)}이다. ${after ? `조각별로 더한 값이므로 자른 면의 가로와 세로는 각각 $${pieces}$번씩 들어가고, 각 조각의 두께는 한 번씩 들어간다.` : `처음 모양에서 잰 값이므로 자른 면의 가로와 세로가 한 번씩 들어가고 나머지가 모든 조각의 두께를 더한 길이이다.`}`,
      rule,
      ...rows.map((r) => r.work),
      `가능한 경우마다 두께를 다시 더해 모서리 길이를 확인하면 ${valid.map(({ x, y, length }) => cm(`(${after ? `(${x}+${y})\\times${pieces}` : `${x}+${y}`}+${length})\\times4=${edges}`)).join(", ")}이다. 어느 경우나 자른 면이 ${square(area)}이므로 늘어난 겉넓이도 ${square(`${area}\\times${faces}=${increase}`)}이다.`,
      `${minimum ? `가능한 부피 ${volumes.join(", ")} 중 가장 작은 값은` : "자른 면의 두 변과 두께의 조건을 모두 살폈으므로 가능한 부피는"} ${answer}이다.`,
    ],
    methods: [
      {
        full: `맞닿는 곳 $${pieces - 1}$곳에서 두 면씩 드러나 한 면이 ${square(area)}임을 구하고 두 변의 짝 ${list}를 빠짐없이 찾는다.`,
        partial: `늘어난 면이 $${faces}$개임을 알거나 자른 면의 넓이를 구했지만 가능한 두 변의 짝을 일부 빠뜨린다.`,
        alternative: `늘어난 겉넓이의 절반 ${square(increase / 2)}이 한쪽 면들만 $${pieces - 1}$개 모은 것임을 이용하고 큰 변부터 약수 짝을 만든다.`,
        error: `조각 수 $${pieces}$를 자른 횟수로 보아 늘어난 면을 $${2 * pieces}$개로 센다.`,
      },
      {
        full: `${cm(edges)}에서 한 방향당 네 모서리와 자른 면의 두 변이 ${after ? `$${pieces}$번씩` : "한 번씩"} 들어간다는 점을 이용하여 두께의 합을 구하고 ${cm(decoy.length)}인 경우가 불가능한 이유까지 설명한다.`,
        partial: `두 변이 ${cm(first.x)}, ${cm(first.y)}인 경우에 두께의 합 ${cm(first.length)}를 구하지만 다른 짝이 가능한지 가리지 못한다.`,
        alternative: `두께의 합을 가능한 작은 수부터 늘려 모서리 길이에서 두께 쪽 길이를 먼저 제외하고 두 변의 합과 곱이 함께 맞는 경우를 찾는다.`,
        error: `${cm(decoy.x)}, ${cm(decoy.y)}인 두 변에서 두께의 합 ${cm(decoy.length)}만 보고 ${thickness === "half" ? "절반씩 나누는 조건" : thickness === "odd" ? "홀수 조건" : "서로 다른 두께 조건"}을 확인하지 않는다.`,
      },
      {
        full: `각 경우 실제 두께의 예를 제시하고 ${square(area)}에 두께의 합을 곱해 ${minimum ? "가장 작은 부피를 비교한다" : "모든 부피를 구한다"}. 원래의 두 측정값과 대조한다.`,
        partial: `부피 ${volumes[0]}를 구하지만 실제로 자를 수 있는 두께나 다른 부피를 확인하지 않는다.`,
        alternative: `조건을 만족하는 각 두께를 ${square(area)}에 따로 곱하고 부피를 합하여 후보들을 비교한다.`,
        error: `두 변이 ${cm(last.x)}, ${cm(last.y)}일 때 전체 두께 대신 조각 수 $${pieces}$를 곱해 부피를 구한다.`,
      },
    ],
  });
}

export const cutBlock: ReasoningFamily = {
  id: "reasoning-g6-cut-block",
  grade: "초6",
  section: "1-6-2 직육면체의 부피 비교와 직육면체의 부피 구하는 방법",
  difficulty: "심화상",
  title: "자른 뒤의 겉넓이로 처음 떡의 부피 찾기",
  insight:
    "늘어난 겉넓이에서 숨은 밑면을 찾아야 한다. 밑면의 각 약수 짝마다 모서리 길이를 다르게 세어 두께를 실제로 나눌 수 있는 경우만 남겨야 한다.",
  cases: cuts.map(cutCase),
  solve(content, figure) {
    const [k0, rule, where, s0, d0, goal] = readPrompt(
      content,
      /^직육면체 모양의 떡에서 한 면을 정하고 그 한 면과 나란하게만 잘라 직육면체 \$([3-5])\$개로 나누었습니다\. 자를 때 줄어드는 부피는 없습니다\. 조각의 모든 모서리 길이는 \$\\mathrm\{cm\}\$로 나타내면 자연수이고, 자른 면에 수직인 모서리의 길이를 두께라고 합니다\. (가장 두꺼운 조각의 두께는 나머지 조각의 두께를 모두 더한 값과 같습니다|각 조각의 두께는 모두 홀수입니다|조각의 두께는 모두 서로 다릅니다)\. (모든 조각의|자르기 전 떡의) 모서리 길이를 전부 더하면 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$입니다\. 모든 조각의 겉넓이의 합은 자르기 전보다 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^2\$ 늘었습니다\. 자르기 전 떡의 부피로 (가장 작은 값|가능한 모든 값)을 구하고, 다른 경우를 빠뜨리지 않았음을 설명하세요\.$/,
      figure,
    );
    const parts = +k0,
      edge = +s0;
    if (edge % 4 !== 0) throw new Error("모서리 길이의 합이 맞지 않습니다.");
    const max = edge / 4,
      half = rule.startsWith("가장"),
      odd = rule.startsWith("각");
    // Reachable thickness sums by placing actual slices. Descending slot
    // counts prevent reusing a length when pieces have to be distinct.
    const slots = parts - Number(half);
    const possible = Array.from({ length: slots + 1 }, () => new Set<number>());
    possible[0].add(0);
    for (let width = 1; width <= max; width += odd ? 2 : 1) {
      for (let i = 1; i <= slots; i++) {
        const j = half || odd ? i : slots - i + 1;
        for (const previous of possible[j - 1])
          if (previous + width <= max) possible[j].add(previous + width);
      }
    }
    const result = new Set<number>();
    // Reconstruct all boxes from their edge record, and compute surfaces
    // before and after directly, without deriving a cut area from the clue.
    const copies = where === "모든 조각의" ? parts : 1;
    for (let x = 1; x < max; x++)
      for (let y = x; copies * (x + y) < max; y++) {
        const length = max - copies * (x + y);
        if (!possible[slots].has(half ? length / 2 : length)) continue;
        const original = 2 * (x * y + x * length + y * length);
        const cut = 2 * (parts * x * y + (x + y) * length);
        if (cut - original === +d0) result.add(x * y * length);
      }
    const volumes = requireResults([...result]).sort((a, b) => a - b);
    return (goal === "가장 작은 값" ? volumes.slice(0, 1) : volumes)
      .map(cubic)
      .join(", ");
  },
};
