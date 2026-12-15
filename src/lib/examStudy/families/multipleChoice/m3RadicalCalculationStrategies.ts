import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "근호를 포함한 식의 계산";
const tex = String.raw;
const cm = tex`\,\mathrm{cm}`;
const squareCm = tex`\,\mathrm{cm}^2`;

export const M3_RADICAL_CALCULATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "common-addend-for-two-integer-roots",
    title: "두 제곱근을 자연수로 만드는 공통 증가량",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "같은 수를 더해도 근호 안의 차는 그대로임을 이용해 두 자연수의 합과 차를 약수 쌍으로 정한다.",
    make(rng) {
      const p = pick(rng, [3, 5, 7]);
      const q = pick(rng, [23, 29, 31, 37]);
      const gap = p * q;
      const base = intBetween(rng, 2, 18);
      const smallRoot = (q - p) / 2;
      const bigRoot = (q + p) / 2;
      const otherSmallRoot = (gap - 1) / 2;
      const answer = smallRoot ** 2 - base;
      const largerAddend = otherSmallRoot ** 2 - base;
      return {
        parameters: { base, gap },
        stem: tex`자연수 $${base}$에 자연수 $n$을 더하고, $${base + gap}$에도 같은 $n$을 더한다. $\sqrt{${base}+n}$과 $\sqrt{${base + gap}+n}$이 모두 자연수가 되게 하는 가장 작은 $n$은?`,
        answer,
        distractors: [
          (smallRoot - 1) ** 2 - base,
          (bigRoot - 1) ** 2 - base - gap,
          smallRoot ** 2,
          largerAddend,
        ],
        solution: tex`두 제곱근을 각각 $a,b$라 하면 $a,b$는 자연수이고 $b>a$이다. 제곱하면 $a^2=${base}+n$, $b^2=${base + gap}+n$이다. 두 식을 빼면 같은 $n$이 없어져 $b^2-a^2=${gap}$이다. $(b-a)(b+a)$를 분배법칙으로 풀면 $b^2+ba-ab-a^2=b^2-a^2$이므로 $(b-a)(b+a)=${gap}$이다.

$${gap}=${p}\times${q}$로 소인수분해된다. $b+a>b-a>0$이므로 $(b-a,b+a)$는 $(1,${gap})$ 또는 $(${p},${q})$이다. $b+a$에서 $b-a$를 빼면 $2a$이다. 첫째 경우에는 $a=(${gap}-1)\div2=${otherSmallRoot}$이고, 둘째 경우에는 $a=(${q}-${p})\div2=${smallRoot}$이다.

$n=a^2-${base}$이므로 더 작은 $a=${smallRoot}$일 때 $n$도 더 작다. 이때 $b=(${q}+${p})\div2=${bigRoot}$이다. 실제로 $n=${smallRoot ** 2}-${base}=${answer}$일 때 두 제곱근은 각각 $\sqrt{${smallRoot ** 2}}=${smallRoot}$, $\sqrt{${bigRoot ** 2}}=${bigRoot}$로 모두 자연수이다.`,
      };
    },
    solve(stem) {
      const [first, second] = readNumbers(
        stem,
        /\\sqrt\{(\d+)\+n\}\$과 \$\\sqrt\{(\d+)\+n\}/,
      );
      // Enumerate squares for the smaller radicand, without factoring the gap.
      for (let root = 1; root < second - first; root++) {
        const added = root ** 2 - first;
        if (added > 0 && Number.isInteger(Math.sqrt(second + added)))
          return added;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "reverse-square-scaling-extension-order",
    title: "정사각형 변을 늘리는 두 순서에서 원래 넓이 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: squareCm,
    basis:
      "넓이 배율을 길이 배율로 바꾸고, 더해진 길이에 배율이 적용되는 순서가 더 긴 변을 만들음을 판단한다.",
    make(rng) {
      const d = pick(rng, [2, 3, 5, 6, 7]);
      const multiplier = intBetween(rng, 2, 4);
      const step = intBetween(rng, 1, 3);
      const extension = multiplier * step;
      const initial = extension + intBetween(rng, 3, 10);
      const areaMultiplier = multiplier ** 2;
      const extensionSquare = extension ** 2 * d;
      const reported = multiplier * initial + extension;
      const reportedSquare = reported ** 2 * d;
      const answer = initial ** 2 * d;
      const reversed = initial - (multiplier - 1) * step;
      return {
        parameters: { areaMultiplier, extensionSquare, reportedSquare },
        stem: tex`정사각형의 크기를 바꾸는 두 규칙이 있다. 가 규칙은 넓이를 $${areaMultiplier}$배로 하고, 나 규칙은 한 변의 길이를 $\sqrt{${extensionSquare}}${cm}$만큼 늘린다. 같은 원본 정사각형에 가, 나를 차례로 적용한 결과와 나, 가를 차례로 적용한 결과를 비교했다. 두 결과 중 더 짧은 변의 길이는 $${reported}\sqrt{${d}}${cm}$이다. 원본 정사각형의 넓이는?`,
        answer,
        distractors: [
          reversed ** 2 * d,
          initial ** 2,
          (initial + step) ** 2 * d,
          answer * areaMultiplier,
        ],
        solution: tex`원본의 한 변의 길이를 $x${cm}$라 하자. 정사각형의 넓이가 $${areaMultiplier}$배가 되면 한 변의 길이는 $\sqrt{${areaMultiplier}}=${multiplier}$배가 된다. 가, 나 순서로 적용하면 한 변이 $(${multiplier}x+\sqrt{${extensionSquare}})${cm}$이다. 나, 가 순서로 적용하면 먼저 늘어난 길이까지 $${multiplier}$배가 되어 한 변이 $${multiplier}(x+\sqrt{${extensionSquare}})${cm}=(${multiplier}x+${multiplier}\sqrt{${extensionSquare}})${cm}$이다.

$\sqrt{${extensionSquare}}>0$이고 $${multiplier}>1$이므로 더 짧은 변은 가, 나 순서에서 나온다. 따라서 $${multiplier}x+\sqrt{${extensionSquare}}=${reported}\sqrt{${d}}$이다. $${extensionSquare}=${extension}^2\times${d}$이므로 $\sqrt{${extensionSquare}}=${extension}\sqrt{${d}}$이다.

따라서 $${multiplier}x=(${reported}-${extension})\sqrt{${d}}=${multiplier * initial}\sqrt{${d}}$이므로 $x=${initial}\sqrt{${d}}$이다. 원본 정사각형의 넓이는 $x^2=${initial}^2\times${d}=${answer}$이므로 $${answer}${squareCm}$이다.`,
      };
    },
    solve(stem, choices) {
      const [scale, extensionSquare, reported, d] = readNumbers(
        stem,
        /넓이를 \$(\d+)\$배.*길이를 \$\\sqrt\{(\d+)\}.*짧은 변의 길이는 \$(\d+)\\sqrt\{(\d+)\}/,
      );
      const extension = Math.sqrt(extensionSquare);
      const reportedSquare = reported ** 2 * d;
      const fits = choices.filter((area) => {
        if (area <= 0) return false;
        const firstOrder = (Math.sqrt(area * scale) + extension) ** 2;
        const secondOrder = (Math.sqrt(area) + extension) ** 2 * scale;
        return (
          Math.abs(Math.min(firstOrder, secondOrder) - reportedSquare) < 1e-8
        );
      });
      return fits.length === 1 ? fits[0] : NaN;
    },
  }),
];
