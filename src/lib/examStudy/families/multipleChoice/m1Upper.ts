import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_UPPER_MCQ = [
  nativeNumericChoice({
    key: "two-rational-windows",
    title: "비대칭인 범위와 절댓값 조건을 동시에 만족하는 정수",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화상",
    basis:
      "절댓값 조건을 두 갈래로 나누고, 양쪽에서 의미가 다른 네 경계를 각각 확인한다.",
    make(rng) {
      const a = intBetween(rng, 4, 17);
      const b = intBetween(rng, 4, 15);
      const c = intBetween(rng, 2, Math.min(3 * a, 2 * b) - 2);
      const negative = 3 * a - c;
      const positive = 2 * b - c + 1;
      const answer = negative + positive;
      return {
        parameters: { a, b, c },
        stem: `정수 $n$이 $-\\dfrac{${a}}2<\\dfrac n6\\leq\\dfrac{${b}}3$과 $\\left|\\dfrac n6\\right|\\geq\\dfrac{${c}}6$을 동시에 만족시킬 때, 가능한 $n$은 몇 개인가?`,
        answer,
        distractors: [negative, answer + 1, answer - 2, 3 * a + 2 * b],
        solution: `첫 부등식의 세 수를 분모가 $6$인 분수로 나타내면 $${-3 * a}<n\\leq ${2 * b}$이다. 절댓값 조건에서는 $n\\leq -${c}$인 경우와 $n\\geq ${c}$인 경우가 가능하다. 음의 정수는 $${1 - 3 * a}$부터 $-${c}$까지 $${negative}$개이고, 양의 정수는 $${c}$부터 $${2 * b}$까지 $${positive}$개이다. 두 범위는 겹치지 않으므로 모두 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(
        stem,
        /-\\dfrac\{(\d+)\}2<\\dfrac n6\\leq\\dfrac\{(\d+)\}3.*\\geq\\dfrac\{(\d+)\}6/,
      );
      let count = 0;
      for (let n = -6 * a; n <= 6 * b; n++)
        if (-a / 2 < n / 6 && n / 6 <= b / 3 && Math.abs(n) >= c) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "axis-distance-sum-with-signs",
    title: "축까지의 거리와 좌표의 합을 만족하는 점 세기",
    grade: "중1",
    section: "순서쌍과 좌표평면(기본)",
    difficulty: "심화상",
    basis:
      "축까지의 거리로 두 좌표의 절댓값을 만들고, 사분면마다 좌표 합의 부등식을 따로 판단한다.",
    make(rng) {
      const m = intBetween(rng, 6, 17);
      const d = intBetween(rng, 2, m - 3);
      const total = 2 * m + 1;
      const limit = 2 * d + 1;
      const second = m - d - 1;
      return {
        parameters: { total, limit },
        stem: `두 좌표가 모두 정수이고 어느 좌표축 위에도 있지 않은 점 $\\mathrm{P}(x,y)$가 있다. 점 $\\mathrm{P}$에서 두 좌표축까지의 거리의 합은 $${total}$이고, $y$축까지의 거리가 $x$축까지의 거리보다 작다. $x+y>${limit}$일 때, 가능한 점 $\\mathrm{P}$는 몇 개인가?`,
        answer: m + second,
        distractors: [m, second, m + second + 1, 2 * m],
        solution: `조건을 좌표로 옮기면 $|x|+|y|=${total}$이고 $|x|<|y|$이다. 따라서 $|x|$는 $1$부터 $${m}$까지이다. $y<0$이면 $x+y$도 음수이므로 $y$는 양수이다. $x$가 양수인 경우에는 $x+y=${total}$이어서 $${m}$개가 모두 가능하다. $x$가 음수이고 $|x|=u$이면 $x+y=${total}-2u>${limit}$이므로 $1\\leq u\\leq ${second}$이다. 따라서 가능한 점은 $${m}+${second}=${m + second}$개이다.`,
      };
    },
    solve(stem) {
      const [total, limit] = readNumbers(
        stem,
        /거리의 합은 \$(\d+)\$이고.*\$x\+y>(\d+)\$/,
      );
      let count = 0;
      for (let x = -total; x <= total; x++) {
        for (let y = -total; y <= total; y++) {
          if (
            x !== 0 &&
            y !== 0 &&
            Math.abs(x) + Math.abs(y) === total &&
            Math.abs(x) < Math.abs(y) &&
            x + y > limit
          )
            count++;
        }
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "reflected-ray-case-sum",
    title: "반직선이 놓이는 쪽에 따른 두 각도의 합",
    grade: "중1",
    section: "각",
    difficulty: "심화상",
    choiceUnit: "^\\circ",
    basis:
      "평각의 보각 관계를 이용하고 반직선이 같은 쪽과 반대쪽에 놓이는 두 경우를 빠짐없이 계산한다.",
    make(rng) {
      const initial = intBetween(rng, 23, 34);
      const d = initial < 30 ? initial : initial + 1;
      const dob = 180 - 3 * d;
      const aoc = 5 * d;
      return {
        parameters: { dob, aoc },
        stem: `한 직선 위에 세 점 $\\mathrm{A},\\mathrm{O},\\mathrm{D}$가 이 순서대로 있다. 점 $\\mathrm{B},\\mathrm{C}$는 이 직선 위에 있지 않고 $\\angle\\mathrm{DOB}=${dob}^\\circ$, $\\angle\\mathrm{AOC}=${aoc}^\\circ$이다. $\\angle\\mathrm{BOC}$의 가능한 크기를 모두 더하면? (단, 각의 크기는 $180^\\circ$ 이하로 잰다.)`,
        answer: 360 - 6 * d,
        distractors: [2 * d, 360 - 8 * d, 10 * d, 180 - 2 * d],
        solution: `$\\angle\\mathrm{AOB}$와 $\\angle\\mathrm{DOB}$의 합은 $180^\\circ$이므로 $\\angle\\mathrm{AOB}=${3 * d}^\\circ$이다. 두 반직선 $\\overrightarrow{\\mathrm{OB}}$와 $\\overrightarrow{\\mathrm{OC}}$가 직선 $\\overleftrightarrow{\\mathrm{AD}}$의 같은 쪽에 있으면 두 각의 차인 $${2 * d}^\\circ$를 얻는다. 서로 반대쪽에 있으면 반직선 $\\overrightarrow{\\mathrm{OA}}$ 쪽을 지나 잰 각은 $${8 * d}^\\circ$로 $180^\\circ$를 넘는다. 이 경우 $\\angle\\mathrm{BOC}=360^\\circ-${8 * d}^\\circ=${360 - 8 * d}^\\circ$이다. 따라서 두 값의 합은 $${360 - 6 * d}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [dob, aoc] = readNumbers(
        stem,
        /\\angle\\mathrm\{DOB\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{AOC\}=(\d+)\^\\circ/,
      );
      const b = 180 - dob;
      const angles = [aoc, 360 - aoc].map((c) =>
        Math.min(Math.abs(b - c), 360 - Math.abs(b - c)),
      );
      return [...new Set(angles)].reduce((sum, angle) => sum + angle, 0);
    },
  }),
  nativeNumericChoice({
    key: "equal-arc-discrete-angles",
    title: "같은 호를 가진 두 부채꼴의 가능한 중심각",
    grade: "중1",
    section: "부채꼴의 호의 길이와 넓이",
    difficulty: "심화상",
    choiceUnit: "^\\circ",
    basis:
      "반지름의 비를 중심각의 비로 뒤집고, 합의 범위와 차의 짝수 조건을 동시에 만족하는 후보를 합산한다.",
    make(rng) {
      const k = intBetween(rng, 2, 12);
      const lo = 2 * intBetween(rng, 2, 8);
      const howMany = intBetween(rng, 4, 8);
      const hi = lo + 2 * howMany;
      const sum = (howMany * (lo + hi - 2)) / 2;
      return {
        parameters: { k, lo, hi },
        stem: `부채꼴 가의 반지름은 $${2 * k}\\,\\mathrm{cm}$, 부채꼴 나의 반지름은 $${3 * k}\\,\\mathrm{cm}$이고 두 호의 길이가 같다. 각 중심각을 도 단위의 자연수로 나타내면, 그 합은 $${5 * lo}^\\circ$ 이상 $${5 * hi}^\\circ$ 미만이고 두 각의 크기 차는 도 단위로 짝수이다. 부채꼴 가의 가능한 중심각을 모두 더하면?`,
        answer: 3 * sum,
        distractors: [2 * sum, 5 * sum, 3 * sum + 3 * hi, 3 * sum - 3 * lo],
        solution: `호의 길이는 반지름과 중심각의 곱에 비례한다. 두 호의 길이가 같고 반지름의 비가 $2:3$이므로 중심각의 비는 $3:2$이다. 두 각을 $3n^\\circ$, $2n^\\circ$로 나타내면 합은 $5n^\\circ$, 차는 $n^\\circ$이다. 따라서 $n$은 $${lo}$ 이상 $${hi}$ 미만인 짝수이고, $${lo},${lo + 2},\\ldots,${hi - 2}$의 합은 $${sum}$이다. 가의 중심각을 더하면 그 $3$배인 $${3 * sum}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [a, b, lo, hi] = readNumbers(
        stem,
        /반지름은 \$(\d+)\\,\\mathrm\{cm\}\$, 부채꼴 나의 반지름은 \$(\d+)\\,\\mathrm\{cm\}\$.*합은 \$(\d+)\^\\circ\$ 이상 \$(\d+)\^\\circ\$ 미만/,
      );
      let sum = 0;
      for (let x = 1; x < 360; x++) {
        const y = (a * x) / b;
        if (
          Number.isInteger(y) &&
          y > 0 &&
          y < 360 &&
          (x - y) % 2 === 0 &&
          lo <= x + y &&
          x + y < hi
        )
          sum += x;
      }
      return sum;
    },
  }),
];
