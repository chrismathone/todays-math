import { mark, proof, response } from "../lessons/shared";
import { written } from "../foundations/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const d = (n: number) => `${n}^\\circ`;

function print(first: number, second: number, remaining: number) {
  return `정다각형에서 서로 이웃하지 않는 꼭짓점을 몇 개 골라 그 귀퉁이를 잘랐다. 한 귀퉁이를 자르는 선은 그 꼭짓점에서 만나는 두 변의 안쪽 점을 각각 하나씩 지난다. 잘린 귀퉁이마다 원래 꼭짓점 하나가 사라지고, 자른 선분의 두 끝점이 각각 새 꼭짓점이 된다. 잘라 낸 뒤, 어느 한 자른 선분의 두 끝점에서 남은 다각형의 외각을 재니 각각 $${d(first)}$, $${d(second)}$였다. 남은 다각형에서 원래부터 있던 꼭짓점의 외각만 하나씩 재어 더하니 $${d(remaining)}$였다. 처음 꼭짓점 수와 잘라 낸 귀퉁이 수, 남은 다각형의 내각의 크기의 합을 구하고 그 이유를 설명하시오.`;
}

function conclusion(n: number, removed: number, total: number) {
  return `처음 꼭짓점은 $${n}$개이고 잘라 낸 귀퉁이는 $${removed}$개이다. 남은 다각형의 내각의 크기의 합은 $${d(total)}$이다.`;
}

function make(n: number, removed: number, first: number) {
  const turning = 360 / n;
  const second = turning - first;
  const remaining = 360 - removed * turning;
  const total = (n + removed - 2) * 180;
  const answer = conclusion(n, removed, total);
  return {
    parameters: { first, second, remaining },
    branch: "새 외각 두 개로 잘린 꼭짓점의 외각 복원",
    content: print(first, second, remaining),
    ...response(
      answer,
      "자르지 않은 원래 꼭짓점에서는 만나는 두 변의 방향이 그대로이므로 외각도 그대로이다.",
      mark(
        `자른 선분의 두 끝점에서 남은 다각형의 외각은 잘려 나간 삼각형의 두 내각과 각각 같다. 두 각의 합은 잘려 나간 삼각형의 세 번째 꼭짓점에서 잰 외각의 크기와 같다. 이 꼭짓점과 그곳의 두 변은 원래 다각형의 꼭짓점과 두 변이므로 외각의 크기도 같다. 따라서 원래 정다각형의 한 외각은 $${d(first)}+${d(second)}=${d(turning)}$이다.`,
        "새 외각이 잘려 나간 삼각형의 내각과 같음을 밝혔다.",
        "원래 두 변을 따라 돌 때와 새 선분을 거쳐 두 번 돌 때의 전체 회전이 같음을 설명해도 된다.",
        "새 외각 두 개 중 큰 것만 원래 외각으로 보았다.",
      ),
      mark(
        `정다각형은 모든 외각의 크기가 같고 외각의 합이 $360^\\circ$이다. 원래 꼭짓점 수는 $360^\\circ\\div${d(turning)}=${n}$이다. 사라진 원래 꼭짓점의 외각의 합은 $360^\\circ-${d(remaining)}$이므로 잘라 낸 귀퉁이 수는 $(360^\\circ-${d(remaining)})\\div${d(turning)}=${removed}$이다.`,
        "복원한 외각으로 원래 꼭짓점 수 또는 잘라 낸 귀퉁이 수를 구했다.",
        "남아 있는 원래 꼭짓점 수를 먼저 구한 뒤 전체에서 빼도 된다.",
        "남아 있는 원래 꼭짓점의 외각 합을 모두 새 꼭짓점의 외각 합으로 보았다.",
      ),
      mark(
        `귀퉁이를 자를 때마다 꼭짓점 하나가 사라지고 둘이 생긴다. 서로 이웃하지 않은 귀퉁이만 잘랐으므로 이 변화가 겹치지 않는다. 따라서 꼭짓점은 $${n}+${removed}=${n + removed}$개가 된다. 한 꼭짓점에서 대각선을 그어 나눈 삼각형은 $${n + removed - 2}$개이므로 내각의 합은 $${n + removed - 2}\\times180^\\circ=${d(total)}$이다.`,
        "한 귀퉁이당 꼭짓점이 하나씩 늘어나는 이유 또는 새 꼭짓점을 이용하는 내각 합 계산을 밝혔다.",
        "남은 다각형의 꼭짓점 수에 평각을 곱한 뒤 외각 합을 빼도 된다.",
        "잘라 낸 꼭짓점만 빼고 새로 생긴 끝점은 세지 않았다.",
      ),
      "새 다각형의 꼭짓점 수에는 잘린 자리 양 끝의 새 꼭짓점이 모두 들어간다.",
    ),
  };
}

const inverseEnd =
  "처음 꼭짓점 수와 잘라 낸 귀퉁이 수를 구하고, 남은 꼭짓점 수와 새 외각의 합이 두 수를 어떻게 정하는지 설명하시오.";
const inversePrompt = (interior: number, newTurns: number) =>
  `정다각형의 서로 이웃하지 않은 귀퉁이를 일부 잘랐다. 자를 때 원래 꼭짓점 하나가 사라지고 새 선분 양끝에 꼭짓점이 둘 생긴다. 남은 다각형의 내각의 합은 $${d(interior)}$이고, 새로 생긴 꼭짓점의 외각만 재어 더하면 $${d(newTurns)}$이다. ${inverseEnd}`;

function makeInverse(n: number, removed: number) {
  const remaining = n + removed;
  const interior = (remaining - 2) * 180;
  const turns = (360 * removed) / n;
  const count = `남은 다각형을 한 꼭짓점에서 삼각형으로 나누면 삼각형은 $${d(interior)}\\div180^\\circ=${remaining - 2}$개이다. 따라서 새 다각형에는 꼭짓점이 $${remaining}$개 있다. 처음 꼭짓점이 $x$개이고 귀퉁이를 $y$개 잘랐다면 한 귀퉁이마다 하나씩 늘어나므로 $x+y=${remaining}$이다.`;
  const ratio = `한 귀퉁이에서 두 새 외각을 합하면 원래 외각 한 개의 크기가 된다. 이는 잘려 나간 삼각형의 꼭짓점 하나에서 외각을 재는 것과 같다. 원래 외각이 다 같으므로 새 외각의 합을 $360^\\circ$로 나눈 값은 전체 꼭짓점 중 잘라 낸 몫 $\\frac{y}{x}$이다. 따라서 $360y=${turns}x$이다.`;
  const solve = `두 식을 함께 풀면 $y=${removed}$, $x=${n}$이다. 새 꼭짓점은 $2\\times${removed}$개, 남은 원래 꼭짓점은 $${n}-${removed}$개로 합이 $${remaining}$개이다.`;
  const answer = conclusion(n, removed, interior);
  return {
    parameters: { interior, turns, inverse: true },
    branch: "새 외각 합의 비율과 잘린 뒤 꼭짓점 수를 동시에 사용",
    content: inversePrompt(interior, turns),
    ...response(
      answer,
      "남은 다각형에서는 원래부터 있던 꼭짓점과 잘라 내면서 생긴 꼭짓점을 구별한다.",
      mark(
        count,
        "내각의 합에서 새 다각형의 꼭짓점 수를 구했다.",
        "새 다각형의 내각과 외각의 합을 모두 사용해 꼭짓점 수를 역산했다.",
        "새 다각형의 꼭짓점 수가 처음 꼭짓점 수와 같다고 보았다.",
      ),
      mark(
        ratio,
        "새 외각의 합을 잘라 낸 귀퉁이 수의 비와 연결했다.",
        "새 외각의 합을 정다각형 한 외각의 몇 배인지 나타냈다.",
        "새 외각의 개수와 잘라 낸 귀퉁이 수가 같다고 보았다.",
      ),
      mark(
        solve,
        "두 식을 이용하여 처음 꼭짓점 수 또는 잘린 수를 구했다.",
        "가능한 처음 꼭짓점 수를 차례로 넣어 두 관측이 모두 맞는 것을 찾았다.",
        "귀퉁이마다 하나씩 늘어난 점을 누락했다.",
      ),
      answer,
    ),
  };
}

export const clippedCornerTurns = written({
  id: "reasoning-m1-lower-clipped-corner-turns",
  grade: "중1",
  section: "다각형의 내각과 외각",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "잘라 낸 꼭짓점의 외각 복원",
  insight:
    "자른 선분 양 끝의 새 외각을 원래 외각으로 되돌린다. 살아남은 원래 꼭짓점의 외각 합으로 잘린 개수를 분리하고 새 내각의 합을 구한다.",
  prerequisites: ["m1-06-01-c5", "m1-06-01-c6", "m1-06-02-c3"],
  cases: [
    make(6, 2, 23),
    make(8, 3, 16),
    make(9, 2, 27),
    make(10, 4, 11),
    make(12, 5, 12),
    make(15, 4, 9),
    make(18, 6, 7),
    make(20, 7, 8),
    ...[
      [6, 1],
      [8, 2],
      [9, 3],
      [10, 3],
      [12, 4],
      [15, 3],
      [18, 5],
      [20, 8],
    ].map(([n, removed]) => makeInverse(n, removed)),
  ],
  inspect(content) {
    if (content.endsWith(inverseEnd)) {
      const [interior, turns] = readGivens(content, inversePrompt);
      const remaining = (interior + 360) / 180;
      const n = (remaining * 360) / (360 + turns);
      const removed = remaining - n;
      return proof(
        conclusion(n, removed, interior),
        `$x+y=${remaining}$`,
        [`$360y=${turns}x$`],
        [`$y=${removed}$`, `$x=${n}$`],
      );
    }
    const [first, second, remaining] = readGivens(content, print);
    const turning = first + second;
    const n = 360 / turning;
    const removed = n - remaining / turning;
    const total = 180 * (n + removed) - 360;
    return proof(
      conclusion(n, removed, total),
      ["잘려 나간 삼각형", `$${d(first)}+${d(second)}=${d(turning)}$`],
      [
        `$360^\\circ\\div${d(turning)}=${n}$`,
        `$(360^\\circ-${d(remaining)})\\div${d(turning)}=${removed}$`,
      ],
      [
        `$${n}+${removed}=${n + removed}$`,
        `$${n + removed - 2}\\times180^\\circ=${d(total)}$`,
      ],
    );
  },
});
