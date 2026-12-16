import type { ReasoningCase } from "../types";
import { mark, read, salinity, tex, written } from "./shared";

const prompt =
  /가 통에는 \$(\d+)\\%\$ 소금물 \$(\d+)\\,\\mathrm\{g\}\$, 나 통에는 \$(\d+)\\%\$ 소금물 \$(\d+)\\,\\mathrm\{g\}\$이 있다\. 가 통에서 물만 증발시키고, 증발한 물을 모두 식혀 나 통에 붓는다\. 옮기는 동안 물과 소금의 손실은 없다\. 가 통에 물이 남아 있어야 하고, 옮기는 물의 양은 그램 단위의 양의 정수이다\. 가 통의 농도가 \$(\d+)\\%\$ 이상이고 나 통의 농도가 \$(\d+)\\%\$ 미만이 되게 하려면 최소 얼마의 물을 옮겨야 하는지 부등식을 세워 구하시오\./u;

const grams = (value: number) => tex`$${value}\,\mathrm{g}$`;
const answer = (value: number) => tex`최소 ${grams(value)}의 물을 옮겨야 한다.`;

function make(k: number, j: number): ReasoningCase {
  const aMass = 100 * k;
  const bMass = 100 * j;
  const aSalt = 12 * k;
  const bSalt = 18 * j;
  const aLimit = 20 * k;
  const bLimit = 20 * j;
  const aControls = aLimit > bLimit;
  const n = Math.max(aLimit, bLimit + 1);
  const lastA = aMass - n;
  const lastB = bMass + n;
  const amounts = tex`가 통에 든 소금은 ${grams(aSalt)}이고, 나 통에 든 소금은 ${grams(bSalt)}이다. 물만 옮기므로 두 통의 소금 양은 그대로이다.`;
  const masses = tex`옮기는 물의 양을 그램 단위로 $x$라 하면 두 통의 소금물 양은 각각 $${aMass}-x$, $${bMass}+x$이다. 가 통에는 물이 남아야 하므로 $0<x<${aMass - aSalt}$이고, 두 소금물 양은 모두 양수이다.`;
  const model = tex`농도 조건을 쓰면 $\dfrac{${100 * aSalt}}{${aMass}-x}\ge 15$와 $\dfrac{${100 * bSalt}}{${bMass}+x}<15$이다. 양의 분모를 곱하고 양수 $15$로 나누면 각각 $${aMass}-x\le ${80 * k}$와 $${120 * j}<${bMass}+x$이다. 정리하면 $x\ge ${aLimit}$와 $x>${bLimit}$이다.`;
  const smallest = tex`정수인 $x$는 $${aLimit}$ 이상이면서 $${bLimit + 1}$ 이상이어야 한다. 두 조건을 함께 만족하는 가장 작은 정수는 $${n}$이다.`;
  const check = tex`$x=${n}$이면 가 통에는 물이 ${grams(lastA - aSalt)} 남는다. 두 소금물 양은 ${grams(lastA)}과 ${grams(lastB)}이다. $${100 * aSalt}${100 * aSalt === 15 * lastA ? "=" : ">"}${15 * lastA}=15\times ${lastA}$이고 $${100 * bSalt}<${15 * lastB}=15\times ${lastB}$이므로 두 농도 조건을 만족한다. 한 그램 덜 옮기면 ${aControls ? "가 통의 농도가 기준보다 낮아진다" : "나 통의 농도가 기준과 같아진다"}.`;
  return {
    parameters: { k, j },
    branch: aControls ? "가 통의 하한이 결정" : "나 통의 엄격한 상한이 결정",
    content: tex`가 통에는 $12\%$ 소금물 ${grams(aMass)}, 나 통에는 $18\%$ 소금물 ${grams(bMass)}이 있다. 가 통에서 물만 증발시키고, 증발한 물을 모두 식혀 나 통에 붓는다. 옮기는 동안 물과 소금의 손실은 없다. 가 통에 물이 남아 있어야 하고, 옮기는 물의 양은 그램 단위의 양의 정수이다. 가 통의 농도가 $15\%$ 이상이고 나 통의 농도가 $15\%$ 미만이 되게 하려면 최소 얼마의 물을 옮겨야 하는지 부등식을 세워 구하시오.`,
    answer: answer(n),
    steps: [amounts, masses, model, smallest, check, answer(n)],
    methods: [
      mark(
        amounts + " " + masses,
        "물만 움직이므로 두 통의 소금 양이 일정함을 설명했다.",
        "각 통의 물과 소금을 따로 표시해 물의 양만 같은 크기로 줄고 늘어남을 나타냈다.",
        "옮긴 물에 소금도 들어 있다고 가정했다.",
      ),
      mark(
        model,
        "한 통의 농도 부등식을 바르게 세우고 풀었다.",
        "각 통의 소금 양을 농도 기준과 비교하여 허용되는 소금물 양을 먼저 구했다.",
        "농도의 분모를 처음 소금물 양으로 고정하거나 미만에 등호를 넣었다.",
      ),
      mark(
        smallest + " " + check,
        "두 농도 조건을 만족하는 최소 정수를 골랐다.",
        "두 통에 대해 가능한 물 이동량의 경계를 각각 확인한 뒤 더 엄격한 조건과 남는 물을 확인했다.",
        "두 하한 중 작은 값을 취하거나 나 통의 엄격한 끝값을 포함했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [aRate, aMass, bRate, bMass, aGoal, bGoal] = read(
    content,
    figure,
    prompt,
  ).map(Number);
  if (aMass > 1000 || bMass > 1000)
    throw Error("소금물의 양을 확인해야 합니다.");
  const aSaltScaled = aRate * aMass;
  const bSaltScaled = bRate * bMass;
  const first = Array.from({ length: aMass - 1 }, (_, i) => i + 1).find(
    (g) =>
      aSaltScaled < 100 * (aMass - g) &&
      aSaltScaled >= aGoal * (aMass - g) &&
      bSaltScaled < bGoal * (bMass + g),
  );
  if (first === undefined) throw Error("조건에 맞는 물의 양이 없습니다.");
  return { first, aMass, bMass, aSaltScaled, bSaltScaled, aGoal, bGoal };
}

export const condensedWater = written({
  id: "reasoning-m2-phase2-condensed-water",
  section: salinity,
  title: "증발한 물을 다른 통으로 옮길 때의 최소량",
  insight:
    "한 통의 농도를 높이는 증발량이 다른 통의 농도를 낮추는 물의 양과 같다. 두 농도 조건의 정수 경계를 비교하고 남은 물을 검산한다.",
  prerequisites: ["m2-02-07-c1", "m2-02-07-c2"],
  cases: [3, 4, 5, 6, 7].flatMap((k) =>
    [-2, -1, 0, 1].map((offset) => make(k, k + offset)),
  ),
  solve(content, figure) {
    return answer(solvePrinted(content, figure).first);
  },
  methodEvidence(content, figure) {
    const { first, aMass, bMass, aSaltScaled, bSaltScaled, aGoal, bGoal } =
      solvePrinted(content, figure);
    return [
      [
        grams(aSaltScaled / 100),
        grams(bSaltScaled / 100),
        tex`$${aMass}-x$`,
        tex`$${bMass}+x$`,
      ],
      [
        tex`$x\ge ${aMass - aSaltScaled / aGoal}$`,
        tex`$x>${bSaltScaled / bGoal - bMass}$`,
      ],
      [tex`$${first}$`, grams(aMass - first), grams(bMass + first)],
    ];
  },
});
