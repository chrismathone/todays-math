import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "연립방정식의 활용(농도, 비율, 합금)";
const gram = "\\,\\mathrm{g}";
const tex = String.raw;
const metalBlends = [
  [
    [70, 20],
    [55, 25],
  ],
  [
    [75, 15],
    [60, 20],
  ],
  [
    [80, 10],
    [65, 15],
  ],
  [
    [65, 25],
    [55, 25],
  ],
] as const;
const massRatios = [
  [3, 1],
  [3, 2],
  [4, 1],
  [4, 3],
  [5, 1],
  [5, 2],
  [5, 3],
  [5, 4],
  [6, 1],
  [6, 5],
] as const;

function alloyTable(
  copperA: number,
  zincA: number,
  copperB: number,
  zincB: number,
) {
  return tex`\begin{array}{c|rrr}\text{합금}&\text{구리}&\text{아연}&\text{주석}\\\hline
\text{가}&${copperA}\%&${zincA}\%&10\%\\
\text{나}&${copperB}\%&${zincB}\%&20\%\end{array}`;
}

export const M2_MIXTURE_SYSTEMS_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "mixture-two-withdrawals-and-refills",
    title: "두 번 섞기 전후에 덜어 낸 양을 합쳐 원래 농도 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "\\%",
    basis:
      "처음과 중간에 덜어 낸 소금물에 두 원래 용액이 얼마나 들어가는지 추적하여 두 통의 소금량 보존식으로 농도를 구한다.",
    make(rng) {
      const low = intBetween(rng, 4, 10);
      const gap = 6 * intBetween(rng, 1, 2);
      const firstIsLower = intBetween(rng, 0, 1) === 1;
      const x = firstIsLower ? low : low + gap;
      const y = firstIsLower ? low + gap : low;
      const amount = 50 * intBetween(rng, 2, 6);
      const unit = amount / 2;
      const receiver = (5 * x + y) / 6;
      const main = (x + y) / 2;
      return {
        parameters: { amount, receiver, main },
        stem: `가 통과 나 통에 농도가 서로 다른 소금물이 있다. 가 통에 처음 있던 소금물은 $${4 * amount}${gram}$이고, 다 통은 비어 있다. 가 통에서 $${amount}${gram}$을 다 통으로 먼저 옮긴 뒤, 나 통에서 $${amount}${gram}$을 가 통에 넣고 고르게 섞었다. 그다음 가 통에서 $${2 * amount}${gram}$을 다 통으로 옮겨 다 통의 소금물과 섞었다. 마지막으로 나 통에서 같은 소금물 $${amount}${gram}$을 더 덜어 가 통에 넣고 섞었다. 마지막 농도는 다 통이 $${receiver}\\%$, 가 통이 $${main}\\%$이다. 나 통의 원래 농도는?`,
        answer: y,
        distractors: [receiver, main, x, y + gap / 6],
        solution: `가와 나에 처음 있던 소금물의 농도를 각각 $x\\%$, $y\\%$라고 하자. 다 통으로 먼저 옮긴 것은 처음 가의 소금물 $${amount}${gram}$이다. 그 뒤 가에 남은 소금물 $${3 * amount}${gram}$에 나의 소금물 $${amount}${gram}$을 넣었으므로, 이때 가 통에는 모두 $${4 * amount}${gram}$이 있다. 그중 절반인 $${2 * amount}${gram}$을 다로 옮기므로, 고르게 섞인 각 원래 소금물도 절반씩 옮겨진다. 이때 옮겨진 것은 원래 가에서 온 $${3 * unit}${gram}$과 나에서 온 $${unit}${gram}$이다.\n\n따라서 다 통에는 가에서 온 $${amount}+${3 * unit}=${5 * unit}${gram}$과 나에서 온 $${unit}${gram}$이 있다. 전체 $${3 * amount}${gram}$의 농도가 $${receiver}\\%$이므로 소금량을 비교하면 $\\dfrac{${5 * unit}x+${unit}y}{100}=\\dfrac{${3 * amount}\\times${receiver}}{100}$이다. 양변에 $100$을 곱하면 공통 인수가 $${unit}$이다. 이 수로 양변을 나누면 $5x+y=${6 * receiver}$이다. 가 통에는 중간에 다로 옮긴 것과 같은 양이 남는다. 여기에 나에서 온 $${amount}${gram}$을 더하므로 가와 나에서 온 양이 각각 $${3 * unit}${gram}$이다. 마지막 가 통의 농도는 $${main}\\%$이므로 $\\dfrac{${3 * unit}x+${3 * unit}y}{100}=\\dfrac{${3 * amount}\\times${main}}{100}$에서 $x+y=${2 * main}$이다.\n\n위의 두 식에서 첫째 식과 둘째 식의 차를 구하면 $4x=${6 * receiver}-${2 * main}=${4 * x}$이다. 따라서 $x=${x}$이고 $y=${2 * main}-${x}=${y}$이다. 이 값을 두 식에 넣으면 $5\\times${x}+${y}=${6 * receiver}$, $${x}+${y}=${2 * main}$이 되어 두 관측값을 모두 만족한다. 따라서 나 통의 원래 농도는 $${y}\\%$이다.`,
      };
    },
    solve(stem) {
      const [
        initial,
        firstDraw,
        firstAdded,
        secondDraw,
        secondAdded,
        receiver,
        main,
      ] = readNumbers(
        stem,
        /가 통에 처음 있던 소금물은 \$(\d+)\\,\\mathrm\{g\}\$.*가 통에서 \$(\d+)\\,\\mathrm\{g\}\$을 다 통으로 먼저.*나 통에서 \$(\d+)\\,\\mathrm\{g\}\$을 가 통에 넣고.*가 통에서 \$(\d+)\\,\\mathrm\{g\}\$을 다 통으로 옮겨.*같은 소금물 \$(\d+)\\,\\mathrm\{g\}\$을 더 덜어.*다 통이 \$(\d+)\\%\$, 가 통이 \$(\d+)\\%/,
      );
      const intermediate = initial - firstDraw + firstAdded;
      const receiverMass = firstDraw + secondDraw;
      const mainMass = intermediate - secondDraw + secondAdded;
      if (firstDraw >= initial || secondDraw >= intermediate) return NaN;
      const results = [];
      // Salt masses scaled by 100 and then by the mass in the intermediate bowl.
      for (let x = 1; x <= 25; x++) {
        for (let y = 1; y <= 25; y++) {
          if (x === y) continue;
          const intermediateSalt = (initial - firstDraw) * x + firstAdded * y;
          const removedSalt = secondDraw * intermediateSalt;
          if (
            firstDraw * x * intermediate + removedSalt ===
              receiver * receiverMass * intermediate &&
            (intermediate - secondDraw) * intermediateSalt +
              secondAdded * y * intermediate ===
              main * mainMass * intermediate
          )
            results.push(y);
        }
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "alloy-component-ratio-and-tin-share",
    title: "구리·아연 무게비와 전체 주석 함량으로 합금 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: gram,
    basis:
      "구리와 아연만 비교하는 무게비로 두 합금의 비를 얻고, 따로 더한 주석이 포함된 전체 무게를 분모로 삼아 처음 무게를 확정한다.",
    make(rng) {
      const [[copperA, zincA], [copperB, zincB]] = pick(rng, metalBlends);
      const [u, v] = pick(rng, massRatios);
      const percent = pick(rng, [25, 30]);
      const scale = ((100 - percent) / 5) * intBetween(rng, 4, 8);
      const x = u * scale;
      const y = v * scale;
      const tin = ((percent - 10) * x + (percent - 20) * y) / (100 - percent);
      const copper = copperA * u + copperB * v;
      const zinc = zincA * u + zincB * v;
      const divisor = gcd(copper, zinc);
      const p = copper / divisor;
      const q = zinc / divisor;
      const left = q * copperA - p * zincA;
      const right = p * zincB - q * copperB;
      const coefficient = (percent - 10) * u + (percent - 20) * v;
      const finalMass = x + y + tin;
      const finalTin = (10 * x + 20 * y + 100 * tin) / 100;
      return {
        parameters: { copperA, zincA, copperB, zincB, tin, percent, p, q },
        stem: `가와 나 두 합금의 성분은 구리, 아연, 주석뿐이다. 표의 수는 각 합금의 무게에서 해당 성분이 차지하는 백분율이다.\n\n$$\n${alloyTable(copperA, zincA, copperB, zincB)}\n$$\n\n가와 나의 합금을 모두 녹이고 순수한 주석 $${tin}${gram}$을 더해 고르게 섞었다. 이 과정에서 금속은 줄어들지 않았다. 완성된 합금에 든 구리와 아연의 무게비는 $${p}:${q}$이고, 전체 무게 중 주석은 $${percent}\\%$이다. 가 합금이 처음에 몇 그램이었는가?`,
        answer: x,
        distractors: [y, x + y, x - y, x + y + tin],
        solution: `처음 가와 나의 합금 무게를 각각 $x${gram}$, $y${gram}$이라 하자. 주석을 더해도 구리와 아연의 무게는 그대로이다. 완성된 합금에서 구리는 $\\dfrac{${copperA}x+${copperB}y}{100}$그램, 아연은 $\\dfrac{${zincA}x+${zincB}y}{100}$그램이다. 구리와 아연의 무게비가 $${p}:${q}$이므로 $${q}(${copperA}x+${copperB}y)=${p}(${zincA}x+${zincB}y)$이다. 구리와 아연에 해당하는 항을 전개해 정리하면 $${left}x=${right}y$이다. 따라서 $x:y=${right}:${left}=${u}:${v}$이다.\n\n완성된 합금의 무게는 처음 두 합금과 보탠 주석을 합한 $x+y+${tin}$그램이다. 그중 주석은 $\\dfrac{10x+20y}{100}+${tin}$그램이다. 주석이 전체의 $${percent}\\%$이므로 $\\dfrac{10x+20y}{100}+${tin}=\\dfrac{${percent}(x+y+${tin})}{100}$이다. 양변에 $100$을 곱해 전개한 뒤 정리하면 $${percent - 10}x+${percent - 20}y=${100 - percent}\\times${tin}=${(100 - percent) * tin}$이다.\n\n$x:y=${u}:${v}$이므로 $x=${u}t$, $y=${v}t$라 놓는다. 주석 식에 넣으면 $(${percent - 10}\\times${u}+${percent - 20}\\times${v})t=${(100 - percent) * tin}$이므로 $${coefficient}t=${(100 - percent) * tin}$이다. 따라서 $t=${scale}$이고 처음 가와 나의 무게는 각각 $${x}${gram}$과 $${y}${gram}$이다. 두 값은 모두 양수이다. 계산한 구리와 아연의 무게비는 $${(copper * scale) / 100}:${(zinc * scale) / 100}=${p}:${q}$이고, 주석의 백분율은 $\\dfrac{${finalTin}}{${finalMass}}\\times100=${percent}$이다. 따라서 처음 가의 무게는 $${x}${gram}$이다.`,
      };
    },
    solve(stem) {
      const [copperA, zincA, tinA, copperB, zincB, tinB] = readNumbers(
        stem,
        /\\text\{가\}&(\d+)\\%&(\d+)\\%&(\d+)\\%[^\n]*\n\\text\{나\}&(\d+)\\%&(\d+)\\%&(\d+)\\%/,
      );
      const [tin, p, q, percent] = readNumbers(
        stem,
        /순수한 주석 \$(\d+)\\,\\mathrm\{g\}\$.*무게비는 \$(\d+):(\d+)\$이고, 전체 무게 중 주석은 \$(\d+)\\%/,
      );
      if (
        copperA + zincA + tinA !== 100 ||
        copperB + zincB + tinB !== 100 ||
        percent <= Math.max(tinA, tinB) ||
        percent >= 100
      )
        return NaN;
      const target = (100 - percent) * tin;
      const candidates = [];
      for (let x = 1; (percent - tinA) * x < target; x++) {
        const y = (target - (percent - tinA) * x) / (percent - tinB);
        if (
          y > 0 &&
          q * (copperA * x + copperB * y) === p * (zincA * x + zincB * y)
        )
          candidates.push(x);
      }
      return candidates.length === 1 ? candidates[0] : NaN;
    },
  }),
];
