import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "./foundations/shared";
import { range, response } from "./lessons/shared";

const tex = String.raw;
const section = "인수분해의 응용";

const groupingProfiles = [
  { a: 2, gap: 3, c: 6, width: 2 },
  { a: 3, gap: 4, c: 8, width: 3 },
  { a: 4, gap: 5, c: 7, width: 2 },
  { a: 5, gap: 2, c: 9, width: 3 },
] as const;

const originalOffsets = [
  [2, 5],
  [3, 7],
  [4, 8],
  [3, 8],
  [4, 9],
  [5, 7],
  [5, 10],
  [6, 9],
] as const;

const regroupedProducts = written({
  id: "reasoning-m3-lower-regrouped-product-bounds",
  grade: "중3",
  section,
  directSelectionOnly: true,
  title: "네 인수의 짝을 바꾼 곱의 차로 자연수 범위 구하기",
  difficulty: "심화하",
  insight:
    "전개된 항을 두 일차식의 곱으로 되돌리고 공통인수를 묶어, 두 합의 차를 간단한 일차식으로 나타낸 뒤 자연수 경계를 판정한다.",
  cases: groupingProfiles.flatMap(({ a, gap, c, width }) =>
    [2, 3, 4, 5].flatMap((start) =>
      [false, true].map((includeLower) => {
        const b = a + gap;
        const low = gap * start;
        const high = gap * (start + width);
        const loSign = includeLower ? "\\le " : "<";
        const hiSign = includeLower ? "<" : "\\le ";
        const first = start + (includeLower ? 0 : 1);
        const last = start + width - (includeLower ? 1 : 0);
        const answer = `$${range(first, last).join(",")}$`;
        return {
          parameters: { a, b, c, low, high, includeLower },
          branch: includeLower ? "왼쪽 끝 포함" : "오른쪽 끝 포함",
          content: tex`자연수 $t$와 문자 $x$에 대하여 $P=(x+${a})(x+${c}+t)+(x+${b})(x+${c})$이고 $Q=x^2+${a + c}x+${a * c}+(x+${b})(x+${c}+t)$이다. $Q-P$를 인수분해하여 간단히 나타내고, 모든 $x$에 대해 $${low}${loSign}Q-P${hiSign}${high}$를 만족시키는 자연수 $t$를 모두 구하시오.`,
          ...response(
            `$Q-P=${gap}t$, $t=${range(first, last).join(",")}$`,
            tex`두 수 $${a}$와 $${c}$의 합은 $${a + c}$이고 곱은 $${a * c}$이다. 곱셈 공식을 거꾸로 쓰면 $x^2+${a + c}x+${a * c}=(x+${a})(x+${c})$이다.`,
            mark(
              tex`$Q-P$에서 $x+${b}$이 들어 있는 두 곱을 묶고, $x+${a}$가 들어 있는 나머지 두 곱을 묶으면 $(x+${b})\{(x+${c}+t)-(x+${c})\}-(x+${a})\{(x+${c}+t)-(x+${c})\}$이다. 두 중괄호가 모두 $t$이므로 다시 묶으면 $Q-P=t\{(x+${b})-(x+${a})\}=${gap}t$이다.`,
              tex`$Q$의 세 항을 $(x+${a})(x+${c})$로 바꾸거나 두 곱에서 공통인수 하나를 바르게 묶었다.`,
              "두 식을 각각 전개해 같은 항을 지운 뒤 남은 일차식에서 공통인수를 찾아도 된다.",
              "두 번째 묶음 앞의 빼기 부호를 빠뜨렸다.",
            ),
            "따라서 차는 $x$가 무엇이든 같다. 처음 부등식에서 이 차를 대신 넣을 수 있다.",
            mark(
              tex`$${low}${loSign}${gap}t${hiSign}${high}$에서 세 부분을 양수 $${gap}$으로 나누면 $${start}${loSign}t${hiSign}${start + width}$이다. 자연수의 첫 값은 $${first}$이고 마지막 값은 $${last}$이다.`,
              "차를 주어진 부등식에 넣거나 자연수 범위의 한 끝만 바르게 판정했다.",
              "두 경계에 해당하는 값을 직접 대입해 허용되는 정수의 첫 값과 마지막 값을 확인해도 된다.",
              "두 경계의 등호 포함 여부를 서로 바꾸었다.",
            ),
            `이 범위의 자연수는 모두 원래 부등식을 만족한다. 따라서 가능한 값은 ${answer}이다.`,
          ),
        };
      }),
    ),
  ),
  inspect(content) {
    const [
      a,
      c,
      b,
      repeatedC,
      qLinear,
      qConstant,
      repeatedB,
      lastC,
      low,
      loSign,
      hiSign,
      high,
    ] = read(
      content,
      /^자연수 \$t\$와 문자 \$x\$에 대하여 \$P=\(x\+(\d+)\)\(x\+(\d+)\+t\)\+\(x\+(\d+)\)\(x\+(\d+)\)\$이고 \$Q=x\^2\+(\d+)x\+(\d+)\+\(x\+(\d+)\)\(x\+(\d+)\+t\)\$이다\. \$Q-P\$를 인수분해하여 간단히 나타내고, 모든 \$x\$에 대해 \$(\d+)(\\le |<)Q-P(\\le |<)(\d+)\$(?:을|를) 만족시키는 자연수 \$t\$를 모두 구하시오\.$/,
    );
    const [
      firstA,
      base,
      firstB,
      baseRepeat,
      linear,
      constant,
      secondB,
      secondBase,
      min,
      max,
    ] = [
      a,
      c,
      b,
      repeatedC,
      qLinear,
      qConstant,
      repeatedB,
      lastC,
      low,
      high,
    ].map(Number);
    requireCondition(
      firstB > firstA &&
        min > 0 &&
        max > min &&
        max < 100 &&
        firstB === secondB &&
        base === baseRepeat &&
        base === secondBase &&
        linear === firstA + base &&
        constant === firstA * base &&
        loSign !== hiSign,
    );
    const difference = (x: number, t: number) =>
      x * x +
      linear * x +
      constant +
      (x + secondB) * (x + secondBase + t) -
      ((x + firstA) * (x + base + t) + (x + firstB) * (x + baseRepeat));
    const gain = difference(0, 1);
    requireCondition(gain > 0 && difference(0, 0) === 0);
    const allowed = range(1, max).filter((t) => {
      const value = difference(0, t);
      requireCondition(
        difference(1, t) === value && difference(2, t) === value,
      );
      return (
        (loSign === "<" ? min < value : min <= value) &&
        (hiSign === "<" ? value < max : value <= max)
      );
    });
    requireCondition(allowed.length > 0);
    return {
      answer: `$Q-P=${gain}t$, $t=${allowed.join(",")}$`,
      methods: [
        [`$Q-P=t\\{(x+${firstB})-(x+${firstA})\\}=${gain}t$`],
        [`첫 값은 $${allowed[0]}$`, `마지막 값은 $${allowed.at(-1)}$`],
      ],
    };
  },
});

function answerFor(
  increasedWidth: boolean,
  increase: number,
  width: number,
  height: number,
) {
  return `${increasedWidth ? "가로" : "세로"} $${increase}$만큼 증가, 가로 $x+${width}$, 세로 $x+${height}$`;
}

const extendedRectangle = written({
  id: "reasoning-m3-lower-rectangle-extension-from-area-polynomials",
  grade: "중3",
  section,
  directSelectionOnly: true,
  title: "넓이식 두 개를 인수분해해 늘어난 직사각형의 변 복원",
  difficulty: "심화하",
  insight:
    "원래 넓이를 인수분해해 두 변을 복원하고, 넓이의 차를 띠 모양의 직사각형 넓이로 해석해 변하지 않은 방향을 알아낸다.",
  cases: originalOffsets.flatMap(([short, long]) =>
    [2, 4, 6].flatMap((increase) =>
      [false, true].map((increasedWidth) => {
        const unchanged = increasedWidth ? short : long;
        const width = long + (increasedWidth ? increase : 0);
        const height = short + (increasedWidth ? 0 : increase);
        const oldLinear = short + long;
        const oldConstant = short * long;
        const newLinear = width + height;
        const newConstant = width * height;
        const pairs = range(1, Math.floor(Math.sqrt(oldConstant)))
          .filter((factor) => oldConstant % factor === 0)
          .map((factor) => `(${factor},${oldConstant / factor})`)
          .join(",");
        const increasedLabel = increasedWidth ? "가로" : "세로";
        return {
          parameters: { oldLinear, oldConstant, newLinear, newConstant },
          branch: increasedWidth ? "세로를 유지한 연장" : "가로를 유지한 연장",
          content: tex`$x$가 자연수일 때 한 직사각형의 가로와 세로 길이는 각각 $x$에 서로 다른 자연수를 더한 길이이고 원래 가로가 세로보다 길다. 원래 넓이는 $x^2+${oldLinear}x+${oldConstant}$이다. 두 방향 중 한쪽 길이만 늘렸더니 넓이가 $x^2+${newLinear}x+${newConstant}$이 되었다. 어느 쪽 길이를 얼마만큼 늘렸는지 밝히고, 늘린 뒤의 가로와 세로 길이를 각각 구하시오.`,
          ...response(
            answerFor(increasedWidth, increase, width, height),
            `넓이는 가로와 세로의 곱이다. 곱셈 공식 $(x+a)(x+b)=x^2+(a+b)x+ab$에서 원래 두 길이에 더한 수의 합은 $${oldLinear}$, 곱은 $${oldConstant}$이다.`,
            mark(
              `$${short}+${long}=${oldLinear}$이고 $${short}\\times${long}=${oldConstant}$이다. 가능한 약수의 짝 $${pairs}$ 중 합이 $${oldLinear}$인 것은 $(${short},${long})$뿐이다. 따라서 원래 넓이는 $(x+${short})(x+${long})$이다. 원래 가로가 더 길어서 가로는 $x+${long}$, 세로는 $x+${short}$이다.`,
              "합과 곱 중 한 조건으로 맞는 두 수를 찾았거나, 인수분해하고 어느 쪽이 가로인지 쓰지 않았다.",
              "상수항의 자연수 약수 쌍에서 합이 일차항의 계수인 쌍을 골라도 된다.",
              "두 상수의 곱 대신 두 상수의 차를 상수항으로 보았다.",
            ),
            "늘어난 부분은 한쪽 변에 붙은 직사각형이다. 그 넓이는 변하지 않은 길이와 늘린 길이의 곱이다.",
            mark(
              tex`넓이의 차에서 $x^2$항을 지우면 $(${newLinear}-${oldLinear})x+(${newConstant}-${oldConstant})=${increase}(x+${unchanged})$이다. 변하지 않은 길이의 $x$의 계수가 $1$이므로 늘린 길이는 $${increase}$이고, 그대로인 변은 $x+${unchanged}$이다.`,
              "넓이 차를 바르게 구했거나 인수분해했으나 그대로인 방향을 설명하지 못했다.",
              "바뀐 넓이도 두 일차식의 곱으로 나타낸 다음 원래 넓이와 공통인 인수를 찾아도 된다.",
              "차의 괄호 안에 있는 길이를 늘어난 변으로 잘못 보았다.",
            ),
            `따라서 ${increasedLabel}를 $${increase}$만큼 늘렸다. 늘린 뒤 가로는 $x+${width}$, 세로는 $x+${height}$이고, 이 두 식의 곱은 주어진 새 넓이와 같다.`,
          ),
        };
      }),
    ),
  ),
  inspect(content) {
    const [oldLinear, oldConstant, newLinear, newConstant] = read(
      content,
      /^\$x\$가 자연수일 때 한 직사각형의 가로와 세로 길이는 각각 \$x\$에 서로 다른 자연수를 더한 길이이고 원래 가로가 세로보다 길다\. 원래 넓이는 \$x\^2\+(\d+)x\+(\d+)\$이다\. 두 방향 중 한쪽 길이만 늘렸더니 넓이가 \$x\^2\+(\d+)x\+(\d+)\$(?:이|가) 되었다\. 어느 쪽 길이를 얼마만큼 늘렸는지 밝히고, 늘린 뒤의 가로와 세로 길이를 각각 구하시오\.$/,
    ).map(Number);
    requireCondition(oldLinear > 2 && newLinear > oldLinear && newLinear < 40);
    const fittingPairs = (linear: number, constant: number) =>
      range(1, linear - 1).flatMap((first) => {
        const second = linear - first;
        return first * second === constant ? [[first, second] as const] : [];
      });
    const [oldWidth, oldHeight] = only(
      fittingPairs(oldLinear, oldConstant).filter(
        ([width, height]) => width > height,
      ),
    );
    const [newWidth, newHeight] = only(
      fittingPairs(newLinear, newConstant).filter(
        ([width, height]) =>
          (width === oldWidth && height > oldHeight) ||
          (height === oldHeight && width > oldWidth),
      ),
    );
    const increasedWidth = newWidth > oldWidth;
    const increase = increasedWidth
      ? newWidth - oldWidth
      : newHeight - oldHeight;
    return {
      answer: answerFor(increasedWidth, increase, newWidth, newHeight),
      methods: [
        [`$(x+${oldHeight})(x+${oldWidth})$`],
        [`=${increase}(x+${increasedWidth ? oldHeight : oldWidth})$`],
      ],
    };
  },
});

export const m3LowerFactorizationApplications = [
  regroupedProducts,
  extendedRectangle,
];
