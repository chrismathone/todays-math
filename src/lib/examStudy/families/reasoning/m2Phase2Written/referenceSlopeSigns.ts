import { mark, requireCondition, written } from "../foundations/shared";
import { response, range } from "../lessons/shared";
import { factor, ratio, signed } from "../m2Depth/shared";
import { slopeSection } from "../m2Functions/common";
import { readGivens } from "./readGivens";

const tex = String.raw;
type Direction = "커진다" | "작아진다";
type Result = readonly [slope: string, zero: string];
const pair = (x: number, y: number) => `(${x},${y})`;

function question(direction: Direction) {
  return (
    left: number,
    right: number,
    refL: number,
    refR: number,
    h: number,
    k: number,
  ) =>
    `일차함수의 그래프 위에서 $x$가 커지면 $y$는 ${direction}. $x$가 $${left}$, $${right}$일 때의 함숫값을 차례로 기록했다. 각 함숫값은 서로 다른 기준값인 $${refL}$, $${refR}$에서 각각 $${h}$, $${k}$만큼 떨어져 있다. 어느 쪽으로 차이가 났는지는 기록하지 않았다. 가능한 (기울기, $x$절편)의 순서쌍을 모두 구하고, 각 경우의 $x$절편이 두 입력값 사이에 있는지도 설명하시오.`;
}

const conclusions = (cross: Result, same: Result) =>
  `가능한 (기울기, $x$절편)은 $(${cross.join(",")})$ 또는 $(${same.join(",")})$이다. 앞의 절편은 두 입력값 사이에 있고 뒤의 절편은 두 입력값 사이의 바깥에 있다.`;

function make(i: number, increasing: boolean) {
  const left = -2 - (i % 5);
  const gap = 4 + (i % 7);
  const right = left + gap;
  const refL = (i % 3) - 1;
  const refR = refL + (i % 2 ? 1 : -1);
  const small = 3 + (i % 5);
  const large = small + 2 + (i % 4);
  const h = i % 2 ? small : large;
  const k = i % 2 ? large : small;
  const sign = increasing ? 1 : -1;
  const same = sign * Math.sign(k - h);
  const crossL = refL - sign * h;
  const crossR = refR + sign * k;
  const sameL = refL + same * h;
  const sameR = refR + same * k;
  const otherCrossL = refL + sign * h;
  const otherCrossR = refR - sign * k;
  const otherSameL = refL - same * h;
  const otherSameR = refR - same * k;
  const accepted = increasing ? "<" : ">";
  const rejected = increasing ? ">" : "<";
  const slopeCross = ratio(crossR - crossL, gap);
  const slopeSame = ratio(sameR - sameL, gap);
  const zeroCross = ratio(
    left * (crossR - crossL) - gap * crossL,
    crossR - crossL,
  );
  const zeroSame = ratio(left * (sameR - sameL) - gap * sameL, sameR - sameL);
  const answer = conclusions([slopeCross, zeroCross], [slopeSame, zeroSame]);
  return {
    parameters: { left, right, refL, refR, h, k, increasing },
    branch: increasing ? "증가 그래프의 부호 판정" : "감소 그래프의 부호 판정",
    content: question(increasing ? "커진다" : "작아진다")(
      left,
      right,
      refL,
      refR,
      h,
      k,
    ),
    ...response(
      answer,
      mark(
        `떨어진 크기만 기록했으므로 각 기준값에 기록값을 더하거나 빼야 한다. 첫 함숫값은 $${refL}${signed(-h)}=${refL - h}$ 또는 $${refL}${signed(h)}=${refL + h}$이다. 둘째 함숫값은 $${refR}${signed(-k)}=${refR - k}$ 또는 $${refR}${signed(k)}=${refR + k}$이다.`,
        "입력 한 곳에서 기준값보다 작은 함숫값과 큰 함숫값을 모두 구했다.",
        "각 함숫값과 그 기준값의 차의 절댓값을 식으로 나타내어 풀 수 있다.",
        "기준값을 무시해 기록의 크기와 부호만으로 함숫값을 정했다.",
      ),
      mark(
        `그래프가 오른쪽으로 갈수록 ${increasing ? "올라가므로 첫째 함숫값이 둘째 함숫값보다 작아야 한다" : "내려가므로 첫째 함숫값이 둘째 함숫값보다 커야 한다"}. 부호가 서로 다른 후보에서는 $${crossL}${accepted}${crossR}$가 방향에 맞고 $${otherCrossL}${rejected}${otherCrossR}$는 방향에 맞지 않는다. 부호가 같은 후보에서는 $${sameL}${accepted}${sameR}$가 방향에 맞고 $${otherSameL}${rejected}${otherSameR}$는 방향에 맞지 않는다. 네 조합을 모두 확인했으므로 남는 순서쌍은 $${pair(crossL, crossR)}$와 $${pair(sameL, sameR)}$이다.`,
        "증가 또는 감소 조건을 적용해 가능한 함숫값의 순서쌍 중 하나를 구했다.",
        "함숫값의 후보 조합 네 가지를 모두 적고 기울기의 부호가 조건과 맞는지 각각 확인할 수 있다.",
        "기록에서 기준값보다 더 큰 쪽만 취해 두 함숫값이 서로 다른 부호인 경우를 빠뜨렸다.",
      ),
      mark(
        tex`가로 좌표의 차는 $${right}-${factor(left)}=${gap}$이다. 이 값으로 세로 좌표의 차를 나누면 부호가 다를 때 기울기는 $\frac{${crossR}-${factor(crossL)}}{${gap}}=${slopeCross}$이고 부호가 같을 때 기울기는 $\frac{${sameR}-${factor(sameL)}}{${gap}}=${slopeSame}$이다.`,
        "남은 두 경우 중 하나에서 부호 있는 두 변화량으로 기울기를 구했다.",
        "각 순서쌍으로 정해지는 두 점에서 한 칸 오른쪽으로 갈 때의 세로 변화량을 계산할 수 있다.",
        "세로 변화량의 절댓값을 써서 감소 그래프의 기울기를 양수로 계산했다.",
      ),
      mark(
        tex`$x$절편에서는 함숫값이 $0$이다. 첫 입력에서 그곳까지의 가로 변화량은 첫 함숫값의 부호를 바꾼 값을 기울기로 나눈 값이다. 따라서 두 함숫값의 부호가 다를 때 $x$절편은 $${left}+${factor(-crossL)}\div(${slopeCross})=${zeroCross}$이다. 이 값은 두 입력값 사이에 있다. 같은 부호일 때에는 $${left}+${factor(-sameL)}\div(${slopeSame})=${zeroSame}$이다. 이 값은 두 입력값 사이의 바깥에 있다. 각각 두 가로 좌표가 서로 다른 두 점이므로 그 점들을 지나는 일차함수의 그래프가 존재한다.`,
        "두 경우 중 하나에서 절편의 값과 두 입력값 사이에 있는지를 바르게 확인했다.",
        "두 점에서의 함숫값과 기울기로 영이 되는 입력값을 구한 뒤 주어진 두 입력값과 비교할 수 있다.",
        "두 입력값의 평균을 곧바로 영이 되는 입력값으로 사용했다.",
      ),
      answer,
    ),
  };
}

export const referenceSlopeSigns = written({
  id: "reasoning-m2-high-slope-reference-signs",
  grade: "중2",
  section: slopeSection,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-04-02-c2"],
  title: "기준과의 차이만 남은 기록에서 기울기와 절편 찾기",
  insight:
    "기록한 차의 크기에서 원래 함숫값의 후보를 양방향으로 복원하고, 그래프의 방향에 맞는 두 배치에서 기울기와 절편을 짝짓는다.",
  cases: range(0, 11).flatMap((i) => [make(i, true), make(i, false)]),
  inspect(content) {
    const increasing = content.includes("$y$는 커진다.");
    const [left, right, refL, refR, h, k] = readGivens(
      content,
      question(increasing ? "커진다" : "작아진다"),
    );
    requireCondition(
      left >= -6 &&
        left <= -2 &&
        right - left >= 4 &&
        right - left <= 10 &&
        Math.abs(refL) <= 2 &&
        Math.abs(refR) <= 2 &&
        Math.abs(refL - refR) === 1 &&
        h >= 3 &&
        k >= 3 &&
        h <= 12 &&
        k <= 12 &&
        Math.abs(h - k) >= 2,
    );
    // Search integer ordinate pairs satisfying the printed distances, then
    // find the intercept from the identity (z-left)*rightY = (z-right)*leftY.
    const readings = range(refL - h, refL + h)
      .flatMap((a) =>
        range(refR - k, refR + k)
          .filter(
            (b) =>
              Math.abs(a - refL) === h &&
              Math.abs(b - refR) === k &&
              (increasing ? a < b : a > b),
          )
          .map((b) => [a, b] as const),
      )
      .sort(([a, b], [c, d]) => Math.sign(a * b) - Math.sign(c * d));
    requireCondition(readings.length === 2);
    const result = ([a, b]: readonly [number, number]): Result => [
      ratio(b - a, right - left),
      ratio(left * b - right * a, b - a),
    ];
    const [cross, same] = readings.map(result);
    return {
      answer: conclusions(cross, same),
      methods: [
        [`=${refL - h}$`, `=${refL + h}$`, `=${refR - k}$`, `=${refR + k}$`],
        readings.map(([a, b]) => pair(a, b)),
        [`=${cross[0]}$`, `=${same[0]}$`],
        [`=${cross[1]}$`, `=${same[1]}$`],
      ],
    };
  },
});
