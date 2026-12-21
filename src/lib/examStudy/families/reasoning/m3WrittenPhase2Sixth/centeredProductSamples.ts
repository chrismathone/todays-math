import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

const answerFor = (coefficient: number, value: number) =>
  `이차항의 계수는 $${coefficient}$이고, 구하는 식의 값은 $${value}$이다.`;

function make(a: number, b: number, c: number, d: number, h: number) {
  const product = (x: number) => (a * x + b) * (c * x + d);
  const left = product(-h);
  const middle = product(0);
  const right = product(h);
  const coefficient = a * c;
  const gap = left + right - 2 * middle;
  const linearPart = right - middle - gap / 2;
  const value = product(2 * h);
  const answer = answerFor(coefficient, value);
  const remaining =
    linearPart === 0
      ? `$P(${h})=P(-${h})$이므로 두 값의 차인 $${2 * h}B$는 $0$이다. 따라서 $${h}B=0$이고 다항식에는 일차항이 없다. 입력을 두 배로 바꾸면 상수항을 제외한 값만 네 배가 되므로 $P(${2 * h})=4\\times (${right}-(${middle}))+(${middle})=${value}$이다.`
      : `$P(${h})=${h ** 2}A+${h}B+C$에서 $${h}B=${linearPart}$이다. 입력을 $${h}$에서 $${2 * h}$로 두 배 하면 이차항은 네 배, 일차항은 두 배가 되고 상수항은 같다. 따라서 $P(${2 * h})=4\\times ${h ** 2 * coefficient}+2\\times (${linearPart})+(${middle})=${value}$이다.`;
  return {
    parameters: { h, left, middle, right },
    branch:
      linearPart === 0
        ? "양쪽 관측값이 같아서 일차항이 없음"
        : linearPart < 0
          ? "일차항의 계수가 음수"
          : "일차항의 계수가 양수",
    content: `두 일차식의 곱인 다항식 $P(x)$가 있다. $P(-${h})=${left}$, $P(0)=${middle}$, $P(${h})=${right}$이다. $P(x)$의 이차항의 계수와 $P(${2 * h})$의 값을 구하시오. 세 값에서 이차항의 계수를 따로 알아낼 수 있는 까닭을 설명하시오.`,
    ...response(
      answer,
      "두 일차식의 곱을 전개하면 이차항, 일차항, 상수항으로 나누어 식의 값을 비교할 수 있다.",
      mark(
        `두 일차식을 곱하면 최고차항은 두 일차항의 곱이므로 $P(x)=Ax^2+Bx+C$로 나타낼 수 있다. $x=0$일 때 이차항과 일차항이 모두 $0$이므로 $C=${middle}$이다.`,
        `전개식을 $Ax^2+Bx+C$ 꼴로 나타냈다.`,
        `두 일차식을 $(ax+b)(cx+d)$로 놓고 $x=0$에서 상수항 $bd$를 구해도 된다.`,
        `주어진 세 식의 값 중 하나를 이차항의 계수로 읽었다.`,
      ),
      mark(
        `$x=-${h}$와 $x=${h}$에서 이차항은 각각 $${h ** 2}A$로 같고 일차항은 각각 $-${h}B$와 $${h}B$이다. 두 값을 더하면 일차항이 사라진다. 상수항 두 개도 빼면 $P(-${h})+P(${h})-2P(0)=${2 * h ** 2}A=${gap}$이다. 따라서 $A=${coefficient}$이다.`,
        `서로 반대인 입력에서 일차항의 부호만 반대임을 설명했다.`,
        `$P(${h})-P(0)$에서 $P(0)-P(-${h})$를 빼도 같은 식이 나온다.`,
        `음수를 제곱한 이차항에도 음의 부호를 붙여 이차항을 지웠다.`,
      ),
      mark(
        remaining,
        `$${h}B=${linearPart}$를 얻거나 입력을 두 배 했을 때 이차항이 네 배가 됨을 설명했다.`,
        `$B$를 먼저 구한 뒤 $Ax^2+Bx+C$에 $x=${2 * h}$를 대입해도 된다.`,
        `입력이 두 배가 되었으므로 다항식의 값 전체도 두 배라고 보았다.`,
      ),
      answer,
    ),
  };
}

export const centeredProductSamples = written({
  id: "reasoning-m3-lower-product-centered-samples",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3"],
  title: "반대 부호인 두 입력에서 이차항만 남기기",
  insight:
    "서로 반대인 입력에서 일차항이 상쇄되고 상수항은 영에서 따로 읽힌다. 이차항과 일차항이 입력의 배수에 다르게 반응하는 점을 이용해 관측하지 않은 값을 복원한다.",
  cases: [
    ...[2, 3, 4, 5].flatMap((h) => [
      make(2, 3, h - 1, -2, h),
      make(3, -2, h - 1, -3, h),
    ]),
    make(2, 3, 2, -3, 3),
    make(3, 2, 3, -2, 4),
  ],
  inspect(content) {
    const [h, left, middle, rightInput, right, target] = read(
      content,
      /^두 일차식의 곱인 다항식 \$P\(x\)\$가 있다\. \$P\(-(\d+)\)=(-?\d+)\$, \$P\(0\)=(-?\d+)\$, \$P\((\d+)\)=(-?\d+)\$(?:이다|다)\. \$P\(x\)\$의 이차항의 계수와 \$P\((\d+)\)\$의 값을 구하시오\. 세 값에서 이차항의 계수를 따로 알아낼 수 있는 까닭을 설명하시오\.$/,
    ).map(Number);
    requireCondition(h > 0 && rightInput === h && target === 2 * h);
    // Rebuild the polynomial through all three points using its consecutive secants.
    const rising = (right - middle) / h;
    const falling = (middle - left) / h;
    const a = (rising - falling) / (2 * h);
    const b = rising - a * h;
    requireCondition(
      Number.isSafeInteger(a) && a !== 0 && Number.isSafeInteger(b),
    );
    const y = middle + target * (a * target + b);
    return proof(
      answerFor(a, y),
      ["$P(x)=Ax^2+Bx+C$", `$C=${middle}$`],
      [`=${2 * h ** 2}A=${a * 2 * h ** 2}$`, `$A=${a}$`],
      [`$${h}B=${b * h}$`, `=${y}$`],
    );
  },
});
