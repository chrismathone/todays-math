import { fraction, polynomialTex } from "@/lib/examStudy/reinforcementMath";
import { mark, only, read, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function general(a: number, b: number, c: number) {
  return polynomialTex([fraction(c), fraction(b), fraction(a)]).replace(
    "x^{2}",
    "x^2",
  );
}

function result(a: number, nextConstant: number, kept: number, moved: number) {
  const equation = `$y=${general(a, -a * (kept + moved), nextConstant)}$`;
  return {
    equation,
    answer: `그대로 남는 $x$절편은 $${kept}$이고 새로운 다른 $x$절편은 $${moved}$이다. 새 포물선의 식은 ${equation}이다.`,
  };
}

function make(
  a: number,
  left: number,
  right: number,
  shift: number,
  keepLeft: boolean,
) {
  const b = -a * (left + right);
  const c = a * left * right;
  const axis = (left + right) / 2;
  const newAxis = axis + shift;
  const nextRight = 2 * newAxis - left;
  const nextLeft = 2 * newAxis - right;
  const constantIfLeft = a * left * nextRight;
  const constantIfRight = a * right * nextLeft;
  const nextConstant = keepLeft ? constantIfLeft : constantIfRight;
  const kept = keepLeft ? left : right;
  const moved = keepLeft ? nextRight : nextLeft;
  const { equation, answer } = result(a, nextConstant, kept, moved);
  return {
    parameters: { a, b, c, shift, nextConstant },
    branch: keepLeft ? "왼쪽 절편을 고정" : "오른쪽 절편을 고정",
    content: `포물선 $y=${general(a, b, c)}$에서 이차항의 계수는 그대로 두고 일차항과 상수항을 바꾸었다. 새 포물선의 대칭축은 원래 대칭축을 $x$축 방향으로 $${shift}$만큼 평행이동한 직선이다. 새 포물선의 $y$절편은 $${nextConstant}$이고 원래의 두 $x$절편 중 하나만 새 포물선에도 있다. 그대로 남는 $x$절편, 새로운 다른 $x$절편과 새 포물선의 식을 구하시오. 어느 절편이 남는지 판단한 근거를 설명하시오.`,
    ...response(
      answer,
      "남는 절편에 따라 새 포물선의 다른 절편이 달라진다. 두 경우를 주어진 세로 절편과 대조한다.",
      mark(
        `원래 식은 $y=${a}(x-${left})(x-${right})$이므로 원래 $x$절편은 $${left}$와 $${right}$이다. 두 절편의 가운데에 있는 원래 대칭축은 $x=${axis}$이므로 새 대칭축은 $x=${newAxis}$이다.`,
        "원래의 두 절편을 구했으나 대칭축을 찾아 주어진 방향으로 옮기지 못했다.",
        "원래 식을 먼저 표준형으로 바꾸어 축을 구한 뒤 두 절편을 확인해도 된다.",
        "대칭축을 이동한 양만큼 두 절편도 모두 같이 옮겼다.",
      ),
      mark(
        `새 두 절편의 평균은 $${newAxis}$이어야 한다. $${left}$가 남으면 다른 절편은 $${nextRight}$이므로 이때의 $y$절편은 $${constantIfLeft}$이다. $${right}$가 남으면 다른 절편은 $${nextLeft}$이므로 이때의 $y$절편은 $${constantIfRight}$이다.`,
        "어느 한 절편을 남겼을 때 대칭인 다른 절편을 구했으나 두 경우의 $y$절편을 모두 계산하지 못했다.",
        "두 후보를 각각 새 축에 대칭시킨 뒤 인수형에 $x=0$을 대입해 새 $y$절편을 비교해도 된다.",
        "그대로인 절편에서 새 축까지의 거리를 이용하지 않고 예전 축을 기준으로 대칭시켰다.",
      ),
      mark(
        `주어진 $y$절편이 $${nextConstant}$이므로 $${kept}$가 남고 다른 절편은 $${moved}$이다. 따라서 $y=${a}(x-${kept})(x-${moved})$이고 전개하면 ${equation}이다. $${moved}$는 처음의 두 절편과 다르므로 원래 절편은 정확히 하나만 남는다.`,
        "주어진 $y$절편과 비교해 새 식을 바르게 만들었으나 원래 절편이 정확히 하나만 남는지 확인하지 못했다.",
        "새 대칭축에서 일차항 계수를 구하고 주어진 상수항을 넣은 뒤 두 근을 구해도 된다.",
        "두 절편에 공통인 계수를 잊고 인수의 곱만 새 포물선의 식으로 썼다.",
      ),
      answer,
    ),
  };
}

export const preservedIntercept = written({
  id: "reasoning-m3-lower-general-quadratic-preserved-intercept",
  grade: "중3",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-03-01-c5", "m3-02-01-c1"],
  title: "축을 옮긴 뒤 남는 가로 절편을 세로 절편으로 판별하기",
  insight:
    "남을 수 있는 가로 절편을 하나씩 새 축에 대칭시킨 뒤, 두 절편과 이차항 계수로 각각의 세로 절편을 예측한다. 실제 세로 절편과 맞는 식을 고른다.",
  cases: (
    [
      [2, 2, 8, 1, true],
      [3, 3, 11, -1, false],
      [2, 4, 12, -1, true],
      [4, 2, 10, 2, false],
      [3, 5, 13, 1, true],
      [5, 4, 14, -1, false],
      [2, 3, 9, 2, false],
      [4, 4, 10, -2, true],
    ] as const
  ).map(([a, left, right, shift, keepLeft]) =>
    make(a, left, right, shift, keepLeft),
  ),
  inspect(content) {
    const [a, b, c, shift, nextConstant] = read(
      content,
      /^포물선 \$y=(\d+)x\^2(-\d+)x\+(\d+)\$에서 이차항의 계수는 그대로 두고 일차항과 상수항을 바꾸었다\. 새 포물선의 대칭축은 원래 대칭축을 \$x\$축 방향으로 \$(-?\d+)\$만큼 평행이동한 직선이다\. 새 포물선의 \$y\$절편은 \$(\d+)\$(?:이고) 원래의 두 \$x\$절편 중 하나만 새 포물선에도 있다\. 그대로 남는 \$x\$절편, 새로운 다른 \$x\$절편과 새 포물선의 식을 구하시오\. 어느 절편이 남는지 판단한 근거를 설명하시오\.$/,
    ).map(Number);
    const newAxis = -b / (2 * a) + shift;
    const [kept, moved] = only(
      Array.from({ length: 2 * newAxis - 1 }, (_, i) => i + 1)
        .map((r) => [r, 2 * newAxis - r])
        .filter(
          ([r, t]) =>
            a * r * t === nextConstant &&
            a * r ** 2 + b * r + c === 0 &&
            a * t ** 2 + b * t + c !== 0,
        ),
    );
    const { answer, equation } = result(a, nextConstant, kept, moved);
    return proof(answer, `$x=${newAxis}$`, `$${newAxis}$`, equation);
  },
});
