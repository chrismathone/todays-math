import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { coefficient, factor, signed } from "./m2Depth/shared";
import type { ReasoningFamily } from "./types";

const section = "여러 가지 연립방정식의 풀이";
const tex = String.raw;

function repairAnswer(
  p: number,
  q: number,
  first: number,
  x: number,
  y: number,
) {
  return `고친 식은 $${-p}x+${p * q}+y=${first}$이고, 해는 $(x,y)=(${x},${y})$이다.`;
}

function readRepair(content: string) {
  const [p, q, first, sum, shownP, shownTerm, shownFirst] = read(
    content,
    /^연립방정식의 첫째 식은 \$-(\d+)\(x-(\d+)\)\+y=(-?\d+)\$이고, 둘째 식은 \$x\+y=(-?\d+)\$이다\. 민지는 첫째 식의 괄호를 풀어 \$-(\d+)x-(\d+)\+y=(-?\d+)\$라고 썼다\. 부호를 잘못 쓴 항을 찾아 고치고, 그 이유를 설명하시오\. 고친 식을 이용해 가감법으로 연립방정식의 해를 구하시오\.$/,
  ).map(Number);
  requireCondition(
    p > 1 &&
      q > 0 &&
      shownP === p &&
      shownTerm === p * q &&
      shownFirst === first,
  );
  // Substitute y = sum - x from the original second equation.
  const x = (sum + p * q - first) / (p + 1);
  const y = sum - x;
  requireCondition(Number.isInteger(2 * x) && -p * (x - q) + y === first);
  return { p, q, first, sum, x, y };
}

const distributionSign: ReasoningFamily = {
  id: "reasoning-m2-basic-system-distribution-sign-repair",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "음수의 분배 오류를 고치고 가감법으로 풀기",
  insight:
    "괄호 안의 음수에도 괄호 밖의 음수를 곱해 상수항의 부호를 고친다. 두 식의 같은 y항을 빼고 처음 식에 대입해 해를 확인한다.",
  cases: range(0, 15).flatMap((i) =>
    [false, true].map((negative) => {
      const p = i % 2 === 0 ? 2 : 3;
      const q = 2 + (i % 4);
      const x = (negative ? -1 : 1) * (2 + (i % 7) + (p === 3 ? 0.5 : 0));
      const y = (negative ? 1 : -1) * (i + 3 + (p === 3 ? 0.5 : 0));
      const first = -p * (x - q) + y;
      const sum = x + y;
      const expanded = `-${p}x+${p * q}+y=${first}`;
      const collected = first - p * q;
      const difference = sum - collected;
      const answer = repairAnswer(p, q, first, x, y);
      return {
        parameters: { p, q, first, sum },
        branch: negative ? "x의 값이 음수" : "x의 값이 양수",
        content: `연립방정식의 첫째 식은 $-${p}(x-${q})+y=${first}$이고, 둘째 식은 $x+y=${sum}$이다. 민지는 첫째 식의 괄호를 풀어 $-${p}x-${p * q}+y=${first}$라고 썼다. 부호를 잘못 쓴 항을 찾아 고치고, 그 이유를 설명하시오. 고친 식을 이용해 가감법으로 연립방정식의 해를 구하시오.`,
        ...response(
          answer,
          mark(
            tex`분배법칙에 따라 괄호 안의 두 항에 각각 괄호 밖의 음수를 곱한다. $(-${p})\times(-${q})=${p * q}$이므로 민지가 상수항에 쓴 값의 부호를 바꾸어야 한다. 따라서 첫째 식은 $${expanded}$이다.`,
            "잘못된 상수항을 찾아 바른 부호를 쓰거나, 두 음수를 곱하는 식을 바르게 적었다.",
            "음수를 곱한 두 항을 모두 전개해 고친 식을 구해도 된다.",
            "괄호 밖의 음수를 상수항에 곱하지 않거나 곱의 부호를 음수로 썼다.",
          ),
          `고친 첫째 식의 양변에서 $${p * q}$를 빼면 $-${p}x+y=${collected}$이다. 둘째 식과 이 식에서 $y$의 계수가 같으므로 둘째 식에서 정리한 첫째 식을 빼면 $y$가 사라진다.`,
          mark(
            `$x-(-${p}x)=${p + 1}x$이므로 $${p + 1}x=${sum}-${factor(collected)}=${difference}$이다. 양변을 $x$의 계수로 나누면 $x=${x}$이고, $x+y=${sum}$에 대입하면 $y=${sum}-${factor(x)}=${y}$이다.`,
            "두 식을 빼서 얻는 미지수 하나의 방정식을 세우거나, 가감으로 미지수 하나의 값을 바르게 구했다.",
            "정리한 첫째 식에서 둘째 식을 빼어도 된다.",
            "두 식을 빼면서 한쪽 변만 빼거나 음수인 항의 부호를 바꾸지 않았다.",
          ),
          `원래 첫째 식의 좌변은 $-${p}(${factor(x)}-${q})${signed(y)}=${first}$이고, 둘째 식의 좌변은 $${x}${signed(y)}=${sum}$이므로 두 식을 모두 만족한다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { p, q, first, x, y } = readRepair(content);
    return repairAnswer(p, q, first, x, y);
  },
  methodEvidence(content) {
    const { p, q, first, x } = readRepair(content);
    return [[`-${p}x+${p * q}+y=${first}`], [`${p + 1}x=`, `x=${x}`]];
  },
};

function substitutionForm(a: number, b: number, k: number, total: number) {
  requireCondition((a === 1 && b < -1) || (b === 1 && a < -1));
  const isolateX = a === 1;
  const target = isolateX ? "x" : "y";
  const other = isolateX ? "y" : "x";
  const slope = isolateX ? -b : -a;
  const weight = isolateX ? 2 : 3;
  const otherWeight = isolateX ? 3 : 2;
  const inPlace = `${slope}${other}${signed(k)}`;
  const isolated = `${target}=${inPlace}`;
  const replaced = isolateX
    ? `2(${inPlace})+3y=${total}`
    : `2x+3(${inPlace})=${total}`;
  const reduced = `${weight * slope + otherWeight}${other}=${total - weight * k}`;
  return {
    target,
    other,
    slope,
    weight,
    otherWeight,
    isolated,
    replaced,
    reduced,
  };
}

function substitutionAnswer(
  isolated: string,
  reduced: string,
  x: number,
  y: number,
) {
  return `대입에 쓸 식은 $${isolated}$이고, 둘째 식에 대입하여 정리한 식은 $${reduced}$이다. 해는 $(x,y)=(${x},${y})$이다.`;
}

function readSubstitution(content: string) {
  const [leftX, leftY, rightX, rightY, k, total] = read(
    content,
    /^연립방정식의 첫째 식은 \$(\d+)x\+(\d+)y=(\d+)x\+(\d+)y([+-]\d+)\$이고, 둘째 식은 \$2x\+3y=(-?\d+)\$이다\. 첫째 식에서 미지수 항을 왼쪽으로 모았을 때 계수가 \$1\$이 되는 미지수를 찾아 나머지 미지수에 대한 식으로 나타내시오\. 이 식을 둘째 식에 대입하고 정리하여 나오는 일차방정식과 연립방정식의 해를 구하시오\.$/,
  ).map(Number);
  const a = leftX - rightX;
  const b = leftY - rightY;
  const form = substitutionForm(a, b, k, total);
  const x = (3 * k - b * total) / (3 * a - 2 * b);
  const y = (a * total - 2 * k) / (3 * a - 2 * b);
  requireCondition(Number.isInteger(x) && Number.isInteger(y));
  return { ...form, x, y };
}

const collectForSubstitution: ReasoningFamily = {
  id: "reasoning-m2-basic-system-isolate-after-collecting",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "양변의 미지수 항을 모아 대입할 식 찾기",
  insight:
    "양변의 동류항을 모은 뒤 계수가 $1$인 미지수를 찾는다. 그 미지수를 다른 문자로 표시해 둘째 식에 식 전체를 대입한다.",
  cases: range(0, 15).flatMap((i) =>
    [false, true].map((isolateY) => {
      const leftX = 2 + (i % 3);
      const leftY = 2 + (i % 4);
      const m = 2 + (i % 2);
      const a = isolateY ? -m : 1;
      const b = isolateY ? 1 : -m;
      const rightX = leftX - a;
      const rightY = leftY - b;
      const k = (i % 4 < 2 ? 1 : -1) * (i + 1);
      const otherValue = k > 0 ? 1 + (i % 3) : -(1 + (i % 3));
      const targetValue = m * otherValue + k;
      const x = isolateY ? otherValue : targetValue;
      const y = isolateY ? targetValue : otherValue;
      const total = 2 * x + 3 * y;
      const first = `${leftX}x+${leftY}y=${rightX}x+${rightY}y${signed(k)}`;
      const collected = `${coefficient(a)}x${b > 0 ? "+" : ""}${coefficient(b)}y=${k}`;
      const {
        target,
        other,
        slope,
        weight,
        otherWeight,
        isolated,
        replaced,
        reduced,
      } = substitutionForm(a, b, k, total);
      const answer = substitutionAnswer(isolated, reduced, x, y);
      return {
        parameters: { leftX, leftY, rightX, rightY, k, total },
        branch: isolateY ? "y의 계수가 남음" : "x의 계수가 남음",
        content: `연립방정식의 첫째 식은 $${first}$이고, 둘째 식은 $2x+3y=${total}$이다. 첫째 식에서 미지수 항을 왼쪽으로 모았을 때 계수가 $1$이 되는 미지수를 찾아 나머지 미지수에 대한 식으로 나타내시오. 이 식을 둘째 식에 대입하고 정리하여 나오는 일차방정식과 연립방정식의 해를 구하시오.`,
        ...response(
          answer,
          `첫째 식의 양변에서 $${rightX}x$와 $${rightY}y$를 각각 빼면 $(${leftX}-${rightX})x+(${leftY}-${rightY})y=${k}$이므로 $${collected}$이다.`,
          mark(
            `정리한 식에서 $${target}$의 계수가 $1$이므로 양변에 $${slope}${other}$를 더하면 $${isolated}$가 된다. 이 식으로 $${target}$를 바꾸어 넣으면 다른 미지수만 남는다.`,
            "양변의 동류항을 바르게 정리하거나 계수가 $1$로 남는 미지수를 바르게 골랐다.",
            "양변에서 같은 항을 빼고 더하는 대신 이항으로 정리해도 된다.",
            "동류항을 옮길 때 부호를 유지하거나 계수가 $1$이 되는 문자를 바꾸어 골랐다.",
          ),
          `둘째 식에서 $${target}$ 자리에 식 전체를 넣으면 $${replaced}$이다. 분배법칙을 적용하면 $${weight * slope}${other}+${otherWeight}${other}${signed(weight * k)}=${total}$이다.`,
          mark(
            tex`동류항을 모으고 상수항을 오른쪽으로 옮기면 우변은 $${total}-${factor(weight * k)}=${total - weight * k}$이다. 따라서 $${reduced}$이다. 양변을 $${other}$의 계수로 나누면 $${other}=${otherValue}$이며, 이를 $${isolated}$에 넣어 $${target}=${slope}\times${factor(otherValue)}${signed(k)}=${targetValue}$를 얻는다.`,
            "둘째 식에 식 전체를 괄호로 넣거나, 대입 후 미지수 하나의 일차방정식으로 바르게 정리했다.",
            "대입한 식에서 상수항을 먼저 이항한 뒤 동류항을 모아도 된다.",
            "대입한 식의 상수항에 계수를 곱하지 않았다.",
          ),
          tex`원래 첫째 식에 대입하면 좌변과 우변이 각각 $${leftX}\times${factor(x)}+${leftY}\times${factor(y)}=${leftX * x + leftY * y}$, $${rightX}\times${factor(x)}+${rightY}\times${factor(y)}${signed(k)}=${leftX * x + leftY * y}$이다. 둘째 식에서도 $2\times${factor(x)}+3\times${factor(y)}=${total}$이므로 두 식을 만족한다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { isolated, reduced, x, y } = readSubstitution(content);
    return substitutionAnswer(isolated, reduced, x, y);
  },
  methodEvidence(content) {
    const { isolated, reduced } = readSubstitution(content);
    return [[isolated], [reduced]];
  },
};

export const m2BasicVariedSystems = [distributionSign, collectForSubstitution];
