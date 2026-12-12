import { fraction, tuples } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { list, mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

const givens = [
  [13, 2],
  [15, 3],
  [19, 2],
  [25, 2],
  [26, 4],
  [30, 3],
  [39, 3],
  [41, 4],
  [31, 4],
  [50, 4],
  [58, 5],
  [60, 5],
  [69, 6],
  [70, 7],
  [83, 7],
  [91, 8],
] as const;

function make([lost, edges]: (typeof givens)[number]): ReasoningCase {
  const drop = lost + edges;
  const twice = 2 * drop;
  const factors: number[] = [];
  let stop = edges;
  for (; stop * (stop + 3) <= twice; stop++)
    if (twice % stop === 0) factors.push(stop);
  const kept: number[][] = [];
  const work: string[] = [];
  let shortage = false;
  for (const k of factors) {
    const doubled = twice / k + 3 - k;
    const m = doubled / 2;
    const lead = `$k=${k}$이면 $2m=${twice}\\div ${k}+3-${k}=${twice / k}+3-${k}=${doubled}$이므로 $m=${doubled}\\div 2=${fraction(doubled, 2)}$이다.`;
    if (!Number.isInteger(m)) {
      work.push(`${lead} 꼭짓점의 개수가 자연수가 아니므로 제외한다.`);
      continue;
    }
    if (m < edges) {
      work.push(
        `${lead} 남은 꼭짓점 사이의 틈이 $${m}$곳뿐이라 새로 생긴 변을 $${edges}$개 만들 수 없다.`,
      );
      shortage = true;
      continue;
    }
    const n = m + k;
    const first = k - edges + 1;
    kept.push([n, m]);
    work.push(
      `${lead} 처음 꼭짓점은 $${m}+${k}=${n}$개이다. 둘레를 따라 남길 점 $${m}$개 사이의 틈 중 $${edges}$곳을 고른다. 한 곳에는 $${k}-${edges}+1=${first}$개, 나머지 $${edges - 1}$곳에는 하나씩 지울 점을 넣으면 모두 $${first}+${edges - 1}=${k}$개이다.`,
      `이 순서대로 원 위에 서로 다른 점을 놓고 차례로 이으면 볼록다각형이 된다. 지울 점을 빼면 고른 틈마다 원래 대각선 하나가 변이 된다. 두 다각형의 대각선 수는 각각 $${n}\\times ${n - 3}\\div 2=${(n * (n - 3)) / 2}$, $${m}\\times ${m - 3}\\div 2=${(m * (m - 3)) / 2}$이므로 끝점이 지워진 대각선은 $${(n * (n - 3)) / 2}-${(m * (m - 3)) / 2}-${edges}=${lost}$개이다.`,
    );
  }
  const answer = tuples(kept);
  return {
    parameters: { lost, edges },
    branch: shortage
      ? "남은 꼭짓점 사이의 틈이 모자란 후보 제외"
      : "자연수인 후보 모두 배치 가능",
    content: `볼록다각형에서 꼭짓점 몇 개를 지우고 남은 꼭짓점을 원래의 둘레 순서대로 이어 새 다각형을 만들었다. 처음 대각선 중 적어도 한 끝점이 지워진 것은 $${lost}$개이고, 두 끝점이 남아 새 다각형의 변이 된 것은 $${edges}$개이다. 처음과 나중의 꼭짓점 수를 이 순서로 짝지어 모두 구하고 각각 실제로 가능하며 다른 답이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `끝점이 지워진 대각선과 새 다각형의 변이 된 대각선은 서로 겹치지 않는다. 원래 이웃한 두 꼭짓점이 남으면 여전히 이웃하므로 새 대각선은 생기지 않는다. 따라서 대각선은 모두 $${lost}+${edges}=${drop}$개 줄었다.`,
      `남은 꼭짓점 수를 $m$, 지운 꼭짓점 수를 $k$라 한다. 남은 점들 사이에는 둘레를 한 바퀴 돌 때 틈이 $m$곳이다. 그중 지운 점이 하나 이상 있었던 틈에서만 처음 대각선이 새 변이 된다. 그런 틈이 $${edges}$곳이므로 $m$과 $k$가 각각 $${edges}$ 이상이어야 한다.`,
      `한 번에 한 점씩 지우면 줄어드는 대각선 수가 규칙적으로 바뀐다. $n$각형에서 한 점을 지울 때 그 점에서 나온 대각선은 자신과 양옆을 뺀 $n-3$개이다. 또 양옆의 두 점을 이은 대각선 하나가 변으로 바뀐다. 따라서 $n-3+1=n-2$개가 줄어든다.`,
      `처음에는 꼭짓점이 $m+k$개이고 마지막으로 지우기 직전에는 $m+1$개이다. 그러므로 줄어든 개수는 $m+k-2$부터 $m+1-2=m-1$까지 하나씩 작아지는 $k$개의 수이다. 중간에 변이 된 선분은 다시 대각선이 되지 않으므로 중복해서 세지 않는다.`,
      `이 수들을 적은 줄과 거꾸로 적은 줄을 더하면 한 쌍의 합은 $(m+k-2)+(m-1)=2m+k-3$이다. $k$쌍의 합이 전체 감소량의 두 배이므로 $k(2m+k-3)=2\\times ${drop}=${twice}$이다.`,
      `다각형이므로 $m$은 적어도 $3$이다. 따라서 $2m+k-3$은 $k+3$ 이상이다. $k$가 $${stop}$ 이상이면 곱은 적어도 $${stop}\\times ${stop + 3}=${stop * (stop + 3)}>${twice}$이므로 불가능하다. $${edges}$부터 $${stop - 1}$까지에서 $${twice}$의 약수는 ${list(factors)}뿐이다.`,
      `각 후보에서 $2m=${twice}\\div k+3-k$를 이용한다. 검산할 때에는 한 꼭짓점에서 그을 수 있는 대각선 수를 모든 꼭짓점에서 더한 뒤 양 끝에서 두 번씩 센 것을 바로잡기 위해 $2$로 나눈다.`,
      ...work,
      `약수 조건과 실제 틈의 수를 모두 확인했으므로 가능한 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `없어진 대각선 수 $${drop}$을 구하고 지운 점과 남은 점이 각각 $${edges}$개 이상이어야 하는 이유를 밝혔다.`,
        `두 부류를 더해 대각선이 $${drop}$개 줄었음을 확인했다.`,
        `둘레에서 지운 점이 연달아 놓인 묶음마다 새 변 하나가 생기므로 묶음 $${edges}$개를 나눌 남은 점도 필요함을 보였다.`,
        `처음 대각선 중 새 변이 된 $${edges}$개를 여전히 대각선으로 세었다.`,
      ),
      mark(
        `한 점을 지울 때마다 줄어드는 수로부터 $k(2m+k-3)=${twice}$를 이끌어 냈다.`,
        `마지막 한 점을 지울 때 대각선이 $m-1$개 줄어듦을 보였다.`,
        `두 다각형의 대각선 수를 각각 구해 차가 $${drop}$이 되는 꼭짓점 수를 직접 비교했다.`,
        `점을 지울 때 그 점에서 시작한 대각선만 줄어든다고 보아 양옆을 이은 한 선분을 빠뜨렸다.`,
      ),
      mark(
        `$k$의 범위를 정하고 후보 ${list(factors)}에서 $m$이 자연수이고 틈이 충분한 경우만 남겼다.`,
        `$k$가 $${twice}$의 약수임을 보였다.`,
        `$${drop}$을 $2$ 이상인 연속된 자연수들의 합으로 나타낸 뒤 첫 수에 $1$을 더해 남은 꼭짓점 수를 찾았다.`,
        `$k=1$이면 감소량은 맞출 수 있지만 $${edges}$곳을 채울 수 없다는 점을 놓쳤다.`,
      ),
      mark(
        `가능한 $${kept.length}$쌍에서 실제로 지울 점을 배치하고 $${lost}$개와 $${edges}$개를 다시 확인했다.`,
        `처음이 $${kept[0][0]}$각형일 때 $${kept[0][1]}$개를 남기는 구체적인 방법을 보였다.`,
        `지울 점 하나와 남길 점 하나를 $${edges}$번 번갈아 놓고 나머지 점을 각각 같은 종류의 점 옆에 모아 두었다.`,
        `두 다각형의 대각선 수 차이만 확인하고 실제로 바뀌는 변의 수가 $${edges}$개가 되는지 확인하지 않았다.`,
      ),
    ],
  };
}

export const lostDiagonals = advanced({
  id: "reasoning-m1-bridge-lost-diagonals",
  section: "다각형",
  title: "꼭짓점을 지울 때 사라지거나 변이 되는 대각선",
  insight:
    "점을 하나씩 지울 때 줄어드는 대각선 수가 연속된다는 점을 이용하고, 새 변마다 지운 점이 든 틈 하나가 필요하다는 조건으로 가능한 둘레 배치를 증명한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [lost, t] = read(
      content,
      figure,
      /^볼록다각형에서 꼭짓점 몇 개를 지우고 남은 꼭짓점을 원래의 둘레 순서대로 이어 새 다각형을 만들었다\. 처음 대각선 중 적어도 한 끝점이 지워진 것은 \$([1-9]\d*)\$개이고, 두 끝점이 남아 새 다각형의 변이 된 것은 \$([1-9]\d*)\$개이다\. 처음과 나중의 꼭짓점 수를 이 순서로 짝지어 모두 구하고 각각 실제로 가능하며 다른 답이 없는 이유를 설명하시오\.$/,
    ).map(Number);
    // Count pairs touching an erased point in the ORIGINAL polygon.
    // k erased points in t runs touch k-t internal and 2t boundary edges.
    const result: number[][] = [];
    for (let k = t; k <= lost + t; k++) {
      const internal = (k * (k - 1)) / 2;
      const edges = k - t + 2 * t;
      for (let m = Math.max(3, t); ; m++) {
        const count = k * m + internal - edges;
        if (count > lost) break;
        if (count === lost) result.push([m + k, m]);
      }
    }
    if (!result.length) throw Error("해당하는 꼭짓점 배치가 없습니다.");
    return tuples(result);
  },
});
