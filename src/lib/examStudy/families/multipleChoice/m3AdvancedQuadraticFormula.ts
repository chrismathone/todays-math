import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이차방정식의 근의 공식과 응용";
const tex = String.raw;

const squareCases = [4, 6, 7, 8, 9, 10, 11, 12].flatMap((productMagnitude) =>
  [2, 3, 4, 5].flatMap((linearMagnitude) =>
    Number.isInteger(Math.sqrt(linearMagnitude ** 2 + 4 * productMagnitude))
      ? []
      : [{ productMagnitude, linearMagnitude }],
  ),
);

const commonCases = [
  { p: 1, q: 3, s: 3, settings: [-5, -4, -3, -1, 4] },
  { p: 2, q: 4, s: 4, settings: [-8, -7, -2, -1, 5] },
  { p: 2, q: 5, s: 5, settings: [-7, -6, -5, -1, 6] },
  { p: 1, q: 4, s: 4, settings: [-4, -3, -2, -1, 5] },
  { p: 2, q: 6, s: 5, settings: [-12, -11, -10, -1, 7] },
  { p: 3, q: 5, s: 6, settings: [-7, -6, -5, -1, 6] },
  { p: 3, q: 6, s: 5, settings: [-44, -43, -42, -1, 7, 8, 9] },
];

function choicesFor(
  answer: number,
  candidates: number[],
): [number, number, number, number] {
  const values = [...new Set(candidates)].filter((value) => value !== answer);
  return [values[0]!, values[1]!, values[2]!, values[3]!];
}

export const M3_ADVANCED_QUADRATIC_FORMULA_MCQ = [
  nativeNumericChoice({
    key: "recover-signed-coefficients-from-squared-roots",
    title: "제곱한 두 근과 제곱의 순서로 원래 계수 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 근을 제곱하면 사라지는 부호를 근의 공식에서 얻은 세 관계와 원래 두 근의 부호 조건으로 복원한다.",
    make(rng) {
      const { productMagnitude, linearMagnitude } = pick(rng, squareCases);
      const lowerSquareLarger = pick(rng, [true, false]);
      const sumSquares = linearMagnitude ** 2 + 2 * productMagnitude;
      const productSquares = productMagnitude ** 2;
      const b = lowerSquareLarger ? linearMagnitude : -linearMagnitude;
      const c = -productMagnitude;
      const answer = b + c;
      const comparison = lowerSquareLarger ? "크다" : "작다";
      return {
        parameters: { productMagnitude, linearMagnitude, lowerSquareLarger },
        stem: tex`이차방정식 $x^2+bx+c=0$의 두 실근을 $u,v$라 하자. $u<0<v$이고 $u^2$은 $v^2$보다 ${comparison}. 두 수 $u^2,v^2$가 이차방정식 $y^2-${sumSquares}y+${productSquares}=0$의 두 근일 때, $b+c$의 값을 구하시오.`,
        answer,
        distractors: choicesFor(answer, [
          -b + c,
          b - c,
          -b - c,
          c,
          b,
          answer + 1,
          answer - 1,
        ]),
        solution: tex`$y$에 대한 식에서 두 근이 $u^2,v^2$이므로 왼쪽은 $(y-u^2)(y-v^2)$이다. 전개하여 계수를 맞추면 $u^2+v^2=${sumSquares}$, $u^2v^2=${productSquares}$이다.

원래 식에 근의 공식을 쓰면 $u=\dfrac{-b-\sqrt{b^2-4c}}2$, $v=\dfrac{-b+\sqrt{b^2-4c}}2$이다. 두 식을 더하면 $u+v=-b$이고, 곱하면 $uv=\dfrac{b^2-(b^2-4c)}4=c$이다. 따라서 $c^2=(uv)^2=u^2v^2=${productSquares}$이다. $u<0<v$에서 $uv<0$이므로 $c=-${productMagnitude}$이다.

또 $(u+v)^2=u^2+v^2+2uv$이므로 $b^2=${sumSquares}+2\times(-${productMagnitude})=${linearMagnitude ** 2}$이다. $u<0<v$이고 $u^2$이 $v^2$보다 ${lowerSquareLarger ? "크므로 $-u>v$이다. 따라서 $u+v<0$이고 $b=-(u+v)>0$" : "작으므로 $-u<v$이다. 따라서 $u+v>0$이고 $b=-(u+v)<0$"}이다. 이에 따라 $b=${b}$이다. 이 계수로 근의 공식을 적용하면 근호 안은 $${linearMagnitude ** 2 + 4 * productMagnitude}$로 양수이고 두 근의 곱은 $-${productMagnitude}$이다. 두 근의 제곱합과 제곱의 곱은 처음 식의 계수와 맞고, $b$의 부호에 따라 제곱의 순서도 맞는다. 따라서 $b+c=${b}-${productMagnitude}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [sum, product] = readNumbers(stem, /y\^2-(\d+)y\+(\d+)=0/);
      const direction =
        /\$u<0<v\$이고 \$u\^2\$은 \$v\^2\$보다 (크다|작다)\./.exec(stem)?.[1];
      if (!direction) return NaN;
      const lowerSquareLarger = direction === "크다";
      const rootGap = Math.sqrt(sum * sum - 4 * product);
      const smallSquare = (sum - rootGap) / 2;
      const largeSquare = (sum + rootGap) / 2;
      if (!(largeSquare > smallSquare && smallSquare > 0)) return NaN;
      const u = -Math.sqrt(lowerSquareLarger ? largeSquare : smallSquare);
      const v = Math.sqrt(lowerSquareLarger ? smallSquare : largeSquare);
      // Expand (x-u)(x-v) after reconstructing the signed pair directly.
      const result = u * v - u - v;
      const rounded = Math.round(result);
      return Math.abs(result - rounded) < 1e-9 ? rounded : NaN;
    },
  }),
  nativeNumericChoice({
    key: "count-positive-common-roots-when-quadratics-coincide",
    title: "두 이차방정식이 일치하는 경우를 포함해 양의 공통근 판정",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 식의 차가 항상 0인 경우와 공통근이 하나로 제한되는 경우를 나누고, 근의 공식의 제곱근과 정수 조건을 각각 적용한다.",
    make(rng) {
      const { p, q, s, settings } = pick(rng, commonCases);
      const setting = pick(rng, settings);
      const odd = 2 * p + 1;
      const linear = 4 * s - 2 * q - odd;
      const constant = q * odd;
      const specialConstant = linear * setting + constant;
      const radical = (2 * s) ** 2 - 2 * specialConstant;
      const specialPositive =
        radical < 0 ? 0 : radical === 0 || specialConstant <= 0 ? 1 : 2;
      const answer = q + (specialPositive === 1 ? setting : 0);
      const factor = setting < 0 ? `t+${-setting}` : `t-${setting}`;
      const special =
        radical < 0
          ? tex`근호 안이 음수이므로 실근이 없다.`
          : radical === 0
            ? tex`근호 안이 $0$이므로 중근은 $\dfrac{${2 * s}}2=${s}$이다. 이 양의 실수 하나가 두 식을 만족한다.`
            : specialConstant === 0
              ? tex`$\sqrt{${radical}}=${2 * s}$이므로 두 근은 $0$과 $${2 * s}$이고, 양의 실수는 $${2 * s}$ 하나이다.`
              : specialConstant < 0
                ? tex`$${radical}>${2 * s}^2$이므로 $\sqrt{${radical}}>${2 * s}$이다. 뺀 쪽은 음수이고 더한 쪽은 양수이다.`
                : tex`$0<${radical}<${2 * s}^2$이므로 $0<\sqrt{${radical}}<${2 * s}$이다. 뺀 쪽도 양수이므로 서로 다른 양의 실수가 두 개이다.`;
      return {
        parameters: { p, q, s, setting },
        stem: tex`$t$는 정수이고 $P(x)=2x^2-${4 * s}x+${linear}t+${constant}$이다. 두 방정식 $P(x)=0$, $P(x)+(${factor})(x-t)=0$을 모두 만족시키는 양의 실수 $x$가 정확히 하나인 경우의 $t$를 모두 더한 값을 구하시오.`,
        answer,
        distractors: choicesFor(answer, [
          q,
          q + setting,
          setting,
          -q,
          q - setting,
          answer + 1,
          answer - 1,
        ]),
        solution: tex`둘째 방정식에서 첫째 방정식을 빼면 $(${factor})(x-t)=0$이다. $t\ne${setting}$이면 $x=t$만 두 방정식의 공통근이 될 수 있다. $P(t)=2t^2-${4 * s}t+${linear}t+${constant}$이므로 $P(t)=0$을 정리하면 $2t^2-${2 * q + odd}t+${constant}=(t-${q})(2t-${odd})=0$이다. 이 식의 해는 $t=${q}$와 $t=\dfrac{${odd}}2$이다. $${odd}$는 홀수이므로 뒤의 값은 정수가 아니다. $t=${q}$는 $${setting}$과 다르고, 이때 양의 실수 $x=${q}$가 두 방정식을 만족한다.

$t=${setting}$이면 두 방정식이 같은 식이다. $P(x)$의 상수항은 $${linear}\times(${setting})+${constant}=${specialConstant}$이다. 근의 공식에서 근호 안을 정리하면 $(-${4 * s})^2-8\times(${specialConstant})=4\times(${radical})$이다. ${radical < 0 ? special : tex`따라서 실근은 $\dfrac{${2 * s}\pm\sqrt{${radical}}}{2}$로 주어진다. ${special}`}

따라서 ${specialPositive === 1 ? tex`조건을 만족하는 정수는 $${q}$와 $${setting}$이고, 그 합은 $${q}+(${setting})=${answer}$이다.` : tex`조건을 만족하는 정수는 $${q}$ 하나이고, 구하는 값은 $${answer}$이다.`}`,
      };
    },
    solve(stem) {
      const [linearX, linearT, constant, signedSetting] = readNumbers(
        stem,
        /^\$t\$는 정수이고 \$P\(x\)=2x\^2-(\d+)x\+(\d+)t\+(\d+).*P\(x\)\+\(t([+-]\d+)\)\(x-t\)=0\$을 모두 만족시키는 양의 실수 \$x\$가 정확히 하나/,
      );
      const setting = -signedSetting;
      // Outside this bound, P(t)'s square term outweighs both lower terms.
      const bound =
        1 + Math.abs(linearT - linearX) + constant + Math.abs(setting);
      let answer = 0;
      for (let t = -bound; t <= bound; t++) {
        const right = linearT * t + constant;
        const square = linearX ** 2 - 8 * right;
        if (square < 0) continue;
        const gap = Math.sqrt(square);
        const roots = new Set([(linearX - gap) / 4, (linearX + gap) / 4]);
        const positiveShared = [...roots].filter(
          (root) => root > 0 && (t === setting || Math.abs(root - t) < 1e-9),
        );
        if (positiveShared.length === 1) answer += t;
      }
      return answer;
    },
  }),
];
