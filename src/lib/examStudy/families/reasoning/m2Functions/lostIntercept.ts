import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  interceptSection,
  list,
  mark,
  medium,
  ratio,
  read,
  sorted,
} from "./common";

// Coefficient of x, translation direction, surviving slips (a multiset), and
// any additional information about the erased number.
const slips = [
  [2, "위", [-4, 2, 3], "정수"],
  [-2, "아래", [-3, 2, 4], "제한 없음"],
  [3, "위", [-6, -1, 2], "정수가 아님"],
  [-3, "아래", [-6, -2, 0], "제한 없음"],
  [2, "아래", [-2, 1, 4], "정수"],
  [-2, "위", [1, 2, 4], "정수"],
  [3, "위", [-3, 1, 9], "제한 없음"],
  [1, "아래", [-3, 2, 3], "제한 없음"],
  [2, "위", [0, 0, 3], "정수"],
  [-3, "아래", [-2, 0, 0], "정수가 아님"],
  [-2, "위", [-4, -2, -2], "제한 없음"],
  [1, "위", [-2, 2, 2], "제한 없음"],
] as const;
const note = "두 그래프에서 각각 $x$절편과 $y$절편을 한 번씩 적었다";
const lost = "같은 수가 나와도 따로 적었는데 네 수 중 하나가 지워졌다";
const clues = {
  정수: "지워진 수 $r$도 정수이다",
  "정수가 아님": "지워진 수 $r$은 정수가 아니다",
  "제한 없음": "지워진 수를 $r$이라 한다",
};
const ask = "가능한 세 수를 $(b,k,r)$ 꼴로 모두 쓰고 그 이유를 설명하시오";
type Result = { b: number; k: number; r: string };

function describe(possible: Result[]) {
  if (!possible.length) throw Error("네 절편을 복원할 수 없습니다.");
  return possible
    .sort((a, b) => a.b - b.b || a.k - b.k)
    .map(({ b, k, r }) => `$(${b},${k},${r})$`)
    .join(", ");
}

function make([
  m,
  direction,
  cards,
  kind,
]: (typeof slips)[number]): ReasoningCase {
  const up = direction === "위",
    expr = coefficient(m) + "x";
  const distinct = sorted(cards);
  const pairs: number[][] = [];
  for (const x of distinct) {
    const y = -m * x,
      rest: number[] = [...cards];
    rest.splice(rest.indexOf(x), 1);
    if (!rest.includes(y)) continue;
    rest.splice(rest.indexOf(y), 1);
    pairs.push([x, y, rest[0]]);
  }
  const steps = [
    `두 그래프의 식은 $y=${expr}+b$, $y=${expr}+b${up ? "+" : "-"}k$이다. 어느 쪽이든 $y$절편을 $c$라고 하면 $x=0$에서 $y=c$이다.`,
    `$x$절편을 $u$라고 하면 $y=0$이므로 $${coefficient(m)}u+c=0$이다. 따라서 같은 그래프의 두 절편은 $c=${coefficient(-m)}u$를 만족한다.`,
    `한 수만 지워졌으므로 적어도 한 그래프의 두 절편은 모두 남았다. 남은 수를 하나씩 $x$절편으로 볼 때 필요한 $y$절편을 구한다.`,
    `${distinct.map((x) => `$${-m}\\times${factor(x)}=${-m * x}$`).join(", ")}이다. ${distinct.includes(0) ? "두 절편이 모두 $0$이라면 기록에도 $0$이 두 번 있어야 한다. " : ""}한 그래프의 절편이 되는 두 기록을 $(u,c)$로 나타내면 ${pairs.map(([x, y]) => `$(${x},${y})$`).join(", ")}이다.`,
    `처음 그래프의 $y$절편 $b$는 두 $y$절편 중 ${up ? "작은" : "큰"} 수이다. 큰 수에서 작은 수를 빼면 $k$이고, $k$가 자연수이므로 두 수가 같을 수는 없다.`,
  ];
  const possible: Result[] = [];
  for (const [x, y, z] of pairs) {
    steps.push(
      `두 절편이 차례로 $(${x},${y})$인 그래프를 고르면 다른 그래프에서 남은 수는 $${z}$이다.`,
    );
    for (const isX of [true, false]) {
      const c = isX ? -m * z : z;
      const r = isX ? String(c) : ratio(-z, m);
      const integer = isX || z % m === 0;
      const lead = isX
        ? `$${z}$를 $x$절편으로 보면 $r=${-m}\\times${factor(z)}=${c}$이다.`
        : `$${z}$를 $y$절편으로 보면 $r=${z}\\div${factor(-m)}=${r}$이다.`;
      if (
        (kind === "정수" && !integer) ||
        (kind === "정수가 아님" && integer)
      ) {
        steps.push(
          `${lead} 지워진 수가 ${integer ? "정수이므로" : "정수가 아니므로"} 조건에 맞지 않는다.`,
        );
        continue;
      }
      if (c === y) {
        steps.push(
          `${lead} 두 $y$절편이 모두 $${y}$이면 $k=0$이므로 제외한다.`,
        );
        continue;
      }
      const lo = Math.min(y, c),
        hi = Math.max(y, c);
      const b = up ? lo : hi,
        k = hi - lo;
      steps.push(
        `${lead} 두 $y$절편은 $${y}$와 $${c}$이므로 $b=${b}$, $k=${hi}-${factor(lo)}=${k}$이다.`,
      );
      if (!possible.some((pair) => pair.b === b && pair.k === k))
        possible.push({ b, k, r });
    }
  }
  const answer = describe(possible);
  const [x, y, z] = pairs[0],
    sample = possible[0];
  const moved = sample.b + (up ? sample.k : -sample.k);
  return {
    parameters: { m, direction, cards, kind },
    branch:
      pairs.length > 1
        ? "두 가지 짝"
        : x === y
          ? "원점에서 두 절편이 일치"
          : "한 가지 짝",
    content: `자연수 $k$에 대하여 일차함수 $y=${expr}+b$의 그래프를 ${direction}로 $k$만큼 평행이동했다. ${note}. ${lost}. 남아 있는 세 수는 ${list(cards)}이다. ${clues[kind]}. ${ask}.`,
    steps: [
      ...steps,
      `각 경우에 구한 $b$와 $k$를 처음 두 식에 넣으면 남은 기록과 지워진 수가 모두 복원된다. 같은 경우는 한 번만 세므로 답은 ${answer}이다.`,
    ],
    answer,
    methods: [
      mark(
        `$x$절편 $u$와 $y$절편 $c$ 사이에 $c=${coefficient(-m)}u$가 성립함을 두 그래프에 대해 보였다.`,
        `처음 그래프에서 $x$절편을 구할 때 $${expr}+b=0$을 세웠다.`,
        `두 식에 각각 $x=0$과 $y=0$을 대입한 뒤 $b$ 또는 $b${up ? "+" : "-"}k$를 없앴다.`,
        `절편의 부호를 바꾸지 않아 $c=${coefficient(m)}u$로 두었다.`,
      ),
      mark(
        `한쪽의 두 절편은 모두 남아 있음을 이용해 $(u,c)$의 후보 ${pairs.map(([a, b]) => `$(${a},${b})$`).join(", ")}를 빠짐없이 구했다.`,
        `남은 기록에서 $x$절편이 $${x}$일 때 $y$절편이 $${y}$임을 확인했다.`,
        `남은 수 ${list(cards)}를 각각 $y$절편으로 놓고 $${-m}$로 나눈 값이 다른 기록에 있는지 확인했다.`,
        pairs.length > 1
          ? `$(${x},${y})$만 짝이 된다고 보아 다른 짝을 빠뜨렸다.`
          : x === y
            ? "같은 숫자 두 개를 하나로 합쳐 원점을 지나는 경우를 빠뜨렸다."
            : `$(${y},${x})$도 같은 그래프의 절편이 된다고 보았다.`,
      ),
      mark(
        `짝을 정할 때마다 나머지 수가 어느 축의 절편인지에 따라 지워진 수를 모두 복원하고 조건을 확인했다.`,
        `$(${x},${y})$를 고른 뒤 $${z}$를 다른 그래프의 $x$절편으로 놓아 $r=${-m * z}$를 얻었다.`,
        `남은 수 $${z}$가 있는 그래프의 식에 $(${z},0)$ 또는 $(0,${z})$를 대입하여 다른 절편을 구했다.`,
        kind === "정수"
          ? `지워진 수가 정수가 아닌 경우도 허용했다.`
          : kind === "정수가 아님"
            ? `지워진 수가 정수인 경우도 허용했다.`
            : z === 0
              ? "원점을 지나는 그래프의 두 절편을 서로 다른 경우로 두 번 세었다."
              : `$${z}$를 다른 그래프의 $x$절편으로만 보아 $y$절편일 가능성을 확인하지 않았다.`,
      ),
      mark(
        `두 $y$절편을 ${up ? "작은" : "큰"} 수부터 배치하고 양의 차를 구해 $k$가 자연수인 경우만 남겼다.`,
        `$y$절편이 $${sample.b}$와 $${moved}$일 때 이동한 양 $${sample.k}$를 구했다.`,
        `복원한 두 그래프 가운데 하나를 골라 ${direction}로 이동한 그래프의 $y$절편이 다른 쪽과 같은지 확인했다.`,
        `이동 방향을 거꾸로 해 $b=${moved}$, $k=${sample.k}$로 썼다.`,
      ),
    ],
  };
}

export const lostIntercept = medium({
  id: "reasoning-m2-functions-lost-intercept",
  section: interceptSection,
  title: "한 수가 지워진 두 그래프의 절편",
  insight:
    "온전히 남아 있는 한 쌍을 먼저 찾아야 한다. 남은 한 수가 어느 축의 절편인지에 따라 다른 그래프를 복원하고 이동 방향으로 원래 그래프를 결정한다.",
  cases: slips.map(make),
  solve(content, figure) {
    const [[a, d], , , [visible], [condition]] = read(
      content,
      figure,
      /자연수 \$k\$에 대하여 일차함수 \$y=(-?[2-9]|-?)x\+b\$의 그래프를 (위|아래)로 \$k\$만큼 평행이동했다/,
      note,
      lost,
      /남아 있는 세 수는 (\$(?:0|-?[1-9]\d?)\$(?:, \$(?:0|-?[1-9]\d?)\$){2})이다/,
      /(지워진 수 \$r\$도 정수이다|지워진 수 \$r\$은 정수가 아니다|지워진 수를 \$r\$이라 한다)/,
      ask,
    );
    const m = a === "-" ? -1 : Number(a || 1);
    const numbers = visible.split(", ").map((x) => Number(x.slice(1, -1)));
    // At least one reading from each line survives. Try each possible
    // ordered pair of y-intercepts and remove the three visible entries
    // from the four predicted intercepts, all in units of 1/m.
    const options = new Set(numbers.flatMap((n) => [n, -m * n]));
    const found: Result[] = [];
    for (const b of options)
      for (const c of options) {
        const k = d === "위" ? c - b : b - c;
        if (k <= 0) continue;
        const all = [-b, m * b, -c, m * c];
        if (
          !numbers.every((n) => {
            const i = all.indexOf(m * n);
            if (i < 0) return false;
            all.splice(i, 1);
            return true;
          })
        )
          continue;
        const [missing] = all;
        if (
          (condition === clues["정수"] && missing % m !== 0) ||
          (condition === clues["정수가 아님"] && missing % m === 0)
        )
          continue;
        found.push({ b, k, r: ratio(missing, m) });
      }
    return describe(found);
  },
});
