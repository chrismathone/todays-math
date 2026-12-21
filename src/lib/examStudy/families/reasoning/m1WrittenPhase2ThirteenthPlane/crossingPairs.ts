import { point } from "../challenge/notation";
import { mark, only, proof, range, response } from "../lessons/shared";
import { written } from "../foundations/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const P = point("P");

function print(lost: number) {
  return `어느 세 꼭짓점도 한 직선 위에 있지 않은 볼록다각형에 모든 대각선을 그었다. 서로 다른 두 대각선이 양 끝점을 제외한 부분에서 만나면 교차하는 한 쌍으로 센다. 만나는 점이 같아도 두 대각선의 짝이 다르면 따로 센다. 꼭짓점 ${P}에서 출발하는 대각선만 모두 지웠더니 교차하는 쌍의 수가 $${lost}$만큼 줄었다. 원래 다각형의 꼭짓점 수와 교차하는 쌍의 수를 구하고, 꼭짓점 수가 하나로 정해지는 이유를 설명하시오.`;
}

function conclusion(n: number, total: number) {
  return `원래 꼭짓점은 $${n}$개이고, 교차하는 쌍은 $${total}$쌍이다.`;
}

function make(n: number) {
  const lost = ((n - 1) * (n - 2) * (n - 3)) / 6;
  const total = (n * lost) / 4;
  const count = `$\\dfrac{${n - 1}\\times${n - 2}\\times${n - 3}}{6}=${lost}$`;
  const all = `$${n}\\times${lost}\\div4=${total}$`;
  const answer = conclusion(n, total);
  return {
    parameters: { lost },
    branch: "끝점 네 개로 교차 쌍 세기",
    content: print(lost),
    ...response(
      answer,
      "대각선이 같은 점에서 만나는 경우에도 끝점의 모임이 다르면 서로 다른 쌍이다.",
      mark(
        "교차한 두 대각선의 끝점은 모두 다르다. 네 꼭짓점을 둘레 순서로 이으면 볼록한 사각형이 된다. 이 사각형의 두 대각선만 서로 내부에서 만나고, 원래 다각형에서도 둘 다 대각선이다. 따라서 네 꼭짓점의 모임 하나마다 교차하는 쌍이 하나씩 생긴다.",
        "서로 교차할 때 네 끝점이 모두 다르다는 점 또는 네 점에서 유일하게 교차하는 짝을 밝혔다.",
        "둘레에서 두 대각선의 끝점이 번갈아 나타나야 함을 설명해도 된다.",
        "네 꼭짓점을 잇는 서로 다른 세 짝이 모두 교차한다고 보았다.",
      ),
      mark(
        `지워진 쌍의 네 끝점에는 반드시 ${P}가 들어간다. 나머지 세 점을 순서 있게 고르는 경우를 세면 같은 세 점을 여섯 번씩 세므로 여섯으로 나눈다. 꼭짓점이 $${n}$개라면 이 수는 ${count}이다. 꼭짓점이 하나씩 늘 때마다 새 꼭짓점을 포함해 고를 수 있는 세 점의 모임이 추가되므로, 꼭짓점 수는 $${n}$ 하나뿐이다.`,
        "지워진 쌍의 수를 나머지 꼭짓점에서 세 점을 고르는 수로 바꾸거나, 맞는 꼭짓점 수를 확인했다.",
        "세 점 중 둘레에서 첫 점을 정하고 나머지 두 점을 고르는 방법을 더해서 세어도 된다.",
        "같은 세 점을 뽑은 순서에 따라 다른 경우로 셌다.",
      ),
      mark(
        `어느 꼭짓점이든 그 점이 들어가는 교차 쌍은 $${lost}$쌍이다. 이 수를 모든 꼭짓점에 대해 더하면 각 교차 쌍을 네 끝점에서 네 번씩 센다. 따라서 원래 다각형에서 교차하는 쌍은 ${all}쌍이다.`,
        "꼭짓점마다 같은 수의 쌍이 생긴다는 점 또는 쌍을 네 번씩 센다는 점을 밝혔다.",
        "원래 꼭짓점 중 네 점을 순서 없이 고르는 수를 직접 계산해도 된다.",
        "교차 쌍을 세면서 끝점 대신 대각선 두 개를 기준으로 중복 횟수를 정했다.",
      ),
      "한 꼭짓점에서 사라지는 쌍의 수를 셀 때는 나머지 세 점의 자리만 중요하므로, 그 수는 표시한 꼭짓점의 위치와 관계없다.",
    ),
  };
}

const Q = point("Q");
const twoEnd =
  "처음 꼭짓점 수와 처음 교차한 쌍의 수를 구하고, 표시한 두 꼭짓점에 의해 두 번 지워진 것으로 세기 쉬운 쌍을 몇 개로 보정하는지 설명하시오.";
const twoPrompt = (lost: number) =>
  `어느 세 꼭짓점도 한 직선 위에 있지 않은 볼록다각형에 모든 대각선을 그었다. 서로 다른 두 대각선이 양 끝점을 제외한 부분에서 만나면 교차하는 한 쌍으로 센다. 만나는 점이 같아도 두 대각선의 짝이 다르면 따로 센다. 이웃한 꼭짓점 ${P}, ${Q} 중 한 점 이상에 끝점을 둔 대각선을 모두 지웠더니 교차 쌍이 $${lost}$쌍 줄었다. ${twoEnd}`;
const chooseThree = (n: number) => (n * (n - 1) * (n - 2)) / 6;
const chooseTwo = (n: number) => (n * (n - 1)) / 2;
const chooseFour = (n: number) => (n * (n - 1) * (n - 2) * (n - 3)) / 24;
const twoAnswer = (n: number, total: number, overlap: number) =>
  `${conclusion(n, total)} 두 표시에서 중복해서 세는 것은 $${overlap}$쌍이다.`;

function makeTwo(n: number) {
  const one = chooseThree(n - 1);
  const overlap = chooseTwo(n - 2);
  const lost = 2 * one - overlap;
  const total = chooseFour(n);
  const set =
    "볼록한 다각형에서 네 꼭짓점을 정하면 그 네 점을 둘레 순서로 이은 사각형의 두 대각선만 서로 교차한다. 따라서 네 점의 모임을 하나의 교차 쌍으로 셀 수 있다.";
  const overlapProof = `한 표시 꼭짓점이 포함된 네 점의 모임은 나머지 $${n - 1}$점에서 세 점을 골라 $${one}$개이다. 두 표시가 모두 포함된 모임은 나머지 $${n - 2}$점에서 두 점을 골라 $${overlap}$개이다. 따라서 없어진 쌍은 $${one}+${one}-${overlap}=${lost}$쌍이다.`;
  const unique = `꼭짓점을 더하면 두 표시 중 적어도 하나와 새 점을 함께 고르는 네 점의 모임이 새로 생긴다. 따라서 지워지는 수가 계속 증가하여 $${lost}$쌍이 되는 꼭짓점 수는 $${n}$개뿐이다. 이 수의 꼭짓점에서 네 점을 고르면 원래 $${total}$쌍이다.`;
  const answer = twoAnswer(n, total, overlap);
  return {
    parameters: { lost, twoVertices: true },
    branch: "두 꼭짓점에서 센 중복 교차 쌍을 한 번 뺌",
    content: twoPrompt(lost),
    ...response(
      answer,
      "교차하는 장소가 같아도 어떤 두 대각선이 만나는지가 다르면 따로 세어야 한다.",
      mark(
        set,
        "교차하는 두 대각선이 서로 다른 네 꼭짓점을 지남을 밝혔다.",
        "네 점을 둘레 방향으로 정리해 끝점이 번갈아 놓이는 짝만 세었다.",
        "공통으로 끝점 하나를 갖는 대각선들을 교차 쌍에 넣었다.",
      ),
      mark(
        overlapProof,
        "두 표시가 모두 있는 쌍이 두 번 센 것임을 밝혔다.",
        "두 표시 중 어느 하나만 있는 모임과 두 표시를 모두 가진 모임을 따로 세었다.",
        "한 점에서 없어진 쌍을 두 배로만 하였다.",
      ),
      mark(
        unique,
        "꼭짓점 수를 찾거나 원래 다각형의 네 점의 모임 수를 구했다.",
        "두 표시가 모두 없는 네 점의 모임을 전체에서 빼어 확인했다.",
        "두 표시가 있는 꼭짓점의 순서를 각각 다르게 셌다.",
      ),
      answer,
    ),
  };
}

export const crossingPairs = written({
  id: "reasoning-m1-lower-crossing-pairs",
  grade: "중1",
  section: "다각형",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "한 꼭짓점의 대각선을 지워 줄어든 교차 쌍",
  insight:
    "교차하는 두 대각선은 네 꼭짓점에 하나씩 대응한다. 한 꼭짓점이 들어가는 네 점의 모임을 역으로 세고, 모든 끝점에서 센 중복을 없앤다.",
  geometryPoints: "PQ",
  prerequisites: ["m1-06-01-c2"],
  cases: range(5, 12).flatMap((n) => [make(n), makeTwo(n)]),
  inspect(content) {
    if (content.endsWith(twoEnd)) {
      const [lost] = readGivens(content, twoPrompt);
      const { n, total, overlap } = only(
        range(5, 12).flatMap((n) => {
          let total = 0,
            overlap = 0,
            removed = 0;
          for (let a = 0; a < n - 3; a++)
            for (let b = a + 1; b < n - 2; b++)
              for (let c = b + 1; c < n - 1; c++)
                for (let d = c + 1; d < n; d++) {
                  total++;
                  if (a <= 1) removed++;
                  if (a === 0 && b === 1) overlap++;
                }
          return removed === lost ? [{ n, total, overlap }] : [];
        }),
      );
      return proof(
        twoAnswer(n, total, overlap),
        ["네 꼭짓점", "두 대각선만"],
        [`-${overlap}=${lost}$`],
        [`$${n}$개뿐`, `$${total}$쌍`],
      );
    }
    const [lost] = readGivens(content, print);
    const n = only(
      range(5, 12).filter((size) => {
        let count = 0;
        for (let i = 1; i < size - 2; i++) {
          for (let j = i + 1; j < size - 1; j++) count += size - 1 - j;
        }
        return count === lost;
      }),
    );
    return proof(
      conclusion(n, (n * lost) / 4),
      ["볼록한 사각형", "두 대각선만"],
      [
        `$\\dfrac{${n - 1}\\times${n - 2}\\times${n - 3}}{6}=${lost}$`,
        "하나뿐이다",
      ],
      `$${n}\\times${lost}\\div4=${(n * lost) / 4}$`,
    );
  },
});
