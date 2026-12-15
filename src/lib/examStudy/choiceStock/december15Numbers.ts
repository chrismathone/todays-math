import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_NUMBER_CONSTRUCTIONS = [
  construction({
    key: "three-primes-with-sum-span-and-factor",
    title: "세 소수의 합과 양끝 차에서 가운데 소수 결정하기",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    basis:
      "곱의 소인수 하나를 고정하고, 세 소수의 순서에 따라 합과 양끝 차를 동시에 확인한다.",
    stem: "서로 다른 세 소수 $p<q<r$의 합은 $41$이고 $r-p=14$이다. 세 소수의 곱이 $5$의 배수일 때, $q$는?",
    answer: 17,
    distractors: [5, 11, 13, 19],
    solution:
      "세 소수 중 하나가 $5$이다. $p=5$이면 $r=19$, $q=17$로 조건에 맞는다. $q=5$이면 $p$는 $2$ 또는 $3$이고, 합은 각각 $23$ 또는 $25$여서 $41$이 될 수 없다. $r=5$이면 $r-p=14$를 만족할 수 없다. 따라서 $q=17$이다.",
    solve(stem) {
      const [sum, span, factor] = readNumbers(
        stem,
        /합은 \$(\d+)\$이고 \$r-p=(\d+)\$.*곱이 \$(\d+)\$의 배수/,
      );
      const isPrime = (n: number) => {
        if (n < 2) return false;
        for (let k = 2; k * k <= n; k++) if (n % k === 0) return false;
        return true;
      };
      const answers = [];
      for (let p = 2; p + span < sum; p++) {
        const r = p + span;
        const q = sum - p - r;
        if (
          p < q &&
          q < r &&
          [p, q, r].every(isPrime) &&
          (p * q * r) % factor === 0
        )
          answers.push(q);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "fewest-power-summands-with-a-forbidden-power",
    title: "거듭제곱 하나를 빼고 필요한 항의 최소 개수 구하기",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    basis:
      "같은 거듭제곱 두 개를 합치는 원리를 쓰되 금지된 항에서는 바로 합칠 수 없다는 예외를 처리한다.",
    stem: "$125$를 $1,2,2^2,2^3,\\ldots$ 중에서 고른 수의 합으로 나타낸다. 같은 수를 여러 번 써도 되지만 $2^5$는 쓸 수 없다. 더하는 수는 최소 몇 개인가?",
    answer: 7,
    distractors: [5, 6, 8, 9],
    solution:
      "최소 개수로 나타낸 합에서는 같은 수 두 개를 다음 거듭제곱 하나로 바꿀 수 있을 때 반드시 바꿔야 한다. 따라서 $1,2,4,8$은 각각 최대 한 번씩 쓰며, $16$도 네 개가 있으면 $64$ 하나로 바꾼다. $64$ 없이 만들 수 있는 합은 최대 $3\\times16+8+4+2+1=63$이므로 $64$를 한 번 써야 한다. 남은 $61$은 $3\\times16+8+4+1$이어서 모두 $7$개가 필요하다.",
    solve(stem) {
      const [total, barred] = readNumbers(
        stem,
        /^\$(\d+)\$를 .*\$2\^(\d+)\$는 쓸 수 없다/,
      );
      const powers = [];
      for (let exponent = 0; 2 ** exponent <= total; exponent++) {
        if (exponent !== barred) powers.push(2 ** exponent);
      }
      const fewest = [0];
      for (let sum = 1; sum <= total; sum++) {
        fewest.push(
          1 +
            Math.min(
              ...powers
                .filter((power) => power <= sum)
                .map((power) => fewest[sum - power]),
            ),
        );
      }
      return fewest[total];
    },
  }),
  construction({
    key: "ones-digit-of-synchronized-power-sums",
    title: "두 거듭제곱의 일의 자리 합으로 지수 추리하기",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    basis:
      "두 밑의 일의 자리 주기를 맞추고, 덧셈의 받아올림을 반영해 가능한 지수를 모두 고른다.",
    stem: "$1$부터 $20$까지의 자연수 $n$ 중 $2^n+7^{n+1}$의 일의 자리 숫자가 $1$인 모든 $n$의 합은?",
    answer: 45,
    distractors: [28, 50, 55, 60],
    solution:
      "$n=1,2,3,4$일 때 $2^n$의 일의 자리는 $2,4,8,6$, $7^{n+1}$의 일의 자리는 $9,3,1,7$이다. 두 수를 더한 결과의 일의 자리는 $1,7,9,3$이고 네 자리마다 이 순서가 반복된다. 조건에 맞는 $n$은 $1,5,9,13,17$이므로 합은 $45$이다.",
    solve(stem) {
      const [lower, upper, a, b, offset, digit] = readNumbers(
        stem,
        /\$(\d+)\$부터 \$(\d+)\$까지.*\$(\d+)\^n\+(\d+)\^\{n\+(\d+)\}\$의 일의 자리 숫자가 \$(\d+)\$/,
      );
      let sum = 0;
      for (let n = lower; n <= upper; n++) {
        if (
          (BigInt(a) ** BigInt(n) + BigInt(b) ** BigInt(n + offset)) %
            BigInt(10) ===
          BigInt(digit)
        )
          sum += n;
      }
      return sum;
    },
  }),
  construction({
    key: "greatest-divisor-with-a-forbidden-factor",
    title: "한 배수 조건을 어기는 가장 큰 약수 찾기",
    grade: "중1",
    section: "소인수분해",
    difficulty: "심화중",
    basis:
      "필수 배수 조건과 금지 배수 조건을 동시에 적용해 줄일 소인수의 지수를 정한다.",
    stem: "$N=2^5\\times3^3\\times5^2$이다. $N$의 약수 중 $45$의 배수이면서 $12$의 배수가 아닌 가장 큰 수는?",
    answer: 1350,
    distractors: [675, 900, 2700, 5400],
    solution:
      "$45=3^2\\times5$의 배수이면 $3$의 지수는 적어도 $2$이다. 이때 $12=2^2\\times3$의 배수가 되지 않으려면 $2$의 지수는 최대 $1$이다. 가능한 가장 큰 약수는 $2\\times3^3\\times5^2=1350$이다.",
    solve(stem) {
      const [e2, e3, e5, required, barred] = readNumbers(
        stem,
        /N=2\^(\d+)\\times3\^(\d+)\\times5\^(\d+).*\$(\d+)\$의 배수이면서 \$(\d+)\$의 배수가 아닌/,
      );
      const n = 2 ** e2 * 3 ** e3 * 5 ** e5;
      for (let d = n; d > 0; d--)
        if (n % d === 0 && d % required === 0 && d % barred !== 0) return d;
      return NaN;
    },
  }),
  construction({
    key: "count-divisors-with-restrictions-on-both-factors",
    title: "곱으로 짝지은 두 약수의 배수 조건을 동시에 만족시키기",
    grade: "중1",
    section: "소인수분해",
    difficulty: "심화중",
    basis:
      "약수와 짝을 이루는 몫에 소인수가 어떻게 나뉘는지 추적하고, 각 지수의 범위를 곱해 경우를 센다.",
    stem: "$N=2^5\\times3^4\\times5^2$이다. $N$의 약수 $d$가 $18$의 배수이고 $N\\div d$가 $20$의 배수일 때, 가능한 $d$는 몇 개인가?",
    answer: 18,
    distractors: [8, 12, 24, 45],
    solution:
      "$d=2^a\\times3^b\\times5^c$로 놓는다. $d$가 $18=2\\times3^2$의 배수이므로 $a\\ge 1$, $b\\ge 2$이다. 몫은 $20=2^2\\times5$의 배수이므로 $5-a\\ge2$, $2-c\\ge1$이다. 따라서 $a$는 $1$부터 $3$까지, $b$는 $2$부터 $4$까지, $c$는 $0$ 또는 $1$이어서 $3\\times3\\times2=18$개의 약수가 있다.",
    solve(stem) {
      const [e2, e3, e5, first, second] = readNumbers(
        stem,
        /N=2\^(\d+)\\times3\^(\d+)\\times5\^(\d+).*\$(\d+)\$의 배수이고 .*\$(\d+)\$의 배수/,
      );
      const n = 2 ** e2 * 3 ** e3 * 5 ** e5;
      let count = 0;
      for (let d = first; d <= n / second; d += first)
        if (n % (d * second) === 0) count++;
      return count;
    },
  }),
  construction({
    key: "recover-number-from-odd-and-even-divisor-counts",
    title: "홀수 약수와 짝수 약수의 개수에서 원래 수 되찾기",
    grade: "중1",
    section: "소인수분해",
    difficulty: "심화중",
    basis:
      "홀수 약수의 수로 홀수 부분을 정하고, 짝수 약수의 수에서 소인수 2의 지수를 복원한다.",
    stem: "$100$보다 크고 $500$보다 작은 자연수 중 홀수인 약수가 $3$개, 짝수인 약수가 $6$개인 수를 모두 더하면?",
    answer: 680,
    distractors: [196, 484, 780, 1356],
    solution:
      "홀수 부분의 약수가 $3$개이므로 홀수 부분은 홀수 소수 $p$의 제곱이다. 짝수 약수는 홀수 약수 각각에 $2,2^2,\\ldots$를 곱해 생기므로 $2$의 지수는 $6\\div3=2$이다. 원래 수는 $4p^2$이고, $100<4p^2<500$을 만족하는 홀수 소수는 $7,11$이다. 따라서 합은 $196+484=680$이다.",
    solve(stem) {
      const [low, high, odd, even] = readNumbers(
        stem,
        /\$(\d+)\$보다 크고 \$(\d+)\$보다 작은.*홀수인 약수가 \$(\d+)\$개, 짝수인 약수가 \$(\d+)\$개/,
      );
      let total = 0;
      for (let n = low + 1; n < high; n++) {
        const counts = [0, 0];
        for (let d = 1; d <= n; d++) if (n % d === 0) counts[d % 2]++;
        if (counts[0] === even && counts[1] === odd) total += n;
      }
      return total;
    },
  }),
  construction({
    key: "repair-one-digit-for-a-shortest-three-digit-period",
    title: "잘못 쓴 숫자 한 개를 고쳐 세 자리 순환마디 복원하기",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화상",
    basis:
      "여섯 자리 반복 묶음에서 세 자리의 최소 주기가 성립하는 자리를 맞추고 가능한 두 정정을 구별한다.",
    stem: "어떤 순환소수의 소수점 아래 첫째 자리부터 $6$자리씩 똑같은 묶음이 반복된다. 이 묶음을 적은 $121124$에서 숫자 한 자리만 다른 숫자로 고치자 가장 짧은 순환마디의 길이가 $3$이 되었다. 가능한 순환마디를 각각 세 자리 자연수로 읽어 더하면?",
    answer: 245,
    distractors: [121, 124, 242, 248],
    solution:
      "길이가 $3$인 순환마디가 두 번 이어지려면 앞 세 자리와 뒤 세 자리가 같아야 한다. $121$과 $124$는 끝자리만 다르므로, 한 자리를 고치는 방법은 두 묶음을 모두 $121$ 또는 모두 $124$로 맞추는 것이다. 두 경우 모두 세 숫자가 전부 같지는 않으므로 가장 짧은 순환마디의 길이는 $3$이다. 답은 $121+124=245$이다.",
    solve(stem) {
      const [, original, length] = /적은 \$(\d+)\$에서 .*길이가 \$(\d+)\$/.exec(
        stem,
      )!;
      const periods = new Set<number>();
      for (let index = 0; index < original.length; index++) {
        for (let digit = 0; digit <= 9; digit++) {
          if (String(digit) === original[index]) continue;
          const corrected =
            original.slice(0, index) + digit + original.slice(index + 1);
          for (let size = 1; size <= corrected.length; size++) {
            if (
              corrected.length % size !== 0 ||
              corrected.slice(0, size).repeat(corrected.length / size) !==
                corrected
            )
              continue;
            if (size === Number(length))
              periods.add(Number(corrected.slice(0, size)));
            break;
          }
        }
      }
      return [...periods].reduce((sum, period) => sum + period, 0);
    },
  }),
  construction({
    key: "count-valid-prefix-and-repeat-boundaries",
    title: "같은 순환소수에서 앞부분과 반복 묶음을 나누는 방법 세기",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화상",
    basis:
      "반복될 수 없는 앞자리를 구분하고, 반복 묶음의 길이와 끝자리 조건을 동시에 반영한다.",
    stem: "$0.04\\overline{27}$의 소수점 아래 숫자를 앞부분과 그 뒤의 반복 묶음으로 나누어 적는다. 앞부분과 반복 묶음을 한 번씩 적은 전체 길이는 $10$ 이하이고, 반복 묶음의 끝자리는 $7$이다. 반복 묶음은 가장 짧은 것보다 길어도 된다. 가능한 (앞부분의 길이, 반복 묶음의 길이)는 모두 몇 쌍인가?",
    answer: 10,
    distractors: [4, 6, 12, 16],
    solution:
      "앞의 $0,4$는 반복 묶음에 들어갈 수 없으므로 앞부분은 최소 두 자리이다. 이후에는 $2,7$이 번갈아 나오므로 반복 묶음은 짝수 길이이다. $7$로 끝나려면 $2$로 시작해야 하므로 앞부분 길이도 짝수이다. 앞부분 길이 $2,4,6,8$에 대해 가능한 반복 묶음 길이는 각각 $4,3,2,1$가지여서 $10$쌍이다.",
    solve(stem) {
      const [, prefix, period, limit, last] =
        /0\.(\d+)\\overline\{(\d+)\}.*길이는 \$(\d+)\$ 이하.*끝자리는 \$(\d)\$/.exec(
          stem,
        )!;
      const digits = prefix + period.repeat(Number(limit) * 2);
      let count = 0;
      for (let start = 0; start < Number(limit); start++) {
        for (let end = start + 1; end <= Number(limit); end++) {
          const block = digits.slice(start, end);
          if (
            block.endsWith(last) &&
            digits
              .slice(start)
              .split("")
              .every((digit, index) => digit === block[index % block.length])
          )
            count++;
        }
      }
      return count;
    },
  }),
  construction({
    key: "count-overlapping-digit-strings-through-a-period-boundary",
    title: "순환마디 경계를 걸쳐 나타나는 두 숫자열의 횟수 비교하기",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화상",
    basis:
      "마디 내부와 경계를 걸친 시작 위치를 모두 찾고 잘라낸 끝부분까지 세어 두 횟수를 비교한다.",
    stem: "$0.8\\overline{12122}$의 소수점 아래 첫 $55$자리만 적는다. 이 안에 연달아 나오는 $212$의 횟수에서 $221$의 횟수를 빼면? 같은 자리를 공유하더라도 시작 위치가 다르면 각각 센다.",
    answer: 11,
    distractors: [9, 10, 12, 21],
    solution:
      "$212$는 소수점 아래 $3,6$번째 자리에서 각각 시작하고, 이후에는 그 위치에 $5$씩 더한 자리에서 시작한다. $221$은 $5$번째 자리와 그 뒤로 $5$씩 떨어진 자리에서 시작한다. 세 숫자가 모두 첫 $55$자리 안에 들어가려면 시작은 $53$번째까지이다. 따라서 $212$는 $11+10=21$번, $221$은 $10$번 나오므로 차는 $11$이다.",
    solve(stem) {
      const [, prefix, period, length, first, second] =
        /0\.(\d+)\\overline\{(\d+)\}.*첫 \$(\d+)\$자리.*\$(\d+)\$의 횟수에서 \$(\d+)\$의 횟수/.exec(
          stem,
        )!;
      const digits = (prefix + period.repeat(Number(length))).slice(
        0,
        Number(length),
      );
      const count = (pattern: string) =>
        [...digits].filter((_, index) => digits.startsWith(pattern, index))
          .length;
      return count(first) - count(second);
    },
  }),
];
