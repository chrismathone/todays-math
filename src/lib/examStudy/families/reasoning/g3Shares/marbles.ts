import type { ReasoningCase } from "../types";
import {
  additions,
  bundles,
  divide,
  fraction,
  list,
  mark,
  minus,
  plus,
  range,
  read,
  requireGivens,
  shares,
  times,
} from "./common";

type Facts = readonly [total: number, red: number, size: number, mixed: number];
const stock: readonly Facts[] = [
  [24, 17, 3, 4],
  [36, 26, 4, 4],
  [30, 19, 5, 3],
  [35, 25, 5, 4],
  [40, 21, 5, 5],
  [54, 40, 6, 3],
  [48, 29, 6, 4],
  [63, 41, 7, 4],
  [18, 9, 3, 3],
  [40, 20, 5, 3],
  [20, 10, 4, 2],
  [42, 16, 6, 2],
  [32, 22, 4, 2],
  [54, 29, 6, 3],
  [45, 21, 5, 5],
  [42, 21, 6, 3],
];

function make([total, red, size, mixed]: Facts): ReasoningCase {
  const all = total / size;
  const solid = all - mixed;
  const limit = (size - 1) * mixed;
  const first = Math.ceil((red - limit) / size);
  const last = Math.min(solid, Math.floor((red - mixed) / size));
  const possible = range(first, last);
  const answer = possible.map((p) => fraction(p, all)).join(", ");
  const verify = possible.map((p) => {
    const rest = red - p * size;
    // A witness, not a claim that the distribution within mixed bags
    // is unique. Fill one mixed bag at a time, reserving a red in each.
    let spare = rest - mixed;
    const amounts = range(1, mixed).map(() => {
      const extra = Math.min(size - 2, spare);
      spare -= extra;
      return 1 + extra;
    });
    return `빨간 구슬만 든 봉지가 ${p}개이면 그 안에는 ${times(size, p)}개가 들어가고 빨간 구슬은 ${minus(red, size * p)}개가 남는다. 두 색을 섞을 봉지에 빨간 구슬을 차례로 ${list(amounts, "개")} 넣으면 ${additions(amounts)}이므로 모두 ${rest}개이다. 이 봉지에는 모두 빨간 구슬이 들어 있고 파란 구슬을 한 개씩 더 넣을 자리도 있다. ${p === solid ? `따로 남는 봉지는 ${minus(solid, p)}개이므로 섞을 봉지의 빈자리만` : `나머지 ${minus(solid, p)}봉지와 섞을 봉지의 빈자리를 모두`} 파란 구슬로 채우면 빨간 구슬만 든 봉지에 들어간 구슬은 전체의 ${fraction(p, all)}이다.`;
  });
  return {
    parameters: { total, red, size, mixed },
    branch:
      last === solid
        ? "한 색 봉지를 모두 빨강으로 채울 수 있음"
        : "두 색 봉지에 빨간 구슬을 남겨야 함",
    content: `구슬 ${total}개 중 ${red}개는 빨간색이고 나머지는 파란색입니다. 한 봉지에 ${size}개씩 남김없이 담으니 두 색이 함께 든 봉지는 ${mixed}개입니다. 빨간 구슬만 든 봉지 속 구슬은 전체 구슬의 몇 분의 몇인지 전체 봉지 수를 분모로 하여 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `봉지마다 ${size}개씩 똑같이 담았으므로 봉지 하나가 한 묶음이다. 모두 ${divide(total, size)}봉지이므로 분모는 ${all}이고, 빨간 구슬만 든 봉지 수가 분자이다. 한 가지 색만 든 봉지는 ${minus(all, mixed)}개이다.`,
      `두 색을 섞은 봉지에는 빨간 구슬이 적어도 한 개 있어야 한다. 파란 구슬도 한 개는 있어야 하므로 빨간 구슬은 많아야 ${minus(size, 1)}개이다. 따라서 두 색이 든 ${mixed}봉지에 들어간 빨간 구슬은 적어도 ${times(1, mixed)}개, 많아야 ${times(size - 1, mixed)}개이다.`,
      `그러므로 빨간 구슬만 든 봉지에 적어도 ${minus(red, limit)}개가 들어가야 한다. ${first === 1 ? `한 봉지도 없으면 이 수를 채울 수 없고 한 봉지에는 ${size}개가 들어가므로 한 봉지부터 살피면 된다.` : `${first - 1}봉지로는 ${times(size, first - 1)}개까지밖에 담지 못하고 ${first}봉지에 ${times(size, first)}개가 들어가므로 ${first}봉지부터 살피면 된다.`}`,
      last === solid
        ? `빨간 구슬만 든 봉지는 한 색만 든 ${solid}봉지보다 많을 수 없다. 이 봉지에 모두 빨간 구슬을 넣어도 ${times(size, solid)}개를 쓰고 ${minus(red, solid * size)}개가 남아 두 색을 섞을 ${mixed}봉지에 한 개씩 넣기에 충분하다.`
        : `두 색을 섞을 봉지에 빨간 구슬 ${mixed}개는 남겨야 하므로 빨간 구슬만 든 봉지에 담을 수 있는 수는 많아야 ${minus(red, mixed)}개이다. ${last}봉지에는 ${times(size, last)}개, ${plus(last, 1)}봉지에는 ${times(size, last + 1)}개가 필요하므로 ${last}봉지까지만 가능하다.`,
      `빨간 구슬 ${red}개를 모두 넣은 뒤 빈자리는 ${minus(total, red)}개로 파란 구슬 수와 같다. 그러므로 두 색을 섞을 봉지마다 빨간 구슬과 빈자리가 모두 남도록 담을 수 있는지 확인하면 된다.`,
      ...verify,
      `이처럼 ${list(possible, "봉지")}인 경우를 모두 만들 수 있고 이보다 적거나 많으면 조건에 맞지 않는다. 따라서 구하는 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 수씩 묶은 ${all}봉지를 전체로 보고 두 색이 섞인 봉지를 뺀 ${solid}봉지를 구한다.`,
        `한 봉지가 ${size}개인 묶음임을 이용해 전체 봉지 수를 구한다.`,
        `두 색을 섞은 ${mixed}봉지 속 구슬 ${mixed * size}개를 전체에서 뺀 뒤 나머지를 ${size}개씩 묶는다.`,
        `빨간 구슬 수 ${red}를 그대로 분자로 쓴다.`,
      ),
      mark(
        `두 색을 섞은 봉지에 빨간 구슬이 ${mixed}개부터 ${limit}개까지 들어감을 이용해 가능한 분자를 ${list(possible)}로 좁힌다.`,
        `두 색이 섞인 한 봉지에는 빨간 구슬이 많아야 ${size - 1}개라는 점을 밝힌다.`,
        `파란 구슬 ${total - red}개로 파란 구슬만 든 봉지가 몇 개인지 먼저 찾고 한 색 봉지 ${solid}개에서 뺀다.`,
        last === solid
          ? `한 색만 든 ${solid}봉지 중에 파란 구슬만 든 봉지가 꼭 있다고 본다.`
          : `${last + 1}봉지를 모두 빨간색으로 채워 두 색을 섞을 봉지에 빨간 구슬이 모자라게 한다.`,
      ),
      mark(
        `${possible.length}가지에서 각각 빨간 구슬을 전부 담고 두 색이 섞인 ${mixed}봉지를 실제로 만든다.`,
        `빨간 구슬만 ${first}봉지에 담으면 ${red - first * size}개가 남음을 확인한다.`,
        `두 색이 든 봉지마다 파란 구슬을 먼저 놓고 빨간 구슬로 나머지를 채워 ${red}개가 되는지 확인한다.`,
        `두 색이 든 봉지에 들어간 빨간 구슬까지 세어 분자를 구한다.`,
      ),
    ],
  };
}

export const marbles = shares({
  id: "reasoning-g3-shares-marbles",
  section: bundles,
  difficulty: "심화중",
  title: "두 색 구슬을 담은 봉지",
  insight:
    "구슬을 같은 수씩 묶을 때 한 색만 든 묶음과 두 색이 섞인 묶음을 구별하고, 섞인 묶음마다 두 색이 모두 들어갈 자리를 남겨야 한다.",
  cases: stock.map(make),
  solve(content, figure) {
    const [t, r, w, m] = read(
      content,
      figure,
      /^구슬 \$([1-9]\d?)\$개 중 \$([1-9]\d?)\$개는 빨간색이고 나머지는 파란색입니다\. 한 봉지에 \$([2-9])\$개씩 남김없이 담으니 두 색이 함께 든 봉지는 \$([1-9])\$개입니다\. 빨간 구슬만 든 봉지 속 구슬은 전체 구슬의 몇 분의 몇인지 전체 봉지 수를 분모로 하여 모두 구하고 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(t > w * m && t % w === 0 && t > r);
    // Enumerate attainable totals after each two-colour bag without
    // assuming every intermediate total in a range is attainable.
    let totals = new Set([0]);
    for (let j = 0; j < m; j++) {
      const next = new Set<number>();
      for (const v of totals) for (let i = 1; i < w; i++) next.add(v + i);
      totals = next;
    }
    const results: number[] = [];
    for (const used of totals) {
      let reds = r - used,
        blues = t - r - (m * w - used);
      if (reds < 0 || blues < 0) continue;
      let pure = 0;
      while (reds >= w) {
        reds -= w;
        pure++;
      }
      while (blues >= w) blues -= w;
      if (!reds && !blues) results.push(pure);
    }
    requireGivens(results.length > 0);
    return results
      .sort((a, b) => a - b)
      .map((p) => fraction(p, t / w))
      .join(", ");
  },
});
