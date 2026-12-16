import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_SYSTEMS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "difference-first-elimination",
    title: "계수가 서로 바뀐 두 식에서 합을 찾기",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화중",
    basis:
      "두 식을 바로 빼면 한 미지수가 없어지지 않는 상황에서 차를 먼저 구해 나머지를 푼다.",
    make(rng) {
      const a = intBetween(rng, 2, 7),
        b = intBetween(rng, 3, 8);
      const y = intBetween(rng, 2, 6),
        x = 2 * y + intBetween(rng, 1, 5);
      const M = a * x + b * y,
        N = (a + 1) * x + (b - 1) * y;
      return {
        parameters: { a, b, M, N },
        stem: `연립방정식 $${a}x+${b}y=${M}$, $${a + 1}x+${b - 1}y=${N}$의 해가 $(x,y)$일 때, $x+y$의 값은?`,
        answer: x + y,
        distractors: [x, y, x - y, 2 * (x + y)],
        solution: `둘째 식에서 첫째 식을 빼면 $x-y=${N - M}$이다. 따라서 $x=y+${N - M}$이며, 첫째 식에 넣으면 $${a}(y+${N - M})+${b}y=${M}$이다. 정리하면 $y=${y}$이고 $x=${x}$이다. 그러므로 $x+y=${x + y}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, M, c, d, N] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$/,
      );
      const determinant = a * d - b * c;
      return (M * d - b * N + a * N - M * c) / determinant;
    },
  }),
  nativeNumericChoice({
    key: "absolute-average-system-two-branches",
    title: "평균의 차이에 관한 두 가지 연립방정식",
    grade: "중2",
    section: "여러 가지 연립방정식의 풀이",
    difficulty: "심화상",
    basis:
      "분수와 절댓값이 있는 두 조건을 같은 변수의 서로 다른 두 연립방정식으로 바꾸어 각각 푼다.",
    make(rng) {
      const c = 2 * intBetween(rng, 2, 6);
      const b = intBetween(rng, 2, 5);
      const a = 3 * c + b + intBetween(rng, 2, 7);
      return {
        parameters: { a, b, c },
        stem: `양의 정수 $x,y$가 $\\left|\\dfrac{x+y}2-${a}\\right|=${b}$와 $\\dfrac{x-y}3=${c}$를 동시에 만족한다. 가능한 $x$의 값을 모두 더하면?`,
        answer: 2 * a + 3 * c,
        distractors: [
          2 * a,
          2 * a - 3 * c,
          2 * a + 3 * c - 2 * b,
          2 * a + 6 * c,
        ],
        solution: `첫 식에서 $x+y$는 $2(${a}-${b})=${2 * (a - b)}$ 또는 $2(${a}+${b})=${2 * (a + b)}$이다. 둘째 식에서는 $x-y=${3 * c}$이다. 각 경우에 합의 식과 차의 식을 더하고 $2$로 나누면 $x=${a - b + (3 * c) / 2}$ 또는 $x=${2 * a + 3 * c - 2 * b}$이다. 두 경우에서 $y$도 양의 정수이므로 $x$의 합은 $${2 * a + 3 * c}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(
        stem,
        /\\dfrac\{x\+y\}2-(\d+)\\right\|=(\d+)\$와 \$\\dfrac\{x-y\}3=(\d+)/,
      );
      let sum = 0;
      for (let x = 1; x <= 2 * (a + b); x++) {
        const y = x - 3 * c;
        if (y > 0 && Math.abs((x + y) / 2 - a) === b) sum += x;
      }
      return sum;
    },
  }),
  nativeNumericChoice({
    key: "reconstruct-two-original-system-sides",
    title: "더한 식과 배수로 뺀 식에서 원래 식의 우변 복원",
    grade: "중2",
    section: "연립방정식의 풀이의 응용",
    difficulty: "심화중",
    basis:
      "원래 두 식에 대한 가감 관계를 읽고, 변형된 결과에서 우변을 역으로 복원한다.",
    make(rng) {
      const a = intBetween(rng, 32, 44),
        b = intBetween(rng, 2, 6);
      const k = intBetween(rng, 2, 4);
      return {
        parameters: { a, b, k },
        stem: `연립방정식 $2x+y=A$, $x-2y=B$에서 두 식의 양변을 더하면 $3x-y=${a + b}$이다. 첫째 식의 양변에서 둘째 식 양변의 $${k}$배를 빼면 $(2-${k})x+(1+${2 * k})y=${a - k * b}$이다. $A-B$의 값은?`,
        answer: a - b,
        distractors: [a + b, a - k * b, a, b],
        solution: `첫 기록의 우변은 $A+B=${a + b}$이고, 두 번째 기록의 우변은 $A-${k}B=${a - k * b}$이다. 두 식을 빼면 $${k + 1}B=${(k + 1) * b}$이므로 $B=${b}$이다. 이를 첫 식에 넣으면 $A=${a}$이고, 따라서 $A-B=${a - b}$이다.`,
      };
    },
    solve(stem) {
      const [sum, k, diff] = readNumbers(
        stem,
        /3x-y=(-?\d+)\$이다.*양변의 \$(\d+)\$배.*\)y=(-?\d+)\$/,
      );
      for (let A = 1; A < sum; A++) {
        const B = sum - A;
        if (A - k * B === diff) return A - B;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "infinite-system-with-cross-scaled-coefficients",
    title: "해가 무수히 많을 때 두 계수 복원",
    grade: "중2",
    section: "해가 특수한 연립방정식",
    difficulty: "심화중",
    basis:
      "무수히 많은 해를 갖는 두 직선의 계수와 우변의 비가 같음을 이용해 서로 다른 두 매개변수를 찾는다.",
    make(rng) {
      const n = intBetween(rng, 2, 7),
        m = intBetween(rng, n + 2, n + 8),
        k = intBetween(rng, 2, 5);
      const r = intBetween(rng, 10, 18);
      return {
        parameters: { m, n, k, r },
        stem: `연립방정식 $ax-${n}y=${r}$, $${m * k}x-by=${r * k}$의 해가 무수히 많다. $a+b$의 값은?`,
        answer: m + n * k,
        distractors: [m + n, m * k + n * k, m * k + n, m + n * k + 1],
        solution: `두 식이 같은 직선을 나타내려면 한 식의 양변에 같은 수를 곱하여 다른 식이 되어야 한다. 둘째 식의 우변은 첫째 식의 우변의 $${k}$배이므로 $x$의 계수와 $y$의 계수도 각각 $${k}$배이다. 따라서 $${k}a=${m * k}$에서 $a=${m}$이고, $b=${n * k}$이다. 구하는 합은 $${m + n * k}$이다.`,
      };
    },
    solve(stem) {
      const [n, r, c, s] = readNumbers(
        stem,
        /ax-(\d+)y=(\d+)\$, \$(\d+)x-by=(\d+)/,
      );
      // Cross-multiply the equal intercepts before dividing so integral
      // coefficients stay exact in the comparison with the printed choices.
      return (r * c) / s + (s * n) / r;
    },
  }),
  nativeNumericChoice({
    key: "three-relative-ages-two-years",
    title: "세 사람의 두 시점 나이 기록으로 막내의 나이",
    grade: "중2",
    section: "연립방정식의 활용(수, 평균, 나이)",
    difficulty: "심화상",
    basis:
      "세 사람의 나이를 두 미지수로 줄이고 두 시점의 관계에서 식을 세워, 공유하는 항을 제거한다.",
    make(rng) {
      const youngest = intBetween(rng, 7, 15);
      const gap = intBetween(rng, 3, 8);
      const middle = youngest + gap;
      const oldest = youngest + middle - 2;
      const before = intBetween(rng, 2, 5);
      const later = intBetween(rng, 3, 6);
      const oldDiff = oldest - before - (middle - before);
      const futureSum = oldest + youngest + 2 * later;
      return {
        parameters: { before, later, oldDiff, futureSum },
        stem: `세 남매 중 맏이의 현재 나이는 둘째와 막내의 현재 나이를 더한 것보다 $2$살 어리다. $${before}$년 전 맏이는 둘째보다 $${oldDiff}$살 많았고, $${later}$년 뒤 맏이와 막내의 나이의 합은 $${futureSum}$살이다. 현재 둘째와 막내의 나이의 합은?`,
        answer: middle + youngest,
        distractors: [oldest, oldest + 1, futureSum, middle + youngest + later],
        solution: `현재 둘째를 $x$살, 막내를 $y$살이라 하면 맏이는 $x+y-2$살이다. $${before}$년 전에도 맏이와 둘째의 나이 차이는 현재와 같아서 $(x+y-2)-x=${oldDiff}$이다. 그러므로 $y=${youngest}$이다. 또 $${later}$년 뒤 맏이와 막내의 합은 $(x+y-2)+y+${2 * later}=${futureSum}$이다. 이를 이용하면 $x=${middle}$이고, 둘째와 막내의 합은 $${middle + youngest}$살이다.`,
      };
    },
    solve(stem) {
      const [before, delta, later, total] = readNumbers(
        stem,
        /\$(\d+)\$년 전 맏이는 둘째보다 \$(\d+)\$살.*\$(\d+)\$년 뒤.*합은 \$(\d+)\$살/,
      );
      for (let y = before + 1; y < total; y++)
        for (let x = y + 1; x < total; x++) {
          const oldest = x + y - 2;
          if (
            oldest - before - (x - before) === delta &&
            oldest + later + y + later === total
          )
            return x + y;
        }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "combined-order-and-discount-quantity",
    title: "서로 다른 두 종류의 할인 전후 합계로 수량 찾기",
    grade: "중2",
    section: "연립방정식의 활용(가격, 개수, 증감, 도형)",
    difficulty: "심화중",
    basis:
      "원래 금액과 할인으로 줄어든 액수를 서로 다른 계수의 식으로 세워 수량을 분리한다.",
    make(rng) {
      const a = 100 * intBetween(rng, 16, 24),
        b = 100 * intBetween(rng, 11, 15);
      const x = intBetween(rng, 9, 14),
        y = intBetween(rng, 3, 7);
      return {
        parameters: { a, b, x, y },
        stem: `상품 가는 한 개에 $${a}$원, 상품 나는 한 개에 $${b}$원이다. 두 종류를 담은 장바구니의 할인 전 합계는 $${a * x + b * y}$원이다. 가는 개당 $300$원, 나는 개당 $100$원씩 할인하니 총액이 $${300 * x + 100 * y}$원 줄었다. 장바구니에 담긴 물건은 모두 몇 개인가?`,
        answer: x + y,
        distractors: [x, y, 3 * x + y, 2 * x + y],
        solution: `가와 나를 각각 $x,y$개라 하면 할인 전 금액에서 $${a}x+${b}y=${a * x + b * y}$을 얻는다. 할인액의 식은 $300x+100y=${300 * x + 100 * y}$이고 양변을 $100$으로 나누면 $3x+y=${3 * x + y}$이다. 이 식에서 $y$를 $${3 * x + y}-3x$로 나타내 첫 식에 넣으면 $x=${x}$, $y=${y}$이다. 따라서 물건은 모두 $${x + y}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b, T, S] = readNumbers(
        stem,
        /가는 한 개에 \$(\d+)\$원, 상품 나는 한 개에 \$(\d+)\$원.*합계는 \$(\d+)\$원.*총액이 \$(\d+)\$원/,
      );
      for (let x = 1; x < T / a; x++) {
        const y = (T - a * x) / b;
        if (Number.isInteger(y) && y > 0 && 300 * x + 100 * y === S)
          return x + y;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-pumps-fill-then-drain",
    title: "두 관의 작동 기록으로 채우기와 빼기의 최종 양",
    grade: "중2",
    section: "연립방정식의 활용(일, 속력)",
    difficulty: "심화상",
    basis:
      "두 차례 시험에서 공통 작동시간을 이용해 각 관의 유량을 분리하고, 방향을 바꾼 새 작업의 순증가량에 적용한다.",
    make(rng) {
      const a = intBetween(rng, 8, 16),
        b = intBetween(rng, 3, 7);
      const p = intBetween(rng, 3, 6),
        q = intBetween(rng, 2, 5);
      const t = q + intBetween(rng, 2, 7);
      const target = (a - b) * t;
      return {
        parameters: { a, b, p, q, t },
        stem: `물통에 물을 넣는 관 가와 나는 각각 일정한 속도로 작동하며, 나에 한해 방향을 바꾸면 같은 속도로 물을 빼낼 수 있다. 가를 $${p}$분, 나를 $${q}$분 작동하여 물을 넣었더니 $${p * a + q * b}\\,\\mathrm{L}$가 들어갔다. 다른 시험에서는 가를 $${p + 2}$분, 나를 $${q}$분 작동했고 $${(p + 2) * a + q * b}\\,\\mathrm{L}$가 들어갔다. 이제 가는 물을 넣고 나는 물을 빼도록 두 관을 동시에 작동한다. 물의 양이 $${target}\\,\\mathrm{L}$ 증가하려면 몇 분이 걸리는가? (단, 물통에서 물이 넘치거나 바닥이 드러나지 않는다.)`,
        answer: t,
        distractors: [t - 1, t + 1, 2 * t, t + q],
        solution: `두 시험의 차이는 가가 $2$분 더 작동한 것뿐이다. 물의 양 차이는 $${2 * a}\\,\\mathrm{L}$이므로 가는 분당 $${a}\\,\\mathrm{L}$를 넣는다. 첫 시험에서 가를 통해 들어간 $${p * a}\\,\\mathrm{L}$를 빼면 나가 $${q}$분간 넣은 양은 $${q * b}\\,\\mathrm{L}$이므로 나의 유량은 분당 $${b}\\,\\mathrm{L}$이다. 방향을 바꾼 뒤에는 분당 $${a}-${b}=${a - b}\\,\\mathrm{L}$가 늘어나므로 $${target}\\,\\mathrm{L}$를 늘리는 데 $${t}$분이 걸린다.`,
      };
    },
    solve(stem) {
      const [p, q, T, r, s, U, V] = readNumbers(
        stem,
        /가를 \$(\d+)\$분, 나를 \$(\d+)\$분 작동하여.*\$(\d+)\\,\\mathrm\{L\}\$가 들어갔다.*가를 \$(\d+)\$분, 나를 \$(\d+)\$분 작동했고 \$(\d+)\\,\\mathrm\{L\}\$.*양이 \$(\d+)\\,\\mathrm\{L\}\$ 증가/,
      );
      const determinant = p * s - q * r;
      const inflow = (T * s - U * q) / determinant,
        outflow = (p * U - r * T) / determinant;
      return V / (inflow - outflow);
    },
  }),
  nativeNumericChoice({
    key: "exchange-brine-and-recover-concentrations",
    title: "두 용액을 같은 양씩 교환하기 전 농도 복원",
    grade: "중2",
    section: "연립방정식의 활용(농도, 비율, 합금)",
    difficulty: "심화상",
    basis:
      "같은 질량을 서로 교환하는 두 혼합 과정을 각각 보존식으로 쓰고, 바뀌기 전 농도를 복원한다.",
    make(rng) {
      const a = intBetween(rng, 8, 20),
        t = intBetween(rng, 1, 3);
      const b = a + 12 * t;
      const m = 100 * intBetween(rng, 1, 5);
      const A = a + 4 * t,
        B = a + 9 * t;
      return {
        parameters: { m, A, B },
        stem: `가 소금물 $${3 * m}\\,\\mathrm{g}$과 나 소금물 $${4 * m}\\,\\mathrm{g}$이 따로 있었다. 두 용액에서 각각 $${m}\\,\\mathrm{g}$씩을 먼저 덜어 낸 뒤, 덜어 낸 용액만 서로 바꾸어 남아 있던 용액에 넣고 섞었다. 이후 가의 농도는 $${A}\\%$, 나의 농도는 $${B}\\%$이다. 교환하기 전 두 용액의 농도 차이는 몇 퍼센트포인트인가?`,
        answer: b - a,
        distractors: [B - A, 4 * t, 9 * t, 15 * t],
        solution: `교환하기 전 농도를 가 $a\\%$, 나 $b\\%$라 놓는다. 교환 후 가에서는 원래 가의 $${2 * m}\\,\\mathrm{g}$과 원래 나의 $${m}\\,\\mathrm{g}$이 섞여 있으므로 $2a+b=3\\times${A}$이다. 나에서는 원래 가의 $${m}\\,\\mathrm{g}$과 원래 나의 $${3 * m}\\,\\mathrm{g}$이 섞여 $a+3b=4\\times${B}$이다. 두 식을 풀어 $a=${a}$, $b=${b}$를 얻으므로 농도 차이는 $${b - a}$퍼센트포인트이다.`,
      };
    },
    solve(stem) {
      const [g, n, m, A, B] = readNumbers(
        stem,
        /가 소금물 \$(\d+)\\,\\mathrm\{g\}\$과 나 소금물 \$(\d+)\\,\\mathrm\{g\}\$.*각각 \$(\d+)\\,\\mathrm\{g\}\$씩.*가의 농도는 \$(\d+)\\%\$, 나의 농도는 \$(\d+)\\%/,
      );
      for (let a = 0; a <= 100; a++)
        for (let b = 0; b <= 100; b++)
          if ((g - m) * a + m * b === g * A && m * a + (n - m) * b === n * B)
            return Math.abs(b - a);
      return NaN;
    },
  }),
];
