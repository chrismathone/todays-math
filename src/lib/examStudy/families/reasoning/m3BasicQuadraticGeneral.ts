import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "이차함수 y=ax^2+bx+c의 그래프";
const tex = String.raw;
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);
const monomial = (coefficient: number, power: string) =>
  coefficient === 1
    ? power
    : coefficient === -1
      ? `-${power}`
      : `${coefficient}${power}`;
const square = (a: number, axis: number, constant: number) =>
  `${monomial(a, `(x${signed(-axis)})^2`)}${signed(constant - a * axis ** 2)}`;
const polynomial = (a: number, b: number, c: number) =>
  `${monomial(a, "x^2")}${signed(b)}x${signed(c)}`;

function sharedAxisPrompt(
  a: number,
  b: number,
  other: number,
  choices: readonly number[],
) {
  return tex`두 이차함수 $y=${polynomial(a, b, 3)}$과 $y=${monomial(other, "x^2")}+kx-2$의 그래프가 같은 대칭축을 갖도록 하려고 한다. $k$의 후보인 $${choices[0]}$ 또는 $${choices[1]}$ 중 알맞은 값을 고르고, 공통 대칭축의 방정식을 구하시오. 이차항의 계수가 다를 때 일차항의 계수를 어떻게 비교해야 하는지 설명하시오.`;
}

function sharedAxisAnswer(k: number, axis: number) {
  return tex`$k=${k}$이고 공통 대칭축은 $x=${axis}$이다.`;
}

function readSharedAxis(content: string) {
  const [, leading, linear, otherLeading, first, second] =
    /\$y=(-?\d*)x\^2([+-]\d+)x\+3\$.*\$y=(-?\d*)x\^2\+kx-2\$.*후보인 \$(-?\d+)\$ 또는 \$(-?\d+)\$/.exec(
      content,
    ) ?? [];
  const readLeading = (value: string | undefined) =>
    value === "" ? 1 : value === "-" ? -1 : Number(value);
  const a = readLeading(leading);
  const b = Number(linear);
  const other = readLeading(otherLeading);
  const choices = [Number(first), Number(second)];
  requireCondition(
    [a, b, other, ...choices].every(Number.isInteger) &&
      a !== 0 &&
      other !== 0 &&
      a !== other &&
      choices[0] !== choices[1] &&
      content === sharedAxisPrompt(a, b, other, choices),
  );
  return { a, b, other, choices };
}

const sharedAxis: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-match-axes",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "두 포물선의 대칭축을 같게 하는 계수 고르기",
  insight:
    "완전제곱을 만들기 전에 이차항의 계수로 묶어야 한다는 점을 이용해 대칭축을 일치시킨다.",
  cases: [...range(-4, -1), ...range(1, 4)].flatMap((axis) =>
    [1, -2].flatMap((a) =>
      [2, 3].map((other) => {
        const b = -2 * a * axis;
        const k = -2 * other * axis;
        const wrong = other === 2 ? b : -k;
        const choices = axis * a < 0 ? [wrong, k] : [k, wrong];
        const firstSquare = square(a, axis, 3);
        const nextSquare = square(other, axis, -2);
        const normalized = -2 * axis;
        const answer = sharedAxisAnswer(k, axis);
        return {
          parameters: { a, b, other, choices },
          branch:
            choices[0] === k
              ? "앞 후보가 같은 축을 만듦"
              : "뒤 후보가 같은 축을 만듦",
          content: sharedAxisPrompt(a, b, other, choices),
          ...response(
            answer,
            tex`첫째 식에서 이차항과 일차항을 $${a}$로 묶으면 $y=${monomial(a, `(x^2${signed(normalized)}x)`)}+3$이다. 괄호 안의 일차항 계수는 $${normalized}$이다.`,
            mark(
              tex`$x^2${signed(normalized)}x=(x${signed(-axis)})^2-${axis ** 2}$이므로 첫째 식은 $y=${firstSquare}$이다. $x=${axis}$에서 양쪽으로 같은 거리만큼 떨어진 두 입력은 제곱 부분이 같으므로 첫째 그래프의 대칭축은 $x=${axis}$이다.`,
              "완전제곱식으로 바르게 고쳤거나 첫째 그래프의 대칭축을 바르게 구했다.",
              "두 입력에서 함수값이 같도록 놓고 두 입력의 중점을 이용해 축을 구해도 된다.",
              "이차항의 계수로 묶기 전에 일차항의 계수를 반으로 나누었다.",
            ),
            mark(
              tex`둘째 식에서 이차항과 일차항을 $${other}$로 묶으면 괄호 안은 $x^2+\frac{k}{${other}}x$가 된다. 같은 대칭축을 가지려면 완전제곱의 괄호가 $(x${signed(-axis)})^2$과 같아야 하므로 $\frac{k}{${other}}=${normalized}$, 즉 $k=${k}$이다.`,
              "이차항의 계수로 묶었거나 일차항 계수의 비를 맞추어야 한다는 식을 바르게 썼다.",
              "둘째 식을 전개한 꼴과 같은 축을 갖는 표준형의 $x$항 계수를 비교해도 된다.",
              "이차항 계수가 다른데 첫째 식과 둘째 식의 일차항 계수를 같게 두었다.",
            ),
            tex`이 값을 넣으면 둘째 식은 $y=${nextSquare}$가 되어 같은 대칭축을 갖는다. 필요한 $k$가 하나로 정해지므로 다른 후보 $${wrong}$은 맞지 않는다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { a, b, other, choices } = readSharedAxis(content);
    // At a symmetry axis t, the difference f(t+1)-f(t-1) vanishes.
    const matching = choices.filter((k) => a * k === other * b);
    requireCondition(matching.length === 1);
    return sharedAxisAnswer(matching[0]!, -b / (2 * a));
  },
  methodEvidence(content) {
    const { a, b, other } = readSharedAxis(content);
    const axis = -b / (2 * a);
    return [
      [square(a, axis, 3), tex`$x=${axis}$`, "대칭축"],
      [tex`\frac{k}{${other}}=${b / a}`, tex`$k=${-2 * other * axis}$`],
    ];
  },
};

type Level = { y: number; left: number; right: number };

function levelPrompt(
  c: number,
  nextIntercept: number,
  { y, left, right }: Level,
) {
  return tex`이차함수 $y=ax^2+bx${signed(c)}$의 그래프는 직선 $y=${y}$ 위의 두 점을 지난다. 그 두 점의 $x$좌표는 $${left},\ ${right}$이다. 이 그래프를 $y$축의 방향으로만 평행이동했더니 새 $y$절편의 값은 $${nextIntercept}$이다. 주어진 두 점을 같이 옮겼을 때 각각의 좌표를 구하시오. 두 점이 옮긴 그래프와 $x$축의 교점이 되는지, 교점에 대응하는 원래 높이가 얼마인지 설명하시오.`;
}

function crossingAnswer({ left, right, y }: Level, newY: number) {
  return tex`옮긴 두 점의 좌표는 차례로 $(${left},${newY})$, $(${right},${newY})$이다. 두 점은 옮긴 그래프와 $x$축의 교점이 ${newY === 0 ? "된다" : "되지 않는다"}. 교점에 대응하는 원래 높이는 $${y - newY}$이다.`;
}

function readLevel(content: string) {
  const [, cText, y, left, right, interceptText] =
    /\$y=ax\^2\+bx([+-]\d+)\$.*직선 \$y=(-?\d+)\$ 위의 두 점을 지난다\. 그 두 점의 \$x\$좌표는 \$(-?\d+),\\ (-?\d+)\$이다.*새 \$y\$절편의 값은 \$(-?\d+)\$/.exec(
      content,
    ) ?? [];
  const c = Number(cText);
  const nextIntercept = Number(interceptText);
  const level = { y: Number(y), left: Number(left), right: Number(right) };
  requireCondition(
    [c, nextIntercept, level.y, level.left, level.right].every(
      Number.isInteger,
    ) &&
      level.left < level.right &&
      level.left * level.right !== 0 &&
      c !== level.y &&
      c !== nextIntercept &&
      content === levelPrompt(c, nextIntercept, level),
  );
  return { c, nextIntercept, level };
}

const translatedCrossings: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-shift-intercept-level",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "세로로 옮긴 포물선의 교점이 되는 높이 판단하기",
  insight:
    "일반형의 상수항과 이동 후 세로 절편의 차를 써서, 옮긴 가로축이 원래 그래프의 어느 수평선에 해당하는지 판단한다.",
  cases: [...range(-6, -3), ...range(3, 6)].flatMap((axis) =>
    [-1, 1].flatMap((a) => {
      const vertexY = a * (axis < 0 ? -2 : -5);
      const c = a * axis ** 2 + vertexY;
      const level = { y: a + vertexY, left: axis - 1, right: axis + 1 };
      return [1, 2].map((distance) => {
        const crossingLevel = a * distance ** 2 + vertexY;
        const shift = -crossingLevel;
        const nextIntercept = c + shift;
        const newY = level.y + shift;
        const answer = crossingAnswer(level, newY);
        return {
          parameters: { c, nextIntercept, ...level },
          branch:
            newY === 0
              ? "두 점이 가로축 위에 놓임"
              : "두 점이 가로축 밖에 놓임",
          content: levelPrompt(c, nextIntercept, level),
          ...response(
            answer,
            tex`$y$축 위의 점은 $x=0$이다. 원래 식에 대입하면 $a\cdot0^2+b\cdot0${signed(c)}=${c}$이므로 처음 $y$절편은 $${c}$이다.`,
            mark(
              tex`세로 방향으로만 평행이동하면 $x$좌표는 그대로이고 모든 $y$좌표에 같은 수를 더한다. 두 $y$절편을 비교하면 각 $y$좌표에 더한 수는 $${nextIntercept}-(${c})=${shift}$이다.`,
              "원래 절편을 구했거나 이동으로 더한 수를 바르게 구했다.",
              "원래의 세로축 교점과 이동 뒤의 세로축 교점 사이에서 세로 변화량을 계산해도 된다.",
              "이동 뒤의 절편 자체를 세로 변화량으로 사용했다.",
            ),
            mark(
              tex`옮긴 점이 $x$축에 있으려면 새 $y$좌표가 $0$이어야 한다. 원래 $y$좌표를 $Y$라 하면 $Y${signed(shift)}=0$이므로 교점에 대응하는 원래 높이는 $${crossingLevel}$이다. 주어진 두 점의 원래 높이는 $${level.y}$이므로 조건에 ${newY === 0 ? "맞는다" : "맞지 않는다"}.`,
              "새 높이가 $0$이 되는 원래 높이를 구했거나 그 조건을 써서 두 점이 교점이 되는지 판단했다.",
              "두 점을 옮긴 뒤 그 $y$좌표가 $0$인지 직접 확인해도 된다.",
              "세로 변화량의 부호를 바꾸지 않고 교점에 대응하는 원래 높이로 사용했다.",
            ),
            tex`$x$좌표는 바뀌지 않으므로 옮긴 두 점의 $x$좌표는 차례로 $${level.left},\ ${level.right}$이다. 따라서 두 점의 새 $y$좌표는 모두 $${level.y}+(${shift})=${newY}$이다.`,
            answer,
          ),
        };
      });
    }),
  ),
  solve(content) {
    const { c, nextIntercept, level } = readLevel(content);
    return crossingAnswer(level, level.y - c + nextIntercept);
  },
  methodEvidence(content) {
    const { c, nextIntercept, level } = readLevel(content);
    const shift = nextIntercept - c;
    return [
      ["같은 수를 더한다", tex`${nextIntercept}-(${c})=${shift}`],
      [
        tex`$Y${signed(shift)}=0$`,
        tex`높이는 $${-shift}$`,
        tex`높이는 $${level.y}$`,
      ],
    ];
  },
};

export const m3BasicQuadraticGeneral = [sharedAxis, translatedCrossings];
