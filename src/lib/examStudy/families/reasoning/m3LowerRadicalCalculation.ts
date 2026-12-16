import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "근호를 포함한 식의 계산";
const tex = String.raw;
const cores = [2, 3, 5, 7];

function splitRoot(value: number) {
  let coefficient = Math.floor(Math.sqrt(value));
  while (value % coefficient ** 2 !== 0) coefficient--;
  return { coefficient, core: value / coefficient ** 2 };
}

function signedPrompt(first: number, b: number, second: number, d: number) {
  return tex`두 수 $u=\sqrt{${first}}-${b}$, $v=\sqrt{${second}}-${d}$에 대하여 곱 $uv$를 유리수인 항과 근호를 포함한 항의 합 또는 차로 나타내시오. 그 결과를 바탕으로 $\sqrt{(uv)^2}$의 값을 구하고, 이 값이 $uv$와 같은지 이유를 설명하시오. 소수로 어림하지 않는다.`;
}

function signedAnswer(
  rational: number,
  radical: number,
  core: number,
  positive: boolean,
) {
  const radicalTerm = tex`${radical}\sqrt{${core}}`;
  const value = positive
    ? `${rational}-${radicalTerm}`
    : `${radicalTerm}-${rational}`;
  return tex`$uv=${rational}-${radicalTerm}$이고 $\sqrt{(uv)^2}=${value}$이므로 두 값은 ${positive ? "같다" : "다르다"}.`;
}

function readSigned(content: string) {
  const match = /\$u=\\sqrt\{(\d+)\}-(\d+)\$, \$v=\\sqrt\{(\d+)\}-(\d+)\$/.exec(
    content,
  );
  requireCondition(match !== null);
  const [first, b, second, d] = match.slice(1).map(Number);
  requireCondition(
    first > 0 &&
      second > 0 &&
      b > 0 &&
      d > 0 &&
      b ** 2 !== first &&
      d ** 2 !== second &&
      content === signedPrompt(first, b, second, d),
  );
  const left = splitRoot(first);
  const right = splitRoot(second);
  requireCondition(left.core > 1 && right.core === left.core);
  return { first, b, second, d, left, right };
}

const signedRadicalProduct: ReasoningFamily = {
  id: "reasoning-m3-lower-radical-product-principal-root-sign",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "근호식의 곱을 정리한 뒤 제곱근이 같은지 판단하기",
  insight:
    "곱을 유리수와 한 근호항의 차로 정리하고 두 양의 항을 정확히 비교한다. 곱의 부호에 따라 제곱 뒤 취한 양의 제곱근을 결정한다.",
  cases: cores.flatMap((core) =>
    (
      [
        [2, 3],
        [3, 4],
      ] as const
    ).flatMap(([k, l]) =>
      [0, 1].flatMap((firstShift) =>
        [0, 1].map((secondShift) => {
          const first = k ** 2 * core;
          const second = l ** 2 * core;
          const b = Math.floor(Math.sqrt(first)) + firstShift;
          const d = Math.floor(Math.sqrt(second)) + secondShift;
          const rational = k * l * core + b * d;
          const radical = k * d + l * b;
          const rationalSquare = rational ** 2;
          const radicalSquare = radical ** 2 * core;
          const positive = rationalSquare > radicalSquare;
          const answer = signedAnswer(rational, radical, core, positive);
          return {
            parameters: { first, b, second, d },
            branch:
              firstShift !== secondShift
                ? "두 인수의 부호가 다름"
                : firstShift
                  ? "두 인수가 음수임"
                  : "두 인수가 양수임",
            content: signedPrompt(first, b, second, d),
            ...response(
              answer,
              tex`$${first}=${k}^2\times${core}$이고 $${second}=${l}^2\times${core}$이므로 $\sqrt{${first}}=${k}\sqrt{${core}}$, $\sqrt{${second}}=${l}\sqrt{${core}}$이다.`,
              mark(
                tex`분배법칙을 쓰면 $uv=(${k}\sqrt{${core}}-${b})(${l}\sqrt{${core}}-${d})=${k}\times${l}\times${core}+${b}\times${d}-(${k}\times${d}+${l}\times${b})\sqrt{${core}}=${rational}-${radical}\sqrt{${core}}$이다.`,
                "두 근호를 같은 근호로 바르게 정리했거나, 분배법칙으로 유리수인 항과 근호항 중 한 부분을 바르게 구했다.",
                "처음 곱을 전개한 다음 각 항의 근호를 정리해도 된다.",
                "두 음수의 곱을 음수로 쓰거나 서로 다른 종류의 항을 합쳤다.",
              ),
              tex`$${rational}$과 $${radical}\sqrt{${core}}$는 모두 양수이므로 두 수의 제곱으로 대소를 비교할 수 있다.`,
              mark(
                tex`$${rational}^2=${rationalSquare}$이고 $(${radical}\sqrt{${core}})^2=${radicalSquare}$이다. $${rationalSquare}${positive ? ">" : "<"}${radicalSquare}$이므로 곱 $uv$는 ${positive ? "양수" : "음수"}이다. $\sqrt{(uv)^2}=|uv|$이므로 이 경우 값은 ${positive ? tex`$uv=${rational}-${radical}\sqrt{${core}}$` : tex`$-uv=${radical}\sqrt{${core}}-${rational}$`}이다.`,
                "제곱을 비교해 곱의 부호를 바르게 확인했거나, 제곱 뒤 취한 제곱근이 곱의 절댓값임을 밝혔다.",
                "두 인수의 부호를 각각 정확히 비교해서 곱의 부호를 정해도 된다.",
                "곱이 음수일 때에도 근호와 제곱을 바로 없애거나, 계수만 비교했다.",
              ),
              answer,
            ),
          };
        }),
      ),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { first, b, second, d, left, right } = readSigned(content);
    const rational = Math.sqrt(first * second) + b * d;
    requireCondition(Number.isSafeInteger(rational));
    const radical = d * left.coefficient + b * right.coefficient;
    const positive = (first - b ** 2) * (second - d ** 2) > 0;
    return signedAnswer(rational, radical, left.core, positive);
  },
  methodEvidence(content) {
    const { first, b, second, d, left, right } = readSigned(content);
    const rational = Math.sqrt(first * second) + b * d;
    const radical = d * left.coefficient + b * right.coefficient;
    return [
      [tex`=${rational}-${radical}\sqrt{${left.core}}$`],
      [
        tex`${rational}^2=${rational ** 2}`,
        tex`(${radical}\sqrt{${left.core}})^2=${radical ** 2 * left.core}`,
        tex`\sqrt{(uv)^2}=|uv|`,
      ],
    ];
  },
};

function multiplierPrompt(first: number, second: number) {
  return tex`두 분수 $\frac{1}{\sqrt{${first}}}$, $\frac{1}{\sqrt{${second}}}$가 있다. 같은 자연수 $n$을 골라, 각 분수의 분자와 분모에 $\sqrt{n}$을 한 번씩 곱한다. 이때 두 분모가 모두 자연수가 되게 할 수 있는지 판단하시오. 가능하면 가장 작은 $n$과 그때의 두 분수를 나타내고, 불가능하면 그 이유를 설명하시오.`;
}

function multiplierAnswer(
  n: number | undefined,
  first: number,
  second: number,
) {
  if (n === undefined) return "두 분모를 모두 자연수로 만드는 자연수는 없다.";
  return tex`가장 작은 값은 $n=${n}$이다. 이때 두 분수는 차례로 $\frac{\sqrt{${n}}}{${first}}$, $\frac{\sqrt{${n}}}{${second}}$이다.`;
}

function readMultipliers(content: string) {
  const match =
    /두 분수 \$\\frac\{1\}\{\\sqrt\{(\d+)\}\}\$, \$\\frac\{1\}\{\\sqrt\{(\d+)\}\}\$/.exec(
      content,
    );
  requireCondition(match !== null);
  const [first, second] = match.slice(1).map(Number);
  requireCondition(
    first > 0 &&
      second > 0 &&
      first !== second &&
      content === multiplierPrompt(first, second),
  );
  const left = splitRoot(first);
  const right = splitRoot(second);
  requireCondition(cores.includes(left.core) && cores.includes(right.core));
  return { first, second, left, right };
}

const commonRationalizingFactor: ReasoningFamily = {
  id: "reasoning-m3-lower-radical-common-rationalizing-factor",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "한 근호를 곱해 두 분모를 함께 유리화할 수 있는지 판단하기",
  insight:
    "같은 양수를 두 분모에 곱해도 분모 사이의 몫은 유지된다. 그 몫의 무리수 여부로 가능성을 판단하고 가능한 경우 최소 인수를 찾는다.",
  cases: cores.flatMap((p, index) =>
    (
      [
        [2, 3],
        [3, 2],
        [2, 4],
        [4, 3],
      ] as const
    ).flatMap(([k, l]) =>
      [p, cores[(index + 1) % cores.length]].map((q) => {
        const first = k ** 2 * p;
        const second = l ** 2 * q;
        const possible = p === q;
        const answer = multiplierAnswer(possible ? p : undefined, k * p, l * q);
        return {
          parameters: { first, second },
          branch: possible
            ? "두 분모 모두 유리화 가능"
            : "두 분모를 함께 유리화할 수 없음",
          content: multiplierPrompt(first, second),
          ...response(
            answer,
            tex`두 분모는 처음에 $\sqrt{${first}}=${k}\sqrt{${p}}$, $\sqrt{${second}}=${l}\sqrt{${q}}$이다.`,
            mark(
              tex`양수 $\sqrt n$을 두 분모에 똑같이 곱하므로 앞 분모를 뒤 분모로 나눈 몫은 그대로이다. 두 분모가 모두 자연수가 된다면 그 몫은 반드시 유리수이다. 처음 두 분모의 몫은 ${possible ? tex`$\frac{${k}\sqrt{${p}}}{${l}\sqrt{${p}}}=\frac{${k}}{${l}}$` : tex`$\frac{${k}\sqrt{${p}}}{${l}\sqrt{${q}}}=\frac{${k}\sqrt{${p * q}}}{${l * q}}$`}이다.`,
              "두 분모를 각각 간단히 했거나 공통 인수를 곱해도 분모 사이의 몫이 변하지 않음을 밝혔다.",
              "변형한 분모를 각각 적고 분모끼리 나누어 공통 인수를 지워도 된다.",
              "분모에 같은 근호를 곱하면 분모 사이의 몫도 바뀐다고 판단했다.",
            ),
            possible
              ? tex`두 분모에 $\sqrt n$을 곱하면 차례로 $${k}\sqrt{${p}n}$, $${l}\sqrt{${p}n}$이다. $n=${p}$이면 $\sqrt{${p}n}=\sqrt{${p ** 2}}=${p}$이므로 두 분모는 각각 $${k * p}$, $${l * p}$이다.`
              : tex`$${p * q}=${p}\times${q}$는 서로 다른 두 소수의 곱이므로 제곱수가 아니다.`,
            mark(
              possible
                ? tex`$\sqrt{${p}n}$이 유리수가 되려면 자연수 $${p}n$이 제곱수여야 한다. 소수 $${p}$는 제곱수에서 짝수 번 곱해져야 하므로 $n$에 $${p}$가 적어도 한 번 들어 있어야 한다. 따라서 $n$은 $${p}$ 이상이며, 실제로 되는 $n=${p}$가 가장 작다.`
                : tex`$\sqrt{${p * q}}$는 무리수이다. 거기에 영이 아닌 유리수 $\frac{${k}}{${l * q}}$를 곱한 수도 무리수이다. 그 곱이 유리수라면 다시 그 유리수 계수로 나누어 $\sqrt{${p * q}}$가 유리수가 되기 때문이다. 따라서 분모의 몫이 유리수여야 한다는 필요조건을 만족할 수 없다.`,
              possible
                ? "실제로 가능한 자연수 하나를 확인했거나 더 작은 자연수에 대해 제곱수 조건을 설명했다."
                : "몫에 남은 근호가 무리수임을 근거와 함께 밝혔다.",
              possible
                ? "가능한 값보다 작은 자연수를 하나씩 대입해 분모가 자연수가 되지 않음을 확인해도 된다."
                : "서로 다른 두 소수의 지수가 두 분모에서 동시에 짝수가 될 수 없음을 보여도 된다.",
              possible
                ? "유리화가 가능한 예를 들고 그보다 작은 값이 불가능한 까닭을 빠뜨렸다."
                : "각 분모를 다른 수로 유리화한 뒤 같은 인수로도 가능하다고 판단했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { first, second, left, right } = readMultipliers(content);
    // With different cores their quotient is irrational. For equal cores,
    // testing through that core suffices because it is already a witness.
    const n =
      left.core === right.core
        ? range(1, left.core).find(
            (value) =>
              Number.isInteger(Math.sqrt(first * value)) &&
              Number.isInteger(Math.sqrt(second * value)),
          )
        : undefined;
    return multiplierAnswer(
      n,
      n ? Math.sqrt(first * n) : 0,
      n ? Math.sqrt(second * n) : 0,
    );
  },
  methodEvidence(content) {
    const { left, right } = readMultipliers(content);
    const possible = left.core === right.core;
    return [
      [
        "그 몫은 반드시 유리수",
        possible
          ? tex`=\frac{${left.coefficient}}{${right.coefficient}}$`
          : tex`=\frac{${left.coefficient}\sqrt{${left.core * right.core}}}{${right.coefficient * right.core}}$`,
      ],
      possible
        ? [tex`$n=${left.core}$`, "가장 작다"]
        : [tex`$\sqrt{${left.core * right.core}}$는 무리수`, "필요조건"],
    ];
  },
};

export const m3LowerRadicalCalculation = [
  signedRadicalProduct,
  commonRationalizingFactor,
];
