import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "일차부등식의 응용";
const tex = String.raw;
const paren = (n: number) => (n < 0 ? `(${n})` : String(n));
const coefficientPairs = [
  [2, 5],
  [4, 3],
  [2, 6],
  [4, 2],
  [3, 2],
  [3, 7],
] as const;

export const M2_INEQUALITY_APPLICATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "least-correction-for-all-readings",
    title: "범위의 모든 수에서 부등식이 성립하는 최소 보정값",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "분모를 없앤 뒤 양변의 변화량을 비교해 주어진 구간의 어느 끝에서 가장 강한 조건이 생기는지 판단한다.",
    make(rng) {
      const [m, n] = pick(rng, coefficientPairs);
      const a = intBetween(rng, 3, 10);
      const b = intBetween(rng, 21, 38);
      const low = -intBetween(rng, 4, 10);
      const high = intBetween(rng, 4, 10);
      const slope = 2 * n - 3 * m;
      const constant = 2 * b - 3 * a;
      const worst = slope > 0 ? high : low;
      const other = slope > 0 ? low : high;
      const maximum = slope * worst + constant;
      const answer = Math.floor(maximum / 6) + 1;
      return {
        parameters: { m, n, a, b, low, high },
        stem: tex`$${low}\le x\le${high}$인 모든 유리수 $x$에 대해 $\dfrac{${m}x+${a}}{2}+k>\dfrac{${n}x+${b}}{3}$가 성립하도록 하는 정수 $k$의 최솟값은?`,
        answer,
        distractors: [
          answer - 1,
          answer + 1,
          Math.floor((slope * other + constant) / 6) + 1,
          Math.floor(constant / 6) + 1,
        ],
        solution: tex`양변에 양수 $6$을 곱하면 $3(${m}x+${a})+6k>2(${n}x+${b})$이다. 괄호를 풀어 정리하면 $6k>(${2 * n}-${3 * m})x+(${2 * b}-${3 * a})$, 즉 $6k>${slope}x+${constant}$이다.

$x$의 계수가 ${slope > 0 ? "양수" : "음수"}이므로 $x$가 커질수록 오른쪽의 값은 ${slope > 0 ? "커진다" : "작아진다"}. 따라서 주어진 범위에서 오른쪽의 값이 가장 큰 곳은 $x=${worst}$이며, 그 값은 $${paren(slope)}\times${paren(worst)}+${constant}=${maximum}$이다. 모든 $x$에 대해 성립하려면 이 값보다도 $6k$가 커야 한다.

$6\times${answer - 1}=${6 * (answer - 1)}\le${maximum}$이므로 $k=${answer - 1}$일 때 조건을 만족하지 못하며, 그보다 작은 정수에서도 성립하지 않는다. 반면 $6\times${answer}=${6 * answer}>${maximum}$이므로 구하는 최솟값은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [low, high, m, a, n, b] = readNumbers(
        stem,
        /\$(-?\d+)\\le x\\le(\d+)\$인.*\\dfrac\{(\d+)x\+(\d+)\}\{2\}\+k>\\dfrac\{(\d+)x\+(\d+)\}\{3\}/,
      );
      const bound =
        (3 * m + 2 * n) * Math.max(Math.abs(low), high) + 3 * a + 2 * b;
      for (let k = -bound; k <= bound; k++) {
        if ([low, high].every((x) => (m * x + a) / 2 + k > (n * x + b) / 3))
          return k;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "triangle-after-transferring-length",
    title: "길이를 옮긴 뒤 삼각형을 만들기 시작하는 경계",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: "\\,\\mathrm{cm}",
    basis:
      "두 막대 사이에 길이를 옮겨도 전체 길이가 일정하다. 삼각형의 변 길이 조건을 각 막대가 전체의 절반보다 짧아야 한다는 하나의 기준으로 바꾼다.",
    make(rng) {
      const b = intBetween(rng, 8, 23);
      const c = intBetween(rng, 25, 34);
      const excess = intBetween(rng, 6, 20);
      const a = b + c + excess;
      const total = a + b + c;
      const half = total / 2;
      const bound = a - half;
      const answer = Math.floor(bound) + 1;
      return {
        parameters: { a, b, c },
        stem: tex`가, 나, 다 세 막대의 길이는 각각 $${a}\,\mathrm{cm}$, $${b}\,\mathrm{cm}$, $${c}\,\mathrm{cm}$이다. 가 막대의 한쪽 끝에서 정수 센티미터만큼 잘라 낸 부분을 나 막대의 끝에 일직선으로 붙인다. 이어 붙일 때 길이의 손실은 없다. 가에 남은 막대, 나에 이어 붙인 막대, 다 막대를 삼각형의 세 변으로 모두 쓰려면 가에서 처음에 최소 얼마의 길이를 잘라야 하는가?`,
        answer,
        distractors: [answer - 1, answer + 1, excess, Math.ceil(half - b) - 1],
        solution: tex`잘라 옮기는 길이를 $x\,\mathrm{cm}$라 하면 세 막대의 길이는 $${a}-x$, $${b}+x$, $${c}$이다. 옮긴 길이만큼 한쪽에서 줄고 다른 쪽에서 늘어나므로 전체 길이는 $${a}+${b}+${c}=${total}\,\mathrm{cm}$ 그대로이다.

삼각형을 만들려면 어느 변도 나머지 두 변의 길이의 합 이상이 될 수 없다. 즉 각 변의 길이와 나머지 두 변의 합을 비교하면, 각 변의 길이가 전체 길이의 절반인 $${total}\div2=${half}$보다 짧아야 한다. 가에 남은 막대에 이 기준을 적용하면 $${a}-x<${half}$이다. 양변에 $x$를 더한 뒤 $${half}$를 빼면 $x>${a}-${half}=${bound}$이다.

따라서 정수 $x$는 $${answer}$ 이상이어야 한다. $x=${answer}$일 때 세 길이는 $${a}-${answer}=${a - answer}$, $${b}+${answer}=${b + answer}$, $${c}$이며, 모두 양수이고 $${half}$보다 작다. 이때 삼각형을 만들 수 있으므로 잘라 옮길 최소 길이는 $${answer}\,\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(
        stem,
        /세 막대의 길이는 각각 \$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      for (let x = 1; x < a; x++) {
        const [lo, mid, hi] = [a - x, b + x, c].sort((p, q) => p - q);
        if (lo + mid > hi) return x;
      }
      return NaN;
    },
  }),
];
