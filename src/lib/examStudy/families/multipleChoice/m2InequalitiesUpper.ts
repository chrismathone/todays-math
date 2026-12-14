import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_INEQUALITIES_UPPER_MCQ = [
  nativeNumericChoice({
    key: "exactly-two-signed-inequalities",
    title: "부호가 섞인 세 부등식 중 정확히 두 개가 참",
    grade: "중2",
    section: "부등식",
    difficulty: "심화상",
    basis:
      "음수를 곱한 부등식의 방향을 복원하고, 경계가 다른 세 명제를 정확히 두 개만 만족하는 정수를 센다.",
    make(rng) {
      const a = intBetween(rng, 3, 8),
        c = intBetween(rng, 2, 7);
      const b = a + c + intBetween(rng, 5, 12);
      const last = b + intBetween(rng, 2, 4);
      const low = a + c + 1,
        high = last - b + 1,
        triple = b - c - 1;
      return {
        parameters: { a, c, b, last },
        stem: `정수 $x$의 범위가 $-${a + 4}\\leq x\\leq ${last}$이다. $x\\geq -${a}$, $-2x>-${2 * b}$, $3x>${3 * c}$ 중 정확히 두 부등식만 참이 되는 $x$는 몇 개인가?`,
        answer: low + high,
        distractors: [low, high, low + high + triple, low + high + 1],
        solution: `두 번째 식을 $-2$로 나누면 부등호의 방향이 바뀌어 $x<${b}$이고, 세 번째 식은 $x>${c}$이다. $x<-${a}$에서는 둘째 식만, $-${a}\\leq x\\leq ${c}$에서는 첫째와 둘째만 참이다. $${c}<x<${b}$에서는 세 식 모두 참이고, $x\\geq ${b}$에서는 첫째와 셋째만 참이다. 따라서 두 범위의 정수 $${low}$개와 $${high}$개를 합해 $${low + high}$개이다.`,
      };
    },
    solve(stem) {
      const [lo, hi, A, B, C] = readNumbers(
        stem,
        /(-\d+)\\leq x\\leq (\d+)\$이다\. \$x\\geq (-\d+)\$, \$-2x>(-\d+)\$, \$3x>(\d+)/,
      );
      let count = 0;
      for (let x = lo; x <= hi; x++)
        if ([x >= A, -2 * x > B, 3 * x > C].filter(Boolean).length === 2)
          count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "odd-solutions-parameter-window",
    title: "홀수 해의 개수로 매개변수의 경계 찾기",
    grade: "중2",
    section: "일차부등식의 풀이",
    difficulty: "심화상",
    basis:
      "음수로 나눌 때의 부등호 방향을 반영하고 마지막으로 포함되는 홀수와 처음 제외되는 홀수를 구분한다.",
    make(rng) {
      const L = 2 * intBetween(rng, 2, 8) + 1;
      const k = intBetween(rng, 3, 10);
      const last = L + 2 * k - 2;
      const min = -3 * (last + 2),
        max = -3 * last - 1;
      const answer = 3 * (min + max);
      return {
        parameters: { L, k },
        stem: `두 부등식 $2x\\geq ${2 * L}$, $-3x>m$을 동시에 만족하는 홀수 $x$가 정확히 $${k}$개이다. 조건에 맞는 모든 정수 $m$의 합은?`,
        answer,
        distractors: [min, max, answer + 6, answer + max + 1],
        solution: `첫 부등식에서 $x\\geq ${L}$이고, 둘째 부등식은 $x<-m/3$이다. 따라서 $${k}$번째 홀수 $${last}$는 해에 포함되고 다음 홀수 $${last + 2}$는 빠져야 한다. $-3\\times${last}>m$과 $-3\\times${last + 2}\\leq m$을 합치면 $${min}\\leq m<${-3 * last}$이다. 가능한 정수는 $${min}$부터 $${max}$까지 $6$개다. 양 끝에서 안쪽으로 짝지어 더하면 합은 $3(${min}+${max})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [start, k] = readNumbers(
        stem,
        /2x\\geq (\d+)\$, \$-3x>m.*정확히 \$(\d+)\$개/,
      );
      let answer = 0;
      for (let m = -6 * (start + k); m <= 0; m++) {
        let count = 0;
        for (let x = 1; x <= start + 2 * k + Math.abs(m); x += 2)
          if (2 * x >= start && -3 * x > m) count++;
        if (count === k) answer += m;
      }
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "opposing-inequality-integer-sum",
    title: "양쪽 경계가 달라지는 두 부등식의 정수 해 합",
    grade: "중2",
    section: "일차부등식의 응용",
    difficulty: "심화중",
    basis:
      "한 식은 음수로, 다른 식은 양수로 정리하여 공통 정수 범위의 경계를 확인한 뒤 합을 구한다.",
    make(rng) {
      const L = intBetween(rng, 4, 12),
        r = intBetween(rng, 5, 12);
      const a = intBetween(rng, 2, 7),
        b = intBetween(rng, 2, 9);
      const high = L + r;
      const sum = ((L + high) * (r + 1)) / 2;
      return {
        parameters: { L, high, a, b },
        stem: `두 부등식 $-2(x-${a})>-${2 * (high + 1 - a)}$와 $3(x+${b})\\geq ${3 * (L + b)}$를 모두 만족하는 정수 $x$의 합은?`,
        answer: sum,
        distractors: [sum - L, sum + high + 1, r + 1, sum - high],
        solution: `첫째 부등식은 양변을 $-2$로 나누면 $x-${a}<${high + 1 - a}$가 되어 $x<${high + 1}$이다. 둘째 식은 $x+${b}\\geq ${L + b}$, 즉 $x\\geq ${L}$이다. 따라서 정수 해는 $${L}$부터 $${high}$까지 모두 $${r + 1}$개이다. 첫 값과 끝 값을 짝지어 더하면 합은 $\\dfrac{(${L}+${high})\\times${r + 1}}2=${sum}$이다.`,
      };
    },
    solve(stem) {
      const [a, u, b, v] = readNumbers(
        stem,
        /-2\(x-(\d+)\)>(-?\d+)\$와 \$3\(x\+(\d+)\)\\geq (\d+)/,
      );
      let total = 0;
      for (let x = -v; x <= v + Math.abs(u) + a; x++)
        if (-2 * (x - a) > u && 3 * (x + b) >= v) total += x;
      return total;
    },
  }),
  nativeNumericChoice({
    key: "minimum-last-two-scores",
    title: "평균 기준과 한 과목의 배점 제한 함께 만족",
    grade: "중2",
    section: "일차부등식의 활용(수, 평균, 정가)",
    difficulty: "심화중",
    basis:
      "남은 두 점수를 관계식으로 묶고 평균 하한과 점수 상한을 모두 반영한다.",
    make(rng) {
      const first = intBetween(rng, 52, 61),
        second = intBetween(rng, 55, 63);
      const gap = 2 * intBetween(rng, 3, 5);
      const total = 4 * intBetween(rng, 72, 74);
      const numerator = total - first - second - gap;
      const lower = Math.ceil(numerator / 2);
      return {
        parameters: { first, second, gap, total },
        stem: `네 번의 퀴즈 성적이 모두 $100$점 이하인 정수이다. 첫째와 둘째 점수는 $${first}$점과 $${second}$점이고 넷째 점수는 셋째보다 $${gap}$점 높다. 네 번의 평균이 $${total / 4}$점 이상이 되려면 셋째 점수는 최소 몇 점이어야 하는가?`,
        answer: lower,
        distractors: [lower - 1, lower + gap, lower + gap / 2, total / 4],
        solution: `셋째 점수를 $x$점이라 하면 넷째 점수는 $(x+${gap})$점이다. 평균 조건은 $${first}+${second}+x+(x+${gap})\\geq ${total}$이므로 $2x\\geq ${numerator}$이다. 따라서 가장 작은 정수 점수는 $${lower}$점이다. 넷째 점수는 이때 $${lower + gap}$점으로 $100$점 이하이므로 실제로 가능하다.`,
      };
    },
    solve(stem) {
      const [a, b, g, t] = readNumbers(
        stem,
        /점수는 \$(\d+)\$점과 \$(\d+)\$점이고 넷째 점수는 셋째보다 \$(\d+)\$점.*평균이 \$(\d+)\$/,
      );
      for (let x = 0; x + g <= 100; x++)
        if ((a + b + x + x + g) / 4 >= t) return x;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "delivery-rate-strictly-cheaper",
    title: "건당 할인과 배송비를 포함해 유리한 주문량",
    grade: "중2",
    section: "일차부등식의 활용(개수, 예금액, 유리한 방법)",
    difficulty: "심화중",
    basis:
      "상품별 단가 차이와 고정 배송비 차이를 나누어 비교하고, 엄격히 더 싼 첫 정수 주문량을 찾는다.",
    make(rng) {
      const base = 100 * intBetween(rng, 22, 36);
      const d = 100 * intBetween(rng, 2, 7);
      const t = intBetween(rng, 6, 13);
      const delivery = d * intBetween(rng, 2, 4);
      const expensive = delivery + d * t;
      return {
        parameters: { base, d, t, delivery },
        stem: `같은 물건을 가게 가에서는 한 개에 $${base - d}$원씩 팔고 배송비를 주문 한 번에 $${expensive}$원 받는다. 가게 나에서는 한 개에 $${base}$원씩 팔고 배송비를 주문 한 번에 $${delivery}$원 받는다. 모든 물건을 한 가게에서 한 번에 살 때, 가가 나보다 총액이 싸지는 최소 주문량은 몇 개인가?`,
        answer: t + 1,
        distractors: [t, t - 1, t + 2, Math.floor(expensive / d) + 1],
        solution: `한 개를 살 때마다 가의 상품 가격이 $${d}$원 더 낮지만, 배송비는 가가 $${d * t}$원 더 높다. $x$개를 살 때 가가 더 싸려면 상품 가격의 절약 $${d}x$원이 배송비 차이 $${d * t}$원보다 커야 한다. 즉 $x>${t}$이므로 가장 작은 주문량은 $${t + 1}$개이다.`,
      };
    },
    solve(stem) {
      const [a, A, b, B] = readNumbers(
        stem,
        /가게 가에서는 한 개에 \$(\d+)\$원씩.*배송비를 주문 한 번에 \$(\d+)\$원.*가게 나에서는 한 개에 \$(\d+)\$원씩.*배송비를 주문 한 번에 \$(\d+)\$원/,
      );
      for (let x = 1; x <= A + B; x++) if (a * x + A < b * x + B) return x;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-fence-orientations-exactly-one-fits",
    title: "내부 울타리 방향에 따라 길이 제한을 만족하는 폭",
    grade: "중2",
    section: "일차부등식의 활용(속력, 도형, 기타)",
    difficulty: "심화상",
    basis:
      "가운데 울타리의 두 방향마다 전체 길이식을 세우고 정확히 한 방향만 가능한 정수 범위를 구한다.",
    make(rng) {
      const k = intBetween(rng, 4, 17);
      const y = 4 * k,
        cap = 30 * k;
      const low = Math.floor((cap - 2 * y) / 3),
        high = 9 * k;
      return {
        parameters: { y, cap },
        stem: `세로가 $${y}\\,\\mathrm{m}$, 가로가 정수 $x\\,\\mathrm{m}$인 직사각형 땅의 둘레와 한가운데 직선 한 곳에 울타리를 친다. 가운데 울타리는 가로와 평행하거나 세로와 평행하게 놓아 땅을 두 직사각형으로 정확히 나눈다. 울타리를 총 $${cap}\\,\\mathrm{m}$까지 쓸 수 있다. 두 방향 중 정확히 한 방향만 가능하게 하는 양의 정수 $x$는 몇 개인가?`,
        answer: high - low,
        distractors: [high, low, high - low - 1, high - low + 1],
        solution: `둘레의 길이는 $2x+${2 * y}$이다. 가운데 울타리를 가로와 평행하게 놓으면 필요한 길이는 $3x+${2 * y}$이므로 $3x\\leq ${cap - 2 * y}$, 즉 정수 $x\\leq ${low}$이어야 한다. 세로와 평행하게 놓으면 길이는 $2x+${3 * y}$이므로 $x\\leq ${high}$이다. 두 상한 중 작은 것을 넘고 큰 것을 넘지 않는 $x=${low + 1}$부터 $${high}$까지에서는 정확히 한 방향이 가능하며, 이는 모두 $${high - low}$가지이다.`,
      };
    },
    solve(stem) {
      const [y, cap] = readNumbers(
        stem,
        /세로가 \$(\d+)\\,\\mathrm\{m\}\$.*총 \$(\d+)\\,\\mathrm\{m\}\$/,
      );
      let count = 0;
      for (let x = 1; x <= cap; x++)
        if (3 * x + 2 * y <= cap !== 2 * x + 3 * y <= cap) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "dilution-concentration-window",
    title: "혼합 뒤 농도 상한과 하한을 모두 지키는 첨가량",
    grade: "중2",
    section: "일차부등식의 활용(농도)",
    difficulty: "심화중",
    basis:
      "용질과 전체 질량이 함께 바뀌는 분수식을 세우고, 양의 분모를 이용해 두 농도 경계를 적용한다.",
    make(rng) {
      const n = 3 * intBetween(rng, 15, 45);
      const max = (7 * n) / 3;
      return {
        parameters: { n },
        stem: `$15\\%$인 소금물 $${n}\\,\\mathrm{g}$에 $5\\%$ 소금물을 정수 $x\\,\\mathrm{g}$ 섞는다. 혼합한 소금물의 농도가 $8\\%$ 이상 $10\\%$ 미만이 되는 양의 정수 $x$는 몇 개인가?`,
        answer: max - n,
        distractors: [max - n + 1, max - n - 1, max, n],
        solution: `혼합 후 소금의 양은 $0.15\\times${n}+0.05x$이고 전체 질량은 $${n}+x$이다. 농도 하한에서 $0.08(${n}+x)\\leq0.15\\times${n}+0.05x$이므로 $x\\leq ${max}$이다. 농도 상한은 포함되지 않아 $0.15\\times${n}+0.05x<0.10(${n}+x)$이고, 따라서 $x>${n}$이다. 가능한 정수 $x$는 $${n + 1}$부터 $${max}$까지 $${max - n}$개이다.`,
      };
    },
    solve(stem) {
      const [n] = readNumbers(stem, /소금물 \$(\d+)\\,\\mathrm\{g\}\$/);
      let count = 0;
      for (let x = 1; x <= 10 * n; x++) {
        const salt = 15 * n + 5 * x,
          total = n + x;
        if (8 * total <= salt && salt < 10 * total) count++;
      }
      return count;
    },
  }),
];
