import type { ReasoningCase } from "../types";
import { list, mark, medium, read } from "./shared";

// Even after rotations and reflections, these colourings have different
// (vertex count, black count, black boundary edge count) triples.
const givens = [
  ["검검흰흰흰검", "한 개만"],
  ["검흰검흰검흰", "한 개만"],
  ["검검흰검흰검흰", "한 개 이상"],
  ["검흰검흰흰검검", "한 개 이상"],
  ["검흰흰검흰흰검", "한 개 이상"],
  ["검흰검흰검흰검흰", "한 개만"],
  ["검검흰흰흰흰검검", "한 개만"],
  ["검흰검검흰검흰검", "한 개 이상"],
  ["검흰흰검흰검흰흰흰", "한 개 이상"],
  ["검검흰검흰흰검흰검", "한 개 이상"],
  ["검검검흰흰흰흰검검흰", "한 개만"],
  ["검흰검흰검흰검흰검흰흰", "한 개만"],
] as const;

function make([colors, request]: (typeof givens)[number]): ReasoningCase {
  const n = colors.length;
  const black = [...colors].flatMap((color, i) =>
    color === "검" ? [i + 1] : [],
  );
  const k = black.length;
  const adjacent = black.filter((i) => black.includes((i % n) + 1));
  const edges = adjacent.map((i) => `$${i}$번과 $${(i % n) + 1}$번`).join(", ");
  const whiteNeighbors = black.map(
    (i) =>
      Number(!black.includes(i === 1 ? n : i - 1)) +
      Number(!black.includes((i % n) + 1)),
  );
  const diffEdges = whiteNeighbors.reduce((s, v) => s + v, 0);
  const pairs = (k * (k - 1)) / 2;
  const p = k * (n - 3),
    q = pairs - adjacent.length;
  const exact = request === "한 개만";
  const count = p - (exact ? 2 : 1) * q;
  const formula = exact ? "p-2q" : "p-q";
  const answer = `식 $${formula}$, 대각선 $${count}$개`;
  const edgeCheck = edges
    ? `검은 꼭짓점끼리 이웃한 짝은 ${edges}이다.${adjacent.includes(n) ? " 마지막과 처음도 변으로 이어지므로 이 짝을 포함한다." : ""}`
    : "어느 두 검은 꼭짓점도 이웃하지 않으므로 이들 사이에 다각형의 변은 없다.";
  return {
    parameters: { colors, request },
    branch: exact
      ? "검은 두 끝점의 대각선을 모두 제외"
      : "검은 두 끝점의 대각선을 한 번만 셈",
    content: `볼록다각형의 꼭짓점을 둘레를 따라 차례로 칠한 색은 다음과 같다.\n${[...colors].map((c) => (c === "검" ? "검정" : "흰색")).join(", ")}\n\n검은 꼭짓점마다 그을 수 있는 대각선의 개수를 세어 더한 값을 $p$, 양 끝점이 모두 검은 대각선의 개수를 $q$라 한다. 두 끝점 중 ${request === "한 개만" ? "한 개만" : "한 개 이상이"} 검은색인 대각선의 개수를 나타내는 식을 $p$, $p-q$, $p-2q$ 중에서 고르시오. 그 개수를 구하고 다른 두 식이 맞지 않는 이유를 설명하시오.`,
    answer,
    steps: [
      `검은 꼭짓점에서 출발하여 세면 끝점이 하나만 검은 대각선은 한 번 세지만, 양 끝점이 검은 대각선은 양쪽에서 한 번씩 세므로 두 번 센다. 끝점이 모두 흰 대각선은 한 번도 세지 않는다.`,
      `주어진 순서로 $1$번부터 번호를 붙이면 꼭짓점은 모두 $${n}$개이고 검은 꼭짓점의 번호는 ${list(black)}이다. 한 꼭짓점에서는 자기 자신과 이웃한 두 점을 빼고 대각선을 그을 수 있으므로 $${n}-3=${n - 3}$개씩이다. 따라서 $p=${k}\\times ${n - 3}=${p}$이다.`,
      `검은 꼭짓점 하나에서 나머지 검은 꼭짓점 $${k}-1=${k - 1}$개를 고를 수 있다. 같은 짝을 양쪽에서 세므로 서로 다른 짝은 $${k}\\times ${k - 1}\\div 2=${pairs}$개이다.`,
      `${edgeCheck} 이웃한 짝은 대각선을 만들지 못하므로 $q=${pairs}-${adjacent.length}=${q}$이다.`,
      exact
        ? `양 끝점이 검은 대각선은 세지 않아야 하므로 $p$에서 두 번 센 몫을 모두 뺀다. $p$는 이들을 두 번, $p-q$는 한 번 포함하므로 모두 맞지 않는다. 필요한 수는 $p-2q=${p}-2\\times ${q}=${count}$이다.`
        : `양 끝점이 검은 대각선도 한 번은 세어야 한다. $p$는 이들을 두 번 세고 $p-2q$는 아예 세지 않으므로 모두 맞지 않는다. 필요한 수는 $p-q=${p}-${q}=${count}$이다.`,
      `다른 방법으로 확인하면 흰 꼭짓점은 $${n}-${k}=${n - k}$개이므로 검은 점과 흰 점을 짝짓는 방법은 $${k}\\times ${n - k}=${k * (n - k)}$가지이다. 검은 꼭짓점마다 이웃한 흰 꼭짓점 수는 차례로 ${list(whiteNeighbors)}이므로 두 색을 잇는 변은 $${whiteNeighbors.join("+")}=${diffEdges}$개이다.`,
      `따라서 한쪽만 검은 대각선은 $${k * (n - k)}-${diffEdges}=${k * (n - k) - diffEdges}$개이다. ${exact ? "이 수가 앞의 계산과 같다." : `여기에 양쪽 모두 검은 대각선을 더하면 $${k * (n - k) - diffEdges}+${q}=${count}$개로 앞의 계산과 같다.`} 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `검은 꼭짓점 $${k}$개에서 그을 수 있는 대각선을 세어 $p=${p}$을 구했다.`,
        `한 꼭짓점에서 대각선을 $${n - 3}$개 그을 수 있음을 설명했다.`,
        `검은 꼭짓점의 번호 ${list(black)}를 쓰고 각 번호와 대각선으로 연결할 수 있는 번호를 모두 적어 더했다.`,
        `자기 자신만 빼고 한 꼭짓점에서 대각선을 $${n - 1}$개 그을 수 있다고 보았다.`,
      ),
      mark(
        `검은 꼭짓점의 짝 $${pairs}$개에서 이웃한 짝 $${adjacent.length}$개를 빼서 $q=${q}$를 구했다.`,
        `검은 꼭짓점끼리 만든 짝은 양쪽에서 세면 두 번씩 세어짐을 설명했다.`,
        `주어진 순서대로 검은 꼭짓점들을 표시하고 서로 이웃하지 않은 두 점만 한 번씩 이어 $${q}$개를 확인했다.`,
        adjacent.length
          ? `검은 점끼리 이은 변 $${adjacent.length}$개도 대각선으로 셌다.`
          : `모든 검은 꼭짓점이 떨어져 있는데도 다각형의 변을 빼야 한다고 보았다.`,
      ),
      mark(
        `검은 두 끝점의 대각선 한 개가 각 식에 몇 번씩 포함되는지 설명하여 $${formula}$를 고르고 $${count}$개를 확인했다.`,
        `$p$에 양 끝점이 검은 대각선이 두 번씩 들어감을 지적했다.`,
        `검은 점과 흰 점을 이은 대각선 $${k * (n - k) - diffEdges}$개를 먼저 구한 뒤 세 식의 값과 포함 대상을 대조했다.`,
        exact
          ? "양쪽이 검은 대각선을 한 번만 빼서 여전히 한 번씩 남겼다."
          : "양쪽이 검은 대각선을 두 번 빼서 필요한 대각선까지 제외했다.",
      ),
    ],
  };
}

export const paintedDiagonals = medium({
  id: "reasoning-m1-painted-diagonals",
  section: "다각형",
  title: "끝점의 색으로 고르는 대각선 개수의 식",
  insight:
    "검은 두 꼭짓점 중 이웃한 짝을 먼저 거르고, 나머지가 중복된 횟수와 실제 세어야 하는 횟수를 비교한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [sequence, kind] = read(
      content,
      figure,
      /^볼록다각형의 꼭짓점을 둘레를 따라 차례로 칠한 색은 다음과 같다\.\n((?:검정|흰색)(?:, (?:검정|흰색)){3,19})\n\n검은 꼭짓점마다 그을 수 있는 대각선의 개수를 세어 더한 값을 \$p\$, 양 끝점이 모두 검은 대각선의 개수를 \$q\$라 한다\. 두 끝점 중 (한 개만|한 개 이상이) 검은색인 대각선의 개수를 나타내는 식을 \$p\$, \$p-q\$, \$p-2q\$ 중에서 고르시오\. 그 개수를 구하고 다른 두 식이 맞지 않는 이유를 설명하시오\.$/,
    );
    // Visit each unordered diagonal once. Determine which printed expression
    // gives that independent count, rejecting indistinguishable options.
    const colors = sequence.split(", ");
    let p = 0,
      q = 0,
      wanted = 0;
    for (let i = 0; i < colors.length; i++)
      for (let j = i + 2; j < colors.length; j++) {
        if (i === 0 && j === colors.length - 1) continue;
        const hits =
          Number(colors[i] === "검정") + Number(colors[j] === "검정");
        p += hits;
        if (hits === 2) q++;
        if (kind === "한 개만" ? hits === 1 : hits >= 1) wanted++;
      }
    const choices = ["p", "p-q", "p-2q"].filter(
      (_, removed) => p - removed * q === wanted,
    );
    if (choices.length !== 1)
      throw new Error("주어진 색으로는 식이 구별되지 않습니다.");
    return `식 $${choices[0]}$, 대각선 $${wanted}$개`;
  },
});
