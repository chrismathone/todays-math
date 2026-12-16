import { intBetween, pick } from "@/lib/elementary/rng";
import { eulReul, euroRo } from "@/lib/middle/m2Josa";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "등식의 성질";

export const M1_EQUALITY_PROPERTIES_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "eliminate-a-shared-term-for-a-universal-equality",
    title: "공통 항을 없애 언제나 성립하는 등식 완성",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 등식의 양변에 각각 알맞은 수를 곱하고 변끼리 더해 공통 문자를 없앤다. 그 문자의 값을 바꾸어도 성립한다는 조건으로 계수가 하나로 정해짐을 판단한다.",
    make(rng) {
      const p = intBetween(rng, 2, 7);
      const q = p + intBetween(rng, 1, 5);
      const s = intBetween(rng, 2, 6);
      const r = Math.floor((q * s) / p) + intBetween(rng, 3, 8);
      const left = p * r;
      const right = q * s;
      const constant = left - right;
      const answer = p + constant;
      return {
        parameters: { p, q, r, s },
        stem: tex`세 유리수 $a$, $b$, $c$는 두 등식 $a+\dfrac{c}{${p}}=${r}$, $b-\dfrac{c}{${q}}=-${s}$를 만족한다. 이 두 등식을 만족하는 모든 $a$, $b$, $c$에 대하여 $ka+${q}b=n$이 성립하도록 정수 $k$, $n$을 정할 때, $k+n$의 값은?`,
        answer,
        distractors: [
          p + left - s,
          p + left + right,
          p + left,
          -p - left - right,
        ],
        solution: tex`첫째 등식의 양변에 $${p}$${eulReul(p)} 곱하면 $${p}a+c=${left}$이고, 둘째 등식의 양변에 $${q}$${eulReul(q)} 곱하면 $${q}b-c=-${right}$이다. 두 등식의 왼쪽끼리 더한 값과 오른쪽끼리 더한 값은 같다. $+c$와 $-c$가 없어지므로 언제나 $${p}a+${q}b=${left}-${right}=${constant}$이다.

두 등식을 만족하도록 $c$를 $0$에서 $${p * q}$${euroRo(p * q)} 바꾸면, 첫째 등식에서 $a$는 $${q}$만큼 줄고 둘째 등식에서 $b$는 $${p}$만큼 늘어난다. $ka+${q}b$가 두 경우에 같은 값이려면 변화량 $-${q}k+${q}\times${p}$가 $0$이어야 한다. 따라서 $${q}k=${q}\times${p}$이고, 양변을 $${q}$${euroRo(q)} 나누면 $k=${p}$뿐이다. 이때 $n=${constant}$이므로 $k+n=${p}+${constant}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [p, r, q, s, coefficient] = readNumbers(
        stem,
        /\$a\+\\dfrac\{c\}\{(\d+)\}=(\d+)\$, \$b-\\dfrac\{c\}\{(\d+)\}=-(\d+)\$를 만족한다\..*\$ka\+(\d+)b=n\$/,
      );
      if (p <= 0 || q <= 0) return NaN;
      // The printed equalities give admissible points at c = 0 and c = pq.
      const a0 = r;
      const b0 = -s;
      const a1 = r - q;
      const b1 = p - s;
      const k = (coefficient * (b1 - b0)) / (a0 - a1);
      const n = k * a0 + coefficient * b0;
      return Number.isInteger(k) && Number.isInteger(n) ? k + n : NaN;
    },
  }),
  nativeNumericChoice({
    key: "maximum-gap-hidden-by-three-quotient-records",
    title: "몫이 같은 세 기록에서 원래 수의 최대 차 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "양변에 같은 수를 더하거나 같은 양수로 나눈 일은 되돌릴 수 있지만, 나머지를 버린 기록만으로는 두 값이 같다고 할 수 없다. 세 기록이 허용하는 나머지의 공통 구간에서 최대 차를 찾는다.",
    make(rng) {
      const short = intBetween(rng, 3, 8);
      const middle = short + intBetween(rng, 1, 4);
      const long = intBetween(rng, middle + 1, short + middle - 2);
      const lengths = [short, middle, long];
      const first = pick(rng, lengths);
      const second = pick(
        rng,
        lengths.filter((length) => length !== first),
      );
      const divisor = short + middle + long;
      const cut = first + second;
      const shift1 = divisor - cut;
      const shift2 = divisor - first;
      const answer = long - 1;
      return {
        parameters: { divisor, shift1, shift2 },
        stem: tex`$0\le a<b$인 두 정수 $a$, $b$에 대해 세 기록을 만들었다. 각 기록에는 두 수를 $${divisor}$${euroRo(divisor)} 나눈 몫만 쓰고 나머지는 버렸다.

가에서는 처음의 $a$와 $b$를 나누었다. 나에서는 각각 $${shift1}$${eulReul(shift1)} 더한 뒤 나누었고, 다에서는 처음의 두 수에 각각 $${shift2}$${eulReul(shift2)} 더한 뒤 나누었다.

가, 나, 다에서 각각 두 몫이 같을 때, $b-a$의 최댓값은?`,
        answer,
        distractors: [
          long,
          short + middle - 1,
          short + long - 1,
          middle + long - 1,
        ],
        solution: tex`가의 공통인 몫을 $q$라 하자. $a$와 $b$에서 같은 수 $${divisor}q$를 빼면 각각의 나머지가 남고, 두 수의 차는 바뀌지 않는다. 두 나머지는 모두 $0$ 이상 $${divisor - 1}$ 이하이다.

나에서 더하는 수는 $${shift1}$이므로 나머지가 $${cut}$ 이상이면 몫이 $q+1$이 되고, $${cut}$보다 작으면 몫은 그대로 $q$이다. 다에서는 $${shift2}$${eulReul(shift2)} 더하므로 나머지가 $${first}$ 이상인지에 따라 몫이 달라진다. 두 기록 모두에서 몫이 같으려면 두 나머지는 $0$부터 $${first - 1}$까지, $${first}$부터 $${cut - 1}$까지, $${cut}$부터 $${divisor - 1}$까지의 세 구간 중 같은 구간에 있어야 한다. 같은 구간에 있으면 세 기록의 몫 조건도 모두 만족한다.

각 구간에 들어 있는 정수의 개수는 차례로 $${first}$, $${second}$, $${divisor - cut}$이다. 같은 구간에서 차는 양 끝의 두 수를 택할 때 가장 크다. 정수가 가장 많이 들어 있는 구간에는 $${long}$개가 있으므로 양 끝의 차는 $${long}-1=${answer}$이다. 가의 몫을 $0$으로 두고 그 양 끝을 $a$, $b$로 택할 수 있으므로 이 값이 최댓값이다.`,
      };
    },
    solve(stem) {
      const [divisor, shift1, shift2] = readNumbers(
        stem,
        /각 기록에는 두 수를 \$(\d+)\$(?:으로|로) 나눈 몫만 쓰고 나머지는 버렸다\.[\s\S]*나에서는 각각 \$(\d+)\$[을를] 더한 뒤 나누었고, 다에서는 처음의 두 수에 각각 \$(\d+)\$[을를] 더한 뒤 나누었다\./,
      );
      if (divisor <= 0 || shift1 >= shift2 || shift2 >= divisor) return NaN;
      // Because of 가, subtracting its common quotient times the divisor
      // from both inputs preserves all three quotient comparisons.
      const shifts = [shift1, shift2];
      let max = 0;
      for (let a = 0; a < divisor; a++) {
        for (let b = a + 1; b < divisor; b++) {
          if (
            shifts.every(
              (shift) =>
                Math.floor((a + shift) / divisor) ===
                Math.floor((b + shift) / divisor),
            )
          )
            max = Math.max(max, b - a);
        }
      }
      return max;
    },
  }),
];
