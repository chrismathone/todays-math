import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "문자의 사용과 식의 값";
const tex = String.raw;
const operand = (n: number) => (n < 0 ? `(${n})` : String(n));

function markerAnswer(
  left: number,
  right: number,
  newA: number,
  newB: number,
  passes: boolean,
  distance: number,
) {
  return `옮긴 뒤 위치를 나타내는 식은 가 표지 $x-${left}$, 나 표지 $y+${right}$이다. 주어진 수를 넣으면 두 위치는 각각 $${newA}$, $${newB}$이고, 처음과 비교해 두 표지의 순서는 ${passes ? "바뀐다" : "그대로이다"}. 두 표지 사이의 거리는 $${distance}$미터이다.`;
}

function readMarkers(content: string) {
  const [left, right, x, y] = read(
    content,
    /^한 직선 길에서 기준점을 원점으로 하고 오른쪽을 양의 방향으로 정해 위치를 수로 나타낸다\. 처음에 가 표지와 나 표지의 위치를 나타내는 수는 각각 \$x\$, \$y\$이다\. 가 표지를 왼쪽으로 \$(\d+(?:\.\d+)?)\$미터, 나 표지를 오른쪽으로 \$(\d+(?:\.\d+)?)\$미터 옮겼다\. 옮긴 뒤 두 표지의 위치를 나타내는 식을 각각 쓰시오\. \$x=(-?\d+(?:\.\d+)?)\$, \$y=(-?\d+(?:\.\d+)?)\$일 때 처음과 비교해 두 표지의 순서가 바뀌는지 판단하고, 옮긴 뒤 두 표지 사이의 거리를 구하시오\.$/,
  ).map(Number);
  const initialGap = x - y;
  const signedGap = initialGap - (left + right);
  requireCondition(left > 0 && right > 0 && initialGap > 0 && signedGap !== 0);
  return {
    left,
    right,
    x,
    y,
    passes: signedGap < 0,
    distance: Math.abs(signedGap),
  };
}

const directedMarkers: ReasoningFamily = {
  id: "reasoning-m1-lower-expression-directed-marker-moves",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "반대 방향으로 옮긴 두 표지의 위치와 거리",
  insight:
    "양의 방향을 기준으로 두 움직임에 서로 다른 부호를 붙인다. 처음 위치와 옮긴 위치의 대소를 비교해 어느 위치에서 어느 위치를 빼야 거리인지 판단한다.",
  cases: range(0, 7).flatMap((index) =>
    [2.5, 3.5].flatMap((left) =>
      [false, true].map((passes) => {
        const right = 1.5 + (index % 3);
        const margin = 0.5 + (index % 4) / 2;
        const x = (1.5 + index) * (index % 2 === 0 ? -1 : 1);
        const y = x - (left + right + (passes ? -margin : margin));
        const newA = x - left;
        const newB = y + right;
        const distance = Math.abs(newA - newB);
        const furtherRight = Math.max(newA, newB);
        const furtherLeft = Math.min(newA, newB);
        const answer = markerAnswer(left, right, newA, newB, passes, distance);
        return {
          parameters: { left, right, x, y },
          branch: passes ? "옮긴 뒤 순서가 바뀜" : "옮긴 뒤 순서가 유지됨",
          content: tex`한 직선 길에서 기준점을 원점으로 하고 오른쪽을 양의 방향으로 정해 위치를 수로 나타낸다. 처음에 가 표지와 나 표지의 위치를 나타내는 수는 각각 $x$, $y$이다. 가 표지를 왼쪽으로 $${left}$미터, 나 표지를 오른쪽으로 $${right}$미터 옮겼다. 옮긴 뒤 두 표지의 위치를 나타내는 식을 각각 쓰시오. $x=${x}$, $y=${y}$일 때 처음과 비교해 두 표지의 순서가 바뀌는지 판단하고, 옮긴 뒤 두 표지 사이의 거리를 구하시오.`,
          ...response(
            answer,
            "기준점에서 오른쪽으로 갈수록 위치를 나타내는 수가 커지고, 왼쪽으로 갈수록 작아진다.",
            mark(
              tex`가 표지는 왼쪽으로 $${left}$미터 옮기므로 처음 위치 $x$에서 $${left}$를 뺀 $x-${left}$에 놓인다. 나 표지는 오른쪽으로 $${right}$미터 옮기므로 처음 위치 $y$에 $${right}$를 더한 $y+${right}$에 놓인다.`,
              "두 표지 중 하나의 이동 방향에 맞게 옮긴 뒤의 위치를 식으로 썼다.",
              "왼쪽 이동을 음수를 더하는 식으로 나타내도 된다.",
              "이동 방향을 확인하지 않고 두 위치에서 같은 방향으로 수를 더하거나 뺐다.",
            ),
            tex`처음에는 $${y}<${x}$이므로 가 표지가 나 표지보다 오른쪽에 있다. 두 표지 사이의 거리는 오른쪽에 놓인 표지의 위치에서 왼쪽에 놓인 표지의 위치를 뺀 값이다.`,
            mark(
              tex`가 표지의 새 위치는 $${operand(x)}-${left}=${newA}$이고, 나 표지의 새 위치는 $${operand(y)}+${right}=${newB}$이다. 따라서 $${furtherLeft}<${furtherRight}$이므로 ${passes ? "이제 나 표지가 가 표지보다 오른쪽에 있다" : "가 표지가 나 표지보다 여전히 오른쪽에 있다"}. 두 새 위치 사이의 거리는 $${furtherRight}-${operand(furtherLeft)}=${distance}$미터이다.`,
              "두 위치 중 하나를 올바르게 계산했거나, 새 위치를 둘 다 구해 대소를 바르게 비교했다.",
              "두 새 위치의 차에 절댓값을 씌워 거리를 구해도 된다.",
              "처음 위치의 순서로 뺄셈 순서를 정했다.",
            ),
            tex`처음에는 가 표지가 오른쪽에 있었으므로 두 표지의 순서는 ${passes ? "바뀐다" : "그대로이다"}. 옮긴 뒤 거리는 $${distance}$미터이다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { left, right, x, y, passes, distance } = readMarkers(content);
    return markerAnswer(left, right, x - left, y + right, passes, distance);
  },
  methodEvidence(content) {
    const { left, right, x, y, distance } = readMarkers(content);
    return [
      [`x-${left}`, `y+${right}`],
      [`=${x - left}$`, `=${y + right}$`, `=${distance}$`],
    ];
  },
};

function shareExpression(denominator: number, count: number, extra: number) {
  return tex`\dfrac{(x+y)-(x+y)\times\dfrac{1}{${denominator}}}{${count}}+${extra}`;
}

const shareAnswer = (
  denominator: number,
  count: number,
  extra: number,
  amount: number,
) =>
  tex`작은 통 하나에 든 양을 나타내는 식은 $${shareExpression(denominator, count, extra)}$이고, 주어진 수를 대입하면 $${amount}$리터이다. 큰 통에 한 번만 물을 더 부으면 그 양도 $${count}$등분되므로 작은 통 하나에는 $${extra}$리터보다 적게 더해진다.`;

function readShare(content: string) {
  const [denominator, count, extra, x, y] = read(
    content,
    /^큰 통에 물 \$x\$리터가 있고 여기에 물 \$y\$리터를 더 부었다\. 섞은 전체의 \$\\dfrac\{1\}\{(\d+)\}\$을 따로 보관한다\. 큰 통에 남은 물을 작은 통 \$(\d+)\$개에 똑같이 나누어 담고, 각 작은 통에 물 \$(\d+(?:\.\d+)?)\$리터씩 더 붓는다\. 작은 통 하나에 든 물의 양을 \$x\$, \$y\$를 써서 식으로 나타내고, \$x=(\d+(?:\.\d+)?)\$, \$y=(\d+(?:\.\d+)?)\$일 때의 값을 구하시오\. 보관할 물을 덜어 낸 뒤, 작은 통 한 개에 더 부을 양만 큰 통에 붓고 나누면 왜 결과가 달라지는지도 설명하시오\.$/,
  ).map(Number);
  requireCondition(denominator > 1 && count > 1 && extra > 0 && x > 0 && y > 0);
  const amount =
    ((x + y) * (denominator - 1) + denominator * count * extra) /
    (denominator * count);
  return { denominator, count, extra, x, y, amount };
}

const reserveAndShare: ReasoningFamily = {
  id: "reasoning-m1-lower-expression-reserve-and-share",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "전체에서 따로 보관하고 통마다 더 부은 양",
  insight:
    "합친 전체에 분수를 적용하고 남은 양을 나눈다. 마지막 변화는 전체에 한 번 넣는 양과 각 통에 넣는 양을 구별해 나눗셈 밖에 쓴다.",
  cases: range(0, 7).flatMap((index) =>
    [3, 4].flatMap((denominator) =>
      [2, 3].map((count) => {
        const x = index + 1.5;
        const total = (denominator * count * (index + 2)) / 2;
        const y = total - x;
        const extra = denominator === 3 ? 0.5 : 0.25;
        const reserved = total / denominator;
        const remaining = total - reserved;
        const each = remaining / count;
        const amount = each + extra;
        return {
          parameters: { denominator, count, extra, x, y },
          branch: count === 2 ? "두 통에 분배" : "세 통에 분배",
          content: tex`큰 통에 물 $x$리터가 있고 여기에 물 $y$리터를 더 부었다. 섞은 전체의 $\dfrac{1}{${denominator}}$을 따로 보관한다. 큰 통에 남은 물을 작은 통 $${count}$개에 똑같이 나누어 담고, 각 작은 통에 물 $${extra}$리터씩 더 붓는다. 작은 통 하나에 든 물의 양을 $x$, $y$를 써서 식으로 나타내고, $x=${x}$, $y=${y}$일 때의 값을 구하시오. 보관할 물을 덜어 낸 뒤, 작은 통 한 개에 더 부을 양만 큰 통에 붓고 나누면 왜 결과가 달라지는지도 설명하시오.`,
          ...response(
            shareAnswer(denominator, count, extra, amount),
            tex`물을 섞으면 전체는 $(x+y)$리터이다. 따로 보관하는 비율은 합친 전체에 적용하므로 보관하는 양은 $(x+y)\times\dfrac{1}{${denominator}}$리터이다.`,
            mark(
              tex`남은 $(x+y)-(x+y)\times\dfrac{1}{${denominator}}$리터를 $${count}$개에 똑같이 나눈다. $${extra}$리터는 각 통에 나눈 뒤 따로 더하므로, 작은 통 하나의 양은 $${shareExpression(denominator, count, extra)}$리터이다.`,
              "합친 전체에서 보관하는 양을 뺀 식이나, 나누어 담은 뒤 통마다 일정량을 더하는 식을 바르게 세웠다.",
              "남은 양을 합친 전체에 남는 비율을 곱한 식으로 나타내도 된다.",
              "나중에 더하는 한 통의 양을 나눗셈 안에 넣었다.",
            ),
            tex`$x=${x}$, $y=${y}$를 대입하면 섞은 전체는 $${x}+${y}=${total}$리터이고, 따로 보관하는 양은 $${total}\times\dfrac{1}{${denominator}}=${reserved}$리터이다.`,
            mark(
              tex`남은 양은 $${total}-${reserved}=${remaining}$리터이다. 작은 통에 나누어 담으면 한 통에 $${remaining}\div${count}=${each}$리터가 들어간다. 여기에 더 부으면 한 통에 $${each}+${extra}=${amount}$리터가 된다.`,
              "보관하고 남은 양을 구했거나, 통 하나에 나누어 담는 양까지 바르게 계산했다.",
              "구한 식에 값을 한 번에 대입하되 분자의 계산과 나눗셈을 차례로 보여도 된다.",
              "보관한 양을 다시 더하거나 통 수로 나누는 계산을 빼먹었다.",
            ),
            tex`각 작은 통에 $${extra}$리터씩 넣으려면 추가하는 양의 합이 $${count}\times${extra}=${count * extra}$리터여야 한다. 나누기 전에 $${extra}$리터를 한 번만 넣으면 그보다 적은 물을 같은 수의 통에 나누므로 한 통의 양도 더 적어진다. 지시대로 하면 한 통에는 $${amount}$리터가 들어간다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { denominator, count, extra, amount } = readShare(content);
    return shareAnswer(denominator, count, extra, amount);
  },
  methodEvidence(content) {
    const { denominator, count, extra, x, y, amount } = readShare(content);
    const kept = ((x + y) * (denominator - 1)) / denominator;
    return [
      [shareExpression(denominator, count, extra)],
      [tex`${kept}\div${count}`, `=${amount}$`],
    ];
  },
};

export const m1LowerExpressions = [directedMarkers, reserveAndShare];
