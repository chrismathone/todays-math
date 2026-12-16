import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { signed } from "../m3Reach/shared";

function answerFor(a: number, p: number, q: number, d: number) {
  const horizontal = p === 0 ? "x" : `x${signed(-p)}`;
  const vertical = q === 0 ? "" : signed(q);
  return `$d=${d}$이고 원래 식은 $y=${a}(${horizontal})^2${vertical}$이다. 두 그래프는 ${d === 0 ? "일치한다" : "서로 다르다"}.`;
}

function make(a: number, p: number, q: number, d: number, lift: number) {
  const first = -p + d;
  const second = -p - d;
  const height = q + lift;
  const answer = answerFor(a, p, q, d);
  return {
    parameters: { a, first, second, height, lift },
    branch:
      d === 0
        ? "두 결과 일치"
        : d > 0
          ? "가의 축이 오른쪽"
          : "나의 축이 오른쪽",
    content: `포물선 $y=${a}(x-p)^2+q$를 옮긴다. 가는 $y$축에 대하여 대칭이동한 뒤 $x$축 방향으로 $d$만큼 평행이동하고, 나는 같은 두 이동의 순서를 바꾼다. 두 경우 모두 마지막에 위로 $${lift}$만큼 평행이동한다. 가의 꼭짓점은 $(${first},${height})$, 나의 꼭짓점은 $(${second},${height})$이다. $d$와 원래 포물선의 식을 구하고, 옮긴 두 그래프가 일치하는지 설명하시오.`,
    ...response(
      answer,
      "각 이동은 원래 꼭짓점을 옮긴 그래프의 꼭짓점으로 보낸다. 두 순서에서 꼭짓점의 가로 좌표를 따로 추적한다.",
      mark(
        `원래 꼭짓점은 $(p,q)$이다. $y$축 대칭이동은 $x$좌표의 부호를 바꾸고 가로 평행이동은 $x$좌표에 $d$를 더한다. 가에서는 $-p+d=${first}$이고, 나에서는 $-(p+d)=${second}$이다.`,
        "두 이동 중 하나의 좌표 변화나 두 순서 중 한 경우의 꼭짓점 식을 바르게 썼다.",
        "각 이동에서 함수의 괄호 안이 어떻게 바뀌는지 추적해 두 축의 식을 비교해도 된다.",
        "평행이동을 먼저 한 경우에 대칭이동을 하면서 $d$의 부호를 그대로 두었다.",
      ),
      mark(
        `가의 $x$좌표에서 나의 $x$좌표를 빼면 $2d=${first - second}$이므로 $d=${d}$이다. 두 식을 더하면 $-2p=${first + second}$이므로 $p=${p}$이다. 두 경우에 $y$좌표는 마지막에만 바뀌므로 $q+${lift}=${height}$에서 $q=${q}$이다.`,
        "두 꼭짓점의 좌표를 이용해 $d$, $p$, $q$ 중 하나 이상을 바르게 구했다.",
        "한 식에서 $d$를 $p$로 나타내어 다른 식에 대입하고, 위로 옮긴 만큼 높이에서 빼도 된다.",
        "두 결과의 높이를 이동 전 높이로 그대로 사용했다.",
      ),
      mark(
        `두 이동 순서 모두 이차항의 계수는 $${a}$로 유지된다. 꼭짓점의 높이는 같으므로 두 그래프의 일치 여부는 꼭짓점의 $x$좌표가 같은지에 달려 있다. 가의 $x$좌표는 $${first}$이고 나의 $x$좌표는 $${second}$이다.`,
        "꼭짓점의 좌표로 일치 여부를 바르게 판단했으나 제곱항의 계수가 유지되는 이유를 설명하지 못했다.",
        "두 그래프를 각각 표준형으로 쓰고 두 식의 괄호 안과 상수를 비교해도 된다.",
        "같은 이동 두 가지를 했다는 이유만으로 좌표를 확인하지 않고 일치한다고 보았다.",
      ),
      answer,
    ),
  };
}

export const reflectionOrder = written({
  id: "reasoning-m3-lower-graph-reflection-order",
  grade: "중3",
  section: "이차함수와 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6", "m2-03-02-c3"],
  title: "대칭이동과 평행이동의 두 순서에서 원래 포물선 복원하기",
  insight:
    "대칭이동을 나중에 하면 앞서 더한 가로 이동량의 부호도 바뀐다. 두 결과의 꼭짓점으로 원래 축과 이동량을 각각 복원한다.",
  cases: [
    [2, 3, 4, 2, 3],
    [3, -2, 1, -4, 6],
    [2, 4, -4, 0, 7],
    [4, 0, 6, 3, 1],
    [5, 3, 0, -1, 2],
    [3, -3, -5, 0, 2],
    [2, -5, 2, 5, 4],
    [4, 2, -3, -3, 5],
  ].map(([a, p, q, d, lift]) => make(a, p, q, d, lift)),
  inspect(content) {
    const [a, lift, first, height, second, otherHeight] = read(
      content,
      /^포물선 \$y=(\d+)\(x-p\)\^2\+q\$(?:를|을) 옮긴다\. 가는 \$y\$축에 대하여 대칭이동한 뒤 \$x\$축 방향으로 \$d\$만큼 평행이동하고, 나는 같은 두 이동의 순서를 바꾼다\. 두 경우 모두 마지막에 위로 \$(\d+)\$만큼 평행이동한다\. 가의 꼭짓점은 \$\((-?\d+),(-?\d+)\)\$, 나의 꼭짓점은 \$\((-?\d+),(-?\d+)\)\$(?:이다)\. \$d\$(?:와|과) 원래 포물선의 식을 구하고, 옮긴 두 그래프가 일치하는지 설명하시오\.$/,
    ).map(Number);
    requireCondition(a > 1 && lift > 0 && height === otherHeight);
    const p = -(first + second) / 2;
    const d = first + p;
    const q = height - lift;
    return proof(
      answerFor(a, p, q, d),
      `$-p+d=${first}$`,
      `$2d=${first - second}$`,
      "$x$좌표",
    );
  },
});
