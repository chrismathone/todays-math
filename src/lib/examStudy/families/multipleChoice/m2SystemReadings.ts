import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const errorRates = [
  [3, 4],
  [4, 3],
  [3, 5],
  [5, 3],
  [4, 5],
  [5, 4],
  [5, 6],
  [6, 5],
] as const;

export const M2_SYSTEM_READINGS_MCQ = [
  nativeNumericChoice({
    key: "balance-two-reading-errors-with-fixed-sum",
    title: "합이 고정된 두 자연수에서 더 큰 기록 오차 줄이기",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "고정된 합을 대입한 뒤 한 오차가 커지고 다른 오차가 작아지는 범위에서 두 오차가 같아지는 지점을 찾아 인접한 정수를 비교한다.",
    make(rng) {
      const [leftRate, rightRate] = pick(rng, errorRates);
      const left = intBetween(rng, 13, 24);
      const width = intBetween(rng, 3, 5);
      const right = left + width;
      const total = right + intBetween(rng, 5, 12);
      const offset = intBetween(rng, 1, 2);
      const b = leftRate * offset;
      const a = b + leftRate;
      const d = rightRate * (offset + 1);
      const c = d + rightRate;
      const first = b * total + leftRate * left;
      const second = d * total + rightRate * right;
      const crossNumerator = leftRate * left + rightRate * right;
      const crossDenominator = leftRate + rightRate;
      const before = Math.floor(crossNumerator / crossDenominator);
      const after = before + 1;
      const errorBefore = rightRate * (right - before);
      const errorAfter = leftRate * (after - left);
      const answer = Math.min(errorBefore, errorAfter);
      const better = errorBefore < errorAfter ? before : after;
      return {
        parameters: { a, b, c, d, total, first, second },
        stem: `두 자연수 $x,y$의 합은 $${total}$이다. $${a}x+${b}y$를 $${first}$, $${c}x+${d}y$를 $${second}$로 기록했다. 각 기록의 오차를 실제 값과 기록한 값의 차의 절댓값이라 하자. 두 오차 중 큰 것의 최솟값은?`,
        answer,
        distractors: [
          answer - 1,
          answer + 1,
          Math.min(leftRate, rightRate) * width,
          leftRate * (better - left) + rightRate * (right - better),
        ],
        solution: `$y=${total}-x$를 두 식에 대입하면 실제 값은 $${leftRate}x+${b * total}$, $${rightRate}x+${d * total}$이다. 따라서 오차는 $${leftRate}|x-${left}|$, $${rightRate}|x-${right}|$이다. $x<${left}$이면 $x=${left}$일 때보다 두 번째 오차가 더 크고, $x>${right}$이면 $x=${right}$일 때보다 첫 번째 오차가 더 크므로 범위를 $${left}\\leq x\\leq ${right}$로 좁힐 수 있다.\n\n이 범위에서 첫 번째 오차 $${leftRate}(x-${left})$는 커지고, 두 번째 오차 $${rightRate}(${right}-x)$는 작아진다. 두 오차를 같게 두면 $${leftRate}(x-${left})=${rightRate}(${right}-x)$, $${crossDenominator}x=${crossNumerator}$이다. 이 경계보다 왼쪽에서는 두 번째 오차가, 오른쪽에서는 첫 번째 오차가 더 크다. 경계 양옆에서 가장 가까운 정수는 $${before}$와 $${after}$이고, 큰 쪽의 오차는 차례로 $${rightRate}(${right}-${before})=${errorBefore}$, $${leftRate}(${after}-${left})=${errorAfter}$이다. 따라서 최솟값은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [total, a, b, first, c, d, second] = readNumbers(
        stem,
        /합은 \$(\d+)\$이다\. \$(\d+)x\+(\d+)y\$를 \$(\d+)\$, \$(\d+)x\+(\d+)y\$를 \$(\d+)\$/,
      );
      let least = Infinity;
      for (let x = 1; x < total; x++) {
        const y = total - x;
        least = Math.min(
          least,
          Math.max(
            Math.abs(a * x + b * y - first),
            Math.abs(c * x + d * y - second),
          ),
        );
      }
      return least;
    },
  }),
  nativeNumericChoice({
    key: "recover-quotients-with-two-carries",
    title: "나머지에서 넘어온 몫을 빼고 두 수 복원하기",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 원래 수를 몫과 나머지로 나타내고, 나머지의 합에서 생긴 몫을 각각 빼서 두 원래 몫의 연립방정식을 만든다.",
    make(rng) {
      const divisor = intBetween(rng, 8, 16);
      const remainderPairs: [number, number][] = [];
      for (let r = 1; r < divisor; r++) {
        for (let s = 1; s < divisor; s++) {
          const firstCarry = Math.floor((r + 2 * s) / divisor);
          const secondCarry = Math.floor((2 * r + s) / divisor);
          if (
            firstCarry !== secondCarry &&
            Math.min(firstCarry, secondCarry) === 1
          )
            remainderPairs.push([r, s]);
        }
      }
      const [r, s] = pick(rng, remainderPairs);
      const x = intBetween(rng, 4, 13);
      const y = intBetween(rng, 4, 14);
      const carryFirst = Math.floor((r + 2 * s) / divisor);
      const carrySecond = Math.floor((2 * r + s) / divisor);
      const first = x + 2 * y + carryFirst;
      const second = 2 * x + y + carrySecond;
      const answer = divisor * x + r;
      return {
        parameters: { divisor, r, s, first, second },
        stem: `자연수 $A,B$를 각각 나누었더니 나머지는 차례로 $${r},${s}$이다. 나누는 수는 두 경우 모두 $${divisor}$이다. 같은 수로 $A+2B$, $2A+B$를 각각 나누었을 때의 몫은 차례로 $${first},${second}$이다. $A$의 값은?`,
        answer,
        distractors: [answer - divisor, answer + divisor, x, answer - r],
        solution: `$A,B$를 나눈 몫을 각각 $x,y$라 하면 $A=${divisor}x+${r}$, $B=${divisor}y+${s}$이다. 따라서 $A+2B=${divisor}(x+2y)+${r + 2 * s}$, $2A+B=${divisor}(2x+y)+${2 * r + s}$이다. $${r + 2 * s}=${divisor}\\times${carryFirst}+${(r + 2 * s) % divisor}$이므로 첫 번째 몫은 $x+2y+${carryFirst}$이다. $${2 * r + s}=${divisor}\\times${carrySecond}+${(2 * r + s) % divisor}$이므로 두 번째 몫은 $2x+y+${carrySecond}$이다.\n\n몫 조건을 정리하면 $x+2y=${first}-${carryFirst}=${x + 2 * y}$, $2x+y=${second}-${carrySecond}=${2 * x + y}$이다. 둘째 식을 두 배 한 식에서 첫째 식을 빼면 $3x=2\\times${2 * x + y}-${x + 2 * y}=${3 * x}$이다. 따라서 $x=${x}$이고 첫째 식에 대입하면 $y=${y}$이다. 구하려는 수는 $A=${divisor}\\times${x}+${r}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [r, s, divisor, first, second] = readNumbers(
        stem,
        /나머지는 차례로 \$(\d+),(\d+)\$이다\. 나누는 수는 두 경우 모두 \$(\d+)\$이다\. 같은 수로 \$A\+2B\$, \$2A\+B\$를 각각 나누었을 때의 몫은 차례로 \$(\d+),(\d+)\$/,
      );
      if (r >= divisor || s >= divisor) return NaN;
      const answers = new Set<number>();
      const upper = divisor * (second + 1);
      for (let a = r; a < upper / 2; a += divisor) {
        for (let b = s; 2 * a + b < upper; b += divisor) {
          if (
            a > 0 &&
            b > 0 &&
            Math.floor((a + 2 * b) / divisor) === first &&
            Math.floor((2 * a + b) / divisor) === second
          )
            answers.add(a);
        }
      }
      return answers.size === 1 ? [...answers][0] : NaN;
    },
  }),
];
