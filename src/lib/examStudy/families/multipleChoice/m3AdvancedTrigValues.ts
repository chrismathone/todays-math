import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각비의 값";
const tex = String.raw;

const legs = [
  [3, 5],
  [4, 7],
  [5, 8],
  [6, 11],
  [7, 9],
  [7, 25],
  [8, 13],
  [9, 14],
  [10, 13],
  [11, 17],
  [12, 15],
] as const;
const referencePairs = [
  [3, 2],
  [4, 3],
  [5, 3],
  [5, 4],
] as const;

function fourDistractors(
  answer: number,
  candidates: number[],
): [number, number, number, number] {
  const wrong = [...new Set(candidates)].filter(
    (value) => value > 0 && value !== answer,
  );
  return [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!];
}

export const M3_ADVANCED_TRIG_VALUES_MCQ = [
  nativeNumericChoice({
    key: "common-hypotenuse-from-sine-and-tangent-equality",
    title: "같은 빗변을 가진 두 삼각형에서 사인과 탄젠트가 같을 때 길이 판정",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "피타고라스 정리로 두 삼각비를 같은 빗변 길이로 나타내고, 제곱해서 생긴 두 경우 중 빗변 조건에 맞는 쪽을 고른다.",
    make(rng) {
      const [shorter, longer] = pick(rng, legs);
      const scale = pick(rng, [1, 2, 3]);
      const a = scale * shorter;
      const b = scale * longer;
      const a2 = a * a,
        b2 = b * b;
      const d = b2 - a2;
      const boundary = Math.sqrt(b2 + b * Math.sqrt(d));
      const before = Math.floor(boundary);
      const answer = before + 1;
      const beforeSquare = before * before - b2;
      const afterSquare = answer * answer - b2;
      const equality = beforeSquare ** 2 === b2 * d;
      return {
        parameters: { a, b },
        stem: tex`두 직각삼각형의 빗변 길이는 모두 $h$이다. 첫째 삼각형의 한 예각을 $u$, 둘째 삼각형의 한 예각을 $v$라 하자. $u$에 접한 직각변의 길이는 $${a}$이고 $v$에 접한 직각변의 길이는 $${b}$이다. $\sin u=\tan v$일 때, $h$보다 큰 가장 작은 자연수를 구하시오.`,
        answer,
        distractors: fourDistractors(answer, [
          before,
          b + 1,
          answer + 1,
          answer - 2,
          answer + 2,
          answer + 3,
          answer - 3,
        ]),
        solution: tex`첫째 삼각형에서 $u$의 맞은편 직각변의 길이는 피타고라스 정리에 따라 $\sqrt{h^2-${a2}}$이고, 둘째에서 $v$의 맞은편 직각변의 길이는 $\sqrt{h^2-${b2}}$이다. 사인의 분모는 빗변 길이이고 탄젠트의 분모는 각에 접한 직각변의 길이이므로 $\sin u=\dfrac{\sqrt{h^2-${a2}}}{h}$, $\tan v=\dfrac{\sqrt{h^2-${b2}}}{${b}}$이다.

두 값이 양수이므로 같다는 조건을 양변을 제곱한 식으로 바꾸어도 된다. $H=h^2$이라 놓으면 $\dfrac{H-${a2}}{H}=\dfrac{H-${b2}}{${b2}}$이므로 $${b2}(H-${a2})=H(H-${b2})$이다. 전개하면 $H^2-2\times${b2}H+${b2}\times${a2}=0$이고, 완전제곱식으로 정리하면 $(H-${b2})^2=${b2}(\,${b2}-${a2}\,)=${b2}\times${d}$이다. $h$는 둘째 삼각형의 빗변이므로 $h>${b}$이다. 따라서 $H-${b2}$은 양수이며, 양의 제곱근을 취해 $H-${b2}=${b}\sqrt{${d}}$를 얻는다. 이 $H$는 $${a2}$와 $${b2}$보다 크므로 두 맞은편 변의 길이가 모두 양수이고, 제곱하기 전의 조건도 성립한다.

$${before}^2-${b2}=${beforeSquare}$이고 $${answer}^2-${b2}=${afterSquare}$이다. 이 두 값은 음수가 아니고 $${beforeSquare}^2${equality ? "=" : "<"}${b2}\times${d}<${afterSquare}^2$이다. 따라서 $${beforeSquare}${equality ? "=" : "<"}H-${b2}<${afterSquare}$이고, 양변에 $${b2}$을 더해 제곱근을 취하면 $${before}${equality ? "=" : "<"}h<${answer}$이다. $h$보다 커야 하므로 필요한 자연수는 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(
        stem,
        /\$u\$에 접한 직각변의 길이는 \$(\d+)\$이고 \$v\$에 접한 직각변의 길이는 \$(\d+)\$이다/,
      );
      if (
        a <= 0 ||
        a >= b ||
        !stem.includes("$\\sin u=\\tan v$") ||
        !stem.includes("$h$보다 큰 가장 작은 자연수")
      )
        return NaN;
      // Compare tan²(v) and sin²(u) at integer lengths without rounding.
      for (let h = b + 1; h <= 2 * b; h++) {
        if ((h * h - b * b) * h * h > (h * h - a * a) * b * b) return h;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "one-of-sine-cosine-exceeds-reference-triangle-sine",
    title: "사인과 코사인 중 하나만 기준 사인을 넘는 길이 세기",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 빗변을 피타고라스 정리로 구한 뒤 기준 사인의 두 비교에서 생긴 정수 구간을 겹침과 경계에 따라 판정한다.",
    make(rng) {
      const [longer, shorter] = pick(rng, referencePairs);
      const largeReference = pick(rng, [true, false]);
      const [p, q] = largeReference ? [longer, shorter] : [shorter, longer];
      const a = p * q * pick(rng, [1, 2]) + pick(rng, [-2, 0, 1]);
      const sineCut = (a * p) / q;
      const cosineCut = (a * q) / p;
      const low = Math.max(1, Math.floor(Math.min(sineCut, cosineCut)) - 2);
      const high = Math.ceil(Math.max(sineCut, cosineCut)) + 3;
      const leftEnd = largeReference
        ? Math.ceil(cosineCut) - 1
        : Math.floor(sineCut);
      const rightStart = largeReference
        ? Math.floor(sineCut) + 1
        : Math.ceil(cosineCut);
      const left = leftEnd - low + 1;
      const right = high - rightStart + 1;
      const answer = left + right;
      const middle = largeReference
        ? tex`$\dfrac{${a * q}}{${p}}<\dfrac{${a * p}}{${q}}$이다. 작은 경계 미만에서는 코사인만 크고, 큰 경계 초과에서는 사인만 크다. 그 사이와 두 경계에서는 둘 다 기준보다 크지 않다.`
        : tex`$\dfrac{${a * p}}{${q}}<\dfrac{${a * q}}{${p}}$이다. 두 경계 사이에서는 사인과 코사인이 모두 기준보다 크다. 작은 경계 이하에서는 코사인만 크고, 큰 경계 이상에서는 사인만 크다. 경계에 있을 때에는 하나가 기준과 같아서 더 큰 값으로 세지 않는다.`;
      return {
        parameters: { a, p, q, low, high },
        stem: tex`첫째 직각삼각형의 한 예각을 $u$라 한다. $u$에 접한 직각변의 길이는 $${a}$이고 맞은편 직각변의 길이는 자연수 $n$이다. 둘째 직각삼각형의 한 예각 $v$에 접한 직각변의 길이는 $${q}$이고 맞은편 직각변의 길이는 $${p}$이다. $${low}\le n\le${high}$일 때, $\sin u$와 $\cos u$ 중 정확히 하나만 $\sin v$보다 큰 $n$의 개수를 구하시오.`,
        answer,
        distractors: fourDistractors(answer, [
          left,
          right,
          high - low + 1,
          answer - 1,
          answer + 1,
          answer + 2,
          answer - 2,
        ]),
        solution: tex`피타고라스 정리로 첫째 삼각형의 빗변은 $\sqrt{${a * a}+n^2}$이고 둘째 삼각형의 빗변은 $\sqrt{${q * q}+${p * p}}$이다. 따라서 $\sin u=\dfrac{n}{\sqrt{${a * a}+n^2}}$, $\cos u=\dfrac{${a}}{\sqrt{${a * a}+n^2}}$, $\sin v=\dfrac{${p}}{\sqrt{${q * q + p * p}}}$이다.

세 값은 모두 양수이므로 제곱한 값의 대소를 비교해도 된다. $\sin u>\sin v$의 양변을 제곱한 다음 두 분모를 곱하면 $(${p * p}+${q * q})n^2>${p * p}(${a * a}+n^2)$이다. 양변에서 $${p * p}n^2$을 빼고 양의 제곱근을 비교하면 $${q}n>${p * a}$, 즉 $n>\dfrac{${p * a}}{${q}}$이다. $\cos u>\sin v$에서는 $(${p * p}+${q * q})\times${a * a}>${p * p}(${a * a}+n^2)$이므로 $${q * q}\times${a * a}>${p * p}n^2$이다. 같은 방법으로 $${q * a}>${p}n$, 즉 $n<\dfrac{${q * a}}{${p}}$이다.

${middle} 따라서 주어진 자연수 범위에서 $${low}\le n\le${leftEnd}$ 또는 $${rightStart}\le n\le${high}$이다. 이 두 범위는 겹치지 않으므로 모두 $(${leftEnd}-${low}+1)+(${high}-${rightStart}+1)=${left}+${right}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, q, p, low, high] = readNumbers(
        stem,
        /\$u\$에 접한 직각변의 길이는 \$(\d+)\$이고.*\$v\$에 접한 직각변의 길이는 \$(\d+)\$이고 맞은편 직각변의 길이는 \$(\d+)\$이다\. \$(\d+)\\le n\\le(\d+)\$/,
      );
      if (
        !stem.includes(
          "$\\sin u$와 $\\cos u$ 중 정확히 하나만 $\\sin v$보다 큰",
        )
      )
        return NaN;
      const reference2 = p * p + q * q;
      let count = 0;
      for (let n = low; n <= high; n++) {
        const comparison = (a * a + n * n) * p * p;
        const sine = n * n * reference2 > comparison;
        const cosine = a * a * reference2 > comparison;
        if (sine !== cosine) count++;
      }
      return count;
    },
  }),
];
