import { simplify } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "정수와 유리수";
const tex = String.raw;

function fraction(numerator: number, denominator: number): string {
  const [n, d] = simplify(numerator, denominator);
  return d === 1 ? String(n) : tex`\dfrac{${n}}{${d}}`;
}

function tickFigure(gaps: number) {
  const spacing = 22;
  const width = gaps * spacing;
  const points: Record<
    string,
    [number, number] | { x: number; y: number; dot: boolean }
  > = {
    L: [-20, 0],
    R: [width + 25, 0],
    P: { x: 0, y: 0, dot: true },
    Q: { x: width, y: 0, dot: true },
  };
  const segments: Record<
    string,
    [string, string] | { points: [string, string]; arrows: string }
  > = {
    axis: { points: ["L", "R"], arrows: "end" },
  };
  for (let i = 0; i <= gaps; i++) {
    const top = `top${i}`;
    const bottom = `bottom${i}`;
    points[top] = [i * spacing, -5];
    points[bottom] = [i * spacing, 5];
    segments[`tick${i}`] = [top, bottom];
  }
  return {
    version: 2,
    points,
    segments,
    labels: {
      P: { text: "P", dx: 0, dy: -22 },
      Q: { text: "Q", dx: 0, dy: -22 },
    },
    style: { font_size: 19, padding: 10 },
  };
}

const ratios = [
  [2, 5],
  [3, 8],
  [4, 7],
  [5, 8],
  [3, 10],
] as const;

export const M1_INTEGER_RATIONAL_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "symmetric-ticks-negative-integer",
    title: "대칭인 두 눈금에서 음의 정수 위치 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "서로 다른 두 점의 절댓값이 같다는 사실로 가려진 원점을 정하고, 분수 단위의 눈금이 어느 음의 정수를 나타내는지 판별한다.",
    make(rng) {
      const d = pick(rng, [3, 5, 7, 9] as const);
      const index = intBetween(
        rng,
        2,
        Math.min(d - 1, Math.floor((19 - d) / 2)),
      );
      const gaps = d + 2 * index;
      const [qNumerator, qDenominator] = simplify(gaps, d);
      const known = fraction(gaps, d);
      const figureSpec = tickFigure(gaps);
      return {
        parameters: { gaps, qNumerator, qDenominator },
        figureSpec,
        stem: tex`그림은 수직선의 일부이고 이웃한 눈금 사이의 간격은 모두 같다. 서로 다른 두 점 $\mathrm{P}$와 $\mathrm{Q}$가 나타내는 수는 절댓값이 같다. 점 $\mathrm{Q}$가 나타내는 수는 $${known}$이다. 두 점 사이에서 음의 정수를 나타내는 눈금은 $\mathrm{P}$에서 오른쪽으로 몇 칸 떨어져 있는가?`,
        answer: index,
        distractors: [index - 1, index + 1, (gaps + d) / 2, (gaps + 1) / 2],
        solution: tex`절댓값은 수직선에서 원점까지의 거리이다. 두 점이 서로 다르고 절댓값이 같으므로 원점은 두 점의 가운데에 있다. 따라서 점 $\mathrm{P}$가 나타내는 수는 $-${known}$이고, 두 점 사이의 거리 $\overline{\mathrm{PQ}}$는 $2\times${known}=\dfrac{${2 * gaps}}{${d}}$이다.

그림에서 두 점 사이는 $${gaps}$칸이므로 한 칸의 길이는 $\dfrac{${2 * gaps}}{${d}}\div${gaps}=\dfrac{2}{${d}}$이다. 점 $\mathrm{P}$가 나타내는 수는 $-3$보다 크므로, 두 점 사이에 음의 정수 눈금이 있다면 $-1$ 또는 $-2$에 해당한다. 각각의 위치가 눈금과 일치하는지 살펴본다.

점 $\mathrm{P}$에서 $-1$까지는 $\dfrac{${gaps}}{${d}}-1=\dfrac{${gaps - d}}{${d}}$만큼 떨어져 있다. 이를 한 칸의 길이로 나누면 $\dfrac{${gaps - d}}{${d}}\div\dfrac{2}{${d}}=\dfrac{${gaps - d}}{2}=${index}$이다. $-2$는 점 $\mathrm{P}$보다 오른쪽에 있더라도 $\dfrac{${gaps - 2 * d}}{2}$칸에 해당한다. 이 분수의 분자 $${gaps}-2\times${d}$는 홀수에서 짝수를 뺀 값이므로 홀수이다. 그래서 $-2$는 눈금에 해당하지 않는다. 음의 정수에 해당하는 눈금은 오른쪽으로 $${index}$칸 떨어져 있다.`,
      };
    },
    solve(stem, _choices, figure) {
      const gaps =
        Object.keys(figure?.segments ?? {}).filter((key) =>
          /^tick\d+$/.test(key),
        ).length - 1;
      if (
        gaps < 1 ||
        gaps > 19 ||
        stableStringify(figure) !== stableStringify(tickFigure(gaps))
      ) {
        return NaN;
      }
      const [qNumerator, qDenominator] = readNumbers(
        stem,
        /점 \$\\mathrm\{Q\}\$가 나타내는 수는 \$\\dfrac\{(\d+)\}\{(\d+)\}\$/,
      );
      const hits = [];
      for (let tick = 1; tick < gaps; tick++) {
        const numerator = (2 * tick - gaps) * qNumerator;
        if (numerator < 0 && numerator % (gaps * qDenominator) === 0)
          hits.push(tick);
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "distance-ratio-picks-negative-integer",
    title: "절댓값의 비와 정수 조건으로 두 점의 배치 판정",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 점이 원점의 같은 쪽과 다른 쪽에 놓인 거리를 각각 해석하고, 음의 정수 조건으로 가능한 위치를 결정한다.",
    make(rng) {
      const [p, q] = pick(rng, ratios);
      const difference = q - p;
      const sum = q + p;
      const magnitudes = Array.from({ length: 16 }, (_, i) => i + 14).filter(
        (m) =>
          m % p !== 0 &&
          (m * difference) % sum !== 0 &&
          (m * sum) % difference !== 0,
      );
      const magnitude = pick(rng, magnitudes);
      const sameSide = intBetween(rng, 0, 1) === 0;
      const parts = sameSide ? difference : sum;
      const [distanceNumerator, distanceDenominator] = simplify(
        magnitude * parts,
        p,
      );
      const distance = fraction(distanceNumerator, distanceDenominator);
      const other = (magnitude * parts) / (sameSide ? sum : difference);
      return {
        parameters: { p, q, distanceNumerator, distanceDenominator },
        stem: tex`수직선 위의 두 점 $\mathrm{P}$, $\mathrm{Q}$가 나타내는 수의 절댓값의 비는 이 순서대로 $${p}:${q}$이다. 두 점 사이의 거리가 $${distance}$이고 점 $\mathrm{P}$가 나타내는 수가 음의 정수일 때, 그 수는?`,
        answer: -magnitude,
        distractors: [
          magnitude,
          -Math.floor(other),
          -Math.ceil(other),
          -Math.floor((magnitude * q) / p),
        ],
        solution: tex`점 $\mathrm{P}$는 원점 왼쪽에 있다. 절댓값의 비가 $${p}:${q}$이므로 $\mathrm{P}$와 $\mathrm{Q}$의 원점까지의 거리는 각각 한 몫의 $${p}$배, $${q}$배이다.

점 $\mathrm{Q}$도 원점 왼쪽에 있으면 두 점 사이의 거리는 원점까지 거리의 차이다. 따라서 두 점 사이는 $${q}-${p}=${difference}$몫이고, 원점에서 $\mathrm{P}$까지의 거리는 $${distance}\times\dfrac{${p}}{${difference}}=${fraction(distanceNumerator * p, distanceDenominator * difference)}$이다.

점 $\mathrm{Q}$가 원점 오른쪽에 있으면 두 점 사이의 거리는 원점까지 거리의 합이다. 따라서 두 점 사이는 $${q}+${p}=${sum}$몫이고, 원점에서 $\mathrm{P}$까지의 거리는 $${distance}\times\dfrac{${p}}{${sum}}=${fraction(distanceNumerator * p, distanceDenominator * sum)}$이다. 점 $\mathrm{Q}$가 원점 ${sameSide ? "왼쪽" : "오른쪽"}에 있을 때 원점에서 $\mathrm{P}$까지의 거리는 $${magnitude}$이다. 이 경우에만 음의 정수 조건을 만족하므로 $\mathrm{P}$가 나타내는 수는 $-${magnitude}$이다.`,
      };
    },
    solve(stem) {
      const [p, q, dNum, dDen] = readNumbers(
        stem,
        /절댓값의 비는 이 순서대로 \$(\d+):(\d+)\$이다.*거리가 \$\\dfrac\{(\d+)\}\{(\d+)\}\$/,
      );
      const limit = Math.floor((dNum * p) / (dDen * (q - p)));
      const hits = [];
      for (let absP = 1; absP <= limit; absP++) {
        const pUnits = absP * dDen;
        const qUnits = [-pUnits - dNum, -pUnits + dNum];
        if (qUnits.some((units) => p * Math.abs(units) === q * pUnits))
          hits.push(-absP);
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
