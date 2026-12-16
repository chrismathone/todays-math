import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /볼록한 \$(\d+)\$각형의 꼭짓점 중 몇 개에 표시한다\. 표시한 꼭짓점에서 그을 수 있는 대각선은 모두 긋고, 두 끝점에서 그은 같은 대각선은 하나로 본다\. 그려지지 않은 대각선이 최대 \$(0|1)\$개가 되게 하려면 꼭짓점에 최소 몇 개 표시해야 하는가\? 최소 개수만큼 표시하는 서로 다른 방법의 수도 구하고, 그 이유를 설명하시오\./u;

const answer = (minimum: number, choices: number) =>
  "최소 $" +
  minimum +
  "$개의 꼭짓점에 표시하며, 가능한 표시는 $" +
  choices +
  "$가지이다.";

function parse(content: string, figure?: Record<string, unknown>) {
  const [vertices, allowed] = read(content, figure, prompt).map(Number);
  if (vertices < 5 || vertices > 14)
    throw Error("꼭짓점 수의 범위를 확인해야 합니다.");
  return { vertices, allowed };
}

function make(vertices: number, allowed: 0 | 1): ReasoningCase {
  const kept = allowed + 2;
  const minimum = vertices - kept;
  const pairRule =
    "어떤 대각선은 그 두 끝점에 모두 표시가 없을 때에만 그려지지 않는다. 따라서 표시하지 않은 꼭짓점끼리 이은 선분 중에서, 서로 이웃하지 않은 두 꼭짓점을 잇는 것만 세면 된다.";
  const obstruction =
    allowed === 0
      ? "표시하지 않은 점이 세 개 이상이면 그중 세 개를 고를 수 있다. 세 점이 서로 모두 이웃하려면 세 점만으로 다각형의 둘레가 닫혀야 한다. 이 다각형에서는 그럴 수 없으므로, 그 세 점 중 적어도 한 쌍이 대각선을 이루어 조건을 어긴다."
      : "표시하지 않은 점이 네 개 이상이면 그중 네 개를 고를 수 있다. 각 점에는 이웃한 꼭짓점이 두 개뿐이라 나머지 세 점 중 적어도 한 점과는 이웃하지 않는다. 이 네 점이 각각 대각선의 끝점이 되고 한 대각선에는 끝점이 두 개뿐이므로, 이들 사이에 그려지지 않는 대각선이 적어도 두 개 있다.";
  const construction =
    allowed === 0
      ? "표시하지 않을 두 점이 이웃하면 그 두 점을 잇는 선분은 변이므로, 그려지지 않는 대각선이 없다. 반대로 두 점이 이웃하지 않으면 그 선분은 대각선이어서 조건에 맞지 않는다. 따라서 표시하지 않을 두 점은 한 변의 양 끝점이다."
      : "둘레에서 연이어 있는 세 점을 표시하지 않으면 가운데 점과 양 끝점은 각각 이웃한다. 양 끝점끼리만 대각선을 이루므로 그려지지 않는 대각선은 한 개다. 반대로 세 점 중 적어도 두 쌍은 이웃해야 그려지지 않는 대각선이 한 개 이하다. 이웃한 두 쌍이 한 점을 공유하므로 그 점과 양쪽 이웃을 남기는 방법만 가능하다.";
  const count =
    allowed === 0
      ? "변마다 양 끝점의 쌍이 하나씩 대응하므로 표시 방법은 $" +
        vertices +
        "$가지이다."
      : "남길 세 점의 가운데 점을 정하면 그 양쪽 이웃도 정해진다. 각 세 점의 가운데 점은 하나뿐이므로 표시 방법은 $" +
        vertices +
        "$가지이다.";
  const minimumStep =
    "표시하지 않을 수 있는 꼭짓점은 최대 $" +
    kept +
    "$개이므로 최소 표시 수는 $" +
    vertices +
    "-" +
    kept +
    "=" +
    minimum +
    "$이다.";
  return {
    parameters: { vertices, allowed },
    branch: allowed === 0 ? "남길 수 있는 한 변" : "남길 수 있는 연속한 세 점",
    content:
      "볼록한 $" +
      vertices +
      "$각형의 꼭짓점 중 몇 개에 표시한다. 표시한 꼭짓점에서 그을 수 있는 대각선은 모두 긋고, 두 끝점에서 그은 같은 대각선은 하나로 본다. 그려지지 않은 대각선이 최대 $" +
      allowed +
      "$개가 되게 하려면 꼭짓점에 최소 몇 개 표시해야 하는가? 최소 개수만큼 표시하는 서로 다른 방법의 수도 구하고, 그 이유를 설명하시오.",
    answer: answer(minimum, vertices),
    steps: [
      pairRule,
      obstruction,
      construction,
      minimumStep,
      count,
      answer(minimum, vertices),
    ],
    methods: [
      mark(
        pairRule,
        "표시하지 않은 두 꼭짓점을 잇는 선분을 조사했다.",
        "표시한 점을 한 끝점이라도 갖는 대각선은 반드시 그려짐을 설명했다.",
        "표시하지 않은 두 점을 이은 변까지 그려지지 않은 대각선으로 셌다.",
      ),
      mark(
        obstruction + " " + minimumStep,
        "표시하지 않는 점의 개수가 최대가 되어야 표시 수가 최소임을 밝혔다.",
        allowed === 0
          ? "표시하지 않은 한 점의 양옆 두 점을 함께 표시하지 않으면 그 양옆 두 점이 대각선을 이룬다는 점으로 상한을 설명했다."
          : "표시하지 않을 네 꼭짓점의 여섯 쌍 가운데 각 점이 이웃할 수 있는 점은 두 개뿐이어서 변은 최대 네 개임을 보였다.",
        "한 배치가 가능하다는 것만으로 그 표시 수가 최소라고 했다.",
      ),
      mark(
        construction + " " + count,
        "최소 개수만큼 표시하는 배치 하나를 만들어 조건을 확인했다.",
        "둘레의 변이나 가운데 꼭짓점에 각각 대응하는 배치를 한 바퀴 돌려 모두 세었다.",
        "둘레에서 맞닿는 배치를 셀 때 마지막 꼭짓점과 첫 꼭짓점이 이웃임을 빠뜨렸다.",
      ),
    ],
  };
}

export const diagonalCoverage: ReasoningFamily = {
  id: "reasoning-m1-phase2-diagonal-coverage",
  grade: "중1",
  section: "다각형",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-05-01-c5"],
  title: "대각선을 그을 꼭짓점의 최소 개수",
  insight:
    "그리지 못한 대각선을 표시하지 않은 꼭짓점 사이의 관계로 바꾸어, 최대한 많은 꼭짓점을 남길 수 있는 배치를 모두 찾는다.",
  cases: Array.from({ length: 10 }, (_, index) => index + 5).flatMap(
    (vertices) => [make(vertices, 0), make(vertices, 1)],
  ),
  solve(content, figure) {
    const { vertices, allowed } = parse(content, figure);
    // Directly enumerate marked sets and count uncovered non-neighbor pairs.
    let best = vertices;
    let ties = 0;
    for (let mask = 0; mask < 2 ** vertices; mask++) {
      const unmarked = Array.from(
        { length: vertices },
        (_, vertex) => vertex,
      ).filter((vertex) => !(mask & (1 << vertex)));
      const count = vertices - unmarked.length;
      if (count > best) continue;
      let missing = 0;
      for (const left of unmarked) {
        for (const right of unmarked) {
          const gap = right - left;
          if (gap > 1 && gap < vertices - 1) missing++;
        }
      }
      if (missing > allowed) continue;
      if (count < best) {
        best = count;
        ties = 0;
      }
      ties++;
    }
    return answer(best, ties);
  },
  methodEvidence(content, figure) {
    const { vertices, allowed } = parse(content, figure);
    const kept = allowed + 2;
    return [
      ["두 끝점에 모두 표시가 없을 때"],
      ["적어도", vertices + "-" + kept + "=" + (vertices - kept)],
      [
        allowed === 0 ? "한 변의 양 끝점" : "가운데 점은 하나뿐",
        "$" + vertices + "$가지",
      ],
    ];
  },
};
