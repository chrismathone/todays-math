import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각비의 값";
const tex = String.raw;
const side = (points: string) => tex`\overline{\mathrm{${points}}}`;
const angle = (points: string) => tex`\angle\mathrm{${points}}`;

const ratios = Array.from({ length: 8 }, (_, i) => i + 4).flatMap((numerator) =>
  Array.from({ length: 8 }, (_, i) => i + 2)
    .filter((denominator) => gcd(3 * numerator, denominator) === 1)
    .map((denominator) => [numerator, denominator] as const),
);

export const M3_TRIG_VALUES_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "tangent-from-a-parallel-section-area-ratio",
    title: "평행선이 나눈 넓이에서 탄젠트 구하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "사다리꼴을 더해 전체와 작은 삼각형의 넓이 비를 만든 뒤, 닮음비로 필요한 직각변을 구해 탄젠트로 나타낸다.",
    make(rng) {
      const zoom = intBetween(rng, 3, 6);
      const unit = intBetween(rng, 1, 8);
      const multiple = intBetween(rng, 1, 5);
      const areaFactor = zoom ** 2 - 1;
      const adjacent = 12 * unit;
      const inner = unit * zoom * multiple;
      const opposite = zoom * inner;
      const answer = opposite / unit;
      return {
        parameters: { areaFactor, adjacent, inner },
        stem: tex`직각삼각형 $\mathrm{ABC}$에서 $${angle("ACB")}=90^{\circ}$이다. 선분 $${side("AC")}$의 내부에 점 $\mathrm{D}$, 선분 $${side("AB")}$의 내부에 점 $\mathrm{E}$를 잡아 $${side("DE")}\parallel${side("BC")}$가 되게 하였다. 사각형 $\mathrm{DEBC}$의 넓이는 삼각형 $\mathrm{ADE}$의 넓이의 $${areaFactor}$배이다. $${side("AC")}=${adjacent}$, $${side("DE")}=${inner}$일 때, $\tan${angle("BAC")}=\dfrac{k}{12}$를 만족하는 $k$의 값을 구하시오.`,
        answer,
        distractors: [
          zoom * multiple,
          multiple,
          zoom * answer,
          (zoom - 1) * zoom * multiple,
        ],
        solution: tex`$${side("DE")}$와 $${side("BC")}$가 평행하므로 $${angle("ADE")}=${angle("ACB")}=90^{\circ}$이다. 또 $${angle("DAE")}=${angle("CAB")}$이므로 두 각이 각각 같아 $\triangle\mathrm{ADE}\sim\triangle\mathrm{ACB}$이다.

삼각형 $\mathrm{ABC}$의 넓이는 삼각형 $\mathrm{ADE}$와 사각형 $\mathrm{DEBC}$의 넓이의 합이므로 삼각형 $\mathrm{ADE}$의 넓이의 $1+${areaFactor}=${zoom ** 2}$배이다. 넓이의 비는 대응하는 변의 길이 비를 제곱한 것이고 길이의 비는 양수이므로, 작은 삼각형과 큰 삼각형의 닮음비는 $1:${zoom}$이다. $${side("DE")}$에 대응하는 변은 $${side("BC")}$이므로 $${side("BC")}=${zoom}\times${inner}=${opposite}$이다.

$${angle("BAC")}$에 대하여 맞은편 직각변은 $${side("BC")}$이고 각에 붙어 있는 직각변은 $${side("AC")}$이다. 따라서 $\tan${angle("BAC")}=\dfrac{${side("BC")}}{${side("AC")}}=\dfrac{${opposite}}{${adjacent}}=\dfrac{${answer}}{12}$이므로 $k=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [areaFactor, adjacent, inner] = readNumbers(
        stem,
        /넓이의 \$(\d+)\$배이다\. \$\\overline\{\\mathrm\{AC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{DE\}\}=(\d+)\$/,
      );
      // For each proposed tangent k/12, test the area ratio of the implied triangles.
      const matches = choices.filter(
        (k) =>
          k > 0 && (k * adjacent) ** 2 === (areaFactor + 1) * (12 * inner) ** 2,
      );
      return matches.length === 1 ? matches[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "tangent-from-two-nested-hypotenuse-ratios",
    title: "공통인 직각변을 이용해 안팎 삼각형의 삼각비 연결하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "사인과 코사인에 공통인 분자를 찾아 빗변의 제곱비를 읽고, 길이가 세 배인 두 직각변과 피타고라스 정리를 써서 탄젠트를 복원한다.",
    make(rng) {
      const [top, bottom] = pick(rng, ratios);
      const rawUpper = 9 * (top ** 2 + bottom ** 2);
      const rawLower = 9 * top ** 2 + bottom ** 2;
      const common = gcd(rawUpper, rawLower);
      const upper = rawUpper / common;
      const lower = rawLower / common;
      const difference = upper - lower;
      const other = 9 * lower - upper;
      return {
        parameters: { upper, lower },
        stem: tex`직각삼각형 $\mathrm{ABC}$에서 $${angle("ACB")}=90^{\circ}$이다. 선분 $${side("AC")}$의 내부에 있는 점 $\mathrm{D}$에 대하여 $${side("AC")}=3${side("CD")}$이다. $(\cos${angle("CBD")})^2=\dfrac{${upper}}{${lower}}\bigl(\sin${angle("BAC")}\bigr)^2$일 때, $\tan${angle("BAC")}$를 기약분수로 나타낸 분자를 구하시오.`,
        answer: top,
        distractors: [bottom, 3 * top, top ** 2, bottom ** 2],
        solution: tex`$\angle\mathrm{BCD}$도 직각이다. 두 삼각형에서 $\cos${angle("CBD")}=\dfrac{${side("BC")}}{${side("BD")}}$, $\sin${angle("BAC")}=\dfrac{${side("BC")}}{${side("AB")}}$이다. 주어진 등식에 대입하고 양변을 공통인 $${side("BC")}^2$으로 나누면 $\dfrac{1}{${side("BD")}^2}=\dfrac{${upper}}{${lower}}\cdot\dfrac{1}{${side("AB")}^2}$이다. 따라서 $${lower}\,${side("AB")}^2=${upper}\,${side("BD")}^2$이다.

$${side("BC")}=x$, $${side("CD")}=y$로 놓으면 $${side("AC")}=3y$이다. 피타고라스 정리에 따라 $${side("AB")}^2=x^2+9y^2$, $${side("BD")}^2=x^2+y^2$이다. 앞의 등식에 두 식을 넣으면 $${lower}(x^2+9y^2)=${upper}(x^2+y^2)$이다. 전개하면 $${lower}x^2+${9 * lower}y^2=${upper}x^2+${upper}y^2$이다. $x^2$ 항과 $y^2$ 항을 각각 모으면 $${difference}x^2=${other}y^2$이다.

$\tan${angle("BAC")}=\dfrac{${side("BC")}}{${side("AC")}}=\dfrac{x}{3y}$이므로 그 제곱은 $\dfrac{x^2}{9y^2}=\dfrac{${other}}{9\times${difference}}=\dfrac{${top ** 2}}{${bottom ** 2}}$이다. 두 변의 길이가 모두 양수이므로 $\tan${angle("BAC")}=\dfrac{${top}}{${bottom}}$이다. 분자와 분모가 서로소이므로 구하는 분자는 $${top}$이다.`,
      };
    },
    solve(stem) {
      const [upper, lower] = readNumbers(
        stem,
        /\(\\cos\\angle\\mathrm\{CBD\}\)\^2=\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      // The two hypotenuse squares differ by eight times CD squared.
      const smallSquare = 8 * lower;
      const segmentSquare = upper - lower;
      const shortLegSquare = smallSquare - segmentSquare;
      if (segmentSquare <= 0 || shortLegSquare <= 0) return NaN;
      const reduce = gcd(shortLegSquare, 9 * segmentSquare);
      const numerator = Math.sqrt(shortLegSquare / reduce);
      const denominator = Math.sqrt((9 * segmentSquare) / reduce);
      return Number.isInteger(numerator) && Number.isInteger(denominator)
        ? numerator
        : NaN;
    },
  }),
];
