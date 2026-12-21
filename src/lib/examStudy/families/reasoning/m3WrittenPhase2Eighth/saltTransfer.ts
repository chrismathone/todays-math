import { fraction } from "@/lib/examStudy/reinforcementMath";
import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(mass: number) {
  return `처음 옮긴 물은 $${mass}\\,\\mathrm{g}$이다.`;
}

function make(water: number, brine: number, mass: number) {
  const other = (water * brine) / mass;
  const { n, d } = fraction(2 * brine * mass, (brine + mass) * (water + mass));
  const limit = Math.min(water, brine);
  const answer = answerFor(mass);
  const rootText =
    mass === other
      ? `$(x-${mass})^2=0$이므로 중근 $${mass}$ 하나만 나온다.`
      : `$(x-${mass})(x-${other})=0$이므로 근은 $${mass}$와 $${other}$이다.`;
  const chooseRoot =
    mass === other
      ? `$${mass}$는 이 범위의 끝이다. 처음 물을 모두 옮기고 두 번째에 섞인 소금물을 모두 돌려받으므로 두 번의 이동이 가능하다.`
      : `$${mass}$는 두 조건을 모두 만족하고 $${other}$는 이 범위를 넘는다.`;
  return {
    parameters: { water, brine, numerator: n, denominator: d },
    branch:
      mass === other
        ? "두 통을 차례로 모두 비우는 중근"
        : mass === limit
          ? "한 통을 모두 비우는 해"
          : "두 통에 액체가 남는 해",
    content: `통 $\\mathrm{A}$에는 물 $${water}\\,\\mathrm{g}$, 통 $\\mathrm{B}$에는 농도가 양수인 소금물 $${brine}\\,\\mathrm{g}$이 들어 있다. 먼저 통 $\\mathrm{A}$의 물을 덜어 통 $\\mathrm{B}$로 옮겨 고르게 섞는다. 이어 통 $\\mathrm{B}$에서 처음 옮긴 물의 질량의 두 배만큼 소금물을 덜어 통 $\\mathrm{A}$에 넣고 고르게 섞는다. 각 통은 옮기는 과정에서 완전히 비워도 된다. 마지막 통 $\\mathrm{A}$의 소금물 농도가 처음 통 $\\mathrm{B}$의 소금물 농도의 $\\frac{${n}}{${d}}$배이면 처음 옮긴 물은 몇 그램인지 구하시오. 두 번에 걸쳐 실제로 옮길 수 있는 양을 근거로 설명하시오.`,
    ...response(
      answer,
      "농도를 계산하려면 옮긴 소금의 질량과 소금물이 섞인 뒤의 전체 질량을 함께 확인한다.",
      mark(
        `처음 옮긴 물을 $x\\,\\mathrm{g}$, 처음 통 $\\mathrm{B}$에 들어 있던 소금을 $s\\,\\mathrm{g}$으로 놓는다. 물을 받은 통 $\\mathrm{B}$에는 소금 $s\\,\\mathrm{g}$이 그대로 있고 소금물은 $(${brine}+x)\\,\\mathrm{g}$이다. 이 중 $2x\\,\\mathrm{g}$을 통 $\\mathrm{A}$로 옮기므로 함께 옮긴 소금은 $\\frac{2xs}{${brine}+x}\\,\\mathrm{g}$이다. 마지막 통 $\\mathrm{A}$의 소금물은 $${water}-x+2x=${water}+x$그램이다.`,
        "돌려준 양과 마지막 통의 전체 질량을 바르게 구했으나 돌려준 소금의 질량을 구하지 못했다.",
        "통에 든 소금물 전체 중 돌아온 소금물이 차지하는 비율을 처음의 소금 질량에 곱해도 된다.",
        "물을 먼저 넣은 뒤에도 통에서 덜어낸 소금물의 농도가 처음과 같다고 보았다.",
      ),
      mark(
        `마지막과 처음 농도의 비는 $\\frac{2xs}{(${brine}+x)(${water}+x)}\\div\\frac{s}{${brine}}$이다. 따라서 $\\frac{${2 * brine}x}{(${brine}+x)(${water}+x)}=\\frac{${n}}{${d}}$이다. 분모를 없애고 정리하면 $x^2-${mass + other}x+${water * brine}=0$이다. ${rootText}`,
        "농도의 비에서 이차방정식을 바르게 세웠으나 두 근을 모두 구하지 못했다.",
        "처음 소금물의 농도를 문자로 두고 마지막 농도를 그 문자의 배수로 나타내어 비교해도 된다.",
        "마지막에 옮긴 소금의 질량을 통에 처음 들어 있던 소금물의 질량으로 나누어 마지막 농도를 구했다.",
      ),
      mark(
        `처음에는 통 $\\mathrm{A}$에 있는 물만 옮기므로 $0<x\\le ${water}$이다. 두 번째에는 통 $\\mathrm{B}$에 $(${brine}+x)\\,\\mathrm{g}$이 있으므로 $2x\\le ${brine}+x$, 즉 $x\\le ${brine}$이다. 따라서 $0<x\\le ${limit}$이어야 한다. ${chooseRoot} 가능한 범위에서는 두 분모가 양수이므로 방정식을 만족하는 $${mass}$는 처음 농도 조건도 만족한다.`,
        "두 번 중 한 번의 제한만 밝히거나 두 제한을 세우고도 각 근이 조건을 충족하는지 검토하지 못했다.",
        "두 근을 각각 대입하여 매번 옮긴 질량을 옮기기 직전에 통에 있는 질량과 비교해도 된다.",
        "두 근이 모두 양수이므로 두 양을 모두 실제로 옮길 수 있다고 판단했다.",
      ),
      answer,
    ),
  };
}

export const saltTransfer = written({
  id: "reasoning-m3-medium-application-salt-transfer",
  grade: "중3",
  section: "이차방정식의 활용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-03-12-c2", "m1-03-12-c4", "m3-03-01-c5"],
  practiceOrder: [4, 2, 10, 1, 11, 7, 9, 6, 3, 0, 8, 5],
  title: "두 통 사이의 소금 이동과 농도로 처음 옮긴 양 구하기",
  insight:
    "물만 옮길 때 소금이 그대로 남고, 고르게 섞은 뒤에는 옮긴 소금물의 비율만큼 소금이 따라간다. 두 통에서 실제로 덜어낼 수 있는 양으로 이차방정식의 근을 검토한다.",
  cases: [
    [8, 6, 3],
    [12, 8, 4],
    [15, 9, 5],
    [10, 6, 6],
    [8, 12, 8],
    [18, 12, 9],
    [18, 10, 5],
    [16, 12, 6],
    [5, 5, 5],
    [9, 9, 9],
    [13, 13, 13],
    [17, 17, 17],
  ].map(([water, brine, mass]) => make(water, brine, mass)),
  inspect(content) {
    const [water, brine, n, d] = read(
      content,
      /^통 \$\\mathrm\{A\}\$에는 물 \$(\d+)\\,\\mathrm\{g\}\$, 통 \$\\mathrm\{B\}\$에는 농도가 양수인 소금물 \$(\d+)\\,\\mathrm\{g\}\$이 들어 있다\. 먼저 통 \$\\mathrm\{A\}\$의 물을 덜어 통 \$\\mathrm\{B\}\$로 옮겨 고르게 섞는다\. 이어 통 \$\\mathrm\{B\}\$에서 처음 옮긴 물의 질량의 두 배만큼 소금물을 덜어 통 \$\\mathrm\{A\}\$에 넣고 고르게 섞는다\. 각 통은 옮기는 과정에서 완전히 비워도 된다\. 마지막 통 \$\\mathrm\{A\}\$의 소금물 농도가 처음 통 \$\\mathrm\{B\}\$의 소금물 농도의 \$\\frac\{(\d+)\}\{(\d+)\}\$배이면 처음 옮긴 물은 몇 그램인지 구하시오\. 두 번에 걸쳐 실제로 옮길 수 있는 양을 근거로 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      water > 0 &&
        water <= 30 &&
        brine > 0 &&
        brine <= 30 &&
        n > 0 &&
        n < d &&
        d < 100,
    );
    const limit = Math.min(water, brine);
    const [mass, other] = only(
      Array.from({ length: limit }, (_, i) => i + 1).flatMap((x) => {
        // Follow salt as a fraction of its original mass and compare the two
        // concentration ratios by cross multiplication. The second root follows
        // from the constant term once this feasible root is known.
        if (n * (water - x + 2 * x) * (brine + x) !== d * 2 * x * brine)
          return [];
        const y = (water * brine) / x;
        requireCondition(Number.isInteger(y) && (y > limit || y === x));
        return [[x, y]];
      }),
    );
    return proof(
      answerFor(mass),
      `$\\frac{2xs}{${brine}+x}\\,\\mathrm{g}$`,
      mass === other ? `$(x-${mass})^2=0$` : `$(x-${mass})(x-${other})=0$`,
      [`$0<x\\le ${water}$`, `$2x\\le ${brine}+x$`],
    );
  },
});
