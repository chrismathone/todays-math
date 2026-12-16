import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(side: number, marked: number) {
  return `한 줄의 칸 수는 $${side}$개이고 색칠한 칸은 $${marked}$개이다.`;
}

function make(side: number) {
  const odd = side % 2 === 1;
  const marked = 2 * side - Number(odd);
  const uncovered = side ** 2 - marked;
  const square = (side - 1) ** 2;
  const other = odd ? uncovered + 1 : uncovered;
  const lower = Math.floor(Math.sqrt(other));
  const answer = answerFor(side, marked);
  return {
    parameters: { uncovered },
    branch: odd ? "가운데 칸을 한 번 센다" : "공통으로 지나는 칸이 없다",
    content: `한 줄에 세 칸 이상 있는 정사각형 모양의 바닥을 같은 크기의 정사각형 타일로 빈틈없이 채웠다. 바닥의 두 대각선 중 하나라도 내부를 지나가는 칸은 모두 색칠했다. 칸의 꼭짓점만 스치는 경우에는 색칠하지 않았다. 색칠하지 않은 칸이 $${uncovered}$개일 때 한 줄의 칸 수와 색칠한 칸 수를 구하시오. 두 대각선이 같은 칸의 내부를 지나는 경우가 언제인지 설명하시오.`,
    ...response(
      answer,
      "왼쪽에서 오른쪽으로 센 열 번호를 이용해 두 대각선이 지나는 칸이 겹치는지 확인한다.",
      mark(
        "한 줄의 칸 수를 자연수 $n$이라 하면 전체는 $n^2$칸이다. 위에서 $i$번째 줄에서 두 대각선은 각각 왼쪽부터 $i$번째와 $(n+1-i)$번째 칸의 내부를 지난다. 두 칸이 같으려면 $2i=n+1$이어야 한다. $n$이 홀수일 때만 이 식을 만족하는 줄이 있고 두 대각선이 가운데 칸에서 겹친다.",
        "각 대각선이 $n$칸씩 지난다는 것을 설명했으나 가운데 칸이 생기는 조건을 구별하지 못했다.",
        "위에서부터 두 대각선이 지나는 칸의 열 번호를 각각 써서 같은 열 번호가 나오는 줄을 찾아도 된다.",
        "대각선이 칸의 꼭짓점에만 닿아도 그 칸을 색칠한 것으로 셌다.",
      ),
      mark(
        `따라서 색칠한 칸은 홀수인 경우 $2n-1$개이고 짝수인 경우 $2n$개이다. 색칠하지 않은 칸을 세면 홀수인 경우 $n^2-2n+1=${uncovered}$, 즉 $(n-1)^2=${uncovered}$이다. 짝수인 경우 $n^2-2n=${uncovered}$, 즉 $(n-1)^2=${uncovered + 1}$이다.`,
        "홀수와 짝수 중 한 경우에 대해 색칠하지 않은 칸 수를 나타내는 방정식을 바르게 세웠다.",
        "가로줄별로 색칠하지 않은 칸 수를 더하여 홀수와 짝수의 식을 각각 세워도 된다.",
        "홀수인 경우에 두 대각선이 지나는 가운데 칸을 두 번 뺐다.",
      ),
      mark(
        `$(n-1)^2=${square}$이면 $n-1$이 양수이므로 $n=${side}$이다. 이 값은 ${odd ? "홀수" : "짝수"}여서 해당 방정식의 조건에 맞는다. 다른 방정식의 우변 $${other}$는 $${lower}^2$보다 크고 $${lower + 1}^2$보다 작으므로 자연수의 제곱일 수 없다.`,
        "제곱식에서 가능한 칸 수를 바르게 구했으나 홀짝 조건과 다른 식이 불가능한 이유를 모두 확인하지 못했다.",
        "두 방정식에서 각각 양의 제곱근이 정수인지 확인한 뒤 남은 값의 홀짝을 검토해도 된다.",
        "음의 제곱근에서 얻는 값도 한 줄의 칸 수에 넣었다.",
      ),
      `색칠한 칸 수는 전체 칸 수에서 색칠하지 않은 칸 수를 뺀 $${side ** 2}-${uncovered}=${marked}$개이다.`,
    ),
  };
}

export const diagonalTileCount = written({
  id: "reasoning-m3-lower-application-diagonal-tile-count",
  grade: "중3",
  section: "이차방정식의 활용",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c7", "m3-02-02-c5"],
  title: "두 대각선이 지나는 칸의 중복을 구별하여 바닥 크기 구하기",
  insight:
    "두 대각선이 같은 칸을 지나는지는 한 줄의 칸 수의 홀짝에 달려 있다. 중복을 보정하여 두 이차방정식을 세우고 각 해가 그 홀짝 조건에 맞는지 확인한다.",
  cases: [5, 6, 7, 8, 9, 10, 12, 13].map(make),
  inspect(content) {
    const [uncovered] = read(
      content,
      /^한 줄에 세 칸 이상 있는 정사각형 모양의 바닥을 같은 크기의 정사각형 타일로 빈틈없이 채웠다\. 바닥의 두 대각선 중 하나라도 내부를 지나가는 칸은 모두 색칠했다\. 칸의 꼭짓점만 스치는 경우에는 색칠하지 않았다\. 색칠하지 않은 칸이 \$(\d+)\$개일 때 한 줄의 칸 수와 색칠한 칸 수를 구하시오\. 두 대각선이 같은 칸의 내부를 지나는 경우가 언제인지 설명하시오\.$/,
    ).map(Number);
    requireCondition(uncovered > 0 && uncovered < 400);
    const [side, marked] = only(
      Array.from({ length: 21 }, (_, i) => i + 3)
        .map((n) => {
          const painted = new Set<string>();
          for (let row = 0; row < n; row++) {
            painted.add(`${row}:${row}`);
            painted.add(`${row}:${n - 1 - row}`);
          }
          return [n, painted.size];
        })
        .filter(([n, painted]) => n ** 2 - painted === uncovered),
    );
    return proof(
      answerFor(side, marked),
      "$n^2$칸",
      [`$(n-1)^2=${uncovered}$`, `$(n-1)^2=${uncovered + 1}$`],
      `$n=${side}$`,
    );
  },
});
