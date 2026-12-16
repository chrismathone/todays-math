import { divisors } from "@/lib/elementary/math";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "소수와 거듭제곱";
const tex = String.raw;

function primePrompt(n: number) {
  return tex`$2$ 이상인 자연수 $n$으로 두 수 가와 나를 만들었다. 가는 $n\times(n+2)+1$이고 나는 $n\times(n+2)-1$이다. 두 수가 모두 $n$으로도, $n+2$로도 나누어떨어지지 않으므로 모두 소수라는 주장이 있다. 가가 모든 $n$에서 합성수인 이유를 설명하고, $n=${n}$일 때 나가 소수인지 합성수인지 약수를 근거로 판정하시오.`;
}

function primeAnswer(isPrime: boolean) {
  return `가는 항상 합성수이고, 주어진 경우에 나는 ${isPrime ? "소수" : "합성수"}이다.`;
}

function readPrime(content: string) {
  const match = /\$n=(\d+)\$일 때 나가/.exec(content);
  const n = Number(match?.[1]);
  requireCondition(n >= 2 && n <= 33 && content === primePrompt(n));
  return n;
}

function trialFactors(value: number) {
  return range(2, Math.floor(Math.sqrt(value)));
}

const diagnosePrimeClaim: ReasoningFamily = {
  id: "reasoning-m1-lower-prime-neighboring-product-claim",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "곱의 앞뒤 수를 약수로 판정하기",
  insight:
    "곱에 $1$을 더한 수를 다시 묶어, 처음 곱에 없던 약수를 찾고 소수 판정에 필요한 범위를 확인한다.",
  cases: range(2, 33).map((n) => {
    const value = n * (n + 2) - 1;
    const factors = trialFactors(value);
    const divisor = factors.find((d) => value % d === 0);
    const isPrime = divisor === undefined;
    const upper = factors.at(-1)!;
    const answer = primeAnswer(isPrime);
    return {
      parameters: { n },
      branch: isPrime ? "나는 소수인 경우" : "나는 합성수인 경우",
      content: primePrompt(n),
      ...response(
        answer,
        tex`두 수는 모두 $n$과 $n+2$의 공통된 배수에서 $1$만큼 떨어져 있다. $n$과 $n+2$는 모두 $1$보다 크므로, 그 사실에서 알 수 있는 것은 두 수가 이 두 자연수로 나누어떨어지지 않는다는 점이다.`,
        mark(
          tex`가에서 $n$을 $n+2$번 더한 뒤 $1$을 더하면, $n$을 $n+1$번 더한 것과 마지막의 $n+1$로 나눌 수 있다. 따라서 $n\times(n+2)+1=n\times(n+1)+(n+1)=(n+1)\times(n+1)$이다. $n+1$은 $1$과 가 사이에 있는 약수이므로 가는 항상 합성수이다.`,
          tex`가를 $(n+1)^2$로 나타냈거나, 가의 약수 $n+1$을 찾았다.`,
          "한 변에 칸이 하나 더 많은 정사각형에서 가로 한 줄과 세로 한 줄을 비교하는 설명도 인정한다.",
          "처음 곱에 나온 두 수만 약수 후보라고 보았다.",
        ),
        tex`$n=${n}$일 때 나는 $${n}\times${n + 2}-1=${value}$이다.`,
        mark(
          isPrime
            ? tex`$${upper + 1}^2=${(upper + 1) ** 2}>${value}$이다. 나를 둘 다 $1$보다 큰 두 자연수의 곱으로 나타내려면 둘 중 작은 쪽은 $${upper}$ 이하여야 한다. $${value}$를 $2$부터 $${upper}$까지 차례로 나눈 나머지는 $${factors.map((d) => value % d).join(", ")}$이다. 나머지가 모두 영이 아니므로 $1$과 자기 자신 이외의 약수가 없다.`
            : tex`$${value}=${divisor}\times${value / divisor}$이고 두 인수는 모두 $1$보다 크다. 따라서 $${divisor}$는 $1$과 자기 자신 이외의 약수이다.`,
          isPrime
            ? "확인할 약수의 상한을 바르게 구했거나 이 범위의 모든 나눗셈을 확인했으나 둘을 연결하지 않았다."
            : "나의 값을 바르게 구했으나 그 수의 약수를 제시하지 않았다.",
          isPrime
            ? "합성수라면 작은 소수 약수가 있어야 한다는 점을 설명하고 해당 소수만 확인해도 된다."
            : "두 인수의 곱을 쓰는 대신 나누어떨어지는 계산을 써도 된다.",
          "두 수가 주어진 두 자연수의 배수가 아니라는 이유만으로 나도 소수라고 판단했다.",
        ),
        `다른 약수가 있는지까지 확인해야 소수인지 판단할 수 있다. ${answer}`,
      ),
    };
  }),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const n = readPrime(content);
    const product = n * (n + 2);
    requireCondition(divisors(product + 1).length > 2);
    return primeAnswer(divisors(product - 1).length === 2);
  },
  methodEvidence(content) {
    const n = readPrime(content);
    const value = n * (n + 2) - 1;
    const factors = trialFactors(value);
    const divisor = factors.find((d) => value % d === 0);
    const upper = factors.at(-1)!;
    return [
      [tex`=(n+1)\times(n+1)`, "$n+1$은"],
      divisor === undefined
        ? [
            tex`$${upper + 1}^2=${(upper + 1) ** 2}>${value}$`,
            "나머지가 모두 영이 아니므로",
          ]
        : [tex`$${value}=${divisor}\times${value / divisor}$`],
    ];
  },
};

function colorPrompt(warm: number, cool: number, length: number) {
  return tex`서로 다른 따뜻한 색이 $${warm}$가지, 서로 다른 차가운 색이 $${cool}$가지 있다. 두 종류에 함께 들어 있는 색은 없다. 한 줄로 놓인 칸을 왼쪽부터 한 칸에 한 색씩 칠하며, 색을 여러 번 써도 된다. 가는 칸마다 두 종류의 색 중 어느 색이나 고른다. 나는 한 줄 전체를 따뜻한 색으로만 칠하거나 차가운 색으로만 칠한다. 색의 순서가 다르면 서로 다른 결과이다. 칸이 $${length}$개일 때 가와 나의 결과 수를 각각 거듭제곱을 써서 나타내고 어느 쪽이 더 많은지 설명하시오. 칸이 한 개 이상일 때 두 결과 수가 같아지는 칸의 수도 모두 구하시오.`;
}

function colorAnswer(warm: number, cool: number, length: number) {
  return tex`$${length}$칸일 때 가는 $${warm + cool}^{${length}}$가지이고 나는 $${warm}^{${length}}+${cool}^{${length}}$가지이므로 가가 더 많다. 두 결과 수는 칸이 한 개일 때만 같다.`;
}

function readColors(content: string) {
  const [warm, cool, length] = [
    ...content.matchAll(/\$(\d+)\$(?:가지|개일 때)/g),
  ].map(([, value]) => Number(value));
  requireCondition(
    warm >= 2 &&
      warm <= 5 &&
      cool >= 2 &&
      cool <= 5 &&
      length >= 2 &&
      length <= 5 &&
      content === colorPrompt(warm, cool, length),
  );
  return { warm, cool, length };
}

const compareColoringRules: ReasoningFamily = {
  id: "reasoning-m1-lower-powers-colors-per-position-or-row",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "칸마다 고를 때와 한 줄을 한 종류로 칠할 때 비교하기",
  insight:
    "선택할 수 있는 색의 수를 밑으로, 독립적으로 고르는 칸의 수를 지수로 읽는다. 색의 종류를 섞어 칠하는 줄이 생기는지를 비교한다.",
  cases: (
    [
      [2, 2],
      [2, 3],
      [3, 2],
      [2, 4],
      [4, 2],
      [3, 3],
      [3, 4],
      [4, 5],
    ] as const
  ).flatMap(([warm, cool]) =>
    range(2, 5).map((length) => {
      const all = warm + cool;
      const answer = colorAnswer(warm, cool, length);
      return {
        parameters: { warm, cool, length },
        branch:
          warm === cool ? "두 종류의 색 수가 같음" : "두 종류의 색 수가 다름",
        content: colorPrompt(warm, cool, length),
        ...response(
          answer,
          tex`같은 색을 여러 칸에 쓸 수 있으므로 한 칸에 색을 골라도 다음 칸에서 고를 수 있는 색은 줄어들지 않는다.`,
          mark(
            tex`가는 한 칸마다 $${warm}+${cool}=${all}$가지의 색을 고를 수 있다. $${length}$칸에서 똑같이 $${all}$가지씩 고르므로 결과는 $${all}^{${length}}$가지이다. 나는 따뜻한 색만 쓰면 $${warm}^{${length}}$가지, 차가운 색만 쓰면 $${cool}^{${length}}$가지이다. 두 종류에 함께 들어 있는 색이 없어서 같은 결과를 두 번 세지 않으므로 나의 결과는 $${warm}^{${length}}+${cool}^{${length}}$가지이다.`,
            "두 규칙 중 한쪽의 결과 수를 해당하는 거듭제곱으로 바르게 나타냈다.",
            "각 칸에서 고를 수 있는 색의 수를 반복 곱셈으로 나타내고 거듭제곱으로 바꾸어도 된다.",
            "나도 매 칸에서 두 종류를 섞을 수 있다고 보고 밑을 두 종류 색 수의 합으로 놓았다.",
          ),
          tex`나의 규칙으로 칠한 줄은 가의 규칙도 모두 만족한다.`,
          mark(
            tex`칸이 두 개 이상이면 첫 칸에 따뜻한 색을 쓰고 나머지 칸에 차가운 색을 쓴 줄을 만들 수 있다. 이 줄은 가에서만 가능하므로 두 칸 이상에서는 가의 결과가 반드시 더 많다. 한 칸에서는 두 종류를 함께 쓰는 줄이 생기지 않으므로 가와 나 모두 $${warm}+${cool}=${all}$가지이다.`,
            "가에만 가능한 줄을 하나 설명했거나, 한 칸일 때 두 규칙의 결과 수가 정확히 같음을 보였다.",
            "차가운 색과 따뜻한 색의 배치를 바꾸어 가에서만 가능한 줄을 보여도 된다.",
            "두 칸 이상에서도 한 종류만 쓴 줄이 가와 나의 모든 결과라고 생각했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { warm, cool, length } = readColors(content);
    // In positional encoding, the symbols on the left and right of the
    // color boundary represent the two disjoint palettes.
    const countRows = (size: number) => {
      const base = warm + cool;
      let onePalette = 0;
      for (let code = 0; code < base ** size; code++) {
        let rest = code;
        const firstPalette = rest % base < warm;
        let position = 1;
        for (; position < size; position++) {
          rest = Math.floor(rest / base);
          if (rest % base < warm !== firstPalette) break;
        }
        if (position === size) onePalette++;
      }
      return onePalette;
    };
    const restricted = countRows(length);
    requireCondition(
      countRows(1) === warm + cool &&
        restricted === warm ** length + cool ** length &&
        restricted < (warm + cool) ** length,
    );
    return colorAnswer(warm, cool, length);
  },
  methodEvidence(content) {
    const { warm, cool, length } = readColors(content);
    return [
      [
        tex`$${warm + cool}^{${length}}$가지`,
        tex`$${warm}^{${length}}+${cool}^{${length}}$가지`,
      ],
      [
        "두 개 이상",
        "가에서만 가능",
        tex`$${warm}+${cool}=${warm + cool}$가지`,
      ],
    ];
  },
};

export const m1LowerPrimePowers = [diagnosePrimeClaim, compareColoringRules];
