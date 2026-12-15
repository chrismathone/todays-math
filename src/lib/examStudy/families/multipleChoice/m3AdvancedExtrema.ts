import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이차함수의 최댓값과 최솟값";

const radii = [5, 10, 13, 15, 17, 20, 25].flatMap((factorRadius) => {
  const cases = [];
  for (let inner = 1; inner < factorRadius; inner++) {
    const outer = Math.sqrt(2 * factorRadius ** 2 - inner ** 2);
    if (Number.isInteger(outer) && outer - inner >= 4)
      cases.push({ factorRadius, inner, outer });
  }
  return cases;
});

function splitDistanceSolution(
  center: number,
  axis: number,
  factorRadius: number,
  inner: number,
  outer: number,
) {
  const [a, b] = [center - factorRadius, center + factorRadius];
  const [l, p, q, r] = [
    center - outer,
    center - inner,
    center + inner,
    center + outer,
  ];
  const radiusSquared = factorRadius ** 2;
  const threshold = outer ** 2 - radiusSquared;
  const [left, right] = axis < center ? [l, p] : [q, r];
  const first = (axis - left) ** 2;
  const second = (right - axis) ** 2;
  const conclusion =
    first === second
      ? `두 끝점에서 최솟값이 같으므로 두 입력의 합은 $${left}+${right}=${left + right}$이다.`
      : `더 작은 함숫값은 $${Math.min(first, second)}$이고, 그 값을 만드는 입력은 $${first < second ? left : right}$ 하나이다.`;
  return String.raw`곱을 합과 차로 나타내면 $(x-${a})(x-${b})=((x-${center})+${factorRadius})((x-${center})-${factorRadius})=(x-${center})^2-${radiusSquared}$이다. 절댓값이 $${threshold}$ 이상이므로 곱은 $${threshold}$ 이상이거나 $-${threshold}$ 이하이다. 각각 정리하면 $(x-${center})^2\ge ${radiusSquared}+${threshold}=${outer ** 2}$ 또는 $(x-${center})^2\le ${radiusSquared}-${threshold}=${inner ** 2}$이다.

즉 $|x-${center}|\ge ${outer}$ 또는 $|x-${center}|\le ${inner}$이므로 허용되는 입력은 $x\le ${l}$, $${p}\le x\le ${q}$, $x\ge ${r}$에 있다. 대칭축의 $x$좌표는 $${axis}$이고 $${left}<${axis}<${right}$여서 허용 범위 밖이다. 허용 범위에서 축보다 왼쪽에 있는 수는 모두 $${left}$ 이하이고 오른쪽에 있는 수는 모두 $${right}$ 이상이므로, 축과의 거리는 각각 해당 끝점에서 가장 짧다.

두 끝점에서의 함숫값은 $f(${left})=(${axis}-${left})^2=${first}$, $f(${right})=(${right}-${axis})^2=${second}$이다. ${conclusion}`;
}

const rightTriangles = [
  [10, 8, 6],
  [13, 12, 5],
  [15, 12, 9],
  [17, 15, 8],
  [25, 24, 7],
] as const;

function widthOfCommonValues(
  h: number,
  diagonalLimit: number,
  inward: number,
  outward: number,
  minV: number,
) {
  const productLimit = diagonalLimit ** 2;
  const linearLimit = 3 * outward - h;
  const diagonalMin = (h - diagonalLimit) ** 2;
  const diagonalMax = (h - minV) ** 2;
  const reflectionMin = inward ** 2;
  const reflectionMax = outward ** 2;
  const maximum = Math.max(diagonalMax, reflectionMax);
  const maxSource =
    diagonalMax === reflectionMax
      ? "두 경우의 최댓값이 같다."
      : `${diagonalMax > reflectionMax ? "$u=v$일 때" : "$u<v$일 때"}의 최댓값이 더 크다.`;
  return String.raw`$f(x)=x^2-${2 * h}x+${h ** 2}=(x-${h})^2$이다. 또 $f(v)-f(u)=v^2-u^2-${2 * h}(v-u)=(v-u)(v+u-${2 * h})=0$이다. 따라서 $u=v$이거나 $u<v$이면서 $u+v=${2 * h}$이다.

$u=v$이면 $uv=u^2\le ${productLimit}$이므로 $${minV}\le u\le ${diagonalLimit}$이다. 이때 $v-2u=-u\le ${linearLimit}$이므로 이 범위의 입력은 모두 가능하다. 범위가 축 $x=${h}$의 왼쪽에 있으므로 공통값의 최솟값은 $(${h}-${diagonalLimit})^2=${diagonalMin}$, 최댓값은 $(${h}-${minV})^2=${diagonalMax}$이다.

$u<v$이면 $u=${h}-d$, $v=${h}+d$인 양수 $d$를 놓을 수 있다. $uv=${h ** 2}-d^2\le ${productLimit}$에서 $d^2\ge ${inward ** 2}$이므로 $d\ge ${inward}$이다. 또 $v-2u=3d-${h}\le ${linearLimit}$에서 $d\le ${outward}$이다. $${inward}\le d\le ${outward}<${h}$이면 $0\le u<v\le ${2 * h}$이고 $v>${h}>${minV}$이므로 양 끝을 포함해 모두 가능하다. 공통값은 $d^2$이므로 이 경우의 최솟값은 $${reflectionMin}$, 최댓값은 $${reflectionMax}$이다.

두 경우를 합치면 $${diagonalMin}<${reflectionMin}$이므로 전체의 최솟값은 $${diagonalMin}$이다. ${maxSource} 전체의 최댓값은 $${maximum}$이므로 두 값의 차는 $${maximum}-${diagonalMin}=${maximum - diagonalMin}$이다.`;
}

export const M3_ADVANCED_EXTREMA_MCQ = [
  nativeNumericChoice({
    key: "minimize-after-splitting-an-absolute-product",
    title: "곱의 절댓값 조건으로 나뉜 범위에서 최솟값의 입력 찾기",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "합과 차의 곱을 이용해 절댓값 조건을 서로 떨어진 세 범위로 풀고, 대칭축 양쪽의 두 경계에서 최솟값을 주는 모든 입력을 판단한다.",
    make(rng) {
      const { factorRadius, inner, outer } = pick(rng, radii);
      const center = outer + intBetween(rng, 2, 10);
      const side = pick(rng, [-1, 1]);
      const bias = intBetween(rng, -1, 1);
      const axis = center + side * ((inner + outer) / 2 + bias);
      const nearestInside = center + side * inner;
      const nearestOutside = center + side * outer;
      const sum = nearestInside + nearestOutside;
      const answer = bias < 0 ? nearestInside : bias > 0 ? nearestOutside : sum;
      const a = center - factorRadius;
      const b = center + factorRadius;
      const threshold = outer ** 2 - factorRadius ** 2;
      const wrong = [
        ...new Set([
          nearestInside,
          nearestOutside,
          sum,
          axis,
          center - side * inner,
          2 * (center + outer),
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { a, b, axis, threshold },
        stem: String.raw`이차함수 $f(x)=(x-${axis})^2$에서 $x$는 $|(x-${a})(x-${b})|\ge ${threshold}$를 만족하는 실수이다. $f(x)$를 최소로 만드는 모든 $x$의 합은?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: splitDistanceSolution(
          center,
          axis,
          factorRadius,
          inner,
          outer,
        ),
      };
    },
    solve(stem) {
      const [axis, a, b, threshold] = readNumbers(
        stem,
        /f\(x\)=\(x-(\d+)\)\^2.*\|\(x-(\d+)\)\(x-(\d+)\)\|\\ge (\d+)/,
      );
      const product = (x: number) => (x - a) * (x - b);
      if (Math.abs(product(axis)) >= threshold) return axis;

      // The sampled conditions have integral boundaries. Starting at the
      // vertex, the first admissible offset gives all minimizing inputs.
      for (let distance = 1; distance <= b + threshold; distance++) {
        const hits = [axis - distance, axis + distance].filter(
          (x) => Math.abs(product(x)) >= threshold,
        );
        if (hits.length) return hits.reduce((sum, x) => sum + x, 0);
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "common-quadratic-height-diagonal-and-reflection",
    title: "같은 함숫값을 만드는 두 입력에서 극값의 차 찾기",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "높이 차를 인수분해해 두 입력이 같은 경우와 축을 사이에 둔 경우를 분리하고, 곱과 일차부등식으로 각 경우의 극값을 판정한다.",
    make(rng) {
      const [h, diagonalLimit, inward] = pick(rng, rightTriangles);
      const outward = intBetween(
        rng,
        Math.max(inward + 1, Math.ceil(h / 3)),
        h - 2,
      );
      const minV = h - outward + intBetween(rng, -1, 1);
      const productLimit = diagonalLimit ** 2;
      const linearLimit = 3 * outward - h;
      const diagonalMin = (h - diagonalLimit) ** 2;
      const diagonalMax = (h - minV) ** 2;
      const maximum = Math.max(diagonalMax, outward ** 2);
      const answer = maximum - diagonalMin;
      const wrong = [
        ...new Set([
          h ** 2 - diagonalMin,
          h ** 2,
          diagonalMax - diagonalMin,
          outward ** 2 - inward ** 2,
          maximum,
          h ** 2 + diagonalMin,
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { h, minV, productLimit, linearLimit },
        stem: String.raw`이차함수 $f(x)=x^2-${2 * h}x+${h ** 2}$가 있다. 두 실수 $u,v$는 $0\le u\le v\le ${2 * h}$, $v\ge ${minV}$, $uv\le ${productLimit}$, $v-2u\le ${linearLimit}$를 만족한다. $f(u)=f(v)$일 때, 이 공통값의 최댓값에서 최솟값을 뺀 값은?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: widthOfCommonValues(h, diagonalLimit, inward, outward, minV),
      };
    },
    solve(stem) {
      const [coefficient, constant, upper, minV, productLimit, linearLimit] =
        readNumbers(
          stem,
          /f\(x\)=x\^2-(\d+)x\+(\d+).*\$0\\le u\\le v\\le (\d+)\$, \$v\\ge (\d+)\$, \$uv\\le (\d+)\$, \$v-2u\\le (\d+)\$/,
        );
      const f = (x: number) => x ** 2 - coefficient * x + constant;
      // Both equal-height branches give continuous ranges whose endpoints
      // are integral for the generated parameters.
      const heights = [];
      for (let u = 0; u <= upper; u++) {
        for (let v = Math.max(minV, u); v <= upper; v++) {
          if (
            u * v <= productLimit &&
            v - 2 * u <= linearLimit &&
            f(u) === f(v)
          )
            heights.push(f(u));
        }
      }
      return Math.max(...heights) - Math.min(...heights);
    },
  }),
];
