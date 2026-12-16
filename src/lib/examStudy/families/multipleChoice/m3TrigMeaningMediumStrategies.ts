import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "삼각비의 뜻";
const point = (letters: string) => tex`\mathrm{${letters}}`;
const segment = (letters: string) => tex`\overline{${point(letters)}}`;
const angle = (letters: string) => tex`\angle${point(letters)}`;
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

// Schematics preserve incidence, perpendicularity and the centroid.
// Their aspect ratios do not encode the numerical data.
const centroidFigure = {
  version: 2,
  points: { A: [270, 0], B: [0, 210], C: [0, 0], G: [90, 70], H: [90, 0] },
  segments: {
    AB: ["A", "B"],
    AC: ["A", "C"],
    BC: ["B", "C"],
    CG: ["C", "G"],
    GH: ["G", "H"],
    BH: ["B", "H"],
  },
  angles: {
    ACB: { vertex: "C", points: ["A", "B"], right: true },
    CHG: { vertex: "H", points: ["C", "G"], right: true },
  },
  labels: { A: "A", B: "B", C: "C", G: "G", H: "H" },
};

const areaFigure = {
  version: 2,
  points: { A: [260, 0], B: [0, 200], C: [0, 0], D: [110, 0], E: [0, 120] },
  segments: {
    AB: ["A", "B"],
    AC: ["A", "C"],
    BC: ["B", "C"],
    BD: ["B", "D"],
    AE: ["A", "E"],
    DE: ["D", "E"],
  },
  angles: { ACB: { vertex: "C", points: ["A", "B"], right: true } },
  labels: { A: "A", B: "B", C: "C", D: "D", E: "E" },
};

const centroidSpec = stableStringify(centroidFigure);
const areaSpec = stableStringify(areaFigure);

const centroidProfiles = integers(2, 9).flatMap((m) =>
  integers(1, m - 1).flatMap((n) => {
    if (gcd(m, n) !== 1 || (m - n) % 2 === 0) return [];
    const odd = m ** 2 - n ** 2;
    const even = 2 * m * n;
    const verticalLeg = odd % 3 === 0 ? odd : even;
    const horizontalLeg = odd % 3 === 0 ? even : odd;
    return [
      {
        rise: verticalLeg / 3,
        run: horizontalLeg,
        hypotenuse: m ** 2 + n ** 2,
      },
    ];
  }),
);

const numeratorOfReduced = (numerator: number, denominator: number) =>
  numerator / gcd(numerator, denominator);

const areaCases = integers(5, 11).flatMap((total) =>
  integers(1, total - 1).flatMap((fromA) =>
    integers(1, total - 1).flatMap((fromB) => {
      if (fromA === fromB || gcd(fromA, total) !== 1 || gcd(fromB, total) !== 1)
        return [];
      return integers(2, 9).flatMap((p) =>
        integers(2, 9).flatMap((q) => {
          if (gcd(p, q) !== 1) return [];
          const num = p * (total - fromB);
          const den = q * (total - fromA);
          const answer = numeratorOfReduced(num, den);
          const distractors = [
            numeratorOfReduced(den, num),
            p,
            numeratorOfReduced(p * fromB, q * fromA),
            numeratorOfReduced(p * (total - fromA), q * (total - fromB)),
          ] as const;
          return new Set([answer, ...distractors]).size === 5
            ? [{ total, fromA, fromB, p, q, answer, distractors }]
            : [];
        }),
      );
    }),
  ),
);

export const M3_TRIG_MEANING_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "trig-meaning-centroid-projection-hypotenuse",
    title: "무게중심의 수선과 탄젠트에서 빗변 구하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "탄젠트로 수선의 발 위치를 구하고, 무게중심의 내분비를 닮은 삼각형에 옮겨 다른 직각변을 복원한다.",
    make(rng) {
      const { rise, run, hypotenuse } = pick(rng, centroidProfiles);
      const scale = intBetween(rng, 1, 16);
      const height = rise * scale;
      const base = run * scale;
      const upright = 3 * height;
      const answer = hypotenuse * scale;
      return {
        parameters: { rise, run, height },
        figureSpec: structuredClone(centroidFigure),
        stem: tex`직각삼각형 $${point("ABC")}$에서 $${angle("ACB")}=90^{\circ}$이다. 삼각형의 무게중심을 $${point("G")}$라 하고, $${point("G")}$에서 선분 $${segment("AC")}$에 내린 수선의 발을 $${point("H")}$라 하자. $${segment("GH")}=${height}$이고 $\tan${angle("GCH")}=\dfrac{${rise}}{${run}}$일 때, $${segment("BH")}$의 길이를 구하시오. 그림은 위치 관계를 나타낸다.`,
        answer,
        distractors: [base, upright, base + upright, 3 * base],
        solution: tex`직각삼각형 $${point("CHG")}$에서 $${angle("GCH")}$의 맞은편 직각변은 $${segment("GH")}$이고, 각에 붙은 직각변은 $${segment("CH")}$이다. 따라서 $\dfrac{${height}}{${segment("CH")}}=\dfrac{${rise}}{${run}}$이므로 $${segment("CH")}=${height}\times\dfrac{${run}}{${rise}}=${base}$이다.

빗변 $${segment("AB")}$의 중점을 $${point("M")}$이라 하고, $${point("M")}$에서 $${segment("AC")}$에 내린 수선의 발을 $${point("N")}$이라 하자. $${angle("ANM")}=${angle("ACB")}=90^{\circ}$이고 $${angle("MAN")}=${angle("BAC")}$이므로 $\triangle${point("ANM")}\sim\triangle${point("ACB")}$이다. $${segment("AM")}$은 $${segment("AB")}$의 절반이므로 $${segment("MN")}=\dfrac12${segment("BC")}$이다.

$${point("G")}$는 중선 $${segment("CM")}$을 $${segment("CG")}:${segment("GM")}=2:1$로 나눈다. $\triangle${point("CHG")}$와 $\triangle${point("CNM")}$은 각 $${angle("GCH")}$와 $${angle("MCN")}$이 같고 각각 직각이 있어 닮음이다. 따라서 $${segment("GH")}=\dfrac23${segment("MN")}=\dfrac13${segment("BC")}$이므로 $${segment("BC")}=3\times ${height}=${upright}$이다.

$${point("H")}$가 $${segment("AC")}$ 위에 있으므로 $${angle("BCH")}$는 직각이다. 두 직각변 $${base}$, $${upright}$은 각각 $${run}$, $${3 * rise}$의 $${scale}$배이다. 피타고라스 정리에 따라 $${segment("BH")}^2=${scale}^2(${run}^2+${3 * rise}^2)=${scale}^2\times ${hypotenuse ** 2}$이다. 길이는 양수이므로 $${segment("BH")}=${scale}\times ${hypotenuse}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== centroidSpec) return NaN;
      const [h, p, q] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{GH\}\}=(\d+).*\\tan\\angle\\mathrm\{GCH\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      // With C at the origin, G's coordinates are the averages of the
      // vertex coordinates. Substitute B_y and H_x into the distance square.
      const square = 9 * h ** 2 + ((h * q) / p) ** 2;
      const answer = Math.sqrt(square);
      return Number.isInteger(answer) ? answer : NaN;
    },
  }),
  nativeNumericChoice({
    key: "trig-meaning-two-shared-altitudes-to-interior-tangent",
    title: "두 넓이비로 안쪽 직각삼각형의 탄젠트 구하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "서로 다른 변을 밑변으로 잡아 높이가 같은 삼각형의 넓이비를 두 번 쓰고, 남은 두 직각변으로 기준각을 바꾸어 탄젠트를 구한다.",
    make(rng) {
      const { total, fromA, fromB, p, q, answer, distractors } = pick(
        rng,
        areaCases,
      );
      const near = total - fromA;
      const far = total - fromB;
      const num = p * far;
      const den = q * near;
      const divisor = gcd(num, den);
      return {
        parameters: { total, fromA, fromB, p, q },
        figureSpec: structuredClone(areaFigure),
        stem: tex`직각삼각형 $${point("ABC")}$에서 $${angle("ACB")}=90^{\circ}$이다. 점 $${point("D")}$는 선분 $${segment("AC")}$의 내부에, 점 $${point("E")}$는 선분 $${segment("BC")}$의 내부에 있다. 삼각형 $${point("ABD")}$의 넓이는 삼각형 $${point("ABC")}$의 넓이의 $\dfrac{${fromA}}{${total}}$배이고, 삼각형 $${point("ABE")}$의 넓이는 삼각형 $${point("ABC")}$의 넓이의 $\dfrac{${fromB}}{${total}}$배이다. $\tan${angle("BAC")}=\dfrac{${p}}{${q}}$일 때, $\tan${angle("CDE")}$를 기약분수로 나타낸 분자를 구하시오. 그림은 위치 관계를 나타낸다.`,
        answer,
        distractors,
        solution: tex`삼각형 $${point("ABD")}$와 $${point("ABC")}$는 각각 $${segment("AD")}$와 $${segment("AC")}$를 밑변으로 잡으면, 꼭짓점 $${point("B")}$에서 내린 높이가 같다. 따라서 $\dfrac{${segment("AD")}}{${segment("AC")}}=\dfrac{${fromA}}{${total}}$이고 $\dfrac{${segment("CD")}}{${segment("AC")}}=1-\dfrac{${fromA}}{${total}}=\dfrac{${near}}{${total}}$이다.

삼각형 $${point("ABE")}$와 $${point("ABC")}$는 각각 $${segment("BE")}$와 $${segment("BC")}$를 밑변으로 잡으면, 꼭짓점 $${point("A")}$에서 내린 높이가 같다. 따라서 $\dfrac{${segment("BE")}}{${segment("BC")}}=\dfrac{${fromB}}{${total}}$이고 $\dfrac{${segment("CE")}}{${segment("BC")}}=1-\dfrac{${fromB}}{${total}}=\dfrac{${far}}{${total}}$이다.

$${angle("BAC")}$에서 맞은편 직각변과 각에 붙은 직각변의 길이 비는 $\dfrac{${segment("BC")}}{${segment("AC")}}=\dfrac{${p}}{${q}}$이다. 직각삼각형 $${point("DCE")}$에서 $${angle("CDE")}$의 맞은편 직각변은 $${segment("CE")}$이고 각에 붙은 직각변은 $${segment("CD")}$이다. 따라서 $\tan${angle("CDE")}=\dfrac{${segment("CE")}}{${segment("CD")}}=\dfrac{${far}}{${near}}\times\dfrac{${p}}{${q}}=\dfrac{${num}}{${den}}$이다. 분자와 분모를 최대공약수 $${divisor}$로 나누면 $\dfrac{${answer}}{${den / divisor}}$이므로 구하는 분자는 $${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== areaSpec) return NaN;
      const [a, m, b, n, p, q] = readNumbers(
        stem,
        /\\mathrm\{ABD\}\$의 넓이는.*?\\dfrac\{(\d+)\}\{(\d+)\}.*?\\mathrm\{ABE\}\$의 넓이는.*?\\dfrac\{(\d+)\}\{(\d+)\}.*?\\tan\\angle\\mathrm\{BAC\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      // Realize the large triangle on perpendicular axes with integral
      // intercepts, then recover the small triangle from area coordinates.
      const x = q * m * n;
      const y = p * m * n;
      const twiceTotal = x * y;
      const cd = x - (twiceTotal * a) / (m * y);
      const ce = y - (twiceTotal * b) / (n * x);
      return numeratorOfReduced(ce, cd);
    },
  }),
];
