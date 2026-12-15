import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "일차함수의 그래프의 성질";
const tex = String.raw;
const signed = (n: number) => (n < 0 ? String(n) : `+${n}`);

function orderPrompt(root: number, first: number, second: number) {
  return tex`두 일차함수의 그래프는 $x$축 위의 같은 점 $(${root},0)$을 지난다. 첫째 그래프의 기울기는 $${first}$이고, 둘째 그래프의 기울기는 $${second}$이다. $x<${root}$인 곳에서 어느 그래프가 더 위에 있는지, $x>${root}$인 곳에서는 어느 그래프가 더 위에 있는지 구하시오. 같은 $x$좌표에서 두 그래프의 $y$좌표를 비교하고, 두 쪽에서 위에 있는 그래프가 달라지는 이유를 설명하시오.`;
}

function orderAnswer(root: number, firstAboveOnLeft: boolean) {
  const [left, right] = firstAboveOnLeft ? ["첫째", "둘째"] : ["둘째", "첫째"];
  return tex`$x<${root}$이면 ${left} 그래프가 더 위에 있고, $x>${root}$이면 ${right} 그래프가 더 위에 있다.`;
}

function readOrder(content: string) {
  const [, r, a, b] =
    /같은 점 \$\((-?\d+),0\)\$을 지난다\. 첫째 그래프의 기울기는 \$(-?\d+)\$이고, 둘째 그래프의 기울기는 \$(-?\d+)\$이다/.exec(
      content,
    ) ?? [];
  const [root, first, second] = [Number(r), Number(a), Number(b)] as const;
  requireCondition(
    [root, first, second].every(Number.isInteger) &&
      first * second > 0 &&
      first !== second &&
      content === orderPrompt(root, first, second),
  );
  return { root, first, second };
}

const relativeOrder: ReasoningFamily = {
  id: "reasoning-m2-basic-linear-order-across-shared-zero",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "같은 가로축 교점 양쪽에서 두 직선 비교하기",
  insight:
    "공통 가로절편을 기준으로 가로 변화량의 부호가 달라질 때 기울기와 세로 좌표의 대소 관계를 비교한다.",
  cases: [...range(-4, -1), ...range(1, 4)].flatMap((root) =>
    [-1, 1].flatMap((sign) =>
      [false, true].map((reverse) => {
        const magnitudes = [2, Math.abs(root) % 2 === 0 ? 3 : 5];
        const [first, second] = (
          reverse ? [...magnitudes].reverse() : magnitudes
        ).map((slope) => slope * sign) as [number, number];
        const firstAboveOnLeft = first < second;
        const left = firstAboveOnLeft ? "첫째" : "둘째";
        const right = firstAboveOnLeft ? "둘째" : "첫째";
        const leftFormula = firstAboveOnLeft
          ? tex`${first}d>${second}d`
          : tex`${first}d<${second}d`;
        const rightFormula = firstAboveOnLeft
          ? tex`${first}d<${second}d`
          : tex`${first}d>${second}d`;
        const answer = orderAnswer(root, firstAboveOnLeft);
        return {
          parameters: { root, first, second },
          branch: firstAboveOnLeft
            ? "왼쪽에서 첫째 그래프가 위"
            : "왼쪽에서 둘째 그래프가 위",
          content: orderPrompt(root, first, second),
          ...response(
            answer,
            tex`두 그래프에서 가로 좌표가 $${root}$일 때 세로 좌표는 모두 $0$이다. 같은 가로 좌표 $x$에서 두 높이를 비교할 때, 공통점에서 $x$까지의 가로 변화량은 $d=x-(${root})$이다.`,
            mark(
              tex`세로 변화량은 기울기에 가로 변화량을 곱하여 구한다. 공통점의 세로 좌표가 $0$이므로 첫째와 둘째 그래프의 세로 좌표는 각각 $${first}d$, $${second}d$이다.`,
              "공통 출발 높이가 $0$임을 이용했거나 두 세로 좌표를 가로 변화량으로 나타냈다.",
              "두 그래프의 식을 $x$절편을 기준으로 각각 나타내어도 된다.",
              "기울기에 원점에서 잰 가로 좌표를 바로 곱했다.",
            ),
            "같은 가로 좌표에 있는 두 점 중 세로 좌표가 큰 점이 더 위에 있다.",
            mark(
              tex`오른쪽에서는 $d>0$이므로 기울기의 대소 관계가 유지되어 $${rightFormula}$이다. 따라서 ${right} 그래프가 더 위에 있다. 왼쪽에서는 $d<0$이고 두 기울기에 같은 음수 $d$를 곱하므로 대소 관계가 뒤집혀 $${leftFormula}$이다. 따라서 ${left} 그래프가 더 위에 있다.`,
              "양쪽 중 한 쪽에서 가로 변화량의 부호와 그래프의 위아래를 바르게 연결했다.",
              "기울기 차에 가로 변화량을 곱한 값의 부호로 양쪽을 비교해도 된다.",
              "오른쪽에서 더 높은 그래프가 왼쪽에서도 더 높다고 판단했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { root, first, second } = readOrder(content);
    // Compare the heights at one common input to the left, in expanded form.
    const left = root - 1;
    return orderAnswer(
      root,
      first * left - first * root > second * left - second * root,
    );
  },
  methodEvidence(content) {
    const { first, second } = readOrder(content);
    return [
      [
        "세로 변화량은 기울기에 가로 변화량을 곱하여",
        tex`$${first}d$`,
        tex`$${second}d$`,
      ],
      [
        "$d>0$",
        "$d<0$",
        "대소 관계가 뒤집혀",
        tex`$${first}d${first < second ? ">" : "<"}${second}d$`,
      ],
    ];
  },
};

function equivalentMovePrompt(a: number, b: number, move: number) {
  const direction = move > 0 ? "오른쪽" : "왼쪽";
  return tex`일차함수 $y=${a}x${signed(b)}$의 그래프를 두 가지 방법으로 옮긴다. 가 방법은 각 점을 $y$좌표 그대로 ${direction}으로 $${Math.abs(move)}$만큼 옮긴다. 나 방법은 각 점을 $x$좌표 그대로 위나 아래로 일정한 거리만큼 옮긴다. 두 방법으로 얻은 그래프가 일치하도록 하려면 나 방법에서 어느 방향으로 얼마만큼 옮겨야 하는지 구하시오. 두 그래프의 기울기와 $y$절편이 일치하는 이유도 설명하시오.`;
}

function equivalentMoveAnswer(shift: number) {
  return tex`나 방법에서는 ${shift > 0 ? "위" : "아래"}로 $${Math.abs(shift)}$만큼 옮긴다.`;
}

function readMove(content: string) {
  const [, aText, bText, direction, distance] =
    /일차함수 \$y=(-?\d+)x([+-]\d+)\$.*\$y\$좌표 그대로 (오른쪽|왼쪽)으로 \$(\d+)\$만큼/.exec(
      content,
    ) ?? [];
  const a = Number(aText);
  const b = Number(bText);
  const move = (direction === "오른쪽" ? 1 : -1) * Number(distance);
  requireCondition(
    Number.isInteger(a) &&
      a !== 0 &&
      Number.isInteger(b) &&
      Number.isInteger(move) &&
      move !== 0 &&
      content === equivalentMovePrompt(a, b, move),
  );
  return { a, b, move };
}

const equivalentMoves: ReasoningFamily = {
  id: "reasoning-m2-basic-linear-equivalent-horizontal-vertical-moves",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "가로 이동과 같은 그래프를 만드는 세로 이동 찾기",
  insight:
    "가로 이동 후 세로축에 닿는 원래 점을 찾고, 기울기가 보존되는 두 이동에서 절편을 맞춘다.",
  cases: [2, 3, 4, 5].flatMap((magnitude) =>
    [-1, 1].flatMap((sign) =>
      [-3, -2, 2, 3].map((move) => {
        const a = magnitude * sign;
        const b = 7 + move;
        const oldInput = -move;
        const intercept = a * oldInput + b;
        const shift = intercept - b;
        const answer = equivalentMoveAnswer(shift);
        return {
          parameters: { a, b, move },
          branch: shift > 0 ? "세로축 위쪽으로 이동" : "세로축 아래쪽으로 이동",
          content: equivalentMovePrompt(a, b, move),
          ...response(
            answer,
            tex`각 점을 똑같이 옮기면 두 점 사이의 가로 변화량과 세로 변화량은 그대로이다. 따라서 가와 나 어느 방법으로 옮겨도 기울기는 $${a}$이다.`,
            mark(
              tex`가 방법으로 옮긴 뒤 $y$축 위에 놓이는 점의 $x$좌표는 $0$이다. 원래 $x$좌표를 $u$라 하면 $u${signed(move)}=0$이므로 $u=${oldInput}$이다. $y$좌표는 바뀌지 않으므로 가 방법의 새 $y$절편은 $${a}\cdot(${oldInput})${signed(b)}=${intercept}$이다.`,
              "가 방법으로 세로축에 닿는 점의 원래 가로 좌표를 구했거나, 그때의 세로 절편을 구했다.",
              "원래 점에서 이동한 뒤 가로 좌표가 영이 되는 조건을 식으로 나타내도 된다.",
              "가로 이동의 방향과 원래 점을 찾아가는 방향을 같은 방향으로 보았다.",
            ),
            tex`나 방법에서는 세로축 위에 있던 점이 세로축 위에서만 움직인다. 원래 $y$절편은 $${b}$이므로 이 높이에서 가 방법의 새 절편까지 옮겨야 한다.`,
            mark(
              tex`$y$좌표에 더해 줄 수는 $${intercept}-(${b})=${shift}$이다. 이렇게 옮기면 두 그래프의 기울기는 모두 $${a}$이고 $y$절편은 모두 $${intercept}$이다. 기울기와 $y$절편이 모두 같으므로 두 그래프가 일치한다.`,
              "필요한 세로 변화량을 바르게 구했거나, 기울기와 절편이 모두 같아야 포개진다고 설명했다.",
              "두 방법의 이동을 적용한 식이 같음을 보여도 된다.",
              "기울기만 같으면 두 그래프가 일치한다고 판단했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { a, b, move } = readMove(content);
    // The moved image of (0,b) has x=move. Matching the other graph there
    // determines the vertical shift, whether or not the move was leftward.
    const previousHeight = a * move + b;
    return equivalentMoveAnswer(b - previousHeight);
  },
  methodEvidence(content) {
    const { a, b, move } = readMove(content);
    const intercept = b - a * move;
    return [
      [tex`$u=${-move}$`, tex`${a}\cdot(${-move})${signed(b)}=${intercept}`],
      [
        tex`${intercept}-(${b})=${intercept - b}`,
        "기울기와 $y$절편이 모두 같으므로",
      ],
    ];
  },
};

export const m2BasicLinearProperties = [relativeOrder, equivalentMoves];
