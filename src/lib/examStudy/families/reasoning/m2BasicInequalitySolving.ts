import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "일차부등식의 풀이";
const tex = String.raw;
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);

function translationAnswer(addend: number, line: string) {
  return `양변에 더할 수는 $${addend}$이다. 다음 줄은 $${line}$이다.`;
}

function readTranslation(content: string) {
  const [coefficient, offset, symbol, limit] = read(
    content,
    /^부등식 \$(\d+)x([+-]\d+)(\\le |\\gt )(-?\d+)\$에서 왼쪽의 상수항을 없애려고 한다\. 양변에 더할 수를 쓰고, 더한 뒤의 부등식을 나타내시오\. 부등호의 방향을 어떻게 정했는지 설명하시오\.$/,
  );
  const a = Number(coefficient);
  const b = Number(offset);
  const c = Number(limit);
  const addend = only(range(-9, 9).filter((n) => b + n === 0));
  requireCondition(a > 0 && b !== 0 && c - b > 0);
  return { addend, right: c, line: `${a}x${symbol}${c + addend}` };
}

const translation: ReasoningFamily = {
  id: "reasoning-m2-basic-inequality-translate-both-sides",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "상수항을 없애도록 양변에 더할 수",
  insight:
    "상수항의 덧셈에 대한 역을 찾아 양변에 더한다. 양변의 차가 그대로이므로 부등호와 등호의 유무가 유지됨을 설명한다.",
  cases: range(2, 9).flatMap((a) =>
    [-1, 1].flatMap((sign) =>
      [false, true].map((inclusive) => {
        const b = sign * (2 + (a % 4));
        const addend = -b;
        const c = b + a + 2;
        const symbol = inclusive ? tex`\le ` : tex`\gt `;
        const line = `${a}x${symbol}${c + addend}`;
        const cancel = `${b}+(${addend})=0`;
        return {
          parameters: { a, b, c, inclusive },
          branch: `${b > 0 ? "양의" : "음의"} 상수항 상쇄`,
          content: tex`부등식 $${a}x${signed(b)}${symbol}${c}$에서 왼쪽의 상수항을 없애려고 한다. 양변에 더할 수를 쓰고, 더한 뒤의 부등식을 나타내시오. 부등호의 방향을 어떻게 정했는지 설명하시오.`,
          ...response(
            translationAnswer(addend, line),
            tex`왼쪽의 상수항은 $${b}$이다. 이 항을 없애려면 더해서 $0$이 되는 수를 찾아야 한다.`,
            mark(
              tex`$${cancel}$이므로 더할 수는 $${addend}$이다. 양변에 이 수를 똑같이 더한다.`,
              "상수항과 더해 영이 되는 수를 바르게 적었다.",
              "양변에서 주어진 상수항을 빼는 것으로 설명해도 된다.",
              "상수항과 같은 부호의 수를 더하거나 왼쪽에만 더했다.",
            ),
            tex`양쪽에 같은 수를 더하면 오른쪽에서 왼쪽을 뺀 차가 그대로이다. 따라서 대소 관계와 양변이 같은 경우가 모두 그대로이다.`,
            mark(
              tex`왼쪽은 $${a}x+(${b})+(${addend})=${a}x$이고, 오른쪽은 $${c}+(${addend})=${c + addend}$이다. 양변의 차가 바뀌지 않으므로 부등호 $${symbol.trim()}$를 유지한다.`,
              "오른쪽의 합을 계산하거나 같은 수를 더하면 대소 관계가 유지됨을 설명했다.",
              "양변을 수직선에서 같은 방향으로 같은 거리만큼 옮긴다고 설명해도 된다.",
              "더하는 수가 음수라서 부등호를 뒤집었다.",
            ),
            translationAnswer(addend, line),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { addend, line } = readTranslation(content);
    return translationAnswer(addend, line);
  },
  methodEvidence(content) {
    const { addend, right } = readTranslation(content);
    return [
      [`${-addend}+(${addend})=0`],
      [`${right}+(${addend})=${right + addend}`],
    ];
  },
};

function endpointAnswer(value: number) {
  return `첫째 부등식만 참이 되는 값은 $x=${value}$이다.`;
}

function readEndpoint(content: string) {
  const [a, b, weak, c, secondA, secondB, strict, secondC] = read(
    content,
    /^두 부등식은 \$(\d+)x([+-]\d+)(\\le |\\ge )(-?\d+)\$, \$(\d+)x([+-]\d+)(\\lt |\\gt )(-?\d+)\$이다\. 첫째 부등식은 참이고 둘째 부등식은 거짓이 되는 \$x\$의 값을 구하시오\. 등호가 있는 부등호와 없는 부등호의 차이를 이용하여 그 값만 가능한 까닭을 설명하시오\.$/,
  );
  requireCondition(
    Number(a) > 0 &&
      a === secondA &&
      b === secondB &&
      c === secondC &&
      ((weak === tex`\le ` && strict === tex`\lt `) ||
        (weak === tex`\ge ` && strict === tex`\gt `)),
  );
  const matches = range(-20, 20).filter((x) => {
    const left = Number(a) * x + Number(b);
    const right = Number(c);
    return weak === tex`\le `
      ? left <= right && !(left < right)
      : left >= right && !(left > right);
  });
  return { a: Number(a), b: Number(b), c: Number(c), value: only(matches) };
}

const endpoint: ReasoningFamily = {
  id: "reasoning-m2-basic-inequality-endpoint-inclusion",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "등호가 있을 때만 해가 되는 값",
  insight:
    "같은 두 식을 같은 방향으로 비교할 때 등호를 포함하는지에 따라 판정이 달라지는 유일한 경우를 찾아, 그 값을 원래 부등식에서 확인한다.",
  cases: range(2, 5).flatMap((a) =>
    [-3, -1, 2, 4].flatMap((value) =>
      [false, true].map((greater) => {
        const b = ((a + value + 6) % 5) + 1;
        const c = a * value + b;
        const weak = greater ? tex`\ge` : tex`\le`;
        const strict = greater ? tex`\gt` : tex`\lt`;
        const relation = greater ? "크면" : "작으면";
        return {
          parameters: { a, b, value, greater },
          branch: greater ? "이상과 초과의 경계" : "이하와 미만의 경계",
          content: tex`두 부등식은 $${a}x+${b}${weak} ${c}$, $${a}x+${b}${strict} ${c}$이다. 첫째 부등식은 참이고 둘째 부등식은 거짓이 되는 $x$의 값을 구하시오. 등호가 있는 부등호와 없는 부등호의 차이를 이용하여 그 값만 가능한 까닭을 설명하시오.`,
          ...response(
            endpointAnswer(value),
            tex`두 부등식에서 왼쪽은 $${a}x+${b}$이고 오른쪽은 $${c}$이다. 왼쪽이 오른쪽보다 ${relation} 두 부등식이 모두 참이고, 반대이면 둘 다 거짓이다.`,
            mark(
              tex`양변이 같으면 등호를 포함하는 $${weak}$만 성립한다. 따라서 첫째 부등식만 참이 되려면 $${a}x+${b}=${c}$이어야 한다.`,
              "첫째 부등식에만 등호가 포함됨을 설명했다.",
              "작은 경우, 같은 경우, 큰 경우로 나누어 두 부등식의 참과 거짓을 적어도 된다.",
              "양변이 같을 때 두 부등식이 모두 참이라고 했다.",
            ),
            tex`양변에서 상수항 $${b}$만큼 빼면 $${a}x=${c}-${b}=${c - b}$이다. 미지수의 계수는 $${a}$이다. 이 수로 양변을 나누면 $x=${value}$ 하나만 얻는다.`,
            mark(
              tex`구한 값을 원래 식에 대입하면 $${a}\times(${value})+${b}=${c}$이다. 첫째의 비교 $${c}${weak} ${c}$에는 등호가 포함되어 참이다. 둘째의 비교 $${c}${strict} ${c}$에는 등호가 없어 거짓이다.`,
              "경계값을 구하는 중간식을 쓰거나 대입하여 양변이 같음을 확인했다.",
              "등식의 양변에 같은 수를 빼고 같은 양수로 나눈 과정을 한 줄로 정리해도 된다.",
              "경계값을 구한 뒤 두 부등식에 모두 들어간다고 했다.",
            ),
            endpointAnswer(value),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    return endpointAnswer(readEndpoint(content).value);
  },
  methodEvidence(content) {
    const { a, b, c, value } = readEndpoint(content);
    return [[`${a}x+${b}=${c}`], [tex`${a}\times(${value})+${b}=${c}`]];
  },
};

export const m2BasicInequalitySolving = [translation, endpoint];
